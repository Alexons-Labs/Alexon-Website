"use client";

import { useEffect, useRef, useState } from "react";
import GradientCanvas from "./GradientCanvas";

/**
 * "est 2026": a pinned, scroll-driven scene. The year fills the screen; as
 * the reader scrolls, it scales up around the hole of the "0" until the
 * hole swallows the viewport, and the magenta gradient with the founding
 * story appears on the other side.
 */
const HOLE_W = 0.5; // share of the "0" glyph box that is open counter
const HOLE_H = 0.62;
const OVERSHOOT = 1.15;

export default function EstYear() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const yearRef = useRef<HTMLDivElement | null>(null);
  const zeroRef = useRef<HTMLSpanElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const storyRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAnimated(true);
  }, []);

  useEffect(() => {
    if (!animated) return;
    const section = sectionRef.current;
    const year = yearRef.current;
    const zero = zeroRef.current;
    const bg = bgRef.current;
    const story = storyRef.current;
    if (!section || !year || !zero || !bg || !story) return;

    let geo = { ox: 0, oy: 0, dx: 0, dy: 0, sEnd: 1 };
    const measure = () => {
      const prev = year.style.transform;
      year.style.transform = "none";
      const y = year.getBoundingClientRect();
      const z = zero.getBoundingClientRect();
      // the pinned stage, not the viewport: the section may not be pinned yet
      const st = (year.parentElement as HTMLElement).getBoundingClientRect();
      year.style.transform = prev;
      const vw = st.width;
      const vh = st.height;
      const cx = z.left + z.width / 2;
      const cy = z.top + z.height / 2;
      const hw = (z.width * HOLE_W) / 2;
      const hh = (z.height * HOLE_H) / 2;
      // Scale at which the hole's ellipse contains the whole viewport.
      const fill = Math.hypot(vw / 2 / hw, vh / 2 / hh);
      geo = {
        ox: cx - y.left,
        oy: cy - y.top,
        dx: st.left + vw / 2 - cx,
        dy: st.top + vh / 2 - cy,
        sEnd: fill * OVERSHOOT,
      };
      year.style.transformOrigin = `${geo.ox}px ${geo.oy}px`;
    };

    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const easeIn = (t: number) => t * t;
    const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = clamp(-rect.top / Math.max(1, span));
      if (p === last) return;
      last = p;

      // 0 → 0.7: zoom through the zero. Scale grows in log space so the
      // approach feels steady rather than sudden. 0.62 → 1: the story.
      const z = clamp(p / 0.7);
      const s = Math.exp(Math.log(geo.sEnd) * easeIn(z));
      const m = easeInOut(clamp(z * 1.4));
      year.style.transform = `translate3d(${geo.dx * m}px, ${geo.dy * m}px, 0) scale(${s})`;
      year.style.opacity = String(1 - clamp((z - 0.9) / 0.1));

      const r = clamp((p - 0.62) / 0.14);
      bg.style.opacity = String(r);
      bg.style.transform = `scale(${1.3 - 0.3 * easeOut(clamp((p - 0.6) / 0.4))})`;

      const t = clamp((p - 0.72) / 0.2);
      story.style.opacity = String(t);
      story.style.transform = `translate3d(0, ${(1 - easeOut(t)) * 40}px, 0)`;
      story.style.pointerEvents = t > 0.5 ? "auto" : "none";

      if (hintRef.current) hintRef.current.style.opacity = String(1 - clamp(p / 0.08));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      last = -1;
      schedule();
    };

    document.fonts?.ready.then(onResize).catch(() => {});
    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
    };
  }, [animated]);

  const story = (
    <>
      <p className="eyebrow text-paper/70">How it began</p>
      <h2 className="display mt-6 text-[clamp(2.25rem,5vw,4.75rem)] leading-[1.02]">
        We started in 2026 — two founders with one conviction.
      </h2>
      <p className="mt-8 max-w-[52ch] text-lg leading-relaxed text-paper/85 md:text-xl">
        Ambitious problems deserve ambitious technology. So we set out to
        build it ourselves: websites, apps, AI and automation that turn bold
        ideas into things people actually use.
      </p>
    </>
  );

  if (!animated) {
    return (
      <section data-theme="dark" data-no-split className="band bg-ink text-paper">
        <div className="shell">
          <p className="display text-[clamp(4rem,14vw,12rem)] leading-none tracking-tight">
            est 2<span className="text-accent">0</span>26
          </p>
          <div className="mt-16 max-w-4xl">{story}</div>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} data-theme="dark" data-no-split className="relative h-[320vh] bg-ink text-paper" aria-label="Established 2026">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={bgRef} className="absolute inset-0 opacity-0 will-change-transform">
          <GradientCanvas className="absolute inset-0 h-full w-full" />
          <div aria-hidden className="absolute inset-0 bg-black/25" />
        </div>

        <div className="absolute inset-0 flex items-center justify-center">
          <div
            ref={yearRef}
            aria-hidden
            className="display whitespace-nowrap text-[clamp(5rem,19vw,20rem)] leading-none tracking-tight"
          >
            est 2<span ref={zeroRef} className="text-accent">0</span>26
          </div>
        </div>

        <p
          ref={hintRef}
          aria-hidden
          className="eyebrow absolute inset-x-0 bottom-10 text-center text-paper/50"
        >
          Scroll
        </p>

        <div ref={storyRef} className="absolute inset-0 flex items-center opacity-0">
          <div className="shell w-full">
            <div className="max-w-4xl">{story}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
