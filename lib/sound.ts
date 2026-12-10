/**
 * Site sound, synthesised with the Web Audio API: no audio files.
 * Off by default; the choice is remembered. Browsers only allow audio after a
 * user gesture, so the context is created or resumed from one.
 *
 *  - tick:    a soft high blip on hovering links and buttons
 *  - click:   a short pitched tap on press
 *  - whoosh:  filtered noise sweeping up, for page transitions
 *  - ambient: a slow, filtered pad chord underneath everything
 */
const KEY = "alexons-sound";

type Listener = (on: boolean) => void;
const listeners = new Set<Listener>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let pad: { gain: GainNode; stop: () => void } | null = null;
let enabled = false;
let noise: AudioBuffer | null = null;

export const isSoundOn = () => enabled;

export function subscribeSound(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function readSoundPreference() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function startPad() {
  const ac = ensure();
  if (!ac || !master || pad) return;
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.055, ac.currentTime + 2.5);
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 700;
  filter.Q.value = 0.7;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.06;
  lfoGain.gain.value = 380;
  lfo.connect(lfoGain).connect(filter.frequency);
  filter.connect(gain).connect(master);

  // D major 9 voicing, each note doubled and slightly detuned
  const notes = [73.42, 110, 146.83, 185, 220, 329.63];
  const oscs: OscillatorNode[] = [lfo];
  for (const f of notes) {
    for (const detune of [-6, 6]) {
      const o = ac.createOscillator();
      o.type = f < 120 ? "sine" : "triangle";
      o.frequency.value = f;
      o.detune.value = detune;
      const g = ac.createGain();
      g.gain.value = f < 120 ? 0.5 : 0.18;
      o.connect(g).connect(filter);
      oscs.push(o);
    }
  }
  oscs.forEach((o) => o.start());
  pad = {
    gain,
    stop: () => {
      const t = ac.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.8);
      oscs.forEach((o) => o.stop(t + 0.9));
    },
  };
}

function stopPad() {
  pad?.stop();
  pad = null;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode */
  }
  if (on) {
    startPad();
    click();
  } else stopPad();
  listeners.forEach((fn) => fn(on));
}

/** Called from a user gesture when the saved preference is "on". */
export function resumeSound() {
  if (enabled) startPad();
}

export function markSoundPreference(on: boolean) {
  enabled = on;
  listeners.forEach((fn) => fn(on));
}

function env(ac: AudioContext, peak: number, attack: number, release: number) {
  const g = ac.createGain();
  const t = ac.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  g.connect(master!);
  return g;
}

export function tick() {
  if (!enabled || !ctx || ctx.state !== "running") return;
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = 2200 + Math.random() * 300;
  o.connect(env(ctx, 0.035, 0.003, 0.05));
  o.start();
  o.stop(ctx.currentTime + 0.08);
}

export function click() {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const o = ac.createOscillator();
  o.type = "triangle";
  o.frequency.setValueAtTime(720, ac.currentTime);
  o.frequency.exponentialRampToValueAtTime(260, ac.currentTime + 0.09);
  o.connect(env(ac, 0.16, 0.004, 0.11));
  o.start();
  o.stop(ac.currentTime + 0.16);
}

export function whoosh() {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource();
  src.buffer = noise;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(300, ac.currentTime);
  bp.frequency.exponentialRampToValueAtTime(3200, ac.currentTime + 0.55);
  src.connect(bp).connect(env(ac, 0.22, 0.18, 0.5));
  src.start();
  src.stop(ac.currentTime + 0.8);
}
