"use client";

import { ArrowUpRight, Bot, Braces, BriefcaseBusiness, CodeXml, GraduationCap, LoaderCircle, Send, Sparkles, Square, Target, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  CHAT_LIMITS,
  PORTFOLIO_LINKS,
  readLines,
  type ChatEvent,
  type ChatMessage,
  type ChatModelOption,
  type ChatReference,
} from "@/lib/ai/chat-contract";
import { modelQuestionLanguage } from "@/lib/ai/model-answer";

const SUGGESTIONS = [
  { label: "Technical strengths", question: "What are Philip's strongest technical skills?", Icon: CodeXml },
  { label: "Work experience", question: "What professional experience does Philip have?", Icon: BriefcaseBusiness },
  { label: "AI projects", question: "Tell me about Philip's AI projects.", Icon: Sparkles },
  { label: ".NET experience", question: "Does Philip have experience with .NET?", Icon: Braces },
  { label: "Current studies", question: "What is Philip currently studying?", Icon: GraduationCap },
  { label: "Fit for a junior role", question: "How does Philip fit a junior software developer position?", Icon: Target },
];

const FALLBACK_LINKS = [
  { href: PORTFOLIO_LINKS.cvEn, label: "English CV" },
  { href: PORTFOLIO_LINKS.cvDa, label: "Danish CV" },
  { href: PORTFOLIO_LINKS.projects, label: "Projects" },
  { href: PORTFOLIO_LINKS.contact, label: "Contact Philip" },
];

const MESSAGES = {
  invalid: "That question could not be sent. Please check it and try again.",
  limited: "The assistant has reached a request limit. Please try again later.",
  unavailable: "The assistant is unavailable right now. You can still explore Philip’s portfolio below.",
  interrupted: "The answer was interrupted. You can retry the same question.",
  stopped: "Generation stopped.",
};

type Problem = keyof typeof MESSAGES;
type Phase = "pending" | "complete" | Problem;
type Turn = {
  id: number;
  question: string;
  answer: string;
  phase: Phase;
  sources: ChatReference[];
  model?: ChatModelOption & { fallback: boolean };
};

const MAX_PAIRS = Math.floor(CHAT_LIMITS.history / 2);
const LINK_STYLE = "inline-flex min-h-7 items-center gap-1 rounded-md text-xs font-medium text-indigo-700 hover:underline dark:text-indigo-300";
const CHAT_SURFACE = "rounded-2xl border border-zinc-200/80 bg-zinc-50/80 dark:border-white/10 dark:bg-white/[0.03]";
const CHAT_BODY_HEIGHT = "h-80 md:h-64";
const REVEAL_INTERVAL_MS = 32;
const REVEAL_WINDOW_MS = 480;

function isReference(value: unknown): value is ChatReference {
  // The endpoint validates source IDs against the portfolio. Reject unsafe URL
  // shapes here as well; links never come from the streamed answer text.
  return (
    !!value && typeof value === "object" &&
    "id" in value && typeof value.id === "string" &&
    "label" in value && typeof value.label === "string" &&
    "href" in value && typeof value.href === "string" && !/[\s\\]/u.test(value.href) &&
    (/^\/(?!\/)/u.test(value.href) || value.href.startsWith("https://"))
  );
}

function isModelOption(value: unknown): value is ChatModelOption {
  return (
    !!value && typeof value === "object" &&
    "id" in value && typeof value.id === "string" && !!value.id.trim() &&
    "label" in value && typeof value.label === "string" && !!value.label.trim()
  );
}

