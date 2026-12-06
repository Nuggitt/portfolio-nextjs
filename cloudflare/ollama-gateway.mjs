import { ollamaModel, ollamaModels } from "../src/lib/ai/ollama-models.ts";
import { OLLAMA_SIGNING_SECRET_PATTERN, readOllamaSignature, verifyOllamaSignature } from "../src/lib/ai/ollama-signature.ts";

const MAX_BODY_BYTES = 48_000;

/** @param {Request} request */
async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let body = "";
  let received = 0;
  let complete = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        complete = true;
        return body + decoder.decode();
      }
      received += value.byteLength;
      if (received > MAX_BODY_BYTES) throw new Error("Body too large");
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    if (!complete) void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

const gateway = {
  /**
   * @param {Request} request
   * @param {{OLLAMA_GATEWAY_SECRET?: string, OLLAMA_ACCESS_AUDIENCE?: string, OLLAMA_GATEWAY_MODEL?: string, OLLAMA_GATEWAY_MODELS?: string, OLLAMA_VPC: {fetch: (input: string, init: RequestInit) => Promise<Response>}}} env
   * @param {{access?: {aud: string | string[]}}} ctx
   */
  async fetch(request, env, ctx) {
    const secret = env.OLLAMA_GATEWAY_SECRET;
    const signature = secret ? readOllamaSignature(request.headers) : null;
    // Access identity comes from the runtime, never from a caller-supplied header.
    const audience = env.OLLAMA_ACCESS_AUDIENCE;
    const verified = ctx.access?.aud;
    if (secret
      ? !OLLAMA_SIGNING_SECRET_PATTERN.test(secret) || !signature
      : !audience || !(Array.isArray(verified) ? verified.includes(audience) : verified === audience)) {
      return new Response(null, { status: 403 });
    }
    const url = new URL(request.url);
    if (url.pathname !== "/api/chat" || url.search) return new Response(null, { status: 404 });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
      return new Response(null, { status: 415 });
    }
    const size = request.headers.get("content-length");
    if (size && (!/^\d+$/.test(size) || Number(size) > MAX_BODY_BYTES)) return new Response(null, { status: 413 });
    const defaultModel = ollamaModel(env.OLLAMA_GATEWAY_MODEL);
    if (!defaultModel) return new Response(null, { status: 503 });

    let payload;
    try {
      const body = await readBody(request);
      if (secret && signature && !await verifyOllamaSignature(secret, signature, body)) {
        return new Response(null, { status: 403 });
      }
      payload = JSON.parse(body);
    } catch { return new Response(null, { status: 400 }); }
    let model;
    for (const allowed of ollamaModels(defaultModel, env.OLLAMA_GATEWAY_MODELS)) {
      if (allowed === payload?.model) {
        model = allowed;
        break;
      }
    }
    const count = payload?.options?.num_predict;
    const messages = payload?.messages;
    if (!model || !Number.isInteger(count) || count < 1 || count > 600
      || !Array.isArray(messages) || messages.length !== 2
      || !messages.every((message, index) => message?.role === (index === 0 ? "system" : "user")
        && typeof message.content === "string" && message.content.trim() && message.content.length <= 16_000)) {
      return new Response(null, { status: 400 });
    }

    // Reconstruct the origin request. Never forward credentials, tool calls, URLs, or caller options.
    try {
      const response = await env.OLLAMA_VPC.fetch("http://127.0.0.1:11434/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/x-ndjson" },
        redirect: "manual",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(24_000)]),
        body: JSON.stringify({
          model,
          messages: messages.map(({ role, content }) => ({ role, content })),
          stream: true,
          think: false,
          keep_alive: "5m",
          options: { num_ctx: 8192, num_predict: count },
        }),
      });
      if (!response.ok || response.headers.get("content-type")?.split(";", 1)[0] !== "application/x-ndjson" || !response.body) {
        void response.body?.cancel().catch(() => {});
        return new Response(null, { status: 502, headers: { "x-ollama-gateway-error": `upstream_${response.status}` } });
      }
      return new Response(response.body, {
        headers: { "content-type": "application/x-ndjson", "cache-control": "no-store, no-transform", "x-content-type-options": "nosniff" },
      });
    } catch (error) {
      // This response is only reachable after authentication. Return a code, not origin details.
      const code = error instanceof Error ? /ProxyError:\s*([a-z_]{1,48})\b/.exec(error.message)?.[1] : undefined;
      return new Response(null, {
        status: 502,
        headers: { "x-ollama-gateway-error": code ?? (error instanceof TypeError ? "binding_type_error" : "binding_failure") },
      });
    }
  },
};

export default gateway;
