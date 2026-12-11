"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * The end of every page keeps going. Past the footer, the next page's name
 * is pinned on screen; scrolling on fills a ring and opens a window onto the
 * next page, and at the end the site carries the visitor there. Scrolling
 * back up cancels at any point. The pages form a loop, so the whole site can
 * be read just by scrolling.
 *
 * Under reduced motion it is a plain link.
 */
type Stop = { href: string; label: string; image?: string };

const CHAIN: Record<string, Stop> = {
  "/": { href: "/work", label: "Our Work", image: "/images/work_hero.jpg" },
  "/work": { href: "/solutions", label: "Solutions", image: "/images/solutions.jpg" },
  "/solutions": { href: "/about", label: "About Us", image: "/images/about.jpg" },
  "/about": { href: "/careers", label: "Careers", image: "/images/careers.jpg" },
  "/careers": { href: "/insights", label: "Insights", image: "/images/work_horizon.jpg" },
  "/insights": { href: "/contact", label: "Contact" },
  "/contact": { href: "/", label: "Home" },
};

const RING = 2 * Math.PI * 46;

export default function NextPage() {
  const pathname = usePathname();
  const next = CHAIN[pathname];

  const sectionRef = useRef<HTMLElement | null>(null);
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const labelRef = useRef<HTMLParagraphElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    setAnimated(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!animated || !next) return;
    const section = sectionRef.current;
    if (!section) return;

    let fired = false;
    let frame = 0;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = clamp(-rect.top / Math.max(1, span));

      const ring = clamp((p - 0.08) / 0.84);
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - ring));
      if (pctRef.current) pctRef.current.textContent = String(Math.round(ring * 100)).padStart(2, "0");
      if (labelRef.current) {
        labelRef.current.style.transform = `scale(${0.72 + 0.28 * ease(clamp(p / 0.7))})`;
      }
      if (windowRef.current) {
        const r = 6 + 94 * Math.pow(clamp((p - 0.25) / 0.75), 1.6);
        windowRef.current.style.clipPath = `circle(${r}% at 50% 50%)`;
        windowRef.current.style.opacity = String(clamp(p / 0.25));
      }

      if (!fired && ring >= 0.999) {
        fired = true;
        linkRef.current?.click(); // the page transition takes it from here
      }
      if (ring < 0.9) fired = false;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [animated, next, pathname]);

  if (!next) return null;

  if (!animated) {
    return (
      <section className="border-t border-line">
        <Link href={next.href} className="group block">
          <div className="shell flex items-end justify-between gap-6 py-16 md:py-24">
            <div>
              <p className="eyebrow text-mid">Next page</p>
              <p className="display display-lg mt-5 group-hover:text-accent">{next.label}</p>
            </div>
            <span aria-hidden className="display display-lg">&#8594;</span>
          </div>
        </Link>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-theme="dark"
      data-no-split
      aria-label={`Next page: ${next.label}`}
      className="relative h-[200vh] bg-ink text-paper"
    >
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden">
        {/* A window onto the next page, opening as the ring fills */}
        <div
          ref={windowRef}
          aria-hidden
          className="absolute inset-0 opacity-0"
          style={{ clipPath: "circle(6% at 50% 50%)" }}
        >
          {next.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={next.image} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-[linear-gradient(135deg,#4E028E,#7303B5_30%,#A414C8_55%,#E73CC5_80%,#F7B5E5)]" />
          )}
          <div className="absolute inset-0 bg-black/45" />
        </div>

        <div className="relative flex flex-col items-center px-6 text-center">
          <p className="eyebrow text-paper/70">Keep scrolling · Next page</p>
          <p
            ref={labelRef}
            className="display mt-6 text-[clamp(3.5rem,12vw,11rem)] leading-[0.95] will-change-transform"
            style={{ transform: "scale(0.72)" }}
          >
            {next.label}
          </p>

          <div className="relative mt-10 h-24 w-24">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
              <circle
                ref={ringRef}
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING}
              />
            </svg>
            <span ref={pctRef} aria-hidden className="numeral absolute inset-0 grid place-items-center text-sm">
              00
            </span>
          </div>

          <Link
            ref={linkRef}
            href={next.href}
            className="eyebrow link-sweep mt-8 text-paper/80 hover:text-paper"
          >
            Or go now &#8594;
          </Link>
        </div>
      </div>
    </section>
  );
}
