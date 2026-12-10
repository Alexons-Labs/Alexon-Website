import * as THREE from "three";

/**
 * The 404 scene: "404" written in particles that have come apart and drift
 * like a broken signal. Wherever the pointer goes, the particles near it
 * gather back into the digits, as if a torch were piecing the page together.
 * With no pointer (touch, or a still mouse) the torch wanders on its own.
 */
export function mountLost404(canvas: HTMLCanvasElement, { still = false }: { still?: boolean } = {}) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 10;

  // ---- Sample "404" from a canvas ------------------------------------------------------
  const probe = document.querySelector(".display");
  const family = probe ? getComputedStyle(probe).fontFamily : "sans-serif";
  const off = document.createElement("canvas");
  off.width = 900;
  off.height = 380;
  const ctx = off.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `700 340px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("404", 450, 200);
  const { data } = ctx.getImageData(0, 0, off.width, off.height);
  const filled: [number, number][] = [];
  for (let y = 0; y < off.height; y += 2) {
    for (let x = 0; x < off.width; x += 2) {
      if (data[(y * off.width + x) * 4 + 3] > 128) filled.push([x, y]);
    }
  }

  const COUNT = Math.min(filled.length * 3, small ? 6000 : 12000);
  const unit = (small ? 3.1 : 6.6) / off.width;
  const target = new Float32Array(COUNT * 3);
  const drift = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const [px, py] = filled[(Math.random() * filled.length) | 0];
    const x = (px - off.width / 2 + Math.random() * 2) * unit;
    const y = -(py - off.height / 2 + Math.random() * 2) * unit;
    target.set([x, y, (Math.random() - 0.5) * 0.25], i * 3);
    // scattered: thrown out from where it belongs, more sideways than up
    const a = Math.random() * Math.PI * 2;
    const r = (0.6 + Math.pow(Math.random(), 1.5) * 3.2) * (small ? 0.5 : 0.85);
    drift.set([x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 0.8, (Math.random() - 0.5) * 3], i * 3);
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(target, 3));
  geo.setAttribute("aDrift", new THREE.BufferAttribute(drift, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

  const uniforms = {
    uTime: { value: 0 },
    uTorch: { value: new THREE.Vector2(0, 0) },
    uRadius: { value: small ? 1.3 : 2.2 },
    uSize: { value: (small ? 40 : 46) * renderer.getPixelRatio() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aDrift; attribute float aSeed;
      uniform float uTime; uniform vec2 uTorch; uniform float uRadius; uniform float uSize;
      varying float vG; varying float vSeed;
      void main() {
        vSeed = aSeed;
        float d = distance(position.xy, uTorch);
        // gathered near the torch; a faint ghost of the digits everywhere else
        float g = smoothstep(uRadius, uRadius * 0.25, d);
        g = max(g, 0.08 + 0.05 * sin(uTime * 0.7 + aSeed * 6.28));
        vec3 loose = aDrift + vec3(
          sin(uTime * 0.3 + aSeed * 40.0),
          cos(uTime * 0.25 + aSeed * 30.0),
          sin(uTime * 0.2 + aSeed * 20.0)) * 0.35;
        vec3 p = mix(loose, position, g * g * (3.0 - 2.0 * g));
        // a little static on the gathered digits
        p.x += sin(uTime * 23.0 + aSeed * 91.0) * 0.012 * g;
        vG = g;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.35 + aSeed * 0.65) / -mv.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vG; varying float vSeed;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = smoothstep(0.5, 0.0, d);
        vec3 loose = vec3(0.451, 0.012, 0.710);
        vec3 found = mix(vec3(0.906, 0.235, 0.773), vec3(1.0, 0.92, 0.98), step(0.6, vSeed));
        vec3 col = mix(loose, found, vG);
        gl_FragColor = vec4(col, glow * (0.35 + 0.65 * vG));
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.position.set(small ? 0 : 2.3, small ? 1.7 : 1.0, 0);
  scene.add(points);

  // ---- Torch: the pointer, or a slow wander when there is none ---------------------------
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();
  const torch = new THREE.Vector2(-6, 0);
  let lastMove = -Infinity;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    lastMove = performance.now();
  };

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  let frame = 0;
  let visible = false;
  const t0 = performance.now();
  const render = () => {
    const now = performance.now();
    const t = still ? 3 : (now - t0) / 1000;
    let goal: THREE.Vector2;
    if (now - lastMove < 2500) {
      ray.setFromCamera(ndc, camera);
      ray.ray.intersectPlane(plane, hit);
      goal = new THREE.Vector2(hit.x - points.position.x, hit.y - points.position.y);
    } else {
      // wander across the digits in a slow figure of eight
      const span = small ? 1.3 : 2.8;
      goal = new THREE.Vector2(Math.sin(t * 0.35) * span, Math.sin(t * 0.7) * 0.7);
    }
    torch.lerp(goal, still ? 1 : 0.08);
    uniforms.uTorch.value.copy(torch);
    uniforms.uTime.value = t;
    renderer.render(scene, camera);
  };
  const loop = () => {
    render();
    if (visible && !document.hidden && !still) frame = requestAnimationFrame(loop);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) play();
  });
  const ro = new ResizeObserver(() => {
    resize();
    render();
  });
  const onVis = () => !document.hidden && visible && play();

  resize();
  ro.observe(canvas);
  io.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onVis);

  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onVis);
    geo.dispose();
    mat.dispose();
    renderer.dispose();
  };
}
