import assert from "node:assert/strict";
import { test } from "node:test";
import gateway from "../../cloudflare/ollama-gateway.mjs";
import { createOllamaSigner } from "../../src/lib/ai/ollama-signature.ts";
import { createProviders } from "../../src/lib/ai/providers/config.ts";

const origin = "https://portfolio-inference.example.workers.dev";
const config = { OLLAMA_ACCESS_AUDIENCE: "portfolio-audience", OLLAMA_GATEWAY_MODEL: "qwen3.5:9b" };
const authorized = { access: { aud: config.OLLAMA_ACCESS_AUDIENCE } };
const messages = [{ role: "system", content: "Portfolio only." }, { role: "user", content: "What did Philip build?" }] as const;
const payload = { model: config.OLLAMA_GATEWAY_MODEL, messages, options: { num_predict: 30 } };

function post(path: string, body: unknown) {
  return new Request(origin + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

test("refuses spoofed Access headers, wrong audiences, and an unconfigured application", async () => {
  const env = { ...config, OLLAMA_VPC: { async fetch() { assert.fail("unauthenticated request reached Ollama"); } } };
  const request = post("/api/chat", payload);
  request.headers.set("Cf-Access-Jwt-Assertion", "caller-supplied");
  request.headers.set("CF-Access-Client-Id", "spoofed");
  assert.equal((await gateway.fetch(request, env, {})).status, 403);
  assert.equal((await gateway.fetch(request, env, { access: { aud: ["wrong-audience"] } })).status, 403);
  assert.equal((await gateway.fetch(request, { ...env, OLLAMA_ACCESS_AUDIENCE: undefined }, authorized)).status, 403);
});

test("blocks non-inference endpoints, arbitrary models and excessive bodies before calling Ollama", async () => {
  const env = { ...config, OLLAMA_VPC: { async fetch() { assert.fail("rejected request reached Ollama"); } } };
  for (const path of ["/api/tags", "/api/pull", "/api/chat?model=arbitrary"]) {
    assert.equal((await gateway.fetch(post(path, payload), env, authorized)).status, 404);
  }
  assert.equal((await gateway.fetch(new Request(origin + "/api/chat"), env, authorized)).status, 405);
  assert.equal((await gateway.fetch(post("/api/chat", { ...payload, model: "qwen3.6:35b-a3b" }), env, authorized)).status, 400);
  assert.equal((await gateway.fetch(post("/api/chat", { ...payload, options: { num_predict: 601 } }), env, authorized)).status, 400);
  assert.equal((await gateway.fetch(post("/api/chat", { ...payload, filler: "x".repeat(48_000) }), env, authorized)).status, 400);
});

test("forwards the portfolio adapter's stream and no Access credentials to the private binding", async () => {
  const upstream = async (target: string, init: RequestInit) => {
    assert.equal(target, "http://127.0.0.1:11434/api/chat");
    assert.equal(new Headers(init.headers).get("CF-Access-Client-Secret"), null);
    assert.deepEqual(JSON.parse(String(init.body)), {
      ...payload, stream: true, think: false, keep_alive: "5m", options: { num_ctx: 8192, num_predict: 30 },
    });
    return new Response('{"message":{"role":"assistant","content":"A grounded answer"},"done":false}\n{"message":{"role":"assistant","content":""},"done":true}\n', {
      headers: { "content-type": "application/x-ndjson" },
    });
  };
  const env = { ...config, OLLAMA_VPC: { fetch: upstream } };
  const [provider] = createProviders({
    OLLAMA_ENABLED: "true", OLLAMA_BASE_URL: origin, CF_ACCESS_CLIENT_ID: "test-id", CF_ACCESS_CLIENT_SECRET: "test-secret",
  }, async (input, init) => gateway.fetch(new Request(input, init), env, authorized)).defaults;
  const result = await Array.fromAsync(provider.generate({ messages, maxOutputTokens: 30 }, new AbortController().signal));
  assert.deepEqual(result, ["A grounded answer"]);
});

const signingSecret = "c1".repeat(32);

test("signed mode rejects unsigned, tampered, expired, and wrong-key requests", async () => {
  const env = {
    ...config, OLLAMA_GATEWAY_SECRET: signingSecret,
    OLLAMA_VPC: { async fetch() { assert.fail("request without a valid signature reached Ollama"); } },
  };
  const sign = createOllamaSigner(signingSecret);
  const body = JSON.stringify(payload);
  const valid = await sign(body);
  const signedPost = (headers: Record<string, string>, content = body) => new Request(origin + "/api/chat", {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: content,
  });
  assert.equal((await gateway.fetch(post("/api/chat", payload), env, authorized)).status, 403);
  assert.equal((await gateway.fetch(signedPost(valid, body + " "), env, {})).status, 403);
  const expired = await sign(body, Date.now() - 31_000);
  assert.equal((await gateway.fetch(signedPost(expired), env, {})).status, 403);
  const wrongKey = await createOllamaSigner("d2".repeat(32))(body);
  assert.equal((await gateway.fetch(signedPost(wrongKey), env, {})).status, 403);
  assert.equal((await gateway.fetch(signedPost(valid), { ...env, OLLAMA_GATEWAY_SECRET: "misconfigured" }, authorized)).status, 403);
});

test("the signed provider streams through the gateway with no Access token or forwarded signature", async () => {
  const env = {
    ...config, OLLAMA_ACCESS_AUDIENCE: undefined, OLLAMA_GATEWAY_SECRET: signingSecret,
    OLLAMA_VPC: {
      async fetch(target: string, init: RequestInit) {
        assert.equal(target, "http://127.0.0.1:11434/api/chat");
        assert.equal(init.redirect, "manual");
        assert.equal(new Headers(init.headers).get("x-ollama-signature"), null);
        assert.deepEqual(JSON.parse(String(init.body)).messages, messages);
        return new Response(JSON.stringify({ message: { role: "assistant", content: "A signed answer" }, done: true }) + "\n", {
          headers: { "content-type": "application/x-ndjson" },
        });
      },
    },
  };
  const providerEnv = {
    OLLAMA_ENABLED: "true", OLLAMA_BASE_URL: origin, OLLAMA_GATEWAY_SECRET: signingSecret,
  };
  const fetcher: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    assert.equal(request.headers.get("cf-access-client-secret"), null);
    assert.doesNotMatch(JSON.stringify([...request.headers]), new RegExp(signingSecret));
    return gateway.fetch(request, env, {});
  };
  const [provider] = createProviders(providerEnv, fetcher).defaults;
  const result = await Array.fromAsync(provider.generate({ messages, maxOutputTokens: 30 }, new AbortController().signal));
  assert.deepEqual(result, ["A signed answer"]);
  assert.equal(createProviders({
    ...providerEnv, OLLAMA_GATEWAY_SECRET: "invalid", CF_ACCESS_CLIENT_ID: "unused", CF_ACCESS_CLIENT_SECRET: "unused",
  }, fetcher).defaults.length, 0);
});

test("signed extra local tags are allowlisted independently and forwarded with a reconstructed body", async () => {
  const extra = "qwen3.6:35b-a3b";
  const env = {
    ...config, OLLAMA_GATEWAY_SECRET: signingSecret,
    OLLAMA_GATEWAY_MODELS: ` ${extra} , ${extra}, qwen3.6:cloud, remote/model, a:1, a:2, a:3, a:4, a:5 `,
    OLLAMA_VPC: {
      async fetch(target: string, init: RequestInit) {
        assert.equal(target, "http://127.0.0.1:11434/api/chat");
        assert.deepEqual(JSON.parse(String(init.body)), {
          ...payload, model: extra, stream: true, think: false, keep_alive: "5m", options: { num_ctx: 8192, num_predict: 30 },
        });
        return new Response("ok", { headers: { "content-type": "application/x-ndjson" } });
      },
    },
  };
  const sign = createOllamaSigner(signingSecret);
  const signedPost = async (model: string) => {
    const body = JSON.stringify({ ...payload, model, tools: ["ignored"], options: { num_predict: 30, num_ctx: 1 } });
    return new Request(origin + "/api/chat", {
      method: "POST", headers: { "content-type": "application/json", ...await sign(body) }, body,
    });
  };
  const response = await gateway.fetch(await signedPost(extra), env, {});
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "ok");
  for (const model of ["other:latest", "qwen3.6:cloud", "remote/model", "a:5", ` ${extra} `]) {
    assert.equal((await gateway.fetch(await signedPost(model), env, {})).status, 400, model);
  }
  assert.equal((await gateway.fetch(await signedPost(extra), { ...env, OLLAMA_GATEWAY_MODELS: undefined }, {})).status, 400);
  assert.equal((await gateway.fetch(await signedPost(extra), { ...env, OLLAMA_GATEWAY_MODEL: "hosted:cloud" }, {})).status, 503);
});

test("authenticated VPC failures preserve only a bounded diagnosis", async () => {
  const env = {
    ...config, OLLAMA_GATEWAY_SECRET: signingSecret,
    OLLAMA_VPC: { async fetch() { throw new Error("ProxyError: destination_ip_prohibited (private origin details)"); } },
  };
  const body = JSON.stringify(payload);
  const response = await gateway.fetch(new Request(origin + "/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", ...await createOllamaSigner(signingSecret)(body) },
    body,
  }), env, {});
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("x-ollama-gateway-error"), "destination_ip_prohibited");
  assert.equal(await response.text(), "");
});
