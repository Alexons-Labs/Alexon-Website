import * as THREE from "three";
import { LOGO_VIEWBOX, MARK } from "@/lib/logo";

/**
 * The Alexons mark assembled from glowing particles.
 *
 * Points are sampled from the filled logo path on an offscreen 2D canvas,
 * then each one flies in from a scattered start position to its place in the
 * mark, keeps breathing gently, and is pushed aside by the pointer.
 *
 * Returns a cleanup function. `onReady` fires after the first frame so the
 * caller can fade out its static fallback.
 */
export function mountParticleLogo(
  canvas: HTMLCanvasElement,
  { delay = 0, onReady }: { delay?: number; onReady?: () => void } = {},
) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 768;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // ---- Sample the mark into points ----------------------------------------
  const [vx, vy, vw, vh] = LOGO_VIEWBOX.split(" ").map(Number);
  const S = 400;
  const scale = S / Math.max(vw, vh);
  const off = document.createElement("canvas");
  off.width = Math.ceil(vw * scale);
  off.height = Math.ceil(vh * scale);
  const ctx = off.getContext("2d", { willReadFrequently: true })!;
  ctx.setTransform(scale, 0, 0, scale, -vx * scale, -vy * scale);
  ctx.fill(new Path2D(MARK));
  const { data, width, height } = ctx.getImageData(0, 0, off.width, off.height);

  const filled: [number, number][] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 128) filled.push([x, y]);
    }
  }

  const COUNT = Math.min(filled.length, small ? 4500 : 9000);
  const span = small ? 3.9 : 4.6; // world units across the mark's longer side
  const unit = span / Math.max(width, height);

  const target = new Float32Array(COUNT * 3);
  const start = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i += 1) {
    const [px, py] = filled[Math.floor(Math.random() * filled.length)];
    target[i * 3] = (px - width / 2) * unit + (Math.random() - 0.5) * unit * 2;
    target[i * 3 + 1] = -(py - height / 2) * unit + (Math.random() - 0.5) * unit * 2;
    target[i * 3 + 2] = (Math.random() - 0.5) * 0.35;

    const r = 6 + Math.random() * 6;
    const a = Math.random() * Math.PI * 2;
    start[i * 3] = Math.cos(a) * r;
    start[i * 3 + 1] = Math.sin(a) * r * 0.6;
    start[i * 3 + 2] = (Math.random() - 0.5) * 8;
    seed[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(target, 3));
  geometry.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: reduced ? 1 : 0 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uSize: { value: (small ? 60 : 72) * renderer.getPixelRatio() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aStart;
      attribute float aSeed;
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uMouse;
      uniform float uSize;
      varying float vSeed;
      varying float vAlpha;

      float easeOutCubic(float t) { return 1.0 - pow(1.0 - t, 3.0); }

      void main() {
        vSeed = aSeed;
        float local = clamp((uProgress - aSeed * 0.35) / 0.65, 0.0, 1.0);
        float k = easeOutCubic(local);
        vec3 p = mix(aStart, position, k);

        // breathe
        float t = uTime * 0.6 + aSeed * 6.2831;
        p += vec3(sin(t) * 0.03, cos(t * 1.3) * 0.03, sin(t * 0.7) * 0.08) * k;

        // pointer pushes particles aside
        vec2 d = p.xy - uMouse.xy;
        float dist = length(d);
        float push = smoothstep(0.9, 0.0, dist) * 0.55 * k;
        p.xy += normalize(d + 1e-4) * push;
        p.z += push * 0.6;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.35 + aSeed * 0.65) / -mv.z;
        vAlpha = mix(0.25, 1.0, k);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vSeed;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float glow = smoothstep(0.5, 0.0, d);
        vec3 white = vec3(1.0);
        vec3 petal = vec3(0.969, 0.710, 0.898);
        vec3 col = mix(white, petal, step(0.55, vSeed));
        gl_FragColor = vec4(col, glow * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  const group = new THREE.Group();
  group.add(points);
  // Sit a little high so the "Now live" tag never covers the flourish.
  group.position.y = small ? 0.35 : 0.15;
  scene.add(group);

  // ---- Interaction ---------------------------------------------------------
  const pointer = new THREE.Vector2(99, 99);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    pointer.set(nx, ny);
    tilt.tx = Math.max(-1, Math.min(1, nx)) * 0.25;
    tilt.ty = Math.max(-1, Math.min(1, ny)) * 0.18;
  };
  const onLeave = () => pointer.set(99, 99);

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  // ---- Loop ----------------------------------------------------------------
  const t0 = performance.now();
  let frame = 0;
  let visible = true;
  let ready = false;
  const begin = performance.now() + delay;

  const render = () => {
    const now = performance.now();
    uniforms.uTime.value = (performance.now() - t0) / 1000;
    if (!reduced) {
      uniforms.uProgress.value = Math.min(1, Math.max(0, (now - begin) / 2200));
    }

    if (Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1) {
      ray.setFromCamera(pointer, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        group.worldToLocal(hit);
        uniforms.uMouse.value.lerp(hit, 0.2);
      }
    } else {
      uniforms.uMouse.value.lerp(new THREE.Vector3(99, 99, 0), 0.05);
    }

    tilt.x += (tilt.tx - tilt.x) * 0.05;
    tilt.y += (tilt.ty - tilt.y) * 0.05;
    group.rotation.y = tilt.x;
    group.rotation.x = -tilt.y;

    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady?.();
    }
  };

  const loop = () => {
    render();
    if (visible && !document.hidden && !reduced) frame = requestAnimationFrame(loop);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  };

  const ro = new ResizeObserver(() => {
    resize();
    if (reduced) render();
  });
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play();
  });
  const onVisibility = () => !document.hidden && visible && play();

  resize();
  ro.observe(canvas);
  io.observe(canvas);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", onVisibility);
  play();

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
