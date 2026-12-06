import type { ChatReference } from "../chat-contract.ts";

export type Language = "da" | "en";
export type Topic = "work" | "education" | "projects" | "skills" | "certificates" | "languages";
export type Evidence = { text: string; sourceIds: string[] };
export type KnowledgeEntry = {
  id: string;
  topic: Topic;
  title: string;
  canonical?: Evidence;
  cv?: Partial<Record<Language, Evidence>>;
};
export type KnowledgeBase = { sources: ChatReference[]; entries: KnowledgeEntry[] };
