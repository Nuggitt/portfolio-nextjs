import assert from "node:assert/strict";
import { test } from "node:test";
import { createProviders, describeProvider } from "../../src/lib/ai/providers/config.ts";
import { FallbackService } from "../../src/lib/ai/providers/fallback.ts";
import type { ProviderInput } from "../../src/lib/ai/providers/types.ts";

const account = "0123456789abcdef0123456789abcdef";
const env = {
  OLLAMA_ENABLED: "true",
  OLLAMA_BASE_URL: "https://ollama.example.com/",
  CF_ACCESS_CLIENT_ID: "local.access",
  CF_ACCESS_CLIENT_SECRET: "local-secret",
  GROQ_API_KEY: "groq-secret",
  CLOUDFLARE_ACCOUNT_ID: account,
  CLOUDFLARE_API_TOKEN: "cloudflare-secret",
};
const input: ProviderInput = {
  messages: [{ role: "system", content: "Portfolio only." }, { role: "user", content: "Who is Philip?" }],
  maxOutputTokens: 480,
};
const encoder = new TextEncoder();
const ndjson = { "Content-Type": "application/x-ndjson" };
const sse = { "Content-Type": "text/event-stream; charset=utf-8" };

function fakeFetch(handler: (url: URL, init: RequestInit) => Response | Promise<Response>): typeof fetch {
  return async (request, init) => {
    assert.ok(typeof request === "string" || request instanceof URL);
    assert.ok(init);
    return handler(new URL(request), init);
  };
}

async function collect(iterable: AsyncIterable<string>): Promise<string> {
  let result = "";
  for await (const chunk of iterable) result += chunk;
  return result;
}

function sseChoice(content: string): string {
  return `data: ${JSON.stringify({ choices: [{ index: 0, delta: { content }, finish_reason: null }] })}\r\n\r\n`;
}

function cloudAnswer(content: string): Response {
  return new Response(`: keep-alive\r\n\r\ndata: {"choices":[{"delta":{"reasoning_content":"not public"}}]}\r\n\r\n${sseChoice(content)}data: [DONE]\r\n\r\n`, { headers: sse });
}

function ollamaLine(content: string, done: boolean): string {
  return `${JSON.stringify({ message: { role: "assistant", content, thinking: "not public" }, done })}\n`;
}

function fragmented(body: string, headers: HeadersInit): Response {
  const bytes = encoder.encode(body);
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      for (let start = 0; start < bytes.length; start += 2) controller.enqueue(bytes.subarray(start, start + 2));
      controller.close();
    },
  }), { headers });
}

test("server configuration is lazy, explicit, ordered and deduplicated", () => {
  const noNetwork = fakeFetch(() => { throw new Error("must not request inference while configuring"); });
  const { defaults, selectable } = createProviders(env, noNetwork);
  assert.deepEqual(defaults.map(({ id, model }) => [id, model]), [
    ["ollama", "qwen3.5:9b"], ["groq", "openai/gpt-oss-20b"], ["cloudflare", "@cf/openai/gpt-oss-20b"],
  ]);
  assert.deepEqual([...selectable.keys()], [
    "ollama/qwen3.5:9b", "groq/openai/gpt-oss-20b", "groq/openai/gpt-oss-120b",
    "cloudflare/@cf/openai/gpt-oss-20b", "cloudflare/@cf/qwen/qwen3.8-27b",
  ]);
  assert.deepEqual(selectable.get("cloudflare/@cf/qwen/qwen3.8-27b")?.option, {
    id: "cloudflare/@cf/qwen/qwen3.8-27b", label: "Workers AI · Qwen 3.8 27B",
  });
  assert.deepEqual(createProviders({ ...env, AI_PROVIDER_ORDER: " cloudflare, bad, Groq, cloudflare " }, noNetwork)
    .defaults.map(({ id }) => id), ["cloudflare", "groq"]);
  assert.deepEqual(createProviders({ ...env, AI_PROVIDER_ORDER: "bad,," }, noNetwork).defaults, []);
  assert.deepEqual(createProviders({ ...env, OLLAMA_ENABLED: undefined, GROQ_API_KEY: undefined }, noNetwork)
    .defaults.map(({ id }) => id), ["cloudflare"]);
  assert.deepEqual(createProviders({ ...env, GROQ_MODEL: "some-unverified-model", CLOUDFLARE_ACCOUNT_ID: "../private" }, noNetwork)
    .defaults.map(({ id }) => id), ["ollama"]);
  assert.deepEqual(createProviders({ NODE_ENV: "development", ...env, OLLAMA_BASE_URL: "http://127.0.0.1:11434" }, noNetwork)
    .defaults.map(({ id }) => id), ["groq", "cloudflare"]);
});

