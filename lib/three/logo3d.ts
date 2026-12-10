import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LOGO_VIEWBOX, MARK } from "@/lib/logo";

/**
 * The Alexons mark extruded into a glossy magenta object that turns slowly
 * and follows the pointer. Lit by a generated studio environment, so there
 * are no texture or HDR files to download.
 */
export function mountLogo3D(canvas: HTMLCanvasElement, { onReady }: { onReady?: () => void } = {}) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  // ---- Geometry from the logo path ----------------------------------------
  const [vx, vy, vw, vh] = LOGO_VIEWBOX.split(" ").map(Number);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}"><path d="${MARK}"/></svg>`;
  const parsed = new SVGLoader().parse(svg);
  const shapes = parsed.paths.flatMap((p) => SVGLoader.createShapes(p));

  const depth = 26;
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: true,
    bevelThickness: 4,
    bevelSize: 2.2,
    bevelSegments: 3,
    curveSegments: 20,
  });
  // SVG y points down; centre the mark and flip it upright.
  geometry.translate(-(vx + vw / 2), -(vy + vh / 2), -depth / 2);
  const s = 4.4 / Math.max(vw, vh);
  geometry.scale(s, -s, s);
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xc42acb,
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 0.35,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  const rim = new THREE.DirectionalLight(0xf7b5e5, 2.2);
  rim.position.set(-4, 3, -3);
  scene.add(rim);

  // ---- Interaction & loop --------------------------------------------------
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    tilt.tx = (e.clientX / window.innerWidth - 0.5) * 0.9;
    tilt.ty = (e.clientY / window.innerHeight - 0.5) * 0.4;
  };

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  const t0 = performance.now();
  let frame = 0;
  let visible = false;
  let ready = false;

  const render = () => {
    const t = (performance.now() - t0) / 1000;
    tilt.x += (tilt.tx - tilt.x) * 0.04;
    tilt.y += (tilt.ty - tilt.y) * 0.04;
    group.rotation.y = (reduced ? 0.45 : Math.sin(t * 0.35) * 0.55) + tilt.x;
    group.rotation.x = tilt.y;
    group.position.y = reduced ? 0 : Math.sin(t * 0.8) * 0.08;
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
    render();
  });
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play();
  });
  const onVisibility = () => !document.hidden && visible && play();

  resize();
  ro.observe(canvas);
  io.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onVisibility);
    geometry.dispose();
    material.dispose();
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
