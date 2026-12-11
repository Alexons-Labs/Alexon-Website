"use client";

import { useEffect, useRef, useState } from "react";
import { whenNear, loadScene } from "@/lib/whenNear";
import { PROJECTS, projectHref } from "@/lib/projects";
import { morphTo } from "./MorphTransition";

/**
 * Opening the Work page: a pinned corridor where scrolling flies past every
 * project (see lib/three/workGallery.ts). The caption follows the screen in
 * front; clicking a screen grows it into that project's page.
 *
 * It is a visual preface to the index, which carries the same projects as
 * real content, so the whole section is hidden from assistive technology.
 * Under reduced motion, or without WebGL2, it is left out.
 */
export default function WorkGallery() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"pending" | "live" | "off">("pending");
  const [focus, setFocus] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gl = false;
    try {
      gl = !!document.createElement("canvas").getContext("webgl2");
    } catch {
      /* no WebGL */
    }
    setMode(reduced || !gl ? "off" : "live");
  }, []);

  useEffect(() => {
    if (mode !== "live") return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let handle: { setProgress: (p: number) => void; dispose: () => void } | undefined;
    let cancelled = false;
    const near = whenNear(section);
    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      handle?.setProgress(p);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const open = (i: number, from: { left: number; top: number; width: number; height: number }) => {
      const p = PROJECTS[i];
      morphTo({
        href: projectHref(p),
        src: `/_next/image?url=${encodeURIComponent(p.image)}&w=1080&q=72`,
        from,
        radius: 0,
      });
    };

    near.ready
      .then(() => loadScene(() => import("@/lib/three/workGallery")))
      .then(({ mountWorkGallery }) => {
        if (cancelled) return;
        try {
          handle = mountWorkGallery(canvas, {
            items: PROJECTS,
            onFocus: setFocus,
            onOpen: open,
            onReady: () => setReady(true),
          });
          update();
        } catch {
          setMode("off");
        }
      })
      .catch(() => setMode("off"));

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelled = true;
      near.stop();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      handle?.dispose();
    };
  }, [mode]);

  if (mode === "off") return null;

  return (
    <section
      ref={sectionRef}
      aria-hidden
      data-theme="dark"
      data-no-split
      className="relative bg-ink text-paper"
      style={{ height: `${PROJECTS.length * 70 + 100}vh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(0,0,0,0.7))]" />
        {/* keeps the caption readable as screens sweep past behind it */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black via-black/70 to-transparent" />

        <div className="shell pointer-events-none relative flex h-full flex-col justify-end pb-[8svh]">
          <p className="eyebrow text-paper/55">Fly through our work</p>
          <div className="mt-4 grid">
            {PROJECTS.map((p, i) => (
              <div
                key={p.n}
                className={`col-start-1 row-start-1 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                  i === focus ? "opacity-100" : "translate-y-4 opacity-0"
                }`}
              >
                <span className="numeral text-sm text-accent">
                  {p.n} / {String(PROJECTS.length).padStart(2, "0")}
                </span>
                <p className="display mt-2 text-[clamp(2rem,5vw,4.25rem)] leading-none">{p.title}</p>
                <p className="mt-3 text-sm text-paper/60">{p.category}</p>
              </div>
            ))}
          </div>
          <p className="eyebrow mt-8 hidden text-paper/40 md:block">Scroll to fly · Click a screen to open the project</p>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <div ref={barRef} className="h-full origin-left scale-x-0 bg-accent" />
        </div>
      </div>
    </section>
  );
}
