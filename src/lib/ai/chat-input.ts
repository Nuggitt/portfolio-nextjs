import { CHAT_LIMITS } from "./chat-contract.ts";
import type { ChatMessage } from "./chat-contract.ts";

const MAX_BODY_BYTES = 48_000;
const MAX_HISTORY_CONTEXT = 2600;

export class ChatInputError extends Error {}

export async function readChatInput(request: Request) {
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) throw new ChatInputError();
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const origin = request.headers.get("origin");
  if (type !== "application/json" || !request.body) throw new ChatInputError();
  if (origin) {
    // Next can normalize request.url to its listening hostname rather than the public Host.
    const url = new URL(request.url);
    const host = request.headers.get("host") ?? url.host;
    if (origin !== `${url.protocol}//${host.toLowerCase()}`) throw new ChatInputError();
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let body: unknown;
  let size = 0;
  let json = "";
  let ended = false;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(2500)]);
  const abort = () => { void reader.cancel(signal.reason).catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  try {
    for (;;) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) {
        ended = true;
        body = JSON.parse(json + decoder.decode());
        break;
      }
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) throw new ChatInputError();
      json += decoder.decode(value, { stream: true });
    }
  } catch {
    throw new ChatInputError();
  } finally {
    signal.removeEventListener("abort", abort);
    if (!ended) void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return validateChatInput(body);
}

function redactContact(text: string) {
  return text.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ")
    .replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, "[redacted]")
    .replace(/(?<![\p{L}\d])(?:\+\d{1,3}[ .-]?)?(?:\d{2}[ .-]?){3}\d{2}(?![\p{L}\d])/gu, "[redacted]");
}

function validModelId(value: unknown): value is string | undefined {
  return value === undefined || (typeof value === "string" && value.length > 0 && value.length <= 128);
}

type ChatInput = { message: string; history: ChatMessage[]; model?: string; lastModel?: string };

export function validateChatInput(input: unknown): ChatInput {
  if (!input || typeof input !== "object" || Array.isArray(input) || !Reflect.has(input, "message")) throw new ChatInputError();
  const { message, history = [], model, lastModel } = input as { message: unknown; history?: unknown; model?: unknown; lastModel?: unknown };
  if (typeof message !== "string" || !message.trim() || message.length > CHAT_LIMITS.message) throw new ChatInputError();
  if (!validModelId(model) || !validModelId(lastModel)) throw new ChatInputError();
  if (!Array.isArray(history) || history.length > CHAT_LIMITS.history || history.length % 2 !== 0) throw new ChatInputError();
  const turns = history.map((turn, index) => {
    const role = index % 2 === 0 ? "user" : "assistant";
    if (!turn || typeof turn !== "object" || turn.role !== role || typeof turn.content !== "string"
      || !turn.content.trim() || turn.content.length > CHAT_LIMITS[role === "user" ? "message" : "assistant"]) throw new ChatInputError();
    return { role, content: redactContact(turn.content.trim()) };
  });
  const question = redactContact(message.trim()).trim();
  if (!question) throw new ChatInputError();

  // Keep the most recent complete pairs. Trim an unusually long last pair rather than losing all context.
  const bounded: ChatMessage[] = [];
  let remaining = MAX_HISTORY_CONTEXT;
  for (let i = turns.length - 2; i >= 0; i -= 2) {
    const user = turns[i];
    const assistant = turns[i + 1];
    if (i !== turns.length - 2 && user.content.length + assistant.content.length > remaining) break;
    const userText = user.content.slice(0, Math.min(1400, remaining));
    const assistantText = assistant.content.slice(0, remaining - userText.length);
    bounded.unshift({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    remaining -= userText.length + assistantText.length;
  }
  const result: ChatInput = { message: question, history: bounded };
  if (model !== undefined) result.model = model;
  if (lastModel !== undefined) result.lastModel = lastModel;
  return result;
}
