import { readLines } from "../chat-contract.ts";

const RATE_LIMIT_MS = 60_000;
const QUOTA_COOLDOWN_MS = 300_000;
const MAX_ERROR_CHARS = 8_192;

export class ProviderError extends Error {
  readonly retryAt: number;

  constructor(message: string, retryAt = 0) {
    super(message);
    this.retryAt = retryAt;
  }
}

// A fetcher or async iterator may stall even after its transport is aborted.
export function untilAbort<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  const abort = () => reject(signal.reason);
  if (signal.aborted) abort();
  else signal.addEventListener("abort", abort, { once: true });
  void pending.then(
    (value) => {
      signal.removeEventListener("abort", abort);
      resolve(value);
    },
    (error: unknown) => {
      signal.removeEventListener("abort", abort);
      reject(error);
    },
  );
  return promise;
}

export function asObject(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
}

export function parseEvent(raw: string): Record<string, unknown> {
  try {
    const event = asObject(JSON.parse(raw));
    if (event) return event;
  } catch {
    // Do not surface vendor payloads or excerpts from malformed model output.
  }
  throw new ProviderError("Malformed provider event");
}

export function checkServiceError(event: Record<string, unknown>): void {
  const errors = Array.isArray(event.errors) ? event.errors : [];
  if (event.error == null && event.success !== false && errors.length === 0) return;

  let cooldown = 0;
  for (const error of [event.error, ...errors]) {
    const code = asObject(error)?.code;
    switch (code) {
      case 3036: // Workers AI daily allocation used.
      case "3036":
      case 5035: // Workers AI paid plan required.
      case "5035":
      case "insufficient_quota":
      case "billing_hard_limit_reached":
        cooldown = QUOTA_COOLDOWN_MS;
        break;
      case 3040: // Workers AI temporarily out of capacity.
      case "3040":
      case "rate_limit_exceeded":
        cooldown = Math.max(cooldown, RATE_LIMIT_MS);
        break;
    }
  }
  throw new ProviderError("Provider returned an error", cooldown ? Date.now() + cooldown : 0);
}

function retryAt(value: string | null, cooldown: number): number {
  const now = Date.now();
  if (!value) return now + cooldown;
  const deadline = /^\d+$/.test(value) ? now + Number(value) * 1_000 : Date.parse(value);
  return Number.isSafeInteger(deadline) ? Math.min(now + 86_400_000, Math.max(now, deadline)) : now + cooldown;
}

interface StreamRequest {
  url: string;
  headers: Record<string, string>;
  contentType: "application/x-ndjson" | "text/event-stream";
  body: string;
  responseHeadersMs?: number;
}

export async function postStream(
  fetcher: typeof fetch,
  request: StreamRequest,
  attemptSignal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const deadline = request.responseHeadersMs === undefined ? undefined : new AbortController();
  const signal = deadline ? AbortSignal.any([attemptSignal, deadline.signal]) : attemptSignal;
  signal.throwIfAborted();
  const timer = deadline && setTimeout(() => {
    deadline.abort(new ProviderError("Provider response headers timed out"));
  }, request.responseHeadersMs);

  let response: Response;
  try {
    response = await untilAbort(fetcher(request.url, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: request.contentType, ...request.headers },
      body: request.body,
      signal,
    }).then((response) => {
      if (signal.aborted) {
        void response.body?.cancel().catch(() => {});
        signal.throwIfAborted();
      }
      return response;
    }), signal);
  } finally {
    clearTimeout(timer);
  }

  const mime = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  const body = response.body;
  if (response.redirected || !response.ok) {
    const status = response.status;
    const cooldown = status === 429 ? RATE_LIMIT_MS : status === 402 ? QUOTA_COOLDOWN_MS : 0;
    // Never wait on an error body before falling back from an explicit rate or quota response.
    void body?.cancel().catch(() => {});
    throw new ProviderError("Provider HTTP request failed", cooldown ? retryAt(response.headers.get("retry-after"), cooldown) : 0);
  }
  if (body && mime === request.contentType) return body;
  if (body && mime === "application/json") {
    // Workers AI can return a JSON error envelope instead of an SSE stream.
    let raw = "";
    for await (const line of readLines(body, MAX_ERROR_CHARS, signal)) {
      if (raw.length + line.length >= MAX_ERROR_CHARS) throw new ProviderError("Provider error response too large");
      raw += `${line}\n`;
    }
    checkServiceError(parseEvent(raw));
  } else {
    void body?.cancel().catch(() => {});
  }
  throw new ProviderError("Expected a provider event stream");
}
