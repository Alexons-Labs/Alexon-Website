"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Small labels decode into place: each character cycles through symbols
 * before settling, left to right. It runs once when an eyebrow label (or any
 * [data-scramble] element) scrolls into view, and again on hover for nav links
 * and [data-scramble-hover]. Big display headings decode on hover too, word
 * by word in a ripple, each word held at its own width so the line never
 * jumps. Only text-only elements are touched, the real
 * text stays available to screen readers via aria-label while it runs, and
 * reduced motion turns it off.
 */
const GLYPHS = "[]{}!@#$%^&*_+-=|;:<>?/~0123456789";
const running = new WeakMap<HTMLElement, number>();

/**
 * `restart`: stop a scramble already running on this element and decode its
 * current text instead (the caller sets the new text first).
 */
export function scramble(el: HTMLElement, restart = false, onDone?: () => void) {
  if (running.has(el)) {
    if (!restart) return;
    cancelAnimationFrame(running.get(el)!);
    running.delete(el);
    if (el.dataset.scrLabel) {
      el.removeAttribute("aria-label");
      delete el.dataset.scrLabel;
    }
  }
  if (el.children.length > 0) return onDone?.();
  const final = el.textContent ?? "";
  if (!final.trim() || final.length > 48) return onDone?.();

  const hadLabel = el.hasAttribute("aria-label");
  if (!hadLabel) {
    el.setAttribute("aria-label", final);
    el.dataset.scrLabel = "1";
  }
  const chars = [...final];
  const duration = 420 + chars.length * 22;
  const settle = chars.map((_, i) => (i / chars.length) * duration * 0.75 + Math.random() * duration * 0.25);
  const start = performance.now();
  let lastSwap = 0;

  const frame = (now: number) => {
    const t = now - start;
    if (t >= duration) {
      el.textContent = final;
      if (!hadLabel) {
        el.removeAttribute("aria-label");
        delete el.dataset.scrLabel;
      }
      running.delete(el);
      onDone?.();
      return;
    }
    if (now - lastSwap > 45) {
      lastSwap = now;
      el.textContent = chars
        .map((c, i) => (c === " " || t >= settle[i] ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
        .join("");
    }
    running.set(el, requestAnimationFrame(frame));
  };
  running.set(el, requestAnimationFrame(frame));
}

/** Decode a split display heading word by word, left to right. */
const cooling = new WeakSet<HTMLElement>();
function scrambleHeading(h: HTMLElement) {
  if (cooling.has(h) || !h.classList.contains("split-in")) return;
  cooling.add(h);
  const words = [...h.querySelectorAll<HTMLElement>(".sw-i")];
  const hadLabel = h.hasAttribute("aria-label");
  if (!hadLabel) h.setAttribute("aria-label", h.innerText.replace(/\s+/g, " ").trim());
  let left = words.length;
  const finish = () => {
    if (--left > 0) return;
    if (!hadLabel) h.removeAttribute("aria-label");
    window.setTimeout(() => cooling.delete(h), 1200);
  };
  words.forEach((w, i) => {
    window.setTimeout(() => {
      const mask = w.parentElement as HTMLElement;
      mask.style.width = `${mask.getBoundingClientRect().width}px`;
      scramble(w, false, () => {
        mask.style.width = "";
        finish();
      });
    }, i * 45);
  });
}

export default function Scramble() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          // let the element's own reveal start first
          window.setTimeout(() => scramble(e.target as HTMLElement), 120);
        }
      },
      { threshold: 0.6 },
    );
    const scan = () => {
      document
        .querySelectorAll<HTMLElement>("main .eyebrow, [data-scramble]")
        .forEach((el) => {
          if (el.dataset.scrambleSeen || el.children.length > 0) return;
          el.dataset.scrambleSeen = "1";
          io.observe(el);
        });
    };
    // wait for the page transition curtain before scanning
    const id = window.setTimeout(scan, 450);

    const onOver = (e: PointerEvent) => {
      const heading = (e.target as Element | null)?.closest<HTMLElement>("main .split");
      if (heading && e.pointerType !== "touch" && !(e.relatedTarget instanceof Node && heading.contains(e.relatedTarget))) {
        scrambleHeading(heading);
        return;
      }
      const el = (e.target as Element | null)?.closest<HTMLElement>("header nav a, [data-scramble-hover]");
      if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
      scramble(el);
    };
    document.addEventListener("pointerover", onOver);

    return () => {
      window.clearTimeout(id);
      io.disconnect();
      document.removeEventListener("pointerover", onOver);
    };
  }, [pathname]);

  return null;
}
