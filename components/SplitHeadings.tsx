"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Headings rise into view word by word, line after line, each word sliding
 * up out of its own mask. Display headings in <main> are split automatically.
 * Skipped: headings already using .reveal-line, the hero (it has its own intro),
 * anything marked data-no-split, and aria-hidden text. Transform-only, so it
 * costs nothing once played; reduced motion turns it off.
 */
const SELECTOR = "main h1.display, main h2.display, main h2.display-md, main h3.display";

function split(el: HTMLElement) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);

  const words: HTMLElement[] = [];
  for (const node of texts) {
    const parts = (node.nodeValue ?? "").split(/(\s+)/);
    if (parts.every((p) => !p.trim())) continue;
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (!part.trim()) {
        frag.appendChild(document.createTextNode(part));
        continue;
      }
      const outer = document.createElement("span");
      outer.className = "sw";
      const inner = document.createElement("span");
      inner.className = "sw-i";
      inner.textContent = part;
      outer.appendChild(inner);
      frag.appendChild(outer);
      words.push(outer);
    }
    node.parentNode?.replaceChild(frag, node);
  }

  // Stagger by visual line, then a touch within the line.
  let line = -1;
  let lastTop = -Infinity;
  let inLine = 0;
  for (const w of words) {
    const top = w.offsetTop;
    if (top > lastTop + 4) {
      line++;
      inLine = 0;
      lastTop = top;
    }
    w.style.setProperty("--d", `${line * 90 + inLine * 22}ms`);
    inLine++;
  }
  el.classList.add("split");
}

export default function SplitHeadings() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          e.target.classList.add("split-in");
        }
      },
      { threshold: 0.25, rootMargin: "0px 0px -8% 0px" },
    );

    const run = () => {
      if (cancelled) return;
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        if (
          el.classList.contains("split") ||
          el.dataset.noSplit !== undefined ||
          el.closest("[aria-hidden='true'], .intro-stagger, [data-no-split]") ||
          el.querySelector(".reveal-line")
        )
          return;
        split(el);
        io.observe(el);
      });
    };

    // after fonts (line breaks) and the page-transition curtain
    const id = window.setTimeout(() => {
      (document.fonts?.ready ?? Promise.resolve()).then(run).catch(run);
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(id);
      io.disconnect();
    };
  }, [pathname]);

  return null;
}
