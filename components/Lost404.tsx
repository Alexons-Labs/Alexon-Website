"use client";

import { useEffect, useRef, useState } from "react";
import { loadScene } from "@/lib/whenNear";

/** The 404 particle scene behind the not-found page (see lib/three/lost404.ts). */
export default function Lost404() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // the digits are drawn in the display font, so wait for it
    (document.fonts?.ready ?? Promise.resolve())
      .then(() => loadScene(() => import("@/lib/three/lost404")))
      .then(({ mountLost404 }) => {
        if (cancelled) return;
        try {
          cleanup = mountLost404(canvas, { still });
          setReady(true);
        } catch {
          /* no WebGL: the page stays as text */
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
