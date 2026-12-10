"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

let lenis: Lenis | null = null;

/** Scroll the page to a position, through Lenis when it is running. */
export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

/**
 * Eased wheel scrolling for the whole site. Touch keeps native scrolling, and
 * reduced-motion users get the browser's default behaviour untouched.
 *
 * Anything that locks the page (the intro curtain, the mobile menu) does so by
 * adding `no-scroll` to <body>; Lenis is paused for as long as that class is
 * present so the wheel can't move a page that is meant to be still.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    lenis = new Lenis({ duration: 1.1, anchors: true });
    let frame = 0;
    const raf = (time: number) => {
      lenis?.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    const sync = () => {
      if (document.body.classList.contains("no-scroll")) lenis?.stop();
      else lenis?.start();
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  // A new page starts at the top, without easing down from the old position.
  useEffect(() => {
    if (!window.location.hash) lenis?.scrollTo(0, { immediate: true, force: true });
  }, [pathname]);

  return null;
}
