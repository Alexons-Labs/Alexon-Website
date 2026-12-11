"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * A magenta "View" bubble that trails the pointer over anything marked
 * `data-cursor="…"` (project cards). The native cursor is never hidden, and
 * the bubble only exists for a precise pointer with motion allowed, so touch,
 * keyboard and reduced-motion users are unaffected.
 */
export default function Cursor() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const pathname = usePathname();

  // A click that changes the page leaves the pointer still: drop the old
  // label so "View" does not hover over the new page until the mouse moves.
  useEffect(() => setLabel(null), [pathname]);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    setEnabled(true);

    const pos = { x: -100, y: -100, tx: -100, ty: -100 };
    let frame = 0;

    const loop = () => {
      pos.x += (pos.tx - pos.x) * 0.18;
      pos.y += (pos.ty - pos.y) * 0.18;
      if (ref.current) {
        ref.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onMove = (e: PointerEvent) => {
      pos.tx = e.clientX;
      pos.ty = e.clientY;
      const target = (e.target as Element | null)?.closest?.("[data-cursor]");
      setLabel(target ? target.getAttribute("data-cursor") : null);
    };
    const onLeave = () => setLabel(null);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[80]"
    >
      <div
        className="eyebrow flex h-24 w-24 items-center justify-center rounded-full bg-accent text-paper transition-[transform,opacity] duration-300"
        style={{
          transform: label ? "scale(1)" : "scale(0)",
          opacity: label ? 1 : 0,
          transitionTimingFunction: "var(--ease-out-quint)",
        }}
      >
        {label}
      </div>
    </div>
  );
}
