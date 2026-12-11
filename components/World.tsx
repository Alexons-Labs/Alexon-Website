"use client";

import { useEffect, useRef, useState } from "react";
import { loadScene, lowData } from "@/lib/whenNear";
import { CAPABILITIES } from "@/lib/capabilities";
import { currentHour, phaseName } from "@/lib/three/timeOfDay";

/** Scroll positions (0–1 through the section) where each crystal is in front. */
const CHAPTERS = [0.17, 0.34, 0.51, 0.68, 0.85];
const INTRO_END = 0.08;

/**
 * "Our world": a pinned section where scrolling flies a camera through the
 * Alexons landscape, past one crystal per service. The chapter text is plain
 * HTML layered over the canvas. Under reduced motion, or without WebGL, it
 * falls back to a still, readable list.
 */
export default function World() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement | null>(null);
  const whiteRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"pending" | "live" | "static">("pending");
  const [ready, setReady] = useState(false);
  const [stamp, setStamp] = useState("");

  useEffect(() => {
    // The scene follows the local clock; say so, with the time it is showing.
    const h = currentHour();
    const hh = Math.floor(h);
    const mm = Math.floor((h - hh) * 60);
    setStamp(`${phaseName(h)} · ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} your time`);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = (() => {
      try {
        return !!document.createElement("canvas").getContext("webgl2");
      } catch {
        return false;
      }
    })();
    setMode(reduced || !gl || lowData() ? "static" : "live");
  }, []);

  useEffect(() => {
    if (mode !== "live") return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let handle: { setProgress: (p: number) => void; dispose: () => void } | undefined;
    let cancelled = false;
    let frame = 0;

    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const progressNow = () => {
      const rect = section.getBoundingClientRect();
      return clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
    };

    const update = () => {
      frame = 0;
      const p = progressNow();
      handle?.setProgress(p);
      if (introRef.current) {
        const a = 1 - clamp(p / INTRO_END);
        introRef.current.style.opacity = String(a);
        introRef.current.style.transform = `translate3d(0, ${-p * 600}px, 0)`;
      }
      CHAPTERS.forEach((c, i) => {
        const el = chapterRefs.current[i];
        if (!el) return;
        const d = (p - c) / 0.075;
        const a = clamp(1 - Math.abs(d));
        el.style.opacity = String(a);
        el.style.transform = `translate3d(0, ${-d * 36}px, 0)`;
        el.style.visibility = a > 0.01 ? "visible" : "hidden";
      });
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        loadScene(() => import("@/lib/three/world"))
          .then(({ mountWorld }) => {
            if (cancelled) return;
            try {
              handle = mountWorld(canvas, {
                chapters: CHAPTERS,
                onReady: () => setReady(true),
                // the end of the dive fades fully into the white section below,
                // and the nav goes light with it
                onDive: (d) => {
                  const white = clamp((d - 0.45) / 0.5);
                  if (whiteRef.current) whiteRef.current.style.opacity = String(white);
                  const dark = white <= 0.5;
                  if (dark !== section.hasAttribute("data-theme")) {
                    if (dark) section.setAttribute("data-theme", "dark");
                    else section.removeAttribute("data-theme");
                    // the nav re-checks what is under it on scroll
                    window.dispatchEvent(new Event("scroll"));
                  }
                },
              });
              update();
            } catch {
              setMode("static");
            }
          })
          .catch(() => setMode("static"));
      },
      { rootMargin: "600px 0px" },
    );
    near.observe(section);

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelled = true;
      near.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      handle?.dispose();
    };
  }, [mode]);

  if (mode === "static") {
    return (
      <section data-theme="dark" data-no-split className="band bg-ink text-paper" aria-labelledby="world-title">
        <div className="shell">
          <p className="eyebrow text-paper/60">Our World</p>
          <h2 id="world-title" className="display display-md mt-5 max-w-[18ch]">
            Five ways we help you build.
          </h2>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-5">
            {CAPABILITIES.map((c) => (
              <li key={c.n} className="bg-ink p-6">
                <span className="numeral text-sm text-accent">{c.n}</span>
                <h3 className="display mt-4 text-xl">{c.title}</h3>
                <p className="mt-3 text-sm text-paper/75">{c.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-theme="dark" data-no-split
      className="on-dark relative h-[520vh] bg-[#07020c] text-paper"
      aria-labelledby="world-title"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden
          className={`absolute inset-0 h-full w-full transition-opacity duration-[1400ms] ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(7,2,12,0.75))]"
        />

        <div ref={introRef} className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center [text-shadow:0_2px_40px_rgba(7,2,12,0.8)]">
          <p className="eyebrow text-paper/70">Our World</p>
          <h2 id="world-title" className="display mt-6 text-[clamp(2.75rem,7vw,7rem)] leading-[0.98]">
            Five ways we
            <br />
            help you <span className="text-accent">build.</span>
          </h2>
          <p className="eyebrow mt-10 text-paper/60">Scroll to explore</p>
          {stamp && (
            <p className="eyebrow mt-3 text-paper/40">
              <span className="mr-2 inline-block h-1.5 w-1.5 translate-y-[-1px] rounded-full bg-accent align-middle" aria-hidden />
              {stamp}
            </p>
          )}
        </div>

        <ol className="contents">
          {CAPABILITIES.map((c, i) => (
            <li key={c.n} className="contents">
              <div
                ref={(el) => {
                  chapterRefs.current[i] = el;
                }}
                className={`invisible absolute inset-x-0 bottom-[12vh] px-6 opacity-0 md:bottom-auto md:top-1/2 md:-translate-y-1/2 ${
                  i % 2 === 0 ? "md:left-auto md:right-[8vw] md:w-[30rem]" : "md:left-[8vw] md:right-auto md:w-[30rem]"
                }`}
              >
                <div className="rounded-2xl border border-white/10 bg-black/60 p-7 md:p-9">
                  <span className="numeral text-sm text-accent">
                    {c.n} / {String(CAPABILITIES.length).padStart(2, "0")}
                  </span>
                  <h3 className="display mt-4 text-3xl md:text-4xl">{c.title}</h3>
                  <p className="mt-4 text-base text-paper/80 md:text-lg">{c.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div ref={whiteRef} aria-hidden className="pointer-events-none absolute inset-0 bg-paper opacity-0" />

        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <div ref={barRef} className="h-full origin-left scale-x-0 bg-accent" />
        </div>
      </div>
    </section>
  );
}
