"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";

export type FormStatus = "idle" | "sending" | "sent" | "error";

/**
 * The enquiry as four short steps instead of one blank box: what you need,
 * where you are, what it is, who you are. Every step lives in the same
 * <form>, so it posts once to /api/contact as before, and without JavaScript
 * all four steps simply show as one long form.
 *
 * A service page can preselect the first answer with /contact?service=<slug>.
 */
const TOPICS = [
  { value: "Website or app", service: "software-digital-products" },
  { value: "AI", service: "artificial-intelligence" },
  { value: "Automation", service: "automation" },
  { value: "Prototype / pilot", service: "experimentation" },
  { value: "Video editing", service: "video-editing" },
  { value: "Something else", service: "" },
] as const;

const STAGES = ["Just an idea", "Planned, ready to build", "Improving something live"] as const;
const TIMELINES = ["As soon as possible", "In 1–3 months", "Flexible"] as const;
const SOURCES = ["Google search", "LinkedIn", "Instagram", "A friend or referral", "Other"] as const;

const STEPS = ["What you need", "Where you are", "Your project", "Your details"] as const;
const LAST = STEPS.length - 1;

const chip =
  "inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm transition-colors duration-300 peer-checked:border-accent peer-checked:bg-accent peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent hover:border-ink";

const field =
  "mt-4 w-full border-b border-line bg-transparent pb-3 text-left text-lg outline-none transition-colors duration-500 focus:border-accent";

