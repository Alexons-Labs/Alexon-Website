"use client";

import { useEffect, useRef, useState } from "react";
import { whenNear, loadScene } from "@/lib/whenNear";
import type { RingItem } from "@/lib/three/projectRing";
import { tick } from "@/lib/sound";
import { scramble } from "@/components/Scramble";
import { morphTo } from "@/components/MorphTransition";

/**
 * The 3D gallery is a desktop flourish: it only mounts for a precise pointer,
 * a wide screen and motion allowed. Everyone else (and anyone without WebGL)
 * gets the regular project cards that sit below it, which hold the same links.
 */
export default function ProjectRing({ items }: { items: (RingItem & { href: string })[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const hoveredRef = useRef<number | null>(null);
  const [front, setFront] = useState(0);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const wasDragRef = useRef<() => boolean>(() => false);
  type Pick = { index: number; rect: { left: number; top: number; width: number; height: number } } | null;
  const pickRef = useRef<(x: number, y: number) => Pick>(() => null);

  // Each new project at the front: a tick, and its name decodes into place.
  // The label's text is set here, not rendered by React, because the
  // scramble rewrites it character by character.
  useEffect(() => {
    const el = labelRef.current;
    if (!el || !enabled) return;
    el.textContent = items[front]?.title ?? "";
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) scramble(el, true);
  }, [front, items, enabled]);

  useEffect(() => {
    const ok =
      window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(ok);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const near = whenNear(canvas);

    near.ready
      .then(() => loadScene(() => import("@/lib/three/projectRing")))
      .then(({ mountProjectRing }) => {
        if (cancelled) return;
        try {
          const ring = mountProjectRing(canvas, items, {
            onReady: () => setReady(true),
            onHover: (i) => {
              hoveredRef.current = i;
              setHovered(i);
            },
            onFront: (i) => {
              setFront(i);
              tick();
            },
          });
          destroy = ring.destroy;
          wasDragRef.current = ring.wasDrag;
          pickRef.current = ring.pickAt;
        } catch {
          setEnabled(false);
        }
      })
      .catch(() => setEnabled(false));

    return () => {
      cancelled = true;
      near.stop();
      destroy?.();
    };
  }, [enabled, items]);

  if (!enabled) return null;

  return (
    <div className="relative mt-12 md:mt-16">
      <canvas
        ref={canvasRef}
        aria-hidden
        data-cursor={hovered !== null ? "View" : undefined}
        onClick={(e) => {
          if (wasDragRef.current()) return;
          // what is under the click or tap (touch has no hover)
          const hit = pickRef.current(e.clientX, e.clientY);
          if (!hit) return;
          const item = items[hit.index];
          morphTo({ href: item.href, src: item.image, from: hit.rect, radius: 10 });
        }}
        className={`block h-[30rem] w-full cursor-grab touch-pan-y transition-opacity duration-1000 active:cursor-grabbing ${ready ? "opacity-100" : "opacity-0"}`}
      />
      <div className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-center">
        <span className="numeral text-xs text-accent">
          {String(front + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
        </span>
        <span ref={labelRef} className="display text-xl md:text-2xl" aria-live="polite" />
        <span className="eyebrow text-mid">Drag or scroll the dial</span>
      </div>
    </div>
  );
}
