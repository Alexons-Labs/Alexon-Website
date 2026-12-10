"use client";

import { useEffect, useRef, useState } from "react";
import LogoDraw from "../LogoDraw";

/**
 * Hero mark: the drawn SVG logo shows first (and stays if WebGL is missing),
 * then the particle version takes over once its first frame is on screen.
 * three.js is imported on demand, so it never weighs on the first load.
 */
export default function ParticleLogo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const intro = document.documentElement.dataset.intro === "playing";
    import("@/lib/three/particleLogo")
      .then(({ mountParticleLogo }) => {
        if (cancelled) return;
        try {
          cleanup = mountParticleLogo(canvas, {
            delay: intro ? 1700 : 250,
            onReady: () => setReady(true),
          });
        } catch {
          /* no WebGL: the drawn logo stays */
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <>
      <LogoDraw
        id="hero"
        title="Alexons"
        className={`relative h-auto w-[56%] transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
