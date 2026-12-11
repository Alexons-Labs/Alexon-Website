"use client";

import { useEffect, useRef, useState } from "react";
import { loadScene } from "@/lib/whenNear";
import SolutionsList, { SOLUTIONS } from "./SolutionsList";
import { scrollToY } from "./SmoothScroll";
import Link from "next/link";
import { serviceHref } from "@/lib/services";

/**
 * The five services as a pinned story. The section holds still while the
 * page scrolls through it; each service gets a stretch of the scroll, its
 * text crossfades in, and a cloud of particles re-forms into that service's
 * shape (see lib/three/serviceMorph.ts). The index on the side jumps to any
 * of them.
 *
 * All five descriptions stay in the document, in order, for screen readers
 * and search. Under reduced motion, or without WebGL2, it is the plain list.
 */
const COUNT = SOLUTIONS.length;

export default function SolutionsStory() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"pending" | "live" | "static">("pending");
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gl = false;
    try {
      gl = !!document.createElement("canvas").getContext("webgl2");
    } catch {
      /* no WebGL */
    }
    setMode(reduced || !gl ? "static" : "live");
  }, []);

  useEffect(() => {
    if (mode !== "live") return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let handle: { setStage: (s: number) => void; dispose: () => void } | undefined;
    let cancelled = false;
    let frame = 0;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const smooth = (a: number, b: number, x: number) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const p = clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
      // Each service holds for most of its stretch, then morphs into the next.
      const seg = p * COUNT;
      const i = Math.min(COUNT - 1, Math.floor(seg));
      const stage = i + (i < COUNT - 1 ? smooth(0.6, 1, seg - i) : 0);
      handle?.setStage(stage);
      setActive(Math.min(COUNT - 1, Math.round(stage)));
      if (barRef.current) barRef.current.style.transform = `scaleY(${p})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        loadScene(() => import("@/lib/three/serviceMorph"))
          .then(({ mountServiceMorph }) => {
            if (cancelled) return;
            try {
              handle = mountServiceMorph(canvas, { onReady: () => setReady(true) });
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

  const jump = (i: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const span = section.offsetHeight - window.innerHeight;
    scrollToY(top + span * ((i + 0.3) / COUNT));
  };

  if (mode === "static") return <SolutionsList />;

  return (
    <section
      ref={sectionRef}
      data-theme="dark"
      data-no-split
      aria-labelledby="solutions-title"
      className="relative bg-ink text-paper"
      style={{ height: `${COUNT * 100 + 60}vh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* soft brand glow behind the particles */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[62%] bg-[radial-gradient(closest-side,rgba(115,3,181,0.35),transparent)]"
        />
        <canvas
          ref={canvasRef}
          aria-hidden
          className={`absolute inset-x-0 top-[9svh] h-[46svh] w-full transition-opacity duration-1000 md:inset-y-0 md:left-auto md:right-0 md:top-0 md:h-full md:w-[62%] ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />

        <div className="shell relative flex h-full flex-col justify-end pb-[7svh] md:justify-center md:pb-0">
          <div className="md:w-[40%]">
            <p id="solutions-title" className="eyebrow text-paper/60">
              What We Do
            </p>

            {/* all five, stacked in one cell; only the active one shows */}
            <div className="mt-6 grid md:mt-10">
              {SOLUTIONS.map((s, i) => (
                <article
                  key={s.n}
                  className={`col-start-1 row-start-1 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                    i === active ? "opacity-100" : "pointer-events-none translate-y-6 opacity-0"
                  }`}
                >
                  <span className="numeral text-sm text-accent">
                    {s.n} / {String(COUNT).padStart(2, "0")}
                  </span>
                  <h2 className="display mt-3 text-[clamp(1.9rem,4vw,3.4rem)] leading-[1.02] md:mt-4">{s.title}</h2>
                  <p className="mt-4 max-w-[44ch] text-sm text-paper/75 md:mt-6 md:text-lg">{s.lead}</p>
                  <ul className="mt-5 hidden space-y-2.5 sm:block md:mt-8">
                    {s.points.map((point) => (
                      <li key={point} className="flex items-baseline gap-3 text-paper/80">
                        <span aria-hidden className="text-sm text-accent">
                          &#8594;
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={serviceHref(s)}
                    tabIndex={i === active ? undefined : -1}
                    className="btn btn-ghost group mt-6 border-white/30 text-paper hover:border-accent md:mt-9"
                  >
                    Explore {s.short} <span className="arrow arrow-x">&#8594;</span>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* index: where you are, and a way to jump */}
        <nav aria-label="Services" className="absolute right-5 top-1/2 hidden -translate-y-1/2 md:right-8 md:flex md:items-stretch md:gap-4">
          <div aria-hidden className="relative w-px bg-white/15">
            <div ref={barRef} className="absolute inset-0 origin-top scale-y-0 bg-accent" />
          </div>
          <ol className="flex flex-col gap-3">
            {SOLUTIONS.map((s, i) => (
              <li key={s.n}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-current={i === active ? "step" : undefined}
                  className={`numeral text-xs transition-colors duration-300 ${
                    i === active ? "text-paper" : "text-paper/35 hover:text-paper/70"
                  }`}
                >
                  {s.n}
                  <span className="sr-only"> {s.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
