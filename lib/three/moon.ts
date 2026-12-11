import * as THREE from "three";

/**
 * A realistic moon for the mountain world. Parts 1 to 5 are on by default;
 * `?moon=1,2,6` picks parts for a preview, `?moon=0` shows the old moon:
 *   1 surface: a lit sphere with maria, craters and limb darkening
 *   2 phase:   the real phase for today's date, with earthshine on the dark side
 *   3 halo:    a wide, faint atmospheric glow, warmer when the moon is low
 *   4 water:   a moonlit glitter path on the river (handled by the caller)
 *   5 clouds:  thin clouds drifting across the moon
 *   6 daylight: a pale moon in the dusk and dawn sky
 * Everything is drawn once into small canvases; nothing is downloaded.
 */

const SYNODIC = 29.530588853;
const NEW_MOON_EPOCH = Date.UTC(2000, 0, 6, 18, 14);

/** Never show less than this much of the disc lit, so the moon always reads. */
const MIN_LIT = 0.4;

/**
 * Phase angle in radians: 0 new, PI full. Follows the real calendar, held to
 * at least MIN_LIT lit (waxing stays waxing). `?moonphase=0..1` overrides
 * it exactly, for previews (0.5 is full).
 */
export function moonPhaseAngle(now = Date.now()) {
  const q = new URLSearchParams(window.location.search).get("moonphase");
  if (q !== null && !Number.isNaN(Number(q))) return (((Number(q) % 1) + 1) % 1) * Math.PI * 2;
  const f = ((((now - NEW_MOON_EPOCH) / 864e5) % SYNODIC) + SYNODIC) % SYNODIC / SYNODIC;
  const a = f * Math.PI * 2;
  const a0 = Math.acos(1 - 2 * MIN_LIT);
  return Math.min(Math.PI * 2 - a0, Math.max(a0, a));
}

function hash(x: number, y: number, s: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s);
  const b = hash(xi + 1, yi, s);
  const c = hash(xi, yi + 1, s);
  const d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, s: number, oct: number) {
  let t = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    t += vnoise(x * f, y * f, s + i) * amp;
    f *= 2;
    amp *= 0.5;
  }
  return t;
}