test("catalog requires valid defaults and credentials, and limits optional Ollama tags", () => {
  const ollamaConfig = {
    ...env, OLLAMA_MODEL: " qwen3.5:9b ", AI_PROVIDER_ORDER: "ollama",
    OLLAMA_SELECTABLE_MODELS: ` tag:1, tag:1, TAG:1, QWEN3.5:9B, cloud:latest, some/remote, ${"x".repeat(121)}, tag:2, tag:3, tag:4, tag:5, tag:6 `,
  };
  const { defaults, selectable } = createProviders(ollamaConfig);
  assert.deepEqual(defaults.map(({ model }) => model), ["qwen3.5:9b"]);
  assert.deepEqual([...selectable.keys()], ["ollama/qwen3.5:9b", "ollama/tag:1", "ollama/tag:2", "ollama/tag:3", "ollama/tag:4", "ollama/tag:5"]);
  assert.equal(selectable.get("ollama/qwen3.5:9b")?.provider, defaults[0]);
  assert.equal(createProviders({ ...ollamaConfig, OLLAMA_MODEL: "not-local:cloud" }).selectable.size, 0);
  assert.equal(createProviders({ ...ollamaConfig, OLLAMA_ENABLED: "false" }).selectable.size, 0);
  assert.equal(createProviders({ ...ollamaConfig, AI_PROVIDER_ORDER: "" }).selectable.size, 0);
  assert.equal(createProviders({
    ...env, AI_PROVIDER_ORDER: "groq,cloudflare", GROQ_MODEL: "not-approved", CLOUDFLARE_API_TOKEN: undefined,
  }).selectable.size, 0);
  const cloud = createProviders({ ...env, AI_PROVIDER_ORDER: "groq", GROQ_MODEL: "openai/gpt-oss-120b" });
  assert.equal(cloud.defaults[0]?.model, "openai/gpt-oss-120b");
  assert.deepEqual([...cloud.selectable.keys()], ["groq/openai/gpt-oss-120b", "groq/openai/gpt-oss-20b"]);
});

test("Ollama rejects non-tunnel origins, missing Access credentials and apparent cloud model names", () => {
  for (const OLLAMA_BASE_URL of [
    "http://ollama.example.com", "https://127.0.0.1", "https://localhost", "https://a.localhost",
    "https://[::1]", "https://a.local", "https://user:pass@ollama.example.com", "https://ollama.example.com:11434",
    "https://ollama.example.com/api/chat", "https://ollama.example.com/?", "https://ollama.example.com/#",
  ]) {
    assert.equal(createProviders({ ...env, OLLAMA_BASE_URL, AI_PROVIDER_ORDER: "ollama" }).defaults.length, 0, OLLAMA_BASE_URL);
  }
  for (const OLLAMA_MODEL of ["qwen3.6:35b-a3b-cloud", "glm-cloud:latest", "ollama.com/qwen3.6"]) {
    assert.equal(createProviders({ ...env, OLLAMA_MODEL, AI_PROVIDER_ORDER: "ollama" }).defaults.length, 0, OLLAMA_MODEL);
  }
  assert.equal(createProviders({ ...env, CF_ACCESS_CLIENT_SECRET: "", AI_PROVIDER_ORDER: "ollama" }).defaults.length, 0);
});

