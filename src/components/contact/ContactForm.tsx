"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";

const EMPTY = { name: "", email: "", phone: "", message: "", website: "" };
const MESSAGE_MAX = 2000;
const MAILTO = "mailto:phulip.nielsen@gmail.com";

type Status = "idle" | "sending" | "success" | "error";

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState({ name: "", email: "" });

  function update(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The message could not be sent right now.");
      setSentTo({ name: form.name.trim().split(" ")[0], email: form.email.trim() });
      setForm(EMPTY);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="contact-success" role="status" aria-live="polite">
        <span className="contact-success-icon">
          <CheckCircle2 className="h-8 w-8" aria-hidden />
        </span>
        <h2 className="mt-5 text-2xl font-semibold">Thanks, {sentTo.name}!</h2>
        <p className="text-muted mt-2 max-w-sm">
          Your message is on its way. I&apos;ll reply to <b>{sentTo.email}</b> as soon as I can.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="btn-outline mt-8">
          Send another message
        </button>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold">Send a message</h2>
        <p className="text-muted mt-1 text-sm">
          Fields marked <span className="text-indigo-500">*</span> are required.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="form-group">
          <label htmlFor="contact-name" className="form-label">
            Name <span className="text-indigo-500">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            placeholder="Your name"
            maxLength={100}
            value={form.name}
            onChange={update}
            className="form-input"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="contact-email" className="form-label">
            Email <span className="text-indigo-500">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={200}
            value={form.email}
            onChange={update}
            className="form-input"
            required
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="contact-phone" className="form-label">
          Phone <span className="text-xs font-normal text-zinc-500">(optional)</span>
        </label>
        <input
          id="contact-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+45 12 34 56 78"
          maxLength={40}
          value={form.phone}
          onChange={update}
          className="form-input"
        />
      </div>

      <div className="form-group">
        <div className="flex items-baseline justify-between">
          <label htmlFor="contact-message" className="form-label">
            Message <span className="text-indigo-500">*</span>
          </label>
          <span className="text-xs text-zinc-500 tabular-nums" aria-live="polite">
            {form.message.length}/{MESSAGE_MAX}
          </span>
        </div>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          placeholder="Tell me about your project, role or question…"
          maxLength={MESSAGE_MAX}
          value={form.message}
          onChange={update}
          className="form-textarea resize-y"
          required
        />
      </div>

      {/* Honeypot for bots: hidden from people and assistive tech */}
      <input
        type="text"
        name="website"
        value={form.website}
        onChange={update}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] h-px w-px opacity-0"
      />

      {status === "error" && (
        <div className="contact-error" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            {error} You can also email me directly at{" "}
            <a href={MAILTO} className="font-medium underline underline-offset-2">
              phulip.nielsen@gmail.com
            </a>
            .
          </p>
        </div>
      )}

      <button type="submit" className="btn-primary btn-lg w-full sm:w-auto" disabled={sending}>
        {sending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Sending…
          </>
        ) : (
          <>
            Send message
            <Send className="h-4 w-4" aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