/** Albedo map of the near side: bright highlands, dark maria, craters with rays. */
function moonSurface(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  // Maria roughly where they sit on the real near side (upper left heavy).
  const maria: [number, number, number][] = [
    [0.34, 0.36, 0.13], [0.24, 0.52, 0.12], [0.46, 0.45, 0.09], [0.56, 0.32, 0.08],
    [0.66, 0.47, 0.08], [0.36, 0.64, 0.09], [0.57, 0.6, 0.05], [0.74, 0.36, 0.05],
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let mare = 0;
      for (const [mx, my, mr] of maria) {
        const w = mr * (0.75 + fbm(u * 6, v * 6, 3, 3) * 0.6);
        const d = Math.hypot(u - mx, v - my);
        mare = Math.max(mare, 1 - Math.min(1, Math.max(0, (d - w * 0.55) / (w * 0.6))));
      }
      const grain = fbm(u * 40, v * 40, 9, 4);
      const broad = fbm(u * 8, v * 8, 5, 4);
      let l = 0.78 + (broad - 0.5) * 0.16 + (grain - 0.5) * 0.12;
      l = l * (1 - mare * 0.3);
      const k = (y * size + x) * 4;
      img.data[k] = l * 255 * 1.0;
      img.data[k + 1] = l * 255 * 0.985;
      img.data[k + 2] = l * 255 * 0.96;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Craters: a dark floor, a bright rim on the lit side, a few with rays.
  const rnd = (i: number) => hash(i, i * 1.7, 42);
  for (let i = 0; i < 70; i++) {
    const x = (0.12 + rnd(i) * 0.76) * size;
    const y = (0.12 + rnd(i + 100) * 0.76) * size;
    const r = (0.006 + Math.pow(rnd(i + 200), 3) * 0.05) * size;
    const floor = g.createRadialGradient(x, y, 0, x, y, r);
    floor.addColorStop(0, "rgba(40,38,36,0.22)");
    floor.addColorStop(0.75, "rgba(40,38,36,0.12)");
    floor.addColorStop(1, "rgba(40,38,36,0)");
    g.fillStyle = floor;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(255,252,245,0.2)";
    g.lineWidth = Math.max(1, r * 0.18);
    g.beginPath();
    g.arc(x, y, r * 0.92, Math.PI * 0.9, Math.PI * 1.9);
    g.stroke();
  }
  // Two bright ray craters (like Tycho and Copernicus).
  for (const [cx, cy, len] of [[0.5, 0.82, 0.22], [0.42, 0.47, 0.12]] as const) {
    const x = cx * size;
    const y = cy * size;
    for (let j = 0; j < 22; j++) {
      const a = hash(j, cx, 7) * Math.PI * 2;
      const l = len * size * (0.4 + hash(j, cy, 8) * 0.8);
      const grad = g.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
      grad.addColorStop(0, "rgba(255,255,250,0.16)");
      grad.addColorStop(1, "rgba(255,255,250,0)");
      g.strokeStyle = grad;
      g.lineWidth = size * 0.006;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    g.fillStyle = "rgba(255,255,250,0.5)";
    g.beginPath();
    g.arc(x, y, size * 0.008, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.1, "rgba(255,255,255,0.3)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.1)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.025)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cloudTexture(seed: number) {
  const w = 512;
  const h = 160;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const shape = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const n = fbm(u * 5 + seed, v * 2.2 + seed, seed, 5);
      const a = Math.max(0, (n - 0.42) * 2.6) * shape * shape;
      const k = (y * w + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
      img.data[k + 3] = Math.min(255, a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export type MoonParts = Set<number>;

export function createMoon(scene: THREE.Scene, parts: MoonParts) {
  const group = new THREE.Group();
  scene.add(group);
  const DIST = 1900;
  const SIZE = 92;

  const surface = moonSurface(512);
  const discMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uMap: { value: surface },
      uPhase: { value: Math.PI },
      uBright: { value: 2.6 },
      uEarth: { value: 0 },
      uOpacity: { value: 1 },
      uTint: { value: new THREE.Color(1, 0.97, 0.92) },
      uAdd: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uPhase, uBright, uEarth, uOpacity, uAdd; uniform vec3 uTint;
      varying vec2 vUv;
      void main(){
        vec2 p=vUv*2.0-1.0;
        float r=length(p);
        if(r>1.0) discard;
        vec3 n=vec3(p, sqrt(max(0.0,1.0-r*r)));
        // the sphere's texture, bent slightly toward the limb
        vec2 tuv=0.5+p*0.5*mix(1.0,0.86,r*r);
        vec3 alb=texture2D(uMap,tuv).rgb;
        vec3 L=normalize(vec3(sin(uPhase),0.0,-cos(uPhase)));
        float d=dot(n,L);
        // The moon looks flat when full (Lommel-Seeliger), with a soft terminator.
        float lit=smoothstep(-0.04,0.06,d)*mix(0.82,1.0,n.z)*(0.75+0.25*clamp(d*3.0,0.0,1.0));
        vec3 col=alb*uTint*(lit*uBright+uEarth*(1.0-lit));
        float edge=smoothstep(1.0,0.965,r);
        // the unlit side is only a little darker than the sky glow behind it
        float a=edge*uOpacity*mix(0.5,1.0,lit);
        // blending decides the rest: at night it hides the stars behind it,
        // in a bright sky it only adds light (see setLook)
        gl_FragColor=vec4(col, a);
      }`,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), discMat);
  disc.renderOrder = 2;
  disc.frustumCulled = false;
  group.add(disc);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTexture(),
      color: new THREE.Color(0.9, 0.93, 1),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  );
  halo.scale.setScalar(SIZE * 9);
  halo.renderOrder = 1;
  halo.visible = parts.has(3);
  group.add(halo);

  const clouds: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; off: number; y: number; speed: number }[] = [];
  if (parts.has(5)) {
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: cloudTexture(i * 3.1 + 1),
        transparent: true,
        depthWrite: false,
        fog: false,
        color: new THREE.Color(0.32, 0.34, 0.46),
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 5.5, SIZE * 1.7), mat);
      mesh.renderOrder = 3;
      mesh.frustumCulled = false;
      group.add(mesh);
      clouds.push({ mesh, mat, off: i * 0.55, y: i % 2 ? -0.4 : 0.5, speed: 0.005 + i * 0.002 });
    }
  }

  const dir = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  let strength = 0;

  return {
    /** opacity 0..1; elevation in degrees; daylight true when the sky is bright */
    setLook(opacity: number, elevDeg: number, daylight: boolean) {
      strength = opacity;
      const phase = parts.has(2) ? moonPhaseAngle() : Math.PI;
      discMat.uniforms.uPhase.value = phase;
      discMat.uniforms.uEarth.value = parts.has(2) ? 0.14 : 0;
      discMat.uniforms.uOpacity.value = opacity * (daylight ? 0.45 : 1);
      discMat.uniforms.uAdd.value = daylight ? 1 : 0;
      const blend = daylight ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (discMat.blending !== blend) {
        discMat.blending = blend;
        discMat.needsUpdate = true;
      }
      discMat.uniforms.uBright.value = daylight ? 1.1 : 2.6;
      // low moons are warmer, through more air
      const warm = THREE.MathUtils.clamp(1 - elevDeg / 25, 0, 1);
      discMat.uniforms.uTint.value.setRGB(1, 0.97 - warm * 0.07, 0.92 - warm * 0.16);
      const lit = (1 - Math.cos(phase)) / 2;
      halo.material.opacity = opacity * (daylight ? 0.15 : 0.35 + lit * 0.65);
      halo.material.color.setRGB(0.9 + warm * 0.1, 0.93 - warm * 0.03, 1 - warm * 0.22);
      for (const c of clouds) c.mat.opacity = daylight ? 0.2 : 0.6;
      group.visible = opacity > 0.01;
    },
    update(camera: THREE.Camera, toMoon: THREE.Vector3, t: number) {
      if (!group.visible) return;
      dir.copy(toMoon).normalize();
      disc.position.copy(camera.position).addScaledVector(dir, DIST);
      disc.quaternion.copy(camera.quaternion);
      halo.position.copy(disc.position);
      if (clouds.length) {
        right.set(1, 0, 0).applyQuaternion(camera.quaternion);
        up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        for (const c of clouds) {
          const x = (((c.off + t * c.speed) % 1) - 0.5) * SIZE * 14;
          c.mesh.position.copy(camera.position).addScaledVector(dir, DIST - 60).addScaledVector(right, x).addScaledVector(up, c.y * SIZE);
          c.mesh.quaternion.copy(camera.quaternion);
          // brighter where the cloud passes the moon
          const near = Math.exp(-(x * x) / (SIZE * SIZE * 6));
          c.mat.color.setRGB(0.26 + near * 0.5 * strength, 0.28 + near * 0.5 * strength, 0.38 + near * 0.45 * strength);
        }
      }
    },
  };
}
