"use client";

import { useState } from "react";
import VoiceOrb from "./VoiceOrb";
import { EMAIL, EMAIL_SECONDARY, PHONE, PHONE_DISPLAY, SOCIALS } from "@/lib/nav";

type Status = "idle" | "sending" | "sent" | "error";

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name" },
  { name: "email", label: "Your email", type: "email", autoComplete: "email" },
] as const;

const TOPICS = ["Website", "App", "AI / Automation", "Video", "Something else"] as const;

export default function Contact({
  headingLevel = "h2",
  orb = false,
}: {
  headingLevel?: "h1" | "h2";
  /** Show the listening orb beside the form (the Contact page). */
  orb?: boolean;
}) {
  const Heading = headingLevel;
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

      form.reset();
      setStatus("sent");
      setMessage("Thanks — we'll be in touch shortly.");
    } catch (err) {
      setStatus("error");
      setMessage(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
    }
  }

  return (
    <section id="contact" className="band border-t border-line">
      <div className="shell grid items-center gap-y-16 lg:grid-cols-12 lg:gap-x-16">
        <div className="lg:col-span-5">
          <p className="eyebrow reveal text-mid">Contact</p>

          <Heading className="display display-lg mt-8">
            <span className="reveal-line">
              <span>Have An Idea?</span>
            </span>
            <span className="reveal-line" style={{ "--reveal-delay": "110ms" } as React.CSSProperties}>
              <span className="text-accent">Let&rsquo;s Build It.</span>
            </span>
          </Heading>

          <div className="reveal mt-10 space-y-4 sm:mt-14" style={{ "--reveal-delay": "260ms" } as React.CSSProperties}>
            <div>
              <a href={`tel:+91${PHONE}`} className="link-sweep display block text-base sm:text-xl">
                {PHONE_DISPLAY}
              </a>
            </div>
            <div className="space-y-2">
              <a href={`mailto:${EMAIL}`} className="link-sweep display block break-all text-base normal-case sm:break-normal sm:text-xl">
                {EMAIL}
              </a>
              <a href={`mailto:${EMAIL_SECONDARY}`} className="link-sweep display block break-all text-base normal-case sm:break-normal sm:text-xl">
                {EMAIL_SECONDARY}
              </a>
            </div>
            <ul className="pt-4 flex flex-wrap gap-x-8 gap-y-3">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="eyebrow link-sweep text-mid"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {orb && (
            <div className="reveal mt-14 hidden sm:block" style={{ "--reveal-delay": "340ms" } as React.CSSProperties}>
              <VoiceOrb formId="contact-form" status={status} />
            </div>
          )}
        </div>

        <form
          id="contact-form"
          onSubmit={onSubmit}
          className="reveal lg:col-span-6 lg:col-start-7"
          style={{ "--reveal-delay": "160ms" } as React.CSSProperties}
        >
          <fieldset className="mb-10">
            <legend className="eyebrow text-mid">I need help with</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {TOPICS.map((topic, i) => (
                <label key={topic} className="cursor-pointer">
                  <input
                    type="radio"
                    name="topic"
                    value={topic}
                    defaultChecked={i === 0}
                    className="peer sr-only"
                  />
                  <span className="inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm transition-colors duration-300 peer-checked:border-accent peer-checked:bg-accent peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent hover:border-ink">
                    {topic}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-x-8 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <p key={field.name} className="group mb-10 text-left">
              <label htmlFor={field.name} className="eyebrow block text-left text-mid">
                {field.label}
              </label>
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                required
                autoComplete={field.autoComplete}
                className="mt-4 w-full border-b border-line bg-transparent pb-3 text-left text-lg outline-none transition-colors duration-500 focus:border-accent"
              />
            </p>
          ))}
          </div>

          <p className="mb-10 text-left">
            <label htmlFor="brief" className="eyebrow block text-mid">
              Tell us about your project
            </label>
            <textarea
              id="brief"
              name="brief"
              required
              rows={4}
              maxLength={2000}
              className="mt-4 w-full resize-y rounded-2xl border border-line bg-transparent p-4 text-lg leading-relaxed outline-none transition-colors duration-500 focus:border-accent"
            />
          </p>

          {/* Invisible honeypot field to block automated spambots */}
          <div aria-hidden="true" className="hidden" style={{ display: "none" }}>
            <label htmlFor="company_website">Website</label>
            <input
              id="company_website"
              name="company_website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="flex flex-col items-start gap-4">
            {message && (
              <p
                role="status"
                aria-live="polite"
                className={`text-sm ${status === "error" ? "text-ink" : "text-mid"}`}
              >
                {message}
              </p>
            )}

            <button type="submit" disabled={status === "sending"} className="btn btn-solid group">
              {status === "sending" ? "Sending" : "Send message"}
              <span className="arrow arrow-x">&#8594;</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
