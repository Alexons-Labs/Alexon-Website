"use client";

import { useEffect, useRef } from "react";
import type { PROCESS } from "@/lib/services";

/**
 * The four steps down a rail that fills as the visitor reads. Each step's dot
 * lights when the fill reaches it. Transform-only, one rAF per scroll; under
 * reduced motion the rail is simply full.
 */
export default function ProcessTimeline({ steps }: { steps: typeof PROCESS }) {
  const listRef = useRef<HTMLOListElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const list = listRef.current;
    const fill = fillRef.current;
    if (!list || !fill) return;
    const dots = [...list.querySelectorAll<HTMLElement>("[data-dot]")];

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fill.style.transform = "scaleY(1)";
      dots.forEach((d) => d.setAttribute("data-on", ""));
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const r = list.getBoundingClientRect();
      const line = window.innerHeight * 0.55; // the "reading line"
      const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)));
      fill.style.transform = `scaleY(${p})`;
      dots.forEach((d) => {
        const on = d.getBoundingClientRect().top < line;
        d.toggleAttribute("data-on", on);
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="relative">
      {/* rail */}
      <div aria-hidden className="absolute top-2 bottom-2 left-[11px] w-px bg-line md:left-[15px]">
        <div ref={fillRef} className="h-full origin-top scale-y-0 bg-accent" />
      </div>
    <ol ref={listRef} className="relative">

      {steps.map((step, i) => (
        <li key={step.title} className="relative grid grid-cols-[2.25rem_1fr] gap-x-4 pb-14 last:pb-0 md:grid-cols-[3rem_1fr] md:gap-x-8 md:pb-20">
          <span
            data-dot
            aria-hidden
            className="relative z-10 mt-1.5 h-[23px] w-[23px] rounded-full border border-line bg-paper transition-colors duration-500 data-[on]:border-accent data-[on]:bg-accent md:h-[31px] md:w-[31px]"
          />
          <div className="grid gap-y-6 md:grid-cols-12 md:gap-x-10">
            <div className="md:col-span-5">
              <p className="numeral text-sm text-accent">Step {i + 1}</p>
              <h2 data-no-split className="display mt-3 text-[clamp(1.9rem,4vw,3.25rem)] leading-[1.02]">
                {step.title}
              </h2>
              <p className="mt-4 max-w-[42ch] leading-relaxed text-dark">{step.body}</p>
            </div>
            <div className="md:col-span-6 md:col-start-7">
              <ul className="space-y-3">
                {step.detail.map((d) => (
                  <li key={d} className="flex items-baseline gap-3 text-dark">
                    <span aria-hidden className="text-sm text-accent">
                      &#8594;
                    </span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 inline-flex flex-wrap items-baseline gap-x-2 rounded-2xl border border-line px-4 py-3 text-sm">
                <span className="eyebrow text-mid">You get</span>
                <span className="text-ink">{step.outcome}</span>
              </p>
            </div>
          </div>
        </li>
      ))}
    </ol>
    </div>
  );
}
