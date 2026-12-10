import * as THREE from "three";

/**
 * One cloud of particles that re-forms into a shape for each service:
 *
 *   0  Artificial Intelligence    a neural sphere: nodes and the links between them
 *   1  Software & Digital Products  a browser window with its page laid out
 *   2  Automation                 an endless knotted loop
 *   3  Experimentation            a lab flask, bubbling
 *   4  Video Editing              a play button inside a ring
 *
 * Every shape is generated in code. All five are uploaded once as attributes;
 * the scroll position sets a continuous stage (0 to 4) and the vertex shader
 * blends the two neighbouring shapes, each particle a little after the last,
 * so a change ripples through the cloud and swirls out a little mid-way.
 */
export type MorphHandle = {
  setStage: (s: number) => void;
  dispose: () => void;
};

type V3 = [number, number, number];
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

// ---- Shapes: each returns N points, roughly inside a radius of 1.7 --------------

function neural(n: number): V3[] {
  const nodes: V3[] = [];
  for (let i = 0; i < 46; i++) {
    // nodes spread through a sphere, a little denser near the shell
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(rnd());
    const r = 1.55 * Math.cbrt(0.35 + 0.65 * Math.random());
    nodes.push([r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u)]);
  }
  const links: [V3, V3][] = [];
  nodes.forEach((a) => {
    const near = nodes
      .filter((b) => b !== a)
      .sort((p, q) => dist(a, p) - dist(a, q))
      .slice(0, 3);
    near.forEach((b) => links.push([a, b]));
  });
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    if (k < 0.32) {
      // node: a tight bright cluster
      const c = nodes[(Math.random() * nodes.length) | 0];
      out.push([c[0] + rnd(0.06), c[1] + rnd(0.06), c[2] + rnd(0.06)]);
    } else if (k < 0.82) {
      // link
      const [a, b] = links[(Math.random() * links.length) | 0];
      const t = Math.random();
      out.push([a[0] + (b[0] - a[0]) * t + rnd(0.012), a[1] + (b[1] - a[1]) * t + rnd(0.012), a[2] + (b[2] - a[2]) * t + rnd(0.012)]);
    } else {
      // faint shell
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(rnd());
      const r = 1.7;
      out.push([r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u)]);
    }
  }
  return out;
}

function dist(a: V3, b: V3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function browser(n: number): V3[] {
  const W = 3.4;
  const H = 2.3;
  const out: V3[] = [];
  const edge = (t: number): [number, number] => {
    // perimeter of the window, t in 0..1
    const per = 2 * (W + H);
    let d = t * per;
    if (d < W) return [-W / 2 + d, H / 2];
    d -= W;
    if (d < H) return [W / 2, H / 2 - d];
    d -= H;
    if (d < W) return [W / 2 - d, -H / 2];
    d -= W;
    return [-W / 2, -H / 2 + d];
  };
  const box = (x0: number, y0: number, w: number, h: number): [number, number] => [x0 + Math.random() * w, y0 - Math.random() * h];
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    let p: [number, number];
    if (k < 0.24) p = edge(Math.random());
    else if (k < 0.3) p = [-W / 2 + Math.random() * W, H / 2 - 0.3]; // toolbar rule
    else if (k < 0.34) {
      const dot = (Math.random() * 3) | 0; // window buttons
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.055;
      p = [-W / 2 + 0.18 + dot * 0.16 + Math.cos(a) * r, H / 2 - 0.15 + Math.sin(a) * r];
    } else if (k < 0.37) p = box(-0.6, H / 2 - 0.09, 1.6, 0.12); // address bar
    else if (k < 0.55) p = box(-W / 2 + 0.25, H / 2 - 0.5, 1.5, 0.11); // headline
    else if (k < 0.62) p = box(-W / 2 + 0.25, H / 2 - 0.72, 1.1, 0.07); // sub line
    else if (k < 0.72) p = box(-W / 2 + 0.25, H / 2 - 0.95, 0.6, 0.16); // button
    else if (k < 0.82) p = box(0.15, H / 2 - 0.5, 1.3, 0.75); // hero image
    else {
      const card = (Math.random() * 3) | 0; // three cards along the bottom
      p = box(-W / 2 + 0.25 + card * 1.0, -0.15, 0.85, 0.8);
    }
    out.push([p[0], p[1], rnd(0.04)]);
  }
  // seen at a slight angle, like a screen on a desk
  const ry = -0.38;
  const rx = 0.16;
  return out.map(([x, y, z]) => {
    const x1 = x * Math.cos(ry) + z * Math.sin(ry);
    const z1 = -x * Math.sin(ry) + z * Math.cos(ry);
    const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
    const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
    return [x1, y2, z2];
  });
}

