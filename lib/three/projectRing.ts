import * as THREE from "three";

export type RingItem = { image: string; title: string };

/**
 * Project screenshots arranged on a slowly turning ring, seen slightly from
 * above, with a faded mirror image on the floor beneath each one.
 *
 * It behaves like a dial: drag it or scroll past it and it spins with
 * momentum, then snaps so one project faces the viewer; left alone it steps
 * to the next project every few seconds. Each time a new project comes to
 * the front it is reported (for the tick sound and the title). The pointer
 * tilts the ring, and hovering a card lifts it and reports its index so the
 * caller can show the cursor label and route the click.
 */
export function mountProjectRing(
  canvas: HTMLCanvasElement,
  items: RingItem[],
  {
    onHover,
    onReady,
    onFront,
  }: {
    onHover?: (index: number | null) => void;
    onReady?: () => void;
    onFront?: (index: number) => void;
  } = {},
) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  // Repeat short lists so the ring always reads as full; hover still reports
  // the original project index.
  const slots = items.length < 10 ? [...items, ...items] : items;

  const ring = new THREE.Group();
  scene.add(ring);

  const W = 3.2;
  const H = W / 1.6;
  const radius = Math.max(4.2, (slots.length * (W + 0.35)) / (Math.PI * 2));
  camera.position.set(0, 1.7, radius + 7.5);
  camera.lookAt(0, -0.4, radius - 2);
  const loader = new THREE.TextureLoader();
  const cards: THREE.Mesh[] = [];
  const disposables: { dispose: () => void }[] = [];

  const cardGeo = new THREE.PlaneGeometry(W, H, 16, 1);
  // Bend each card to follow the ring's curve.
  const pos = cardGeo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    pos.setZ(i, -(x * x) / (2 * radius));
  }
  cardGeo.computeVertexNormals();
  disposables.push(cardGeo);

  const fadeGeo = cardGeo.clone();
  disposables.push(fadeGeo);

  const textures = new Map<string, THREE.Texture>();
  slots.forEach((item, i) => {
    let texture = textures.get(item.image);
    if (!texture) {
      texture = loader.load(item.image, () => render());
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      textures.set(item.image, texture);
      disposables.push(texture);
    }

    const mat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide });
    disposables.push(mat);
    const card = new THREE.Mesh(cardGeo, mat);

    // Mirror on the floor, fading out with a vertical alpha ramp.
    const reflMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { map: { value: texture } },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D map;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(map, vec2(vUv.x, vUv.y));
          float fade = (1.0 - smoothstep(0.0, 0.6, vUv.y)) * 0.22;
          gl_FragColor = vec4(c.rgb, fade);
        }
      `,
    });
    disposables.push(reflMat);
    const reflection = new THREE.Mesh(fadeGeo, reflMat);
    reflection.scale.y = -1;
    reflection.position.y = -H - 0.12;

    const holder = new THREE.Group();
    holder.add(card, reflection);
    const angle = (i / slots.length) * Math.PI * 2;
    holder.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
    holder.rotation.y = angle;
    holder.userData.index = i % items.length;
    card.userData.index = i % items.length;
    card.userData.holder = holder;
    ring.add(holder);
    cards.push(card);
  });

  // ---- Interaction ---------------------------------------------------------
  const pointer = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  let hovered: number | null = null;
  let hoveredCard: THREE.Object3D | null = null;
  const tilt = { x: 0, tx: 0 };
  let lastScroll = window.scrollY;

  // Dial state
  const STEP = (Math.PI * 2) / slots.length;
  let vel = 0;
  let dragging = false;
  let dragX = 0;
  let dragDist = 0;
  let settledAt = performance.now();
  let snap: number | null = null;
  let front = -1;

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tilt.tx = pointer.y * 0.08;
    if (dragging) {
      const dx = e.clientX - dragX;
      dragX = e.clientX;
      dragDist += Math.abs(dx);
      const d = dx * 0.0045;
      ring.rotation.y += d;
      vel = d;
    }
  };
  const onDown = (e: PointerEvent) => {
    dragging = true;
    dragX = e.clientX;
    dragDist = 0;
    vel = 0;
    canvas.setPointerCapture(e.pointerId);
  };
  const onUp = (e: PointerEvent) => {
    dragging = false;
    settledAt = performance.now();
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  const onLeave = () => {
    pointer.set(9, 9);
    tilt.tx = 0;
  };
  const onScroll = () => {
    const y = window.scrollY;
    if (visible) vel += (y - lastScroll) * 0.0009;
    lastScroll = y;
  };

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  // ---- Loop ----------------------------------------------------------------
  let frame = 0;
  let visible = true;
  let ready = false;

  function render() {
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady?.();
    }
  }

  const step = () => {
    const now = performance.now();
    if (!dragging) {
      ring.rotation.y += vel;
      vel *= 0.93;
      if (Math.abs(vel) > 0.004) {
        settledAt = now;
        snap = null;
      } else {
        // Snap: spring toward the nearest card facing the viewer, and step to
        // the next one after a pause. The target is held across frames so the
        // step always lands on the next card instead of springing back.
        if (snap === null) snap = Math.round(ring.rotation.y / STEP) * STEP;
        if (now - settledAt > 3800) {
          snap -= STEP;
          settledAt = now;
        }
        ring.rotation.y += (snap - ring.rotation.y) * 0.08;
      }
    } else {
      snap = null;
    }
    const f = (((Math.round(-ring.rotation.y / STEP) % slots.length) + slots.length) % slots.length) % items.length;
    if (f !== front) {
      front = f;
      onFront?.(f);
    }
    cards.forEach((card) => {
      const isFront = (card.userData.index as number) === front;
      const sc = card.scale.x + ((isFront ? 1.06 : 1) - card.scale.x) * 0.1;
      card.scale.set(sc, sc, sc);
    });
    tilt.x += (tilt.tx - tilt.x) * 0.06;
    ring.rotation.x = tilt.x;

    let next: number | null = null;
    hoveredCard = null;
    if (Math.abs(pointer.x) <= 1) {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(cards, false)[0];
      if (hit) {
        next = hit.object.userData.index as number;
        hoveredCard = hit.object;
      }
    }
    if (next !== hovered) {
      hovered = next;
      canvas.style.cursor = hovered === null ? "" : "pointer";
      onHover?.(hovered);
    }
    cards.forEach((card) => {
      const holder = card.userData.holder as THREE.Group;
      const lift = card === hoveredCard ? 0.18 : 0;
      holder.position.y += (lift - holder.position.y) * 0.12;
    });
    render();
  };

  const loop = () => {
    step();
    if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (reduced) render();
    else frame = requestAnimationFrame(loop);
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
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  play();

  // Where a card sits on the page, for growing it into its project page.
  const corner = new THREE.Vector3();
  const screenRect = (obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const b = mesh.geometry.boundingBox!;
    const r = canvas.getBoundingClientRect();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const x of [b.min.x, b.max.x])
      for (const y of [b.min.y, b.max.y])
        for (const z of [b.min.z, b.max.z]) {
          corner.set(x, y, z).applyMatrix4(mesh.matrixWorld).project(camera);
          const sx = r.left + (corner.x * 0.5 + 0.5) * r.width;
          const sy = r.top + (-corner.y * 0.5 + 0.5) * r.height;
          x0 = Math.min(x0, sx);
          x1 = Math.max(x1, sx);
          y0 = Math.min(y0, sy);
          y1 = Math.max(y1, sy);
        }
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
  };

  return {
    hovered: () => hovered,
    /** The hovered card's rectangle on the page, or null. */
    hoveredRect: () => (hoveredCard ? screenRect(hoveredCard) : null),
    /** The card under a page point (a click or a tap) and its rectangle. */
    pickAt: (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(cards, false)[0];
      return hit ? { index: hit.object.userData.index as number, rect: screenRect(hit.object) } : null;
    },
    /** true when the last press moved the dial (so it was a drag, not a click) */
    wasDrag: () => dragDist > 6,
    destroy: () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
