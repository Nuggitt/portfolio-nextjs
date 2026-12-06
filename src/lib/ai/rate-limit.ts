import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";

const MINUTE = 60;
const WINDOW = 10 * MINUTE;
const DAY = 24 * 60 * MINUTE;
export const LEASE_SECONDS = 40;
const LIMIT = { visitor: 6, minute: 6, daily: 48, concurrent: 3 } as const;

// One atomic operation across instances. Disallowed requests don't increment the quotas.
export const ACQUIRE_LEASE = `
local now = tonumber(ARGV[1])
for i = 1, 3 do
  if tonumber(redis.call('GET', KEYS[i]) or '0') >= tonumber(ARGV[i + 1]) then
    return tonumber(ARGV[i + 4])
  end
end
local lease_ttl = tonumber(ARGV[8])
local lease_id = ARGV[9]
if redis.call('EXISTS', KEYS[4]) == 1 then
  return math.max(1, redis.call('TTL', KEYS[4]))
end
redis.call('ZREMRANGEBYSCORE', KEYS[5], '-inf', now)
if redis.call('ZCARD', KEYS[5]) >= tonumber(ARGV[10]) then return 5 end
for i = 1, 3 do
  if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], tonumber(ARGV[i + 4])) end
end
redis.call('SET', KEYS[4], lease_id, 'EX', lease_ttl)
redis.call('ZADD', KEYS[5], now + lease_ttl, lease_id)
redis.call('EXPIRE', KEYS[5], lease_ttl)
return 0
`;

const RELEASE_LEASE = `
if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('DEL', KEYS[1]) end
redis.call('ZREM', KEYS[2], ARGV[1])
return 1
`;

type Lease = { allowed: true; release: () => Promise<void> } | { allowed: false; retryAfter: number };

export function createRateLimiter(env: Readonly<Record<string, string | undefined>>, fetcher: typeof fetch = fetch) {
  const { UPSTASH_REDIS_REST_URL: raw, UPSTASH_REDIS_REST_TOKEN: token, AI_RATE_LIMIT_SECRET: secret } = env;
  const namespace = env.AI_LIMIT_NAMESPACE || "portfolio-ai";
  if (!raw || !token?.trim() || !secret || secret.length < 32 || !/^[a-z0-9-]{1,48}$/.test(namespace)) return null;
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".upstash.io") || url.href !== `${url.origin}/`) return null;

  async function command(body: (string | number)[], signal?: AbortSignal): Promise<number> {
    const timeout = AbortSignal.timeout(2500);
    const response = await fetcher(url, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error("Quota guard unavailable");
    }
    const reply = await response.json() as { result?: unknown; error?: unknown };
    if (reply.error || typeof reply.result !== "number" || !Number.isSafeInteger(reply.result) || reply.result < 0) {
      throw new Error("Quota guard unavailable");
    }
    return reply.result;
  }

  return async (headers: Headers, signal?: AbortSignal, now = Math.floor(Date.now() / 1000)): Promise<Lease> => {
    // Vercel sets this header at ingress. Never use an arbitrary client header on other hosts.
    let visitor = env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for")?.trim() ?? "" : "127.0.0.1";
    if (!isIP(visitor)) throw new Error("Missing trusted client address");
    if (isIP(visitor) === 6) {
      const canonical = new URL(`http://[${visitor}]/`).hostname.slice(1, -1);
      const [leading, trailing] = canonical.split("::");
      const prefix = leading ? leading.split(":") : [];
      const suffix = trailing ? trailing.split(":") : [];
      visitor = (canonical.includes("::") ? [...prefix, ...Array<string>(8 - prefix.length - suffix.length).fill("0"), ...suffix] : prefix).slice(0, 4).join(":");
    }
    const client = createHmac("sha256", secret).update(visitor).digest("hex");
    const base = `ask-philip:{${namespace}}`;
    const lock = `${base}:visitor-active:${client}`;
    const active = `${base}:active`;
    const leaseId = randomUUID();
    const retryAfter = await command(["EVAL", ACQUIRE_LEASE, 5,
      `${base}:visitor:${Math.floor(now / WINDOW)}:${client}`, `${base}:minute:${Math.floor(now / MINUTE)}`,
      `${base}:day:${Math.floor(now / DAY)}`, lock, active, now,
      LIMIT.visitor, LIMIT.minute, LIMIT.daily, WINDOW - now % WINDOW, MINUTE - now % MINUTE, DAY - now % DAY,
      LEASE_SECONDS, leaseId, LIMIT.concurrent], signal);
    if (retryAfter) return { allowed: false, retryAfter };
    return {
      allowed: true,
      release: async () => {
        try { await command(["EVAL", RELEASE_LEASE, 2, lock, active, leaseId]); }
        catch { /* The lease expires independently even if the request disconnects or Redis is unavailable. */ }
      },
    };
  };
}
