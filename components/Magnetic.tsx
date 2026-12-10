"use client";

import { useEffect } from "react";

/**
 * Buttons lean toward the pointer as it approaches, then spring back.
 * Uses the CSS `translate` property, so it never fights an element's own
 * `transform`. Fine pointers only; off under reduced motion.
 */
const SELECTOR = ".btn, [data-magnetic]";
const PULL = 0.28;
const MAX = 12;

export default function Magnetic() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let active: HTMLElement | null = null;
    let frame = 0;
    let px = 0;
    let py = 0;

    const apply = () => {
      frame = 0;
      if (!active) return;
      const r = active.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2);
      const dy = py - (r.top + r.height / 2);
      const x = Math.max(-MAX, Math.min(MAX, dx * PULL));
      const y = Math.max(-MAX, Math.min(MAX, dy * PULL));
      active.style.translate = `${x}px ${y}px`;
    };

    const release = (el: HTMLElement) => {
      el.style.translate = "0px 0px";
    };

    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(SELECTOR) ?? null;
      if (el !== active) {
        if (active) release(active);
        active = el;
        if (el) el.style.transition = "translate 0.45s cubic-bezier(0.22, 1, 0.36, 1)";
      }
      if (!active) return;
      px = e.clientX;
      py = e.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (active) release(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return null;
}