function knot(n: number): V3[] {
  // a (2,3) torus knot with a round tube
  const P = 2;
  const Q = 3;
  const at = (t: number): V3 => {
    const r = 0.95 + 0.42 * Math.cos(Q * t);
    return [r * Math.cos(P * t), 0.42 * Math.sin(Q * t), r * Math.sin(P * t)];
  };
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.random() * Math.PI * 2;
    const c = at(t);
    const d = at(t + 0.001);
    const tan = norm([d[0] - c[0], d[1] - c[1], d[2] - c[2]]);
    const a = norm(cross(tan, [0, 1, 0]));
    const b = cross(tan, a);
    const ang = Math.random() * Math.PI * 2;
    const r = 0.17 * Math.sqrt(0.6 + 0.4 * Math.random());
    out.push([
      (c[0] + (a[0] * Math.cos(ang) + b[0] * Math.sin(ang)) * r) * 1.15,
      (c[1] + (a[1] * Math.cos(ang) + b[1] * Math.sin(ang)) * r) * 1.15 + 0.1,
      (c[2] + (a[2] * Math.cos(ang) + b[2] * Math.sin(ang)) * r) * 1.15,
    ]);
  }
  // tip it toward the viewer so the loops read
  const rx = 0.95;
  return out.map(([x, y, z]) => [x, y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)]);
}

function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function flask(n: number): V3[] {
  // radius of the glass at height y (an Erlenmeyer profile)
  const radius = (y: number) => {
    if (y > 0.55) return y > 1.45 ? 0.36 : 0.3; // neck, with a lip at the top
    return 0.3 + ((0.55 - y) / 2.05) * 1.05;
  };
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    if (k < 0.58) {
      // the glass
      const y = -1.5 + Math.random() * 3.0;
      const a = Math.random() * Math.PI * 2;
      const r = radius(y);
      out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    } else if (k < 0.66) {
      // the base
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radius(-1.5);
      out.push([Math.cos(a) * r, -1.5, Math.sin(a) * r]);
    } else if (k < 0.78) {
      // the liquid's surface
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radius(-0.55) * 0.97;
      out.push([Math.cos(a) * r, -0.55, Math.sin(a) * r]);
    } else {
      // bubbles rising through the liquid and out of the neck
      const b = (Math.random() * 14) | 0;
      const by = -1.35 + (b / 14) * 3.3;
      const br = 0.05 + ((b * 7) % 5) * 0.025;
      const bx = Math.sin(b * 2.3) * Math.min(0.55, radius(by) * 0.6);
      const bz = Math.cos(b * 1.7) * Math.min(0.3, radius(by) * 0.4);
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(rnd());
      out.push([bx + br * Math.sin(v) * Math.cos(u), by + br * Math.cos(v), bz + br * Math.sin(v) * Math.sin(u)]);
    }
  }
  return out;
}

function play(n: number): V3[] {
  const out: V3[] = [];
  // the play triangle, pointing right, centred on its own centroid
  const A: [number, number] = [-0.55, 0.75];
  const B: [number, number] = [-0.55, -0.75];
  const C: [number, number] = [0.85, 0];
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    if (k < 0.45) {
      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const x = A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v;
      const y = A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v;
      out.push([x, y, rnd(0.12)]);
    } else if (k < 0.85) {
      // the ring
      const a = Math.random() * Math.PI * 2;
      const r = 1.6 + rnd(0.05);
      out.push([Math.cos(a) * r, Math.sin(a) * r, rnd(0.06)]);
    } else {
      // a timeline scrubbing along the bottom of the ring
      const x = -1.3 + Math.random() * 2.6;
      const done = x < 0.25;
      if (!done && Math.random() < 0.6) {
        out.push([-1.3 + Math.random() * 1.55, -2.05 + rnd(0.02), 0]);
      } else out.push([x, -2.05 + rnd(0.02), 0]);
    }
  }
  return out.map(([x, y, z]) => [x, y + 0.15, z]);
}

// ---- Scene ----------------------------------------------------------------------------

