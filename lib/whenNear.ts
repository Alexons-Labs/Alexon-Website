/**
 * Resolves once `el` comes within `rootMargin` of the viewport, so a heavy
 * scene (three.js, its shaders, its textures) is fetched and built only when
 * the visitor is about to see it, not while the first screen is still painting.
 * `stop()` drops the observer when the component unmounts first.
 */
export function whenNear(el: Element, rootMargin = "600px 0px") {
  let stop = () => {};
  const ready = new Promise<void>((resolve) => {
    if (!("IntersectionObserver" in window)) return resolve();
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        resolve();
      },
      { rootMargin },
    );
    io.observe(el);
    stop = () => io.disconnect();
  });
  return { ready, stop: () => stop() };
}

type NetInfo = { saveData?: boolean; effectiveType?: string };

/**
 * True when the visitor asked to save data, or is on a 2G-class connection.
 * The 3D scenes are then skipped and each keeps its flat fallback.
 */
export function lowData() {
  const c = (navigator as Navigator & { connection?: NetInfo }).connection;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(c.effectiveType ?? ""));
}

/** Fetches a 3D scene module, or rejects in low-data mode so the fallback stays. */
export function loadScene<T>(load: () => Promise<T>): Promise<T> {
  return lowData() ? Promise.reject(new Error("low data")) : load();
}

/**
 * Resolves after the page has loaded and the main thread is quiet, so work
 * that is nice to have does not compete with the first paint or hydration.
 */
export function whenIdle(timeout = 2500) {
  return new Promise<void>((resolve) => {
    const idle = () => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout });
      else setTimeout(resolve, 200);
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  });
}
