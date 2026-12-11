import * as THREE from "three";

/**
 * The Work page's gallery: each project hangs as a screen in a dark corridor,
 * alternating left and right, and scrolling flies the camera past them.
 *
 * - Hovering a screen sends a ripple out from the pointer, with the colour
 *   channels parting a little in its wave.
 * - Scrolling fast bends the screens like paper; they settle when it stops.
 * - Clicking a screen calls `onOpen(index, rect)` with where it sits on the page.
 *
 * Screens fade in out of the dark ahead and fade out as the camera passes.
 */
export type GalleryHandle = {
  setProgress: (p: number) => void;
  dispose: () => void;
};

type Item = { image: string };

const GAP = 7.5;

export function mountWorkGallery(
  canvas: HTMLCanvasElement,
  {
    items,
    onFocus,
    onOpen,
    onReady,
  }: {
    items: Item[];
    onFocus?: (i: number) => void;
    onOpen?: (i: number, rect: { left: number; top: number; width: number; height: number }) => void;
    onReady?: () => void;
  },
): GalleryHandle {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(small ? 62 : 48, 1, 0.1, 80);

  const W = small ? 3.0 : 4.2;
  /** How far in front of a screen the camera holds while it is the focus. */
  const VIEW = small ? 7 : 7.5;
  const H = W * (9 / 16);
  const SIDE = small ? 0.6 : 2.3;

  // ---- Screens -----------------------------------------------------------------------
  const geo = new THREE.PlaneGeometry(W, H, 48, 27);
  const loader = new THREE.TextureLoader();

  const vertex = /* glsl */ `
    uniform float uBend; uniform float uHover; uniform vec2 uMouse; uniform float uTime; uniform float uAspect;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position;
      // paper bend from scroll speed: the edges lag behind the middle
      float nx = uv.x * 2.0 - 1.0;
      p.z -= uBend * nx * nx * 0.9;
      p.y += uBend * nx * nx * 0.15;
      // a soft swell under the ripple
      vec2 d = (uv - uMouse) * vec2(uAspect, 1.0);
      float r = length(d);
      p.z += sin(r * 22.0 - uTime * 7.0) * exp(-r * 3.5) * 0.06 * uHover;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`;
  const fragment = /* glsl */ `
    uniform sampler2D uTex; uniform vec2 uRepeat; uniform vec2 uOffset;
    uniform float uHover; uniform vec2 uMouse; uniform float uTime; uniform float uAspect;
    uniform float uAlpha; uniform float uBend;
    varying vec2 vUv;
    vec3 tex(vec2 uv) { return texture2D(uTex, uv * uRepeat + uOffset).rgb; }
    void main() {
      vec2 d = (vUv - uMouse) * vec2(uAspect, 1.0);
      float r = length(d);
      float wave = sin(r * 46.0 - uTime * 9.0) * exp(-r * 4.0) * uHover;
      vec2 dir = d / (r + 1e-4);
      dir.x /= uAspect;
      vec2 uv = vUv + dir * wave * 0.012;
      float split = abs(wave) * 0.008 + abs(uBend) * 0.006;
      vec3 c = vec3(tex(uv + dir * split).r, tex(uv).g, tex(uv - dir * split).b);
      // a thin bright frame
      vec2 e = min(vUv, 1.0 - vUv) * vec2(uAspect, 1.0);
      float edge = 1.0 - smoothstep(0.0, 0.012, min(e.x, e.y));
      c = mix(c, vec3(0.906, 0.235, 0.773), edge * (0.35 + 0.65 * uHover));
      gl_FragColor = vec4(c, uAlpha);
      #include <colorspace_fragment>
    }`;

  const screens = items.map((item, i) => {
    const uniforms = {
      uTex: { value: null as THREE.Texture | null },
      uRepeat: { value: new THREE.Vector2(1, 1) },
      uOffset: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uAspect: { value: W / H },
      uAlpha: { value: 0 },
      uBend: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // An optimised, resized copy from Next's image endpoint (WebP or AVIF where supported).
    const url = `/_next/image?url=${encodeURIComponent(item.image)}&w=1080&q=72`;
    loader.load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      // cover: crop the image to the screen's shape
      const img = t.image as { width: number; height: number };
      const ia = img.width / img.height;
      const sa = W / H;
      if (ia > sa) {
        uniforms.uRepeat.value.set(sa / ia, 1);
        uniforms.uOffset.value.set((1 - sa / ia) / 2, 0);
      } else {
        uniforms.uRepeat.value.set(1, ia / sa);
        uniforms.uOffset.value.set(0, (1 - ia / sa) / 2);
      }
      uniforms.uTex.value = t;
    });
    const mesh = new THREE.Mesh(geo, mat);
    const side = i % 2 === 0 ? -1 : 1;
    mesh.position.set(side * SIDE, small ? 0.75 : 0.55, -i * GAP);
    mesh.rotation.y = -side * (small ? 0.12 : 0.32);
    mesh.userData.index = i;
    mesh.visible = false; // until its texture arrives
    scene.add(mesh);
    return { mesh, uniforms, hover: 0 };
  });

  // ---- Dust, for depth -------------------------------------------------------------------
  const DUST = small ? 500 : 1100;
  const dpos = new Float32Array(DUST * 3);
  const LEN = items.length * GAP + 20;
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 22;
    dpos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    dpos[i * 3 + 2] = 8 - Math.random() * LEN;
  }
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  const dmat = new THREE.PointsMaterial({
    color: 0xe73cc5,
    size: 0.035,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dgeo, dmat);
  scene.add(dust);

  // ---- Camera path ------------------------------------------------------------------------
  const START = VIEW + 1;
  const END = -(items.length - 1) * GAP + VIEW;
  let target = 0;
  let progress = 0;
  let bend = 0;
  let focus = -1;

  // ---- Pointer --------------------------------------------------------------------------
  const ndc = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  let hovered: (typeof screens)[number] | null = null;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  const onLeave = () => ndc.set(9, 9);
  const corner = new THREE.Vector3();
  const onClick = (e: MouseEvent) => {
    // what is under the click or tap (touch has no hover)
    const cr = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - cr.left) / cr.width) * 2 - 1, -((e.clientY - cr.top) / cr.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(screens.map((s) => s.mesh).filter((m) => m.visible))[0];
    const picked = hit ? screens.find((s) => s.mesh === hit.object) : undefined;
    if (!picked) return;
    hovered = picked;
    // the screen's rectangle on the page, from its four corners
    const r = canvas.getBoundingClientRect();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]]) {
      corner.set(x, y, 0).applyMatrix4(hovered.mesh.matrixWorld).project(camera);
      const sx = r.left + (corner.x * 0.5 + 0.5) * r.width;
      const sy = r.top + (-corner.y * 0.5 + 0.5) * r.height;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    onOpen?.(hovered.mesh.userData.index as number, { left: x0, top: y0, width: x1 - x0, height: y1 - y0 });
  };

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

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

    const before = progress;
    progress += (target - progress) * (1 - Math.exp(-dt * 4));
    // scroll speed bends the screens; ease it so it settles smoothly
    const speed = dt > 0 ? (progress - before) / dt : 0;
    bend += (Math.max(-1, Math.min(1, speed * 1.6)) - bend) * (1 - Math.exp(-dt * 8));

    const z = START + (END - START) * progress;
    // which screen is closest ahead of the camera
    let best = 0;
    let bestD = Infinity;
    screens.forEach((s, i) => {
      const d = Math.abs(z - VIEW - s.mesh.position.z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best !== focus) {
      focus = best;
      onFocus?.(best);
    }

    // drift toward the side that screen hangs on
    const lean = (best % 2 === 0 ? -1 : 1) * (small ? 0.25 : 0.7);
    camera.position.x += (lean - camera.position.x) * (1 - Math.exp(-dt * 2));
    camera.position.y = 0.25 + Math.sin(t * 0.5) * 0.05;
    camera.position.z = z;
    camera.lookAt(camera.position.x * 0.4, 0, z - 10);

    // hover
    ray.setFromCamera(ndc, camera);
    const hit = Math.abs(ndc.x) <= 1 ? ray.intersectObjects(screens.map((s) => s.mesh).filter((m) => m.visible))[0] : undefined;
    hovered = hit ? screens.find((s) => s.mesh === hit.object) ?? null : null;
    canvas.style.cursor = hovered ? "pointer" : "";
    if (hit?.uv && hovered) hovered.uniforms.uMouse.value.lerp(hit.uv, 0.35);

    screens.forEach((s) => {
      s.hover += ((s === hovered ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 5));
      const u = s.uniforms;
      u.uHover.value = s.hover;
      u.uTime.value = t;
      u.uBend.value = bend;
      // fade in from the dark ahead, out as the camera passes
      const ahead = z - s.mesh.position.z;
      const a = Math.min(1, Math.max(0, (30 - ahead) / 14)) * Math.min(1, Math.max(0, (ahead - 0.8) / 2.2));
      u.uAlpha.value = a;
      if (u.uTex.value) s.mesh.visible = a > 0.01;
      s.mesh.scale.setScalar(1 + s.hover * 0.03);
    });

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

  camera.position.set(0, 0.25, START);
  resize();
  ro.observe(canvas);
  io.observe(canvas);
  canvas.addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", onVis);

  return {
    setProgress: (p) => {
      target = Math.min(1, Math.max(0, p));
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onVis);
      screens.forEach((s) => {
        s.uniforms.uTex.value?.dispose();
        (s.mesh.material as THREE.Material).dispose();
      });
      geo.dispose();
      dgeo.dispose();
      dmat.dispose();
      renderer.dispose();
    },
  };
}