export function mountServiceMorph(canvas: HTMLCanvasElement, { onReady }: { onReady?: () => void } = {}): MorphHandle {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const N = small ? 5000 : 9000;
  const shapes = [neural(N), browser(N), knot(N), flask(N), play(N)];
  const geo = new THREE.BufferGeometry();
  shapes.forEach((s, i) => {
    const arr = new Float32Array(N * 3);
    s.forEach((p, j) => arr.set(p, j * 3));
    geo.setAttribute(i === 0 ? "position" : `aS${i}`, new THREE.BufferAttribute(arr, 3));
  });
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) seed[i] = Math.random();
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

  const uniforms = {
    uTime: { value: 0 },
    uStage: { value: 0 },
    uSize: { value: (small ? 46 : 54) * renderer.getPixelRatio() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aS1; attribute vec3 aS2; attribute vec3 aS3; attribute vec3 aS4;
      attribute float aSeed;
      uniform float uTime; uniform float uStage; uniform float uSize;
      varying float vSeed; varying float vA; varying float vY;

      vec3 shape(int i) {
        if (i <= 0) return position;
        if (i == 1) return aS1;
        if (i == 2) return aS2;
        if (i == 3) return aS3;
        return aS4;
      }

      void main() {
        vSeed = aSeed;
        int i = int(floor(uStage));
        float f = uStage - float(i);
        // each particle sets off a little after the one before it
        float k = smoothstep(aSeed * 0.4, aSeed * 0.4 + 0.6, f);
        vec3 a = shape(i);
        vec3 b = shape(min(i + 1, 4));
        vec3 p = mix(a, b, k);

        // mid-flight, swirl out around the vertical axis
        float fly = sin(k * 3.14159);
        float ang = fly * (1.2 + aSeed * 1.6);
        p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz;
        p += normalize(p + 1e-4) * fly * (0.35 + aSeed * 0.5);

        // breathe
        float t = uTime * 0.7 + aSeed * 6.2831;
        p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.012;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.35 + aSeed * 0.65) / -mv.z;
        vA = 0.55 + 0.45 * (1.0 - fly);
        vY = p.y;
      }`,
    fragmentShader: /* glsl */ `
      varying float vSeed; varying float vA; varying float vY;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = smoothstep(0.5, 0.0, d);
        // brand gradient from violet at the bottom to petal pink at the top
        vec3 violet = vec3(0.451, 0.012, 0.710);
        vec3 magenta = vec3(0.906, 0.235, 0.773);
        vec3 petal = vec3(0.969, 0.710, 0.898);
        float h = clamp(vY * 0.3 + 0.5, 0.0, 1.0);
        vec3 col = h < 0.5 ? mix(violet, magenta, h * 2.0) : mix(magenta, petal, h * 2.0 - 1.0);
        col = mix(col, vec3(1.0), step(0.82, vSeed) * 0.7);
        gl_FragColor = vec4(col * 0.9, glow * vA);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    tilt.tx = (e.clientX / window.innerWidth - 0.5) * 0.5;
    tilt.ty = (e.clientY / window.innerHeight - 0.5) * 0.3;
  };

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    // keep the shapes the same size in narrow frames
    camera.position.z = camera.aspect < 0.9 ? 9 / Math.max(0.55, camera.aspect / 0.9) : 9;
    camera.updateProjectionMatrix();
  };

  let stage = 0;
  let shown = 0;
  let frame = 0;
  let visible = false;
  let ready = false;
  const t0 = performance.now();
  let last = t0;

  const render = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    // glide toward the scroll's stage, independent of frame rate
    shown += (stage - shown) * (1 - Math.exp(-dt * 6));
    uniforms.uStage.value = shown;
    uniforms.uTime.value = t;
    tilt.x += (tilt.tx - tilt.x) * 0.05;
    tilt.y += (tilt.ty - tilt.y) * 0.05;
    group.rotation.y = Math.sin(t * 0.25) * 0.3 + tilt.x;
    group.rotation.x = tilt.y;
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady?.();
    }
  };
  const loop = () => {
    render();
    if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const playLoop = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) playLoop();
  });
  const ro = new ResizeObserver(() => {
    resize();
    render();
  });
  const onVis = () => !document.hidden && visible && playLoop();

  resize();
  ro.observe(canvas);
  io.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onVis);

  return {
    setStage: (s: number) => {
      stage = Math.min(4, Math.max(0, s));
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      geo.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
