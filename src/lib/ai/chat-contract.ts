export const CHAT_LIMITS = { message: 2500, history: 10, assistant: 5000 } as const;

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatReference = { id: string; label: string; href: string };
export type ChatModelOption = { id: string; label: string };
export type ChatEvent =
  | { type: "delta"; text: string; model?: ChatModelOption }
  | { type: "done"; sources: ChatReference[]; related?: true }
  | { type: "error"; code: "unavailable" | "interrupted" };

export const PORTFOLIO_LINKS = {
  cvEn: "/files/Philip-CV-2026-English.pdf",
  cvDa: "/files/Philip-CV-2026-Dansk.pdf",
  projects: "/projects",
  contact: "/contact",
} as const;

// Both the API and upstream providers can split a line or UTF-8 character across chunks.
export async function* readLines(stream: ReadableStream<Uint8Array>, maxLine = 65536, signal?: AbortSignal) {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let pending = "";
  let ended = false;
  const abort = () => { void reader.cancel(signal?.reason).catch(() => {}); };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    for (;;) {
      signal?.throwIfAborted();
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      ended = done;
      pending += decoder.decode(value, { stream: !done });
      let start = 0;
      for (let end = pending.indexOf("\n"); end !== -1; end = pending.indexOf("\n", start)) {
        if (end - start > maxLine) throw new Error("Stream line too long");
        yield pending.slice(start, end).replace(/\r$/, "");
        start = end + 1;
      }
      pending = pending.slice(start);
      if (pending.length > maxLine) throw new Error("Stream line too long");
      if (done) {
        if (pending) yield pending.replace(/\r$/, "");
        return;
      }
    }
  } finally {
    signal?.removeEventListener("abort", abort);
    try {
      if (!ended) await reader.cancel();
    } catch {
      // The transport may already have failed or been aborted.
    } finally {
      reader.releaseLock();
    }
  }
}