test("Ollama sends only authenticated streamed POSTs to /api/chat using the configured local tag", async () => {
  for (const model of [undefined, "qwen3.6:35b-a3b"]) {
    const fetcher = fakeFetch((url, init) => {
      assert.equal(url.href, "https://ollama.example.com/api/chat");
      assert.equal(init.method, "POST");
      assert.equal(init.redirect, "error");
      assert.equal(init.cache, "no-store");
      const headers = new Headers(init.headers);
      assert.equal(headers.get("CF-Access-Client-Id"), "local.access");
      assert.equal(headers.get("CF-Access-Client-Secret"), "local-secret");
      assert.equal(headers.get("accept"), "application/x-ndjson");
      assert.equal(headers.has("Authorization"), false);
      assert.deepEqual(JSON.parse(String(init.body)), {
        model: model ?? "qwen3.5:9b", messages: input.messages, stream: true, think: false,
        keep_alive: "5m", options: { num_ctx: 8192, num_predict: input.maxOutputTokens },
      });
      return fragmented(ollamaLine("Hej, ", false) + ollamaLine("Philip 👋", true), ndjson);
    });
    const service = new FallbackService(createProviders({ ...env, OLLAMA_MODEL: model }, fetcher).defaults);
    assert.equal(await collect(service.generate(input, new AbortController().signal)), "Hej, Philip 👋");
  }
});

test("a redirected Ollama reply or remote model alias fails closed", async () => {
  for (const local of [
    new Response(null, { status: 307, headers: { Location: "https://other.invalid/api/chat" } }),
    new Response('{"remote_host":"https://ollama.com","remote_model":"cloud","message":{"role":"assistant","content":"wrong"},"done":true}\n', { headers: ndjson }),
  ]) {
    const calls: string[] = [];
    const service = new FallbackService(createProviders(env, fakeFetch((url, init) => {
      calls.push(url.hostname);
      assert.equal(init.redirect, "error");
      return url.hostname === "ollama.example.com" ? local : cloudAnswer("fallback");
    })).defaults);
    assert.equal(await collect(service.generate(input, new AbortController().signal)), "fallback");
    assert.deepEqual(calls, ["ollama.example.com", "api.groq.com"]);
  }
});

test("cloud adapters use verified model-specific token and reasoning parameters, and only emit visible SSE content", async () => {
  for (const config of [
    { order: "groq", model: undefined, expected: "openai/gpt-oss-20b", token: "max_completion_tokens" },
    { order: "groq", model: "openai/gpt-oss-120b", expected: "openai/gpt-oss-120b", token: "max_completion_tokens" },
    { order: "cloudflare", model: undefined, expected: "@cf/openai/gpt-oss-20b", token: "max_tokens" },
    { order: "cloudflare", model: "@cf/qwen/qwen3.8-27b", expected: "@cf/qwen/qwen3.8-27b", token: "max_completion_tokens" },
  ]) {
    const groq = config.order === "groq";
    const fetcher = fakeFetch((url, init) => {
      assert.equal(url.href, groq ? "https://api.groq.com/openai/v1/chat/completions"
        : `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`);
      const headers = new Headers(init.headers);
      assert.equal(headers.get("Authorization"), groq ? "Bearer groq-secret" : "Bearer cloudflare-secret");
      assert.equal(headers.has("CF-Access-Client-Secret"), false);
      assert.deepEqual(JSON.parse(String(init.body)), {
        model: config.expected,
        messages: input.messages,
        stream: true,
        [config.token]: input.maxOutputTokens,
        ...(groq ? { reasoning_effort: "low", include_reasoning: false }
          : config.model ? { reasoning_effort: "low" } : {}),
      });
      return fragmented(`: keepalive\r\n\r\ndata: {"choices": [\r\ndata: {"delta": {"reasoning": "internal"}}]}\r\n\r\n${sseChoice("Goddag 👋")}data: [DONE]\r\n\r\n`, sse);
    });
    const service = new FallbackService(createProviders({
      ...env, AI_PROVIDER_ORDER: config.order, GROQ_MODEL: config.model, CLOUDFLARE_MODEL: config.model,
    }, fetcher).defaults);
    assert.equal(await collect(service.generate(input, new AbortController().signal)), "Goddag 👋");
  }
});

