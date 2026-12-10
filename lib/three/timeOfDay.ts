/**
 * The world keeps the visitor's own time. Four looks (night, dawn, day and
 * dusk) are pinned to hours of the local clock and blended in between, so
 * someone reading at 11pm flies through moonlight and someone at lunch
 * through a clear afternoon.
 *
 * `?time=night|dawn|day|dusk`, or an hour such as `?time=19.5`, overrides
 * the clock for previews.
 */

export type Look = {
  /** Direction of the main light (the sun, or the moon at night), degrees. */
  elev: number;
  az: number;
  turbidity: number;
  rayleigh: number;
  mie: number;
  mieG: number;
  /** Brightness of the sky dome itself; low at night so the moon can light it. */
  skyGain: number;
  clouds: number;
  exposure: number;
  fog: number;
  fogK: number;
  light: number;
  lightI: number;
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  envI: number;
  water: number;
  waterSun: number;
  flies: number;
  stars: number;
  moon: number;
  /** Sun disc in the sky (off at night, when the halo sprite is the moon). */
  disc: number;
  /** Bloom threshold: the noon sky is bright enough to flood a low one. */
  bloomT: number;
};

const NIGHT: Look = {
  elev: 10, az: 184,
  turbidity: 1.2, rayleigh: 1.8, mie: 0.0006, mieG: 0.7,
  skyGain: 0.012, clouds: 0.22, exposure: 0.6,
  fog: 0x121428, fogK: 0.9,
  light: 0x9fb2ff, lightI: 1.1,
  hemiSky: 0x3c4888, hemiGround: 0x05060c, hemiI: 0.4,
  envI: 1.4,
  water: 0x03040b, waterSun: 0x5d6c9c,
  flies: 1, stars: 1, moon: 1, disc: 0, bloomT: 1.6,
};

const DAWN: Look = {
  elev: 3, az: 212,
  turbidity: 2.6, rayleigh: 2.4, mie: 0.005, mieG: 0.92,
  skyGain: 1, clouds: 0.34, exposure: 0.48,
  fog: 0x6c6990, fogK: 0.95,
  light: 0xffc4ac, lightI: 2.8,
  hemiSky: 0x93a0d6, hemiGround: 0x141018, hemiI: 0.45,
  envI: 0.8,
  water: 0x0a0c1c, waterSun: 0xffd6c6,
  flies: 0.35, stars: 0.12, moon: 0, disc: 1, bloomT: 1.6,
};

const DAY: Look = {
  elev: 34, az: 164,
  turbidity: 1.8, rayleigh: 1.7, mie: 0.003, mieG: 0.8,
  skyGain: 0.55, clouds: 0.42, exposure: 0.34,
  fog: 0x6f7fae, fogK: 0.5,
  light: 0xfff0e2, lightI: 3.0,
  hemiSky: 0xbcc8ff, hemiGround: 0x2a2232, hemiI: 0.6,
  envI: 0.9,
  water: 0x0c1830, waterSun: 0xffffff,
  flies: 0, stars: 0, moon: 0, disc: 1, bloomT: 7,
};

/** The look the world was designed in. */
const DUSK: Look = {
  elev: 2.2, az: 148,
  turbidity: 3.2, rayleigh: 3.4, mie: 0.004, mieG: 0.94,
  skyGain: 1, clouds: 0.4, exposure: 0.5,
  fog: 0x5a4268, fogK: 1,
  light: 0xffa9b6, lightI: 3.2,
  hemiSky: 0x9c86c9, hemiGround: 0x140c18, hemiI: 0.45,
  envI: 0.75,
  water: 0x0d0716, waterSun: 0xffc6b0,
  flies: 1, stars: 0, moon: 0, disc: 1, bloomT: 1.6,
};

/** Hours of the local clock at which each look is at its fullest. */
const KEYS: [number, Look][] = [
  [0, NIGHT],
  [4.8, NIGHT],
  [6.0, DAWN],
  [6.7, DAWN],
  [9.0, DAY],
  [16.4, DAY],
  [18.0, DUSK],
  [18.8, DUSK],
  [20.3, NIGHT],
  [24, NIGHT],
];

const NAMED: Record<string, number> = { night: 23, dawn: 6.3, day: 13, dusk: 18.4 };

/** Local hour as a fraction (18.5 is 6:30pm), or the preview override. */
export function currentHour(): number {
  try {
    const q = new URLSearchParams(window.location.search).get("time");
    if (q) {
      if (q in NAMED) return NAMED[q];
      const n = Number(q);
      if (Number.isFinite(n)) return ((n % 24) + 24) % 24;
    }
  } catch {
    /* fall through to the clock */
  }
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

export function phaseName(hour: number): "Night" | "Dawn" | "Day" | "Dusk" {
  if (hour < 5.4 || hour >= 19.6) return "Night";
  if (hour < 7.8) return "Dawn";
  if (hour < 17.2) return "Day";
  return "Dusk";
}

const mixHex = (a: number, b: number, t: number) => {
  const ch = (s: number) => {
    const x = (a >> s) & 255;
    const y = (b >> s) & 255;
    return Math.round(x + (y - x) * t) << s;
  };
  return ch(16) | ch(8) | ch(0);
};

const COLOURS = new Set<keyof Look>(["fog", "light", "hemiSky", "hemiGround", "water", "waterSun"]);

/** The world's look at a given hour, blended smoothly between the keys. */
export function lookAt(hour: number): Look {
  let i = 0;
  while (i < KEYS.length - 2 && hour >= KEYS[i + 1][0]) i++;
  const [h0, a] = KEYS[i];
  const [h1, b] = KEYS[i + 1];
  const raw = h1 > h0 ? Math.min(1, Math.max(0, (hour - h0) / (h1 - h0))) : 0;
  const t = raw * raw * (3 - 2 * raw);
  const out = {} as Look;
  (Object.keys(a) as (keyof Look)[]).forEach((k) => {
    out[k] = COLOURS.has(k) ? mixHex(a[k], b[k], t) : a[k] + (b[k] - a[k]) * t;
  });
  // The night sky is far dimmer than the day sky: blend its brightness in log
  // space so the change reads as gradual rather than a sudden drop.
  out.skyGain = Math.exp(Math.log(a.skyGain) + (Math.log(b.skyGain) - Math.log(a.skyGain)) * t);
  return out;
}
