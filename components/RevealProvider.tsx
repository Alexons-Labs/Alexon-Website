"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SELECTOR =
  ".reveal:not(.is-visible), .reveal-line:not(.is-visible), .reveal-mask:not(.is-visible)";

/**
 * One observer for the whole page. Any element with `.reveal` or `.reveal-line`
 * gets `.is-visible` the first time it enters the viewport, so sections stay
 * server components and only carry a class name.
 *
 * Re-keyed on the pathname: after a client-side navigation the new page's
 * reveal elements arrive in the DOM after this observer's effect already ran.
 * A MutationObserver also picks up elements mounted later on the same page
 * (e.g. items that reappear when the /work filter changes), which would
 * otherwise stay permanently hidden.
 */
export default function RevealProvider() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      document
        .querySelectorAll<HTMLElement>(SELECTOR)
        .forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    );

    const watch = (root: ParentNode) => {
      if (root instanceof Element && root.matches(SELECTOR)) observer.observe(root);
      root.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => observer.observe(el));
    };

    watch(document);

    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) watch(node);
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