test("an offline Ollama cools down and only one caller probes recovery", async (t) => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  let local = 0;
  let groq = 0;
  const probeStarted = Promise.withResolvers<void>();
  const releaseProbe = Promise.withResolvers<void>();
  const service = new FallbackService(createProviders(env, fakeFetch(async (url) => {
    if (url.hostname !== "ollama.example.com") {
      groq++;
      return cloudAnswer("Groq");
    }
    local++;
    if (local === 1) throw new Error("desktop offline");
    if (local === 2) {
      probeStarted.resolve();
      await releaseProbe.promise;
    }
    return new Response(ollamaLine("Ollama", true), { headers: ndjson });
  })).defaults);
  const signal = new AbortController().signal;
  assert.equal(await collect(service.generate(input, signal)), "Groq");
  assert.equal(await collect(service.generate(input, signal)), "Groq");
  assert.equal(local, 1);
  now += 30_001;
  const probe = collect(service.generate(input, signal));
  await probeStarted.promise;
  try {
    assert.equal(await collect(service.generate(input, signal)), "Groq");
    assert.equal(local, 2);
  } finally {
    releaseProbe.resolve();
  }
  assert.equal(await probe, "Ollama");
  assert.equal(await collect(service.generate(input, signal)), "Ollama");
  assert.equal(local, 3);
  assert.equal(groq, 3);
});

test("Ollama's response-header timeout aborts an unresponsive fetch before fallback", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const local = Promise.withResolvers<AbortSignal>();
  const never = Promise.withResolvers<Response>();
  let cloudCalls = 0;
  const service = new FallbackService(createProviders({ ...env, AI_LOCAL_CONNECT_TIMEOUT_MS: "500" }, fakeFetch((url, init) => {
    if (url.hostname === "ollama.example.com") {
      assert.ok(init.signal);
      local.resolve(init.signal);
      return never.promise;
    }
    cloudCalls++;
    return cloudAnswer("Groq");
  })).defaults);
  const pending = collect(service.generate(input, new AbortController().signal));
  const upstream = await local.promise;
  t.mock.timers.tick(499);
  assert.equal(upstream.aborted, false);
  assert.equal(cloudCalls, 0);
  t.mock.timers.tick(1);
  assert.equal(upstream.aborted, true);
  assert.equal(await pending, "Groq");
  const released = Promise.withResolvers<void>();
  never.resolve(new Response(new ReadableStream({ cancel: () => released.resolve() }), { headers: ndjson }));
  await released.promise;
  assert.equal(cloudCalls, 1);
});

test("quick Ollama headers allow a separate first-visible-text budget and stalls cancel the body", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const reading = Promise.withResolvers<void>();
  const released = Promise.withResolvers<void>();
  let pulls = 0;
  const fetcher = fakeFetch((url) => {
    if (url.hostname !== "ollama.example.com") return cloudAnswer("Groq");
    return new Response(new ReadableStream<Uint8Array>({
      pull(controller) {
        if (++pulls === 1) controller.enqueue(encoder.encode(ollamaLine(" \n", false)));
        else reading.resolve();
      },
      cancel: () => released.resolve(),
    }, { highWaterMark: 0 }), { headers: ndjson });
  });
  const { defaults: providers } = createProviders(env, fetcher);
  const pending = collect(new FallbackService(providers).generate(input, new AbortController().signal));
  await reading.promise;
  t.mock.timers.tick(providers[0].firstTextMs - 1);
  assert.equal(pulls, 2);
  t.mock.timers.tick(1);
  assert.equal(await pending, "Groq");
  await released.promise;
});

