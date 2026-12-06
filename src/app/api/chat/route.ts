import "server-only";
import { after } from "next/server";
import { answerAgeQuestion } from "@/lib/ai/age-answer";
import { answerEvents, buildMessages } from "@/lib/ai/chat-answer";
import { readChatInput } from "@/lib/ai/chat-input";
import type { ChatEvent, ChatModelOption } from "@/lib/ai/chat-contract";
import knowledge from "@/lib/ai/knowledge/knowledge-base.generated.json";
import { createRetriever } from "@/lib/ai/knowledge/retrieval";
import type { KnowledgeBase } from "@/lib/ai/knowledge/types";
import { answerModelQuestion, modelQuestionLanguage } from "@/lib/ai/model-answer";
import { createProviders, describeProvider } from "@/lib/ai/providers/config";
import { FallbackService } from "@/lib/ai/providers/fallback";
import { createRateLimiter } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 35;

const noStore = { "cache-control": "no-store" };
const streamHeaders = { "cache-control": "no-store, no-transform", "content-type": "application/x-ndjson; charset=utf-8", "x-content-type-options": "nosniff" };
const encoder = new TextEncoder();
const { defaults, selectable } = createProviders();
const providers = new FallbackService(defaults);
const acquireLease = createRateLimiter(process.env);
const retrieve = createRetriever(knowledge as KnowledgeBase);

function failure(code: "invalid" | "limited" | "unavailable", status: number, retryAfter?: number) {
  return Response.json({ code }, { status, headers: retryAfter ? { ...noStore, "retry-after": String(retryAfter) } : noStore });
}

function localAnswer(text: string) {
  const events: ChatEvent[] = [{ type: "delta", text }, { type: "done", sources: [] }];
  return new Response(events.map((event) => JSON.stringify(event) + "\n").join(""), { headers: streamHeaders });
}

export function GET() {
  const models = process.env.AI_ENABLED === "true" && acquireLease
    ? Array.from(selectable.values(), ({ option }) => option)
    : [];
  return Response.json({ models }, { headers: noStore });
}

export async function POST(request: Request) {
  if (process.env.AI_ENABLED !== "true") return failure("unavailable", 503);
  let input;
  try { input = await readChatInput(request); }
  catch { return failure("invalid", 400); }
  const preferred = input.model === undefined ? undefined : selectable.get(input.model);
  if (input.model !== undefined && !preferred) return failure("invalid", 400);

  const identityLanguage = modelQuestionLanguage(input.message);
  if (identityLanguage) {
    const previous = input.lastModel === undefined ? undefined : selectable.get(input.lastModel)?.option;
    const automatic = defaults[0] ? describeProvider(defaults[0]) : undefined;
    return localAnswer(answerModelQuestion(identityLanguage, previous, preferred?.option, automatic));
  }

  const ageAnswer = answerAgeQuestion(input.message, process.env.AI_PHILIP_BIRTH_DATE);
  if (ageAnswer !== undefined) return localAnswer(ageAnswer);
  if (!acquireLease || defaults.length === 0) return failure("unavailable", 503);

  const context = retrieve(input.message, input.history);
  if (!context.scope) {
    const text = context.language === "da"
      ? "Jeg kan hjælpe med Philips erfaring, uddannelse, kompetencer og projekter. Hvad vil du gerne vide? Du kan fx skrive »Hvad har han lavet?« eller bare ».NET?«."
      : "I can help with Philip’s experience, education, skills and projects. What would you like to know? Try “What has he built?” or just “.NET?”";
    return localAnswer(text);
  }

  let lease;
  try { lease = await acquireLease(request.headers, request.signal); }
  catch { return failure("unavailable", 503); }
  if (!lease.allowed) return failure("limited", 429, lease.retryAfter);
  after(lease.release);

  const stop = new AbortController();
  const client = AbortSignal.any([request.signal, stop.signal]);
  const signal = AbortSignal.any([client, AbortSignal.timeout(25_000)]);
  const messages = buildMessages(input.message, input.history, context);
  const configuredMax = Number(process.env.AI_MAX_OUTPUT_TOKENS);
  const maxOutputTokens = Number.isInteger(configuredMax) && configuredMax >= 150 && configuredMax <= 600 ? configuredMax : 600;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        let answeringModel: ChatModelOption | undefined;
        const chunks = providers.generate({ messages, maxOutputTokens }, signal, {
          preferred: preferred?.provider,
          onModel(provider) { answeringModel = describeProvider(provider); },
        });
        for await (const event of answerEvents(chunks, context.sources)) {
          if (client.aborted) break;
          if (event.type === "delta" && answeringModel) {
            event.model = answeringModel;
            answeringModel = undefined;
          }
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
      } finally {
        if (!stop.signal.aborted) controller.close();
      }
    },
    cancel() { stop.abort(); },
  });
  return new Response(body, { headers: streamHeaders });
}
