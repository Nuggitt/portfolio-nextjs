import { readLines } from "../chat-contract.ts";
import { asObject, checkServiceError, parseEvent, postStream, ProviderError } from "./http.ts";
import type { Provider } from "./types.ts";

export type GroqModel = "openai/gpt-oss-20b" | "openai/gpt-oss-120b";
export type CloudflareModel = "@cf/openai/gpt-oss-20b" | "@cf/qwen/qwen3.8-27b";

const MAX_SSE_EVENT = 65_536;

interface CloudOptions {
  id: "groq" | "cloudflare";
  endpoint: string;
  apiKey: string;
  model: GroqModel | CloudflareModel;
}

export function createCloudProvider({ id, endpoint, apiKey, model }: CloudOptions, fetcher: typeof fetch): Provider {
  return {
    id,
    model,
    firstTextMs: id === "groq" ? 5_000 : 6_500,
    async *generate({ messages, maxOutputTokens }, signal) {
      const body = await postStream(fetcher, {
        url: endpoint,
        headers: { Authorization: `Bearer ${apiKey}` },
        contentType: "text/event-stream",
        body: JSON.stringify({
          model,
          messages,
          stream: true,
          ...(id === "groq"
            ? { max_completion_tokens: maxOutputTokens, reasoning_effort: "low", include_reasoning: false }
            : model === "@cf/qwen/qwen3.8-27b"
              ? { max_completion_tokens: maxOutputTokens, reasoning_effort: "low" }
              : { max_tokens: maxOutputTokens }),
        }),
      }, signal);

      let data: string | undefined;
      let errorEvent = false;
      for await (const line of readLines(body, MAX_SSE_EVENT, signal)) {
        if (line) {
          if (line === "data" || line.startsWith("data:")) {
            const value = line.slice(line[5] === " " ? 6 : 5);
            data = data === undefined ? value : `${data}\n${value}`;
            if (data.length > MAX_SSE_EVENT) throw new ProviderError("Provider SSE event too large");
          } else if (line.startsWith("event:")) {
            errorEvent = line.slice(6).trim() === "error";
          }
          continue;
        }

        if (data !== undefined) {
          if (!errorEvent && data.trim() === "[DONE]") return;
          const event = parseEvent(data);
          checkServiceError(event);
          if (errorEvent || !Array.isArray(event.choices)) throw new ProviderError("Unexpected provider SSE event");
          if (event.choices.length) {
            const choice = asObject(event.choices[0]);
            const delta = asObject(choice?.delta);
            const finish = choice?.finish_reason;
            if (!delta || (finish != null && finish !== "stop" && finish !== "length")
              || delta.function_call != null || (Array.isArray(delta.tool_calls) && delta.tool_calls.length)) {
              throw new ProviderError("Unexpected provider completion choice");
            }
            const content = delta.content;
            if (content != null && typeof content !== "string") throw new ProviderError("Malformed provider text");
            if (typeof content === "string" && content) yield content;
          }
        }
        data = undefined;
        errorEvent = false;
      }
      throw new ProviderError("Provider SSE stream ended without [DONE]");
    },
  };
}
