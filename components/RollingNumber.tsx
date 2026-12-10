"use client";

import { useEffect, useRef, useState } from "react";

/**
 * An odometer: each digit is a strip of 0–9 behind a mask that spins one
 * full turn and lands on its value when it scrolls into view, the right-hand
 * digit spinning longest. Transform-only. Screen readers get the plain value.
 */
export default function RollingNumber({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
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
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const digits = value.split("");
  return (
    <span ref={ref} className={`inline-flex leading-none ${className}`} aria-label={value} role="img">
      {digits.map((ch, i) => {
        const d = Number(ch);
        if (Number.isNaN(d)) return <span key={i} aria-hidden>{ch}</span>;
        const steps = 10 + d; // one full turn, then the digit
        return (
          <span key={i} aria-hidden className="relative inline-block h-[1em] overflow-hidden">
            <span
              className="flex flex-col"
              style={{
                transform: on ? `translate3d(0, ${-steps}em, 0)` : "translate3d(0,0,0)",
                transition: `transform ${1.2 + i * 0.5}s cubic-bezier(0.19, 1, 0.22, 1) ${i * 80}ms`,
              }}
            >
              {Array.from({ length: 20 }, (_, k) => (
                <span key={k} className="block h-[1em]">
                  {k % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