test("Groq 429 honors Retry-After seconds and HTTP-date without reading the error body", async (t) => {
  let now = Date.UTC(2026, 0, 1);
  t.mock.method(Date, "now", () => now);
  for (const retryAfter of ["2", new Date(now + 2_000).toUTCString()]) {
    now = Date.UTC(2026, 0, 1);
    let groq = 0;
    const discarded = Promise.withResolvers<void>();
    const service = new FallbackService(createProviders({ ...env, AI_PROVIDER_ORDER: "groq,cloudflare" }, fakeFetch((url) => {
      if (url.hostname !== "api.groq.com") return cloudAnswer("Cloudflare");
      if (++groq > 1) return cloudAnswer("Groq");
      return new Response(new ReadableStream({ cancel: () => discarded.resolve() }), {
        status: 429, headers: { "Retry-After": retryAfter },
      });
    })).defaults);
    const signal = new AbortController().signal;
    assert.equal(await collect(service.generate(input, signal)), "Cloudflare");
    await discarded.promise;
    now += 1_999;
    assert.equal(await collect(service.generate(input, signal)), "Cloudflare");
    assert.equal(groq, 1);
    now++;
    assert.equal(await collect(service.generate(input, signal)), "Groq");
  }
});

test("HTTP quota and Workers AI quota envelopes cool down the affected provider", async () => {
  for (const unavailable of [
    new Response(null, { status: 402 }),
    Response.json({ success: false, errors: [{ code: 3036, message: "neuron allocation used" }] }),
    new Response('event: error\ndata: {"error":{"code":"3036"}}\n\n', { headers: sse }),
  ]) {
    let cloudflare = 0;
    const service = new FallbackService(createProviders({ ...env, AI_PROVIDER_ORDER: "cloudflare,groq" }, fakeFetch((url) => {
      if (url.hostname !== "api.cloudflare.com") return cloudAnswer("Groq");
      cloudflare++;
      return unavailable;
    })).defaults);
    const signal = new AbortController().signal;
    assert.equal(await collect(service.generate(input, signal)), "Groq");
    assert.equal(await collect(service.generate(input, signal)), "Groq");
    assert.equal(cloudflare, 1);
  }
});

test("malformed or empty NDJSON/SSE before visible text can fall through to the next provider", async () => {
  const calls: string[] = [];
  const service = new FallbackService(createProviders(env, fakeFetch((url) => {
    calls.push(url.hostname);
    if (url.hostname === "ollama.example.com") return new Response("broken\n", { headers: ndjson });
    if (url.hostname === "api.groq.com") return cloudAnswer(" \n");
    return cloudAnswer("Cloudflare");
  })).defaults);
  assert.equal(await collect(service.generate(input, new AbortController().signal)), "Cloudflare");
  assert.deepEqual(calls, ["ollama.example.com", "api.groq.com", "api.cloudflare.com"]);

  const malformed = new FallbackService(createProviders({ ...env, AI_PROVIDER_ORDER: "groq,cloudflare" }, fakeFetch((url) =>
    url.hostname === "api.groq.com" ? new Response("data: {broken\n\n", { headers: sse }) : cloudAnswer("Cloudflare"))).defaults);
  assert.equal(await collect(malformed.generate(input, new AbortController().signal)), "Cloudflare");
});

