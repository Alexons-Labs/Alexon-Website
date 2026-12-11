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
