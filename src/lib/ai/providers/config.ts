import type { ChatModelOption } from "../chat-contract.ts";
import { ollamaModel, ollamaModels } from "../ollama-models.ts";
import { OLLAMA_SIGNING_SECRET_PATTERN } from "../ollama-signature.ts";
import { createOllama } from "./ollama.ts";
import { createCloudProvider } from "./openai.ts";
import type { Provider, ProviderId } from "./types.ts";

const DEFAULT_ORDER = "ollama,groq,cloudflare";
type Environment = Readonly<Record<string, string | undefined>>;
const DEFAULT_CONNECT_MS = 1_500;
const GROQ_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b"] as const;
const WORKERS_MODELS = ["@cf/openai/gpt-oss-20b", "@cf/qwen/qwen3.8-27b"] as const;

function credential(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text && /^[\x21-\x7e]+$/.test(text) ? text : undefined;
}

function ollamaEndpoint(value: string | undefined): string | undefined {
  // The trusted configuration must name an HTTPS tunnel origin, not a local address,
  // credentials, a path/query, or a separately configurable API endpoint.
  const origin = value?.trim();
  if (!origin || !/^https:\/\/[a-z\d.-]+(?::443)?\/?$/i.test(origin)) return;
  try {
    const url = new URL(origin);
    const hostname = url.hostname;
    if (!/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/.test(hostname)
      || hostname.endsWith(".localhost") || hostname.endsWith(".local")) return;
    return `${url.origin}/api/chat`;
  } catch {
    return undefined;
  }
}

function headersTimeout(value: string | undefined): number {
  const text = value?.trim();
  const ms = text && /^\d+$/.test(text) ? Number(text) : 0;
  return ms >= 250 && ms <= 5_000 ? ms : DEFAULT_CONNECT_MS;
}

function configuredModels(id: ProviderId, env: Environment, fetcher: typeof fetch): Provider[] | undefined {
  switch (id) {
    case "ollama": {
      if (env.OLLAMA_ENABLED !== "true") return;
      const endpoint = ollamaEndpoint(env.OLLAMA_BASE_URL);
      const model = ollamaModel(env.OLLAMA_MODEL?.trim() || "qwen3.5:9b");
      if (!endpoint || !model) return;
      const responseHeadersMs = headersTimeout(env.AI_LOCAL_CONNECT_TIMEOUT_MS);
      const models = ollamaModels(model, env.OLLAMA_SELECTABLE_MODELS);
      const secret = env.OLLAMA_GATEWAY_SECRET?.trim();
      if (secret) {
        if (!OLLAMA_SIGNING_SECRET_PATTERN.test(secret)) return;
        return Array.from(models, (model) =>
          createOllama({ endpoint, model, responseHeadersMs, auth: { type: "signed", secret } }, fetcher));
      }
      const clientId = credential(env.CF_ACCESS_CLIENT_ID);
      const clientSecret = credential(env.CF_ACCESS_CLIENT_SECRET);
      if (!clientId || !clientSecret) return;
      return Array.from(models, (model) =>
        createOllama({ endpoint, model, responseHeadersMs, auth: { type: "access", clientId, clientSecret } }, fetcher));
    }
    case "groq": {
      const apiKey = credential(env.GROQ_API_KEY);
      const [first, second] = GROQ_MODELS;
      const model = env.GROQ_MODEL?.trim() || first;
      if (!apiKey || (model !== first && model !== second)) return;
      return [model, model === first ? second : first].map((model) =>
        createCloudProvider({ id, endpoint: "https://api.groq.com/openai/v1/chat/completions", apiKey, model }, fetcher));
    }
    case "cloudflare": {
      const apiKey = credential(env.CLOUDFLARE_API_TOKEN);
      const account = env.CLOUDFLARE_ACCOUNT_ID?.trim();
      const [first, second] = WORKERS_MODELS;
      const model = env.CLOUDFLARE_MODEL?.trim() || first;
      if (!apiKey || !account || !/^[a-f\d]{32}$/i.test(account) || (model !== first && model !== second)) return;
      const endpoint = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`;
      return [model, model === first ? second : first].map((model) =>
        createCloudProvider({ id, endpoint, apiKey, model }, fetcher));
    }
  }
}

export function describeProvider({ id, model }: Provider): ChatModelOption {
  const name = id === "ollama" ? "Ollama" : id === "groq" ? "Groq" : "Workers AI";
  const displayModel = id === "ollama" ? model
    : model === GROQ_MODELS[1] ? "GPT-OSS 120B"
      : model === WORKERS_MODELS[1] ? "Qwen 3.8 27B" : "GPT-OSS 20B";
  return { id: `${id}/${model}`, label: `${name} · ${displayModel}` };
}

export function createProviders(env: Environment = process.env, fetcher: typeof fetch = fetch) {
  const defaults: Provider[] = [];
  const selectable = new Map<string, { option: ChatModelOption; provider: Provider }>();
  const seen = new Set<ProviderId>();
  for (const value of (env.AI_PROVIDER_ORDER ?? DEFAULT_ORDER).split(",")) {
    const id = value.trim().toLowerCase();
    if ((id !== "ollama" && id !== "groq" && id !== "cloudflare") || seen.has(id)) continue;
    seen.add(id);
    const models = configuredModels(id, env, fetcher);
    if (!models?.length) continue;
    defaults.push(models[0]);
    for (const provider of models) {
      const option = describeProvider(provider);
      selectable.set(option.id, { option, provider });
    }
  }
  return { defaults, selectable };
}
