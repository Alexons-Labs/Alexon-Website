"use client";

import { useEffect, useRef, useState } from "react";
import { loadScene } from "@/lib/whenNear";

/**
 * The footer's 3D mark. Mounted only when the footer comes near the viewport,
 * so the three.js bundle and the scene cost nothing until someone scrolls
 * down. The flat watermark behind it is the fallback.
 */
export default function Logo3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        loadScene(() => import("@/lib/three/logo3d"))
          .then(({ mountLogo3D }) => {
            if (cancelled) return;
            try {
              cleanup = mountLogo3D(canvas, { onReady: () => setReady(true) });
            } catch {
              /* no WebGL: keep the flat watermark */
            }
          })
          .catch(() => {});
      },
      { rootMargin: "400px 0px" },
    );
    near.observe(canvas);

    return () => {
      cancelled = true;
      near.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-ready={ready}
      className={`h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
