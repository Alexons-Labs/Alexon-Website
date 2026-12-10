"use client";

import { useEffect, useRef } from "react";

/**
 * A band of huge type that drifts sideways forever. Scrolling pushes it
 * faster, and scrolling up turns it around. Transform-only; runs only while
 * on screen; holds still under reduced motion.
 */
const WORDS = ["Websites", "Apps", "AI", "Automation", "Video"];

export default function Marquee() {
  const bandRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const band = bandRef.current;
    const track = trackRef.current;
    if (!band || !track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let x = 0;
    let dir = -1;
    let boost = 0;
    let lastY = window.scrollY;
    let last = performance.now();
    let frame = 0;
    let visible = false;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (Math.abs(dy) > 0.5) {
        dir = dy > 0 ? -1 : 1;
        boost = Math.min(18, boost + Math.abs(dy) * 0.06);
      }
      boost *= 0.92;
      const half = track.scrollWidth / 2;
      x += dir * (60 + boost * 60) * dt;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0)`;
      if (visible) frame = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) {
        last = performance.now();
        lastY = window.scrollY;
        frame = requestAnimationFrame(loop);
      }
    });
    io.observe(band);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const run = (key: string) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={key === "b"}>
      {WORDS.map((w, i) => (
        <span key={w} className="flex items-center">
          <span
            className={`display whitespace-nowrap px-[0.35em] text-[clamp(3.5rem,11vw,10rem)] leading-none ${
              i % 2 === 1 ? "marquee-outline" : ""
            }`}
          >
            {w}
          </span>
          <span aria-hidden className="mx-[0.25em] inline-block h-[0.32em] w-[0.32em] rounded-full bg-accent text-[clamp(3.5rem,11vw,10rem)]" />
        </span>
      ))}
    </div>
  );

  return (
    <section ref={bandRef} aria-label="What we build" className="overflow-hidden border-t border-line py-10 md:py-14">
      <div ref={trackRef} className="flex w-max will-change-transform">
        {run("a")}
        {run("b")}
      </div>
    </section>
  );
}
