import * as THREE from "three";

/**
 * The Careers constellation: the team as stars. Founders are solid bright
 * stars; open roles are hollow, pulsing "seats" waiting to be filled. Lines
 * join them, and a spark of light travels each line now and then. A deep
 * star field turns slowly behind; the pointer tilts the view.
 *
 * The labels are HTML: each frame, `onFrame` gets every node's position on
 * screen so the page can place them.
 */
export type ConstellationNode = { kind: "founder" | "seat"; pos: [number, number, number] };
export type ConstellationHandle = {
  setActive: (i: number | null) => void;
  dispose: () => void;
};

function ringTexture(filled: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, filled ? "rgba(255,255,255,1)" : "rgba(231,60,197,0.0)");
  glow.addColorStop(filled ? 0.12 : 0.3, filled ? "rgba(255,240,252,0.95)" : "rgba(231,60,197,0.0)");
  glow.addColorStop(filled ? 0.3 : 0.42, filled ? "rgba(231,60,197,0.35)" : "rgba(231,60,197,0.18)");
  glow.addColorStop(1, "rgba(231,60,197,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  if (!filled) {
    g.strokeStyle = "rgba(247,181,229,1)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 64, 26, 0, Math.PI * 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function mountConstellation(
  canvas: HTMLCanvasElement,
  {
    nodes,
    links,
    still = false,
    onFrame,
  }: {
    nodes: ConstellationNode[];
    links: [number, number][];
    still?: boolean;
    onFrame?: (screen: { x: number; y: number }[]) => void;
  },
): ConstellationHandle {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(small ? 62 : 45, 1, 0.1, 100);
  camera.position.set(0, 0, small ? 8.5 : 7.5);

  const group = new THREE.Group();
  // below and to the right of the heading
  group.position.set(small ? 0 : 0.8, small ? -1.1 : -0.8, 0);
  scene.add(group);

  // ---- Star field ------------------------------------------------------------------------
  const FIELD = small ? 900 : 1800;
  const fp = new Float32Array(FIELD * 3);
  const fs = new Float32Array(FIELD);
  for (let i = 0; i < FIELD; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(Math.random() * 2 - 1);
    const r = 10 + Math.random() * 22;
    fp.set([r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u)], i * 3);
    fs[i] = Math.random();
  }
  const fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute("position", new THREE.BufferAttribute(fp, 3));
  fgeo.setAttribute("aSeed", new THREE.BufferAttribute(fs, 1));
  const fmat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.8 + aSeed * aSeed * 2.6) * uPx;
        vA = (0.25 + 0.75 * aSeed) * (0.65 + 0.35 * sin(uTime * (0.5 + aSeed * 2.0) + aSeed * 70.0));
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(0.92, 0.86, 1.0) * smoothstep(0.5, 0.0, d) * vA, 1.0);
      }`,
  });
  const field = new THREE.Points(fgeo, fmat);
  scene.add(field);

  // ---- Nodes -------------------------------------------------------------------------------
  const starTex = ringTexture(true);
  const seatTex = ringTexture(false);
  const sprites = nodes.map((n) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: n.kind === "founder" ? starTex : seatTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    s.position.set(...n.pos);
    s.scale.setScalar(n.kind === "founder" ? 1.5 : 1.1);
    group.add(s);
    return s;
  });

  // ---- Links, and sparks that travel them ------------------------------------------------
  const lp = new Float32Array(links.length * 6);
  links.forEach(([a, b], i) => {
    lp.set(nodes[a].pos, i * 6);
    lp.set(nodes[b].pos, i * 6 + 3);
  });
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  const lmat = new THREE.LineBasicMaterial({
    color: 0xe73cc5,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(lgeo, lmat));

  const sparkPos = new Float32Array(links.length * 3);
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const smat = new THREE.PointsMaterial({
    color: 0xf7b5e5,
    size: 0.11,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Points(sgeo, smat));
  const sparkOffset = links.map(() => Math.random());

  let active: number | null = null;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    tilt.tx = (e.clientX / window.innerWidth - 0.5) * 0.35;
    tilt.ty = (e.clientY / window.innerHeight - 0.5) * 0.2;
  };

  let width = 1;
  let height = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    width = r.width;
    height = r.height;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };

  const tmp = new THREE.Vector3();
  const screen = nodes.map(() => ({ x: 0, y: 0 }));
  let frame = 0;
  let visible = false;
  const t0 = performance.now();

  const render = () => {
    const t = still ? 4 : (performance.now() - t0) / 1000;
    tilt.x += (tilt.tx - tilt.x) * 0.05;
    tilt.y += (tilt.ty - tilt.y) * 0.05;
    group.rotation.y = Math.sin(t * 0.12) * 0.35 + tilt.x;
    group.rotation.x = tilt.y;
    field.rotation.y = t * 0.01;
    fmat.uniforms.uTime.value = t;

    nodes.forEach((n, i) => {
      if (n.kind === "seat") {
        const on = active === i;
        const pulse = 1 + Math.sin(t * 2.2 + i) * 0.08;
        const goal = (on ? 1.55 : 1.1) * pulse;
        sprites[i].scale.setScalar(sprites[i].scale.x + (goal - sprites[i].scale.x) * 0.15);
        sprites[i].material.opacity = on ? 1 : 0.75 + Math.sin(t * 2.2 + i) * 0.2;
      }
    });
    lmat.opacity = active === null ? 0.32 : 0.5;

    // each spark runs its line, then rests a moment
    links.forEach(([a, b], i) => {
      const k = (t * 0.22 + sparkOffset[i]) % 1.6;
      const f = Math.min(1, k);
      const A = nodes[a].pos;
      const B = nodes[b].pos;
      sparkPos.set(k > 1 ? [99, 99, 99] : [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f], i * 3);
    });
    sgeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);

    if (onFrame) {
      group.updateMatrixWorld();
      sprites.forEach((s, i) => {
        tmp.copy(s.position).applyMatrix4(group.matrixWorld).project(camera);
        screen[i].x = (tmp.x * 0.5 + 0.5) * width;
        screen[i].y = (-tmp.y * 0.5 + 0.5) * height;
      });
      onFrame(screen);
    }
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

  return {
    setActive: (i) => {
      active = i;
      if (still) render();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      [fgeo, lgeo, sgeo].forEach((g) => g.dispose());
      [fmat, lmat, smat].forEach((m) => m.dispose());
      sprites.forEach((s) => s.material.dispose());
      starTex.dispose();
      seatTex.dispose();
      renderer.dispose();
    },
  };
}
