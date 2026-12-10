"use client";

import { useEffect, useState } from "react";
import {
  click,
  isSoundOn,
  markSoundPreference,
  readSoundPreference,
  resumeSound,
  setSound,
  subscribeSound,
  tick,
  whoosh,
} from "@/lib/sound";

/** Global listeners: hover ticks, press clicks and a whoosh on page change. */
export function SoundEvents() {
  useEffect(() => {
    if (readSoundPreference()) {
      markSoundPreference(true);
      // audio can only start inside a user gesture
      const first = () => resumeSound();
      window.addEventListener("pointerdown", first, { once: true });
      window.addEventListener("keydown", first, { once: true });
    }

    let lastHover: Element | null = null;
    let lastTick = 0;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest("a, button, [data-cursor]");
      if (!el || el === lastHover) return;
      lastHover = el;
      const now = performance.now();
      if (now - lastTick < 60) return;
      lastTick = now;
      tick();
    };
    const onOut = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest("a, button, [data-cursor]");
      if (el && !(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) lastHover = null;
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest("a");
      if (a && a.origin === location.origin && a.pathname !== location.pathname && !a.target) whoosh();
      else if ((e.target as Element | null)?.closest("a, button")) click();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}

/** Nav button: four bars that dance while sound is on. */
export function SoundToggle({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(isSoundOn());
    return subscribeSound(setOn);
  }, []);

  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      data-sound={on ? "on" : "off"}
      className={`group flex min-h-[44px] min-w-[44px] items-center justify-center gap-[3px] ${className}`}
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          aria-hidden
          className="sound-bar block w-[2px] rounded-full bg-current"
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
    </button>
  );
}
