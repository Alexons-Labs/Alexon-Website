"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Opening a project grows its image into the case-study page's hero.
 *
 * A copy of the image is laid over the page exactly where it was clicked,
 * then animated to fill the hero's place while the page behind fades to
 * white and the route changes underneath. Once the new hero image has
 * loaded, the copy fades away and the visitor is simply on the new page.
 *
 * Triggers:
 *   - any link with [data-morph] that contains an <img> (lists and cards);
 *   - `morphTo()` from code, for images drawn in WebGL (the dial and the
 *     gallery pass the screen rectangle of the picture that was clicked).
 *
 * Reduced motion falls back to an ordinary navigation.
 */
type Rect = { left: number; top: number; width: number; height: number };
type Morph = (o: { href: string; src: string; from: Rect; radius?: number }) => void;

let impl: Morph | null = null;

/** Grow an image from `from` into the hero of the page at `href`. */
export function morphTo(o: { href: string; src: string; from: Rect; radius?: number }) {
  if (impl) impl(o);
  else window.location.assign(o.href);
}

/** Where the hero sits on a case-study page: full width, from the top. */
const heroRect = (): Rect => {
  const small = window.innerWidth < 768;
  return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight * (small ? 0.64 : 0.86) };
};

export default function MorphTransition() {
  const router = useRouter();

  useEffect(() => {
    let busy = false;

    impl = ({ href, src, from, radius = 16 }) => {
      if (busy) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      busy = true;

      const veil = document.createElement("div");
      veil.setAttribute("aria-hidden", "true");
      veil.style.cssText = "position:fixed;inset:0;z-index:44;background:#fff;opacity:0;pointer-events:none;";
      const pic = document.createElement("div");
      pic.setAttribute("aria-hidden", "true");
      // A small thumbnail would blur when blown up to the hero. For optimiser
      // URLs, a full-width copy is layered on top: CSS paints it over the
      // thumbnail the moment it arrives, so the picture sharpens mid-flight.
      const sharp = /\/_next\/image\?/.test(src)
        ? src.replace(/([?&]w=)\d+/, `$1${window.innerWidth * (window.devicePixelRatio || 1) > 1200 ? 1920 : 1080}`)
        : src;
      const layers = sharp !== src ? `url("${sharp}") center/cover no-repeat, ` : "";
      pic.style.cssText = `position:fixed;z-index:45;pointer-events:none;background:${layers}url("${src}") center/cover no-repeat #111;left:0;top:0;width:${from.width}px;height:${from.height}px;transform:translate(${from.left}px,${from.top}px);border-radius:${radius}px;will-change:transform,width,height;`;
      document.body.append(veil, pic);

      const to = heroRect();
      const ease = "cubic-bezier(0.76, 0, 0.24, 1)";
      veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out", fill: "forwards" });
      const grow = pic.animate(
        [
          { transform: `translate(${from.left}px,${from.top}px)`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: `${radius}px` },
          { transform: `translate(${to.left}px,${to.top}px)`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: "0px" },
        ],
        { duration: 850, easing: ease, fill: "forwards" },
      );

      // Change the route while the picture is still moving.
      window.setTimeout(() => router.push(href), 260);

      const finish = () => {
        const out = { duration: 450, easing: "ease-out", fill: "forwards" as const };
        veil.animate([{ opacity: 1 }, { opacity: 0 }], out);
        pic.animate([{ opacity: 1 }, { opacity: 0 }], out).finished.finally(() => {
          veil.remove();
          pic.remove();
          busy = false;
        });
      };

      // Hand over once the new page's hero image is ready (or give up after a while).
      const started = performance.now();
      const wait = () => {
        const img = document.querySelector<HTMLImageElement>("[data-morph-target] img");
        const onNewPage = window.location.pathname === new URL(href, window.location.href).pathname;
        if (onNewPage && img && img.complete && img.naturalWidth > 0) {
          grow.finished.then(finish);
          return;
        }
        if (performance.now() - started > 5000) {
          finish();
          return;
        }
        window.setTimeout(wait, 60);
      };
      wait();
    };

    // Links and cards with a picture in them.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-morph]");
      if (!link) return;
      const img = link.querySelector("img");
      if (!img) return;
      e.preventDefault();
      e.stopPropagation(); // the page curtain stays down for this one
      const r = img.getBoundingClientRect();
      const box = img.closest<HTMLElement>("[data-morph-box]") ?? img;
      const radius = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0;
      morphTo({
        href: link.getAttribute("href") ?? "/",
        src: img.currentSrc || img.src,
        from: { left: r.left, top: r.top, width: r.width, height: r.height },
        radius,
      });
    };
    document.addEventListener("click", onClick, true);

    return () => {
      impl = null;
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);

  return null;
}
