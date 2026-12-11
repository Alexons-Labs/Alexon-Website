"use client";

import { useState } from "react";
import VoiceOrb from "./VoiceOrb";
import CopyButton from "./CopyButton";
import ProjectForm, { type FormStatus } from "./ProjectForm";
import { EMAIL, EMAIL_SECONDARY, PHONE, PHONE_DISPLAY, SOCIALS } from "@/lib/nav";

export default function Contact({
  headingLevel = "h2",
  orb = false,
  service,
}: {
  headingLevel?: "h1" | "h2";
  /** Show the listening orb beside the form (the Contact page). */
  orb?: boolean;
  /** Preselect a service in the form, e.g. on that service page. */
  service?: string;
}) {
  const Heading = headingLevel;
  const [status, setStatus] = useState<FormStatus>("idle");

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
              <div className="flex items-center gap-3">
                <a href={`mailto:${EMAIL}`} className="link-sweep display min-w-0 break-all text-base normal-case sm:break-normal sm:text-xl">
                  {EMAIL}
                </a>
                <CopyButton value={EMAIL} />
              </div>
              <div className="flex items-center gap-3">
                <a href={`mailto:${EMAIL_SECONDARY}`} className="link-sweep display min-w-0 break-all text-base normal-case sm:break-normal sm:text-xl">
                  {EMAIL_SECONDARY}
                </a>
                <CopyButton value={EMAIL_SECONDARY} />
              </div>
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

        <div
          className="reveal lg:col-span-6 lg:col-start-7"
          style={{ "--reveal-delay": "160ms" } as React.CSSProperties}
        >
          <ProjectForm onStatus={setStatus} service={service} />
        </div>
      </div>
    </section>
  );
}