test("tries the selected alternative first and only reports the provider that emits visible text", async () => {
  const calls: string[] = [];
  const reported: string[] = [];
  const { defaults, selectable } = createProviders(env, fakeFetch((url, init) => {
    calls.push(JSON.parse(String(init.body)).model);
    if (url.hostname === "api.groq.com") return cloudAnswer(" \n");
    if (url.hostname === "ollama.example.com") return new Response("invalid\n", { headers: ndjson });
    return cloudAnswer("Fallback");
  }));
  const preferred = selectable.get("groq/openai/gpt-oss-120b")?.provider;
  assert.ok(preferred);
  const answer = new FallbackService(defaults).generate(input, new AbortController().signal, {
    preferred, onModel: (provider) => reported.push(describeProvider(provider).id),
  });
  assert.deepEqual(await answer.next(), { value: "Fallback", done: false });
  assert.deepEqual(reported, ["cloudflare/@cf/openai/gpt-oss-20b"]);
  assert.equal(await collect(answer), "");
  assert.deepEqual(calls, ["openai/gpt-oss-120b", "qwen3.5:9b", "@cf/openai/gpt-oss-20b"]);
  assert.deepEqual(reported, ["cloudflare/@cf/openai/gpt-oss-20b"]);
});

test("partial answers fail without a second provider when completion markers are missing or a late event is malformed", async () => {
  for (const [id, response] of [
    ["ollama", new Response(ollamaLine("partial", false), { headers: ndjson })],
    ["ollama", new Response(ollamaLine("partial", false) + "not-json\n", { headers: ndjson })],
    ["groq", new Response(sseChoice("partial"), { headers: sse })],
    ["groq", new Response(sseChoice("partial") + "data: [DONE]\n", { headers: sse })],
    ["groq", new Response(sseChoice("partial") + "data: {broken\n\n", { headers: sse })],
  ] as const) {
    const calls: string[] = [];
    const { defaults, selectable } = createProviders({ ...env, OLLAMA_SELECTABLE_MODELS: "test:alt" }, fakeFetch((url) => {
      calls.push(url.hostname);
      return url.hostname === "api.cloudflare.com" ? cloudAnswer("must not mix answers") : response;
    }));
    const selectedId = id === "ollama" ? "ollama/test:alt" : "groq/openai/gpt-oss-120b";
    const preferred = selectable.get(selectedId)?.provider;
    assert.ok(preferred);
    const reported: string[] = [];
    const answer = new FallbackService(defaults).generate(input, new AbortController().signal, {
      preferred, onModel: (provider) => reported.push(describeProvider(provider).id),
    });
    assert.deepEqual(await answer.next(), { value: "partial", done: false });
    await assert.rejects(answer.next(), /stream interrupted/);
    assert.deepEqual(reported, [selectedId]);
    assert.deepEqual(calls, [id === "ollama" ? "ollama.example.com" : "api.groq.com"]);
  }
});

test("outer cancellation and consumer return release an upstream stream without failing over", async () => {
  for (const stop of ["abort", "return"]) {
    const controller = new AbortController();
    const reading = Promise.withResolvers<void>();
    const discarded = Promise.withResolvers<void>();
    const calls: string[] = [];
    let upstream: AbortSignal | undefined;
    let pulls = 0;
    const service = new FallbackService(createProviders({ ...env, AI_PROVIDER_ORDER: "groq,cloudflare" }, fakeFetch((url, init) => {
      calls.push(url.hostname);
      upstream = init.signal ?? undefined;
      return new Response(new ReadableStream<Uint8Array>({
        pull(response) {
          if (++pulls === 1) response.enqueue(encoder.encode(sseChoice("partial")));
          else reading.resolve();
        },
        cancel: () => discarded.resolve(),
      }, { highWaterMark: 0 }), { headers: sse });
    })).defaults);
    const answer = service.generate(input, controller.signal);
    assert.deepEqual(await answer.next(), { value: "partial", done: false });
    if (stop === "abort") {
      const pending = answer.next();
      await reading.promise;
      const reason = new Error("global deadline reached");
      controller.abort(reason);
      await assert.rejects(pending, (error: unknown) => error === reason);
    } else {
      await answer.return(undefined);
    }
    await discarded.promise;
    assert.equal(upstream?.aborted, true);
    assert.deepEqual(calls, ["api.groq.com"]);
  }
});