export default function AskPhilipAI() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [models, setModels] = useState<ChatModelOption[]>([]);
  const [preferredModel, setPreferredModel] = useState("");
  const active = useRef<AbortController | null>(null);
  const nextId = useRef(0);
  const questionInput = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);

  const latest = turns.at(-1);
  const phase = latest?.phase;
  const pending = phase === "pending";
  const problem = phase && phase !== "complete" && phase !== "pending" ? phase : null;

  useEffect(() => () => {
    const request = active.current;
    active.current = null;
    request?.abort();
  }, []);

  useEffect(() => {
    const metadata = new AbortController();
    async function loadModels() {
      try {
        const response = await fetch("/api/chat", { cache: "no-store", signal: metadata.signal });
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (!metadata.signal.aborted && data && typeof data === "object" && "models" in data &&
            Array.isArray(data.models) && data.models.every(isModelOption)) {
          setModels(data.models);
        }
      } catch {
        // Auto remains available if model metadata cannot be loaded.
      }
    }
    void loadModels();
    return () => metadata.abort();
  }, []);

  useEffect(() => {
    const panel = transcript.current;
    if (panel && followLatest.current) panel.scrollTop = panel.scrollHeight;
  }, [turns]);

  async function ask(question: string, retryId?: number) {
    const message = question.trim();
    if (!message || message.length > CHAT_LIMITS.message || active.current) return;
    const model = models.find((option) => option.id === preferredModel)?.id;

    const identity = modelQuestionLanguage(message);
    const lastModel = identity ? turns.findLast((turn) => turn.id !== retryId && turn.answer && turn.model)?.model?.id : undefined;
    const history = identity ? [] : turns
      .filter((turn) => turn.phase === "complete" && turn.id !== retryId && !modelQuestionLanguage(turn.question))
      .slice(-MAX_PAIRS)
      .flatMap<ChatMessage>((turn) => [
        { role: "user", content: turn.question },
        { role: "assistant", content: turn.answer },
      ]);
    const request = new AbortController();
    active.current = request;
    followLatest.current = true;
    const id = retryId ?? ++nextId.current;
    const turn: Turn = { id, question: message, answer: "", phase: "pending", sources: [] };
    if (retryId === undefined) setDraft("");
    setTurns((previous) => retryId === undefined
      ? [...previous.slice(-MAX_PAIRS), turn]
      : previous.map((item) => item.id === id ? turn : item));

    let answer = "";
    let visibleEnd = 0;
    let revealDeadline = 0;
    let revealTimer: number | undefined;
    let completion: Pick<Turn, "sources"> | undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function update(changes: Partial<Pick<Turn, "answer" | "phase" | "sources" | "model">>) {
      if (active.current !== request) return;
      setTurns((previous) => {
        const updated = previous.map((item) => item.id === id ? { ...item, ...changes } : item);
        return changes.phase === "complete" ? updated.slice(-MAX_PAIRS) : updated;
      });
    }

    function release() {
      window.clearTimeout(revealTimer);
      revealTimer = undefined;
      request.signal.removeEventListener("abort", release);
      if (active.current === request) active.current = null;
    }

    function reveal() {
      revealTimer = undefined;
      const framesLeft = Math.max(1, Math.ceil((revealDeadline - performance.now()) / REVEAL_INTERVAL_MS));
      const step = Math.max(8, Math.ceil((answer.length - visibleEnd) / framesLeft));
      visibleEnd = reducedMotion.matches || document.hidden ? answer.length : Math.min(answer.length, visibleEnd + step);
      // Do not display half of a Unicode surrogate pair.
      const last = answer.charCodeAt(visibleEnd - 1);
      if (visibleEnd < answer.length && last >= 0xd800 && last <= 0xdbff) visibleEnd++;
      if (visibleEnd < answer.length) {
        update({ answer: answer.slice(0, visibleEnd) });
        revealTimer = window.setTimeout(reveal, REVEAL_INTERVAL_MS);
      } else if (completion) {
        update({ answer, phase: "complete", ...completion });
        release();
      } else {
        update({ answer });
      }
    }

    // Keep consuming the transport independently of the visible text.
    request.signal.addEventListener("abort", release, { once: true });

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, model, lastModel }),
        signal: request.signal,
      });
      if (!response.ok) {
        update({ phase: response.status === 429 ? "limited" : response.status === 400 ? "invalid" : "unavailable" });
        return;
      }
      if (!response.body) {
        update({ phase: "unavailable" });
        return;
      }

      let completed: Pick<Turn, "sources"> | undefined;
      for await (const line of readLines(response.body, undefined, request.signal)) {
        if (active.current !== request) return;
        if (!line.trim()) continue;
        const event: ChatEvent = JSON.parse(line);
        if (event.type === "delta" && typeof event.text === "string") {
          if (!event.text) continue;
          if (answer.length + event.text.length > CHAT_LIMITS.assistant) break;
          if (!answer.trim() && isModelOption(event.model)) {
            update({ model: { ...event.model, fallback: model !== undefined && model !== event.model.id } });
          }
          answer += event.text;
          if (revealTimer === undefined) {
            revealDeadline = performance.now() + REVEAL_WINDOW_MS;
            if (reducedMotion.matches || document.hidden) reveal();
            else revealTimer = window.setTimeout(reveal, REVEAL_INTERVAL_MS);
          }
        } else if (event.type === "done" && answer.trim() && Array.isArray(event.sources)) {
          completed = { sources: event.sources.filter(isReference) };
          break;
        } else if (event.type === "error") {
          update({ answer, phase: answer || event.code === "interrupted" ? "interrupted" : "unavailable" });
          return;
        } else {
          break;
        }
      }
      if (!completed) {
        update({ answer, phase: "interrupted" });
        return;
      }
      if (!request.signal.aborted && visibleEnd < answer.length) {
        completion = completed;
        return;
      }
      update({ answer, phase: "complete", ...completed });
    } catch {
      update({ answer, phase: answer ? "interrupted" : "unavailable" });
    } finally {
      if (!completion) release();
    }
  }

  function cancel() {
    const request = active.current;
    active.current = null;
    request?.abort();
    return !!request;
  }

  function focusInput() {
    questionInput.current?.focus({ preventScroll: true });
  }

  function stop() {
    if (!cancel()) return;
    setTurns((previous) => previous.map((turn) => turn.phase === "pending" ? { ...turn, phase: "stopped" } : turn));
  }

  function clear() {
    cancel();
    setTurns([]);
    setDraft("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  const announcement = pending
    ? (latest?.answer ? "Receiving an answer." : "Getting an answer…")
    : phase === "complete" ? "Answer ready in the conversation."
    : phase === "stopped" ? MESSAGES.stopped : "";

  return (
    <section aria-labelledby="ask-philip-heading" className="gradient-border chat-glow w-full min-w-0">
      <div className="chat-glow-surface grid gap-2.5 p-3 sm:p-3.5 md:grid-cols-[minmax(0,1fr)_auto]">
        <header className="flex items-center gap-3 rounded-2xl bg-linear-to-br from-white/80 via-violet-100/45 to-transparent px-3 py-2.5 ring-1 ring-indigo-300/35 ring-inset dark:from-indigo-400/20 dark:via-violet-500/10 dark:ring-indigo-300/15">
          <span className="icon-tile mb-0 shrink-0">
            <Bot className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="ask-philip-heading" className="text-lg leading-tight font-semibold tracking-tight">Ask Philip AI</h2>
            <p className="text-muted mt-0.5 text-xs leading-snug">Your AI-powered portfolio guide</p>
          </div>
          <button
            type="button"
            aria-label="Clear conversation"
            disabled={!latest && !draft}
            onClick={(event) => { if (!event.detail) focusInput(); clear(); }}
            className="icon-btn shrink-0 disabled:opacity-40"
            title="Clear conversation"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </header>

        <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-zinc-100/65 px-2.5 py-1 md:gap-3 md:rounded-2xl md:px-3.5 dark:bg-white/[0.04]">
          <label htmlFor="ask-philip-model" className="text-muted shrink-0 text-xs font-medium">Preferred model</label>
          <select
            id="ask-philip-model"
            value={preferredModel}
            onChange={(event) => setPreferredModel(event.currentTarget.value)}
            disabled={pending || !models.length}
            className="min-h-8 min-w-0 rounded-lg border border-zinc-200 bg-white px-2 text-base text-zinc-900 disabled:opacity-60 sm:text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
          >
            <option value="">Auto</option>
            {models.map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}
          </select>
        </div>

        {latest ? (
          <div
            ref={transcript}
            role="region"
            aria-label="Conversation history"
            tabIndex={0}
            onScroll={(event) => {
              const panel = event.currentTarget;
              followLatest.current = panel.scrollHeight - panel.clientHeight - panel.scrollTop < 24;
            }}
            className={`${CHAT_SURFACE} ${CHAT_BODY_HEIGHT} overflow-y-auto overscroll-contain p-2.5 md:col-span-full`}
          >
            <ol className="space-y-4">
              {turns.map((turn) => (
                <li key={turn.id} className="space-y-2">
                  <div className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-indigo-100/85 px-3 py-2 text-sm leading-relaxed text-indigo-950 dark:bg-indigo-500/20 dark:text-indigo-100">
                    <p className="sr-only">You:</p>
                    <p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{turn.question}</p>
                  </div>
                  {(turn.answer || turn.phase === "pending") && (
                    <div className="mr-3 rounded-2xl rounded-bl-sm border border-zinc-200/80 bg-white px-3 py-2.5 text-sm leading-relaxed text-zinc-800 shadow-xs dark:border-white/10 dark:bg-white/5 dark:text-zinc-200">
                      <p className="sr-only">Ask Philip AI:</p>
                      {turn.model && (
                        <p className="text-muted mb-1.5 text-xs font-medium [overflow-wrap:anywhere]">
                          Model: {turn.model.label}{turn.model.fallback ? " (fallback)" : ""}
                        </p>
                      )}
                      {turn.answer ? (
                        <div className="space-y-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]">
                          {turn.answer.trimEnd().split(/\r?\n(?:[ \t]*\r?\n)+|\r?\n(?=[ \t]*(?:[-*•]|\d+[.)])[ \t])/u).map((block, index) => (
                            <p key={index} dir="auto">{block}</p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted flex items-center gap-2" aria-hidden>
                          <LoaderCircle className="size-3.5 motion-safe:animate-spin" /> Getting an answer…
                        </p>
                      )}
                      {turn.phase === "complete" && turn.sources.length > 0 && (
                        <div className="mt-2 border-t border-zinc-200/80 pt-1.5 dark:border-white/10">
                          <p className="text-muted mb-1 text-xs font-medium">Sources</p>
                          <ul aria-label="Sources" className="flex flex-wrap gap-1">
                            {turn.sources.map((source) => (
                              <li key={source.id}>
                                <a href={source.href} className={`${LINK_STYLE} bg-indigo-50 px-2 dark:bg-indigo-400/10`}>
                                  {source.label}<ArrowUpRight className="size-3 shrink-0" aria-hidden />
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {turn.phase !== "pending" && turn.phase !== "complete" && (
                        <p className="text-muted mt-1 text-xs">Incomplete answer</p>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className={`${CHAT_SURFACE} ${CHAT_BODY_HEIGHT} flex flex-col justify-center gap-5 p-3.5 sm:p-4 md:col-span-full md:flex-row md:items-center md:gap-8 md:px-6`}>
            <div className="space-y-1 md:w-60 md:shrink-0">
              <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Get to know Philip’s work</p>
              <p className="text-muted text-sm leading-relaxed">Explore his CVs, experience and projects. Ask in English or Danish.</p>
            </div>
            <div className="md:min-w-0 md:flex-1">
              <p className="eyebrow mb-2" id="ask-philip-suggestions">Try a question</p>
              <ul aria-labelledby="ask-philip-suggestions" className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {SUGGESTIONS.map(({ label, question, Icon }) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={(event) => { if (!event.detail) focusInput(); void ask(question); }}
                      className="flex h-full min-h-11 w-full items-center gap-2 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-2 text-left text-xs leading-tight font-medium text-zinc-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-400/10 dark:hover:text-indigo-100"
                    >
                      <Icon className="size-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden />
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <p role="status" className="sr-only">{announcement}</p>
        {problem && latest && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-50/80 px-2.5 py-1.5 text-xs text-amber-950 md:col-span-full dark:bg-amber-500/10 dark:text-amber-100">
            <p role={problem === "stopped" ? undefined : "alert"} className="grow py-1">{MESSAGES[problem]}</p>
            {problem !== "invalid" && (
              <button
                type="button"
                onClick={(event) => { if (!event.detail) focusInput(); void ask(latest.question, latest.id); }}
                className="min-h-7 rounded-sm px-1 font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <form onSubmit={submit} className="flex items-center gap-1.5 rounded-2xl border border-zinc-300/80 bg-white p-1.5 transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 md:col-span-full dark:border-white/15 dark:bg-white/[0.04] dark:focus-within:border-indigo-400">
          <label htmlFor="ask-philip-question" className="sr-only">Your question</label>
          <textarea
            ref={questionInput}
            id="ask-philip-question"
            aria-describedby="ask-philip-privacy"
            name="message"
            rows={2}
            maxLength={CHAT_LIMITS.message}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask about Philip’s work…"
            className="min-w-0 flex-1 resize-none rounded-lg bg-transparent px-2 py-1 text-base leading-snug text-zinc-900 placeholder:text-zinc-500 focus-visible:outline-none sm:text-sm dark:text-zinc-100 dark:placeholder:text-zinc-400"
          />
          {pending ? (
            <button type="button" className="btn-outline min-h-10 shrink-0 px-3" onClick={(event) => { if (!event.detail) focusInput(); stop(); }}>
              <Square className="size-3.5" aria-hidden /> Stop
            </button>
          ) : (
            <button type="submit" className="btn-primary min-h-10 shrink-0 px-3 disabled:shadow-none" disabled={!draft.trim()} onClick={(event) => { if (!event.detail) focusInput(); }}>
              <Send className="size-3.5" aria-hidden /> Send
            </button>
          )}
        </form>

        <div className="border-t border-zinc-200/80 px-1 pt-2 md:col-span-full md:flex md:items-center md:justify-between md:gap-6 dark:border-white/10">
          <p id="ask-philip-privacy" className="text-muted text-xs leading-snug">
            AI-generated, not written by Philip. Questions may be processed by third-party AI services; don’t paste sensitive information.
          </p>
          <nav aria-label="Portfolio links" className="mt-0.5 flex flex-wrap gap-x-3 md:mt-0 md:shrink-0">
            {FALLBACK_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={LINK_STYLE}>{link.label}</a>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
