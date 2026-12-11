"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { NAV_LINKS } from "@/lib/nav";

const LABELS: Record<string, string> = {
  "/": "Home",
  "/privacy-policy": "Privacy",
  "/terms-and-conditions": "Terms",
  "/process": "How We Work",
  ...Object.fromEntries(NAV_LINKS.map((l) => [l.href, l.label])),
};

type Phase = "idle" | "covering" | "covered" | "revealing";

const COVER_MS = 550;
const REVEAL_MS = 650;

/**
 * A magenta curtain that sweeps up over the page on an internal link click,
 * holds while the next route loads, then lifts off the top.
 *
 * It listens to clicks in the capture phase and calls preventDefault, which
 * Next's <Link> respects, so every internal link gets the transition without
 * any page needing to know about it. Modified clicks, new tabs, downloads,
 * external links and same-page anchors fall through untouched.
 */
export default function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("Alexons");
  const phaseRef = useRef<Phase>("idle");
  const timers = useRef<number[]>([]);

  const set = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const anchor = (e.target as Element | null)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      // project images grow into their page instead (MorphTransition)
      if (anchor.hasAttribute("data-morph") && anchor.querySelector("img")) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      if (phaseRef.current !== "idle") {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      setLabel(LABELS[url.pathname] ?? LABELS[`/${url.pathname.split("/")[1]}`] ?? "Alexons");
      set("covering");
      later(() => {
        set("covered");
        router.push(url.pathname + url.search + url.hash);
        // If the route never changes (an error, a redirect to the same page),
        // don't leave the visitor stuck behind the curtain.
        later(() => phaseRef.current === "covered" && reveal(), 4000);
      }, COVER_MS);
    };

    const reveal = () => {
      set("revealing");
      later(() => set("idle"), REVEAL_MS);
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [router]);

  useEffect(() => {
    if (phaseRef.current !== "covered") return;
    // Let the new page paint one frame before lifting the curtain.
    const id = requestAnimationFrame(() => {
      set("revealing");
      later(() => set("idle"), REVEAL_MS);
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  const transform =
    phase === "covering" || phase === "covered"
      ? "translateY(0%)"
      : phase === "revealing"
        ? "translateY(-100%)"
        : "translateY(100%)";

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[90] grid place-items-center bg-accent"
      style={{
        transform,
        visibility: phase === "idle" ? "hidden" : "visible",
        transition:
          phase === "idle"
            ? "none"
            : `transform ${phase === "revealing" ? REVEAL_MS : COVER_MS}ms var(--ease-in-out-quart)`,
      }}
    >
      <div className="overflow-hidden text-center text-paper">
        <span className="eyebrow block text-paper/70">Alexons</span>
        <span
          key={label}
          className="display curtain-label mt-3 block text-[clamp(3rem,10vw,8rem)] leading-none"
          data-phase={phase}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