export default function ProjectForm({
  onStatus,
  service,
}: {
  onStatus?: (s: FormStatus) => void;
  /** Preselect this service on the first step (without skipping it). */
  service?: string;
}) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [js, setJs] = useState(false);
  const [step, setStep] = useState(0);
  const [status, setStatusState] = useState<FormStatus>("idle");
  const [message, setMessage] = useState("");
  const [topic, setTopic] = useState<string>(TOPICS[0].value);

  const setStatus = (s: FormStatus) => {
    setStatusState(s);
    onStatus?.(s);
  };

  useEffect(() => {
    setJs(true);
    const wanted = new URLSearchParams(window.location.search).get("service");
    const match = TOPICS.find((t) => t.service && t.service === wanted);
    if (match) {
      setTopic(match.value);
      setStep(1);
      return;
    }
    const given = TOPICS.find((t) => t.service && t.service === service);
    if (given) setTopic(given.value);
  }, [service]);

  // Move focus to the new step's heading, so keyboard and screen-reader
  // users land where the content changed. Skipped on the first render.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    formRef.current?.querySelector<HTMLElement>(`[data-step="${step}"] [data-step-title]`)?.focus({ preventScroll: true });
  }, [step]);

  const stepValid = (i: number) => {
    const fields = formRef.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      `[data-step="${i}"] input, [data-step="${i}"] textarea`,
    );
    if (!fields) return true;
    for (const f of fields) {
      if (!f.checkValidity()) {
        f.reportValidity();
        return false;
      }
    }
    return true;
  };

  const next = () => {
    if (!stepValid(step)) return;
    if (step === 0) track("Enquiry started", { topic });
    setStep((s) => Math.min(LAST, s + 1));
  };

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Enter on an early step moves on instead of sending.
    if (js && step < LAST) {
      next();
      return;
    }
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));

    setStatus("sending");
    setMessage("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Something went wrong.");

      // Counts only: no name, email or message text leaves for analytics.
      track("Enquiry sent", {
        topic: String(payload.topic ?? ""),
        source: String(payload.source || "Not given"),
      });
      form.reset();
      setTopic(TOPICS[0].value);
      setStep(0);
      setStatus("sent");
      setMessage("Thanks — we'll be in touch shortly.");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  // Without JS every step shows; with it, only the current one.
  const show = (i: number) => !js || i === step;
  const stepClass = (i: number) =>
    `${show(i) ? "" : "hidden"} ${js ? "[animation:fade-up_0.6s_var(--ease-out-quint)_both]" : "mb-12"}`;

  return (
    <form id="contact-form" ref={formRef} onSubmit={onSubmit} noValidate={false} aria-label="Project enquiry">
      {/* progress */}
      {js && (
        <div className="mb-10">
          <div className="flex items-baseline justify-between gap-4">
            <p className="eyebrow text-mid" aria-live="polite">
              Step {step + 1} of {STEPS.length} &middot; <span className="text-ink">{STEPS[step]}</span>
            </p>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="eyebrow link-sweep min-h-[44px] text-mid"
              >
                &#8592; Back
              </button>
            )}
          </div>
          <div aria-hidden className="mt-4 grid grid-cols-4 gap-2">
            {STEPS.map((s, i) => (
              <span
                key={s}
                className={`h-[3px] rounded-full transition-colors duration-500 ${i <= step ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* 1 — what you need */}
      <fieldset data-step={0} className={stepClass(0)}>
        <legend data-step-title tabIndex={-1} className="display text-[clamp(1.5rem,3vw,2.25rem)] leading-tight outline-none">
          What can we help with?
        </legend>
        <div className="mt-6 flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <label key={t.value} className="cursor-pointer">
              <input
                type="radio"
                name="topic"
                value={t.value}
                checked={topic === t.value}
                onChange={() => setTopic(t.value)}
                // A pointer pick moves on; arrow keys (click events with detail 0)
                // only change the choice, so keyboard users can browse.
                onClick={(e) => {
                  if (!js || e.detail === 0) return;
                  track("Enquiry started", { topic: t.value });
                  setTimeout(() => setStep(1), 180);
                }}
                className="peer sr-only"
              />
              <span className={chip}>{t.value}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* 2 — where you are */}
      <div data-step={1} className={stepClass(1)}>
        <p data-step-title tabIndex={-1} className="display text-[clamp(1.5rem,3vw,2.25rem)] leading-tight outline-none">
          Where are you with it?
        </p>
        <fieldset className="mt-6">
          <legend className="eyebrow text-mid">Stage</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {STAGES.map((s, i) => (
              <label key={s} className="cursor-pointer">
                <input type="radio" name="stage" value={s} defaultChecked={i === 0} className="peer sr-only" />
                <span className={chip}>{s}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-8">
          <legend className="eyebrow text-mid">Timeline</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {TIMELINES.map((t, i) => (
              <label key={t} className="cursor-pointer">
                <input type="radio" name="timeline" value={t} defaultChecked={i === 2} className="peer sr-only" />
                <span className={chip}>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {/* 3 — the project */}
      <div data-step={2} className={stepClass(2)}>
        <label htmlFor="brief" data-step-title tabIndex={-1} className="display block text-[clamp(1.5rem,3vw,2.25rem)] leading-tight outline-none">
          Tell us about your project
        </label>
        <p className="mt-3 text-sm text-mid">What it is, who it is for, and what a good result looks like.</p>
        <textarea
          id="brief"
          name="brief"
          required
          rows={5}
          maxLength={2000}
          className="mt-5 w-full resize-y rounded-2xl border border-line bg-transparent p-4 text-lg leading-relaxed outline-none transition-colors duration-500 focus:border-accent"
        />
        <p className="mt-8">
          <label htmlFor="source" className="eyebrow block text-mid">
            How did you hear about us? <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <select
            id="source"
            name="source"
            defaultValue=""
            className="mt-4 min-h-[44px] w-full border-b border-line bg-transparent pb-2 text-lg outline-none focus:border-accent"
          >
            <option value="">Choose one</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </p>
      </div>

      {/* 4 — who you are */}
      <div data-step={3} className={stepClass(3)}>
        <p data-step-title tabIndex={-1} className="display text-[clamp(1.5rem,3vw,2.25rem)] leading-tight outline-none">
          Where should we reply?
        </p>
        <div className="mt-6 grid gap-x-8 sm:grid-cols-2">
          <p className="mb-8">
            <label htmlFor="name" className="eyebrow block text-mid">
              Your name
            </label>
            <input id="name" name="name" type="text" required autoComplete="name" className={field} />
          </p>
          <p className="mb-8">
            <label htmlFor="email" className="eyebrow block text-mid">
              Your email
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" className={field} />
          </p>
        </div>
      </div>

      {/* Invisible honeypot field to block automated spambots */}
      <div aria-hidden="true" className="hidden" style={{ display: "none" }}>
        <label htmlFor="company_website">Website</label>
        <input id="company_website" name="company_website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="mt-10 flex flex-col items-start gap-4">
        {message && (
          <p role="status" aria-live="polite" className={`text-sm ${status === "error" ? "text-ink" : "text-mid"}`}>
            {message}
          </p>
        )}

        {js && step < LAST ? (
          <button type="button" onClick={next} className="btn btn-solid group">
            Continue <span className="arrow arrow-x">&#8594;</span>
          </button>
        ) : (
          <button type="submit" disabled={status === "sending"} className="btn btn-solid group">
            {status === "sending" ? "Sending" : "Send message"}
            <span className="arrow arrow-x">&#8594;</span>
          </button>
        )}
      </div>
    </form>
  );
}
