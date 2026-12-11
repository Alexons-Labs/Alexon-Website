"use client";

import { useEffect, useRef, useState } from "react";
import { whenNear, loadScene } from "@/lib/whenNear";
import { ROLES } from "@/lib/careers";
import { scrollToY } from "./SmoothScroll";
import type { ConstellationHandle, ConstellationNode } from "@/lib/three/constellation";

const FOUNDERS = [
  { name: "M S Arul", role: "Founder & CEO" },
  { name: "Kishore Kumar R", role: "Co-Founder & CTO" },
];

/** Founders first, then one open seat per role. */
const NODES: ConstellationNode[] = [
  { kind: "founder", pos: [-1.05, 0.3, 0.25] },
  { kind: "founder", pos: [1.0, -0.35, -0.2] },
  { kind: "seat", pos: [-2.45, -1.05, 0.55] },
  { kind: "seat", pos: [0.35, 1.3, -0.45] },
  { kind: "seat", pos: [2.55, 0.95, 0.35] },
];
const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 4],
  [1, 2],
];

/**
 * "The team you'd join": a dark star field where the founders are stars and
 * every open role is an empty seat in the constellation. The labels are real
 * HTML that follows the stars; a seat's label jumps to the application form.
 * Without WebGL it is the same labels laid out as a plain list.
 */
export default function Constellation() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const handleRef = useRef<ConstellationHandle | null>(null);
  const [mode, setMode] = useState<"pending" | "live" | "static">("pending");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const near = whenNear(canvas);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    near.ready
      .then(() => loadScene(() => import("@/lib/three/constellation")))
      .then(({ mountConstellation }) => {
        if (cancelled) return;
        try {
          handleRef.current = mountConstellation(canvas, {
            nodes: NODES,
            links: LINKS,
            still,
            onFrame: (pts) => {
              pts.forEach((p, i) => {
                const el = labelRefs.current[i];
                if (!el) return;
                el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
                el.style.opacity = "1";
              });
            },
          });
          setMode("live");
        } catch {
          setMode("static");
        }
      })
      .catch(() => setMode("static"));
    return () => {
      cancelled = true;
      near.stop();
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, []);

  const apply = () => {
    const el = document.getElementById("apply");
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 90);
  };

  const live = mode !== "static";

  return (
    <section
      data-theme="dark"
      data-no-split
      aria-labelledby="team-title"
      className="relative overflow-hidden bg-ink text-paper"
    >
      <div className={live ? "relative h-[100svh] min-h-[38rem]" : "band"}>
        {live && <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />}

        <div className={`shell relative ${live ? "pointer-events-none pt-24 md:pt-28" : ""}`}>
          <p className="eyebrow text-paper/55">The team you&rsquo;d join</p>
          <h2 id="team-title" className="display mt-5 max-w-[16ch] text-[clamp(2.2rem,5vw,4.5rem)] leading-[1.02]">
            Two founders. <span className="text-accent">Three open seats.</span>
          </h2>
          <p className="mt-5 max-w-[40ch] text-paper/65">
            Every star here is a person. The hollow ones are waiting for someone to fill them.
          </p>
        </div>

        <ul className={live ? "contents" : "shell mt-12 flex flex-wrap gap-4"}>
          {NODES.map((n, i) => {
            const founder = n.kind === "founder" ? FOUNDERS[i] : null;
            const role = n.kind === "seat" ? ROLES[i - FOUNDERS.length] : null;
            const place = live ? "absolute left-0 top-0 opacity-0 transition-opacity duration-700 will-change-transform" : "";
            return (
              <li
                key={i}
                ref={(el) => {
                  labelRefs.current[i] = el;
                }}
                className={place}
              >
                <div className={live ? "-translate-x-1/2 translate-y-7 text-center" : ""}>
                  {founder ? (
                    <div className="whitespace-nowrap">
                      <p className="display text-sm md:text-base">{founder.name}</p>
                      <p className="eyebrow mt-1 text-[10px] text-paper/50">{founder.role}</p>
                    </div>
                  ) : role ? (
                    <button
                      type="button"
                      onClick={apply}
                      onPointerEnter={() => handleRef.current?.setActive(i)}
                      onPointerLeave={() => handleRef.current?.setActive(null)}
                      onFocus={() => handleRef.current?.setActive(i)}
                      onBlur={() => handleRef.current?.setActive(null)}
                      className="group whitespace-nowrap rounded-full border border-white/20 bg-black/50 px-3.5 py-1.5 text-xs transition-colors hover:border-accent hover:bg-accent/20 focus-visible:border-accent"
                    >
                      <span className="text-paper/50">Open seat · </span>
                      {role.title}
                      <span aria-hidden className="ml-1.5 inline-block transition-transform group-hover:translate-x-0.5">
                        &#8594;
                      </span>
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
