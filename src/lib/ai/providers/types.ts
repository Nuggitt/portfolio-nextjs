export type ProviderId = "ollama" | "groq" | "cloudflare";

export interface ProviderInput {
  messages: readonly { role: "system" | "user" | "assistant"; content: string }[];
  maxOutputTokens: number;
}

export interface Provider {
  id: ProviderId;
  model: string;
  firstTextMs: number;
  generate(input: ProviderInput, signal: AbortSignal): AsyncIterable<string>;
}
