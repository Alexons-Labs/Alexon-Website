"use client";

import { useEffect, useRef, useState } from "react";
import { whenNear, loadScene } from "@/lib/whenNear";
import type { OrbHandle } from "@/lib/three/voiceOrb";

type Status = "idle" | "sending" | "sent" | "error";

const CAPTION: Record<string, string> = {
  idle: "Listening",
  focus: "Listening",
  typing: "Taking notes",
  sending: "Sending",
  sent: "Got it. Talk soon",
  error: "That didn’t go through",
};

/**
 * An orb that listens to the contact form (never the microphone): it rests,
 * perks up when a field is focused, ripples with each keystroke or topic
 * picked, pulses while the message sends, and blooms when it arrives. The
 * caption says what it is doing. Without WebGL it is a still gradient orb.
 */
export default function VoiceOrb({ formId, status }: { formId: string; status: Status }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbRef = useRef<OrbHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [mood, setMood] = useState<keyof typeof CAPTION>("idle");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const near = whenNear(canvas);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    near.ready
      .then(() => loadScene(() => import("@/lib/three/voiceOrb")))
      .then(({ mountVoiceOrb }) => {
        if (cancelled) return;
        try {
          orbRef.current = mountVoiceOrb(canvas, { still });
          setReady(true);
        } catch {
          /* no WebGL: the CSS orb stays */
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      near.stop();
      orbRef.current?.dispose();
      orbRef.current = null;
    };
  }, []);

  // Listen to the form.
  useEffect(() => {
    const form = document.getElementById(formId);
    if (!form) return;
    let quiet = 0;
    const onInput = (e: Event) => {
      const radio = (e.target as HTMLInputElement).type === "radio";
      orbRef.current?.pulse(radio ? 0.5 : 0.22);
      setMood((m) => (m === "sending" || m === "sent" ? m : "typing"));
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => setMood((m) => (m === "typing" ? "focus" : m)), 1400);
    };
    const onFocus = () => {
      orbRef.current?.setBase(0.32);
      setMood((m) => (m === "idle" || m === "sent" || m === "error" ? "focus" : m));
    };
    const onBlur = () => {
      window.setTimeout(() => {
        if (!form.contains(document.activeElement)) {
          orbRef.current?.setBase(0.15);
          setMood((m) => (m === "focus" || m === "typing" ? "idle" : m));
        }
      }, 0);
    };
    form.addEventListener("input", onInput);
    form.addEventListener("focusin", onFocus);
    form.addEventListener("focusout", onBlur);
    return () => {
      window.clearTimeout(quiet);
      form.removeEventListener("input", onInput);
      form.removeEventListener("focusin", onFocus);
      form.removeEventListener("focusout", onBlur);
    };
  }, [formId]);

  // Follow the send.
  useEffect(() => {
    const orb = orbRef.current;
    if (status === "sending") {
      orb?.setBase(0.75);
      setMood("sending");
    } else if (status === "sent") {
      orb?.setBase(0.15);
      orb?.bloom();
      setMood("sent");
    } else if (status === "error") {
      orb?.setBase(0.15);
      orb?.pulse(0.4);
      setMood("error");
    }
  }, [status]);

  return (
    <div className="flex flex-col items-start gap-5">
      <div className="relative aspect-square w-[min(100%,18rem)]">
        {/* the still orb, shown until (or instead of) the live one */}
        <div
          aria-hidden
          className={`absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#F7B5E5,#E73CC5_30%,#7303B5_65%,#4E028E)] transition-opacity duration-700 ${
            ready ? "opacity-0" : "opacity-100"
          }`}
        />
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      </div>
      <p className="eyebrow flex items-center gap-2.5 text-mid" aria-hidden>
        <span className={`h-1.5 w-1.5 rounded-full bg-accent ${mood === "typing" || mood === "sending" ? "animate-pulse" : ""}`} />
        {CAPTION[mood]}
      </p>
    </div>
  );
}
