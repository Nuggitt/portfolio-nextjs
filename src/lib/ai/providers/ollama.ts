import { readLines } from "../chat-contract.ts";
import { createOllamaSigner } from "../ollama-signature.ts";
import { asObject, checkServiceError, parseEvent, postStream, ProviderError } from "./http.ts";
import type { Provider } from "./types.ts";

interface OllamaOptions {
  endpoint: string;
  auth: { type: "access"; clientId: string; clientSecret: string } | { type: "signed"; secret: string };
  model: string;
  responseHeadersMs: number;
}

export function createOllama(options: OllamaOptions, fetcher: typeof fetch): Provider {
  const { endpoint, auth, model, responseHeadersMs } = options;
  const authenticate = auth.type === "signed"
    ? createOllamaSigner(auth.secret)
    : () => ({ "CF-Access-Client-Id": auth.clientId, "CF-Access-Client-Secret": auth.clientSecret });
  return {
    id: "ollama",
    model,
    firstTextMs: 6_000,
    async *generate({ messages, maxOutputTokens }, signal) {
      const payload = JSON.stringify({
        model,
        messages,
        stream: true,
        think: false,
        keep_alive: "5m",
        options: { num_ctx: 8_192, num_predict: maxOutputTokens },
      });
      const body = await postStream(fetcher, {
        url: endpoint,
        headers: await authenticate(payload),
        contentType: "application/x-ndjson",
        responseHeadersMs,
        body: payload,
      }, signal);

      for await (const line of readLines(body, undefined, signal)) {
        if (!line.trim()) continue;
        const event = parseEvent(line);
        checkServiceError(event);
        const message = asObject(event.message);
        if (event.remote_host || event.remote_model || typeof event.done !== "boolean"
          || message?.role !== "assistant" || typeof message.content !== "string"
          || (Array.isArray(message.tool_calls) && message.tool_calls.length)) {
          throw new ProviderError("Unexpected Ollama event");
        }
        if (message.content) yield message.content;
        if (event.done) return;
      }
      throw new ProviderError("Ollama stream ended without a completion event");
    },
  };
}
