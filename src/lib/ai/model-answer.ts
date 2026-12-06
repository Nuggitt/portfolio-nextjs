import type { ChatModelOption } from "./chat-contract.ts";
import type { Language } from "./knowledge/types.ts";

const DANISH_MODEL = /^(?:hvilken (?:ai[- ])?(?:model|llm) (?:(?:er|bruger|kører) du|svarede(?: sidst)?)|hvad er (?:din|den valgte) (?:model|llm))[?!.]*$/i;
const ENGLISH_MODEL = /^(?:(?:what|which) (?:ai[- ])?(?:model|llm) (?:are you(?: using| running)?|do you use|answered(?: last)?)|what(?: is|'s|’s) your (?:model|llm))[?!.]*$/i;

export function modelQuestionLanguage(message: string): Language | undefined {
  const text = message.trim().replace(/\s+/gu, " ");
  if (DANISH_MODEL.test(text)) return "da";
  if (ENGLISH_MODEL.test(text)) return "en";
}

export function answerModelQuestion(
  language: Language,
  previous: ChatModelOption | undefined,
  preferred: ChatModelOption | undefined,
  automatic: ChatModelOption | undefined,
): string {
  const danish = language === "da";
  const next = preferred ?? automatic;
  if (!next) return danish ? "Der er ikke konfigureret en LLM til chatten." : "No LLM is configured for this chat.";

  const preference = preferred
    ? (danish ? `Du har valgt ${preferred.label}.` : `You selected ${preferred.label}.`)
    : (danish ? `I Auto prøver chatten normalt ${next.label} først.` : `In Auto, the chat normally tries ${next.label} first.`);
  if (!previous) return danish
    ? `${preference} Ingen model har svaret i denne samtale endnu.`
    : `${preference} No model has answered in this conversation yet.`;

  const last = danish ? `Det seneste AI-svar kom fra ${previous.label}.` : `The most recent AI answer came from ${previous.label}.`;
  return previous.id === next.id ? last : `${last} ${preference}`;
}
