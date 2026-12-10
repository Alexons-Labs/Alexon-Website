"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Elements marked [data-skew] lean with the speed of the scroll, as if the
 * page had a little give, and straighten out when it stops. Only elements on
 * screen are touched, and only while the page is moving; reduced motion turns
 * it off.
 */
const MAX = 3.5; // degrees

export default function ScrollSkew() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let els: HTMLElement[] = [];
    const onScreen = new Set<HTMLElement>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting) onScreen.add(el);
        else {
          onScreen.delete(el);
          el.style.transform = "";
        }
      }
    });
    const scan = () => {
      els.forEach((el) => io.unobserve(el));
      els = [...document.querySelectorAll<HTMLElement>("[data-skew]")];
      els.forEach((el) => io.observe(el));
    };
    const id = window.setTimeout(scan, 400);

    let lastY = window.scrollY;
    let lastT = performance.now();
    let skew = 0;
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.max(1, now - lastT);
      const v = (window.scrollY - lastY) / dt; // px per ms
      lastY = window.scrollY;
      lastT = now;
      const goal = Math.max(-MAX, Math.min(MAX, v * 1.4));
      skew += (goal - skew) * 0.12;
      const settled = Math.abs(skew) < 0.02 && Math.abs(goal) < 0.02;
      const value = settled ? "" : `skewY(${skew.toFixed(3)}deg)`;
      onScreen.forEach((el) => (el.style.transform = value));
      if (settled) {
        skew = 0;
        frame = 0;
      } else frame = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (!frame) {
        lastT = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(id);
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      els.forEach((el) => (el.style.transform = ""));
    };
  }, [pathname]);

  return null;
}
