"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The name, edge to edge, at the foot of every page. Letters rise out of a
 * mask one after another when it comes into view, and each one lifts and
 * turns magenta under the pointer.
 */
const NAME = "ALEXONS";

export default function FooterWordmark() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setOn(true);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden className="mt-14 select-none overflow-hidden md:mt-20">
      <div className="flex justify-between font-[family-name:var(--font-display)] text-[clamp(4rem,19.5vw,22rem)] font-bold leading-[0.8] tracking-tight">
        {NAME.split("").map((ch, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.04em]">
            <span
              className="wordmark-letter inline-block"
              style={{
                transform: on ? "translate3d(0,0,0)" : "translate3d(0,105%,0)",
                transition: `transform 1.1s cubic-bezier(0.19, 1, 0.22, 1) ${i * 70}ms, color 0.4s ease, translate 0.4s cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            >
              {ch}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
