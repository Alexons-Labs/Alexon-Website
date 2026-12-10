"use client";

import { useEffect, useRef } from "react";

/**
 * Pointing at a [data-ripple] image sends a ripple through it: an SVG
 * displacement filter whose strength rises and dies away in about a second,
 * then is removed so the image is never filtered at rest. Hover devices only;
 * reduced motion turns it off.
 */
export default function ImageRipple() {
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const mapRef = useRef<SVGFEDisplacementMapElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    let frame = 0;
    let current: HTMLElement | null = null;

    const run = (el: HTMLElement) => {
      if (current && current !== el) current.style.filter = "";
      cancelAnimationFrame(frame);
      current = el;
      el.style.filter = "url(#alx-ripple)";
      const start = performance.now();
      const seed = Math.random() * 100;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1100);
        const strength = Math.sin(Math.PI * t) * (1 - t * 0.5);
        mapRef.current?.setAttribute("scale", String(28 * strength));
        // the bands drift as the wave travels
        turbRef.current?.setAttribute("baseFrequency", `${0.004 + t * 0.004} ${0.03 - t * 0.012}`);
        turbRef.current?.setAttribute("seed", String(seed));
        if (t < 1) frame = requestAnimationFrame(tick);
        else {
          el.style.filter = "";
          current = null;
        }
      };
      frame = requestAnimationFrame(tick);
    };

    const onOver = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-ripple]");
      if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
      run(el);
    };
    document.addEventListener("pointerover", onOver);
    return () => {
      cancelAnimationFrame(frame);
      if (current) current.style.filter = "";
      document.removeEventListener("pointerover", onOver);
    };
  }, []);

  return (
    <svg aria-hidden width="0" height="0" className="absolute" focusable="false">
      <filter id="alx-ripple" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence ref={turbRef} type="turbulence" baseFrequency="0.004 0.03" numOctaves="1" seed="1" result="n" />
        <feDisplacementMap ref={mapRef} in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
