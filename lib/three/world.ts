import * as THREE from "three";
import { createMoon } from "./moon";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { Water } from "three/examples/jsm/objects/Water.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { currentHour, lookAt, type Look } from "./timeOfDay";

/**
 * The Alexons world, at the visitor's own time of day.
 *
 * A mountain valley under a physically based sky that follows the local
 * clock (moon and stars at night, a low sun at dawn and dusk), with a
 * reflective lake along the valley floor and haze in the distance. Five glass
 * orbs float above the water, one per service, each refracting a different
 * working mechanism inside it: a neural network, interface layers, a gimbal,
 * living plasma and a camera iris. Scroll flies the camera down the valley;
 * the pointer steers the view a little.
 *
 * Everything is generated in code: no models, textures or HDRs to download.
 */

export type WorldHandle = {
  setProgress: (p: number) => void;
  dispose: () => void;
};

const START_Z = 25;
const TRAVEL = 330;
const WATER_Y = 0;
const camZ = (p: number) => START_Z - TRAVEL * p;
/** The valley winds a little; this is its centre line. */
const valleyX = (z: number) => Math.sin(z * 0.011) * 7 + Math.sin(z * 0.023 + 1.3) * 3;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Seeded 2D simplex noise, returns roughly -1..1. */
function makeNoise(seed = 11) {
  const perm = Array.from({ length: 256 }, (_, i) => i);
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const p = new Uint8Array(512);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;
  const corner = (gi: number, x: number, y: number) => {
    let t = 0.5 - x * x - y * y;
    if (t < 0) return 0;
    t *= t;
    const g = G[gi];
    return t * t * (g[0] * x + g[1] * y);
  };
  return (x: number, y: number) => {
    const sk = (x + y) * F2;
    const i = Math.floor(x + sk);
    const j = Math.floor(y + sk);
    const t = (i + j) * G2;
    const x0 = x - (i - t);
    const y0 = y - (j - t);
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255;
    const jj = j & 255;
    return (
      70 *
      (corner(p[ii + p[jj]] & 7, x0, y0) +
        corner(p[ii + i1 + p[jj + j1]] & 7, x1, y1) +
        corner(p[ii + 1 + p[jj + 1]] & 7, x2, y2))
    );
  };
}

/** A tileable normal map for the lake, from a sum of integer-frequency waves. */
function makeWaterNormals(size = 256) {
  const waves = Array.from({ length: 14 }, (_, i) => {
    const a = (i * 2.399) % (Math.PI * 2);
    const f = 1 + (i % 7);
    return { kx: Math.round(Math.cos(a) * f), ky: Math.round(Math.sin(a) * f) || 1, amp: 1 / (1 + i * 0.6), ph: i * 1.7 };
  });
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let dx = 0;
      let dy = 0;
      for (const w of waves) {
        const c = Math.cos(Math.PI * 2 * (w.kx * u + w.ky * v) + w.ph) * w.amp * Math.PI * 2;
        dx += c * w.kx;
        dy += c * w.ky;
      }
      const n = new THREE.Vector3(-dx * 0.012, -dy * 0.012, 1).normalize();
      const k = (y * size + x) * 4;
      data[k] = (n.x * 0.5 + 0.5) * 255;
      data[k + 1] = (n.y * 0.5 + 0.5) * 255;
      data[k + 2] = (n.z * 0.5 + 0.5) * 255;
      data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** A dark UI wireframe for the "Websites & Apps" layers. */
function drawInterface(variant: number) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1a0830";
  g.fillRect(0, 0, 384, 256);
  g.strokeStyle = "#f7b5e5";
  g.lineWidth = 3;
  g.strokeRect(6, 6, 372, 244);
  g.fillStyle = "#e73cc5";
  g.fillRect(6, 6, 372, 30);
  g.fillStyle = "#f7b5e5";
  for (let i = 0; i < 3; i++) g.fillRect(18 + i * 16, 16, 9, 9);
  if (variant % 2 === 0) {
    g.fillRect(24, 56, 180, 18);
    g.globalAlpha = 0.55;
    g.fillRect(24, 84, 240, 9);
    g.fillRect(24, 100, 210, 9);
    g.globalAlpha = 1;
    g.fillStyle = "#e73cc5";
    g.fillRect(24, 124, 96, 28);
    for (let i = 0; i < 3; i++) {
      g.strokeRect(24 + i * 116, 172, 104, 62);
    }
  } else {
    g.strokeRect(24, 54, 150, 180);
    g.fillRect(196, 56, 160, 16);
    g.globalAlpha = 0.55;
    for (let i = 0; i < 6; i++) g.fillRect(196, 86 + i * 22, 140 - (i % 3) * 30, 9);
    g.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function mountWorld(
  canvas: HTMLCanvasElement,
  {
    chapters,
    onReady,
    onDive,
  }: {
    chapters: number[];
    onReady?: () => void;
    /** 0 to 1 through the closing dive, from the camera's own (glided) progress. */
    onDive?: (d: number) => void;
  },
): WorldHandle {
  const small = window.innerWidth < 768;
  const noise = makeNoise();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  // The world fills the screen, so pixels are the main cost: start modest and
  // let the governor below trade resolution for frame rate.
  const maxRatio = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.25);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.transmissionResolutionScale = 0.5;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.5;

  const scene = new THREE.Scene();
  const baseFov = small ? 60 : 50;
  const camera = new THREE.PerspectiveCamera(baseFov, 1, 0.1, 6000);
  let baseExposure = 0.5;
  let lastDive = -1;

  // ---- Sky, sun and image-based lighting ----------------------------------
  // The time of day (see timeOfDay.ts) sets every value here; applyLook below
  // writes them once the water and fireflies exist.
  const sky = new Sky();
  sky.scale.setScalar(4500);
  const su = sky.material.uniforms;
  // A gain on the dome, so at night it can be lit by the moon and stay dark.
  su.uSkyGain = { value: 1 };
  sky.material.fragmentShader =
    "uniform float uSkyGain;\n" +
    sky.material.fragmentShader.replace(
      "gl_FragColor = vec4( texColor, 1.0 );",
      "gl_FragColor = vec4( texColor * uSkyGain, 1.0 );",
    );
  const sunDir = new THREE.Vector3(0, 0.04, -1);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  let envRT: THREE.WebGLRenderTarget | null = null;
  scene.add(sky);

  const fogBase = small ? 0.0036 : 0.003;
  const fog = new THREE.FogExp2(0x5a4268, fogBase);
  scene.fog = fog;

  const sunLight = new THREE.DirectionalLight(0xffa9b6, 3.2);
  scene.add(sunLight);
  const hemi = new THREE.HemisphereLight(0x9c86c9, 0x140c18, 0.45);
  scene.add(hemi);

  // Stars, on a dome that travels with the camera. Fixed pixel size, a slow
  // twinkle, and they fade toward the horizon haze.
  const STARS = small ? 900 : 1800;
  const starPos = new Float32Array(STARS * 3);
  const starSeed = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.pow(Math.random(), 0.8) * 0.5 * Math.PI; // upper hemisphere
    starPos[i * 3] = Math.cos(u) * Math.cos(v) * 2000;
    starPos[i * 3 + 1] = Math.sin(v) * 2000;
    starPos[i * 3 + 2] = Math.sin(u) * Math.cos(v) * 2000;
    starSeed[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("aSeed", new THREE.BufferAttribute(starSeed, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uA; uniform float uPx; attribute float aSeed; varying float vA;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*mv;
        float h=normalize(position).y;
        vA=uA*smoothstep(0.02,0.25,h)*(0.25+0.75*aSeed*aSeed)*(0.7+0.3*sin(uTime*(0.6+aSeed*2.2)+aSeed*80.0));
        gl_PointSize=(1.0+aSeed*aSeed*2.4)*uPx;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){
        float r=length(gl_PointCoord-0.5);
        gl_FragColor=vec4(vec3(0.86,0.9,1.0)*smoothstep(0.5,0.05,r)*vA,1.0);
      }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  // The moon: the sky's own sun disc marks it, and this soft halo gives it size.
  const moonTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.09, "rgba(240,244,255,1)");
    grad.addColorStop(0.12, "rgba(200,212,255,0.35)");
    grad.addColorStop(0.4, "rgba(160,176,255,0.08)");
    grad.addColorStop(1, "rgba(160,176,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const moon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: moonTex,
      color: new THREE.Color(2.2, 2.2, 2.4),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  );
  moon.scale.setScalar(150);
  moon.visible = false;
  scene.add(moon);

  // The realistic moon (see moon.ts): parts 1 to 5 by default; ?moon= picks
  // others for a preview, and ?moon=0 brings back the old halo moon.
  const moonParts = new Set(
    (new URLSearchParams(window.location.search).get("moon") ?? "1,2,3,4,5")
      .split(",")
      .map(Number)
      .filter((n) => n >= 1 && n <= 6),
  );
  const real = moonParts.size > 0 ? createMoon(scene, moonParts) : null;
  const dayMoonDir = new THREE.Vector3();
  let moonDir = sunDir;

  // ---- Mountains ----------------------------------------------------------------
  const height = (x: number, z: number) => {
    const dx = Math.abs(x - valleyX(z));
    const valley = smooth(9, 62, dx);
    let ridge = 0;
    let amp = 0.5;
    let f = 0.0105;
    for (let o = 0; o < 6; o++) {
      let n = 1 - Math.abs(noise(x * f, z * f));
      n *= n;
      ridge += n * amp;
      amp *= 0.5;
      f *= 2.03;
    }
    const massif = noise(x * 0.0035 + 40, z * 0.0035) * 0.5 + 0.5;
    const peaks = ridge * (38 + massif * 46);
    const grain = noise(x * 0.09, z * 0.09) * 0.6;
    return -5 + valley * (peaks + 6) + smooth(0, 16, dx) * 3 + grain;
  };

  const segW = small ? 96 : 170;
  const segL = small ? 140 : 250;
  const terrainGeo = new THREE.PlaneGeometry(380, 560, segW, segL);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(0, 0, -215);
  const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  terrainGeo.computeVertexNormals();

  const nrm = terrainGeo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const rockA = new THREE.Color("#5a5060");
  const rockB = new THREE.Color("#1f1a24");
  const strata = new THREE.Color("#7a6a78");
  const snow = new THREE.Color("#efe9f4");
  const sand = new THREE.Color("#3a302d");
  const moss = new THREE.Color("#2a3126");
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const slope = 1 - nrm.getY(i);
    col.copy(rockA).lerp(rockB, noise(x * 0.07, z * 0.07) * 0.5 + 0.5);
    const band = 0.5 + 0.5 * Math.sin(y * 0.85 + noise(x * 0.02, z * 0.02) * 3);
    col.lerp(strata, band * smooth(0.25, 0.6, slope) * 0.35);
    col.lerp(moss, smooth(0.35, 0.12, slope) * smooth(22, 6, y) * 0.8);
    col.lerp(sand, smooth(3, 0.2, y));
    const line = 22 + noise(x * 0.03, z * 0.03) * 7;
    col.lerp(snow, smooth(line, line + 6, y) * smooth(0.7, 0.35, slope));
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 });
  // Fine rock detail the mesh can't carry: a procedural bump (normal
  // perturbation from screen-space derivatives) and mottled colour.
  terrainMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWPos;
        float h3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float vnoise(vec3 x){
          vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
          return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
        }
        float rock(vec3 p){
          float v=0.0; float a=0.5;
          for(int i=0;i<4;i++){ v+=a*abs(vnoise(p)*2.0-1.0); p*=2.1; a*=0.5; }
          return v;
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float mott=vnoise(vWPos*0.05)*0.5+vnoise(vWPos*0.22)*0.5;
        diffuseColor.rgb*=0.82+0.36*mott;`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
        {
          float hgt=rock(vWPos*0.32)+0.25*rock(vWPos*1.1);
          vec3 vp=-vViewPosition;
          vec3 dpx=dFdx(vp); vec3 dpy=dFdy(vp);
          float dhx=dFdx(hgt); float dhy=dFdy(hgt);
          vec3 r1=cross(dpy,normal); vec3 r2=cross(normal,dpx);
          float det=dot(dpx,r1);
          vec3 grad=sign(det)*(dhx*r1+dhy*r2);
          float fade=1.0-smoothstep(25.0,120.0,length(vp));
          normal=normalize(abs(det)*normal-grad*1.1*fade);
        }`,
      );
  };
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  scene.add(terrain);

  // ---- Lake -------------------------------------------------------------------------
  const waterNormals = makeWaterNormals();
  const water = new Water(new THREE.PlaneGeometry(420, 620), {
    textureWidth: small ? 192 : 384,
    textureHeight: small ? 192 : 384,
    waterNormals,
    sunDirection: sunDir.clone(),
    sunColor: 0xffc6b0,
    waterColor: 0x0d0716,
    distortionScale: 1.6,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_Y, -215);
  water.material.uniforms.size.value = 9;
  scene.add(water);
  // The reflection is a second render of the scene: refresh it every other frame.
  const reflect = water.onBeforeRender.bind(water);
  let frameNo = 0;
  water.onBeforeRender = (...args: Parameters<typeof reflect>) => {
    if (frameNo % 2 === 0) reflect(...args);
  };

  // ---- Glass orbs -----------------------------------------------------------------------
  const glow = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 1,
    thickness: 1.8,
    ior: 1.5,
    roughness: 0.03,
    metalness: 0,
    dispersion: 5,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    specularIntensity: 1,
    envMapIntensity: 1.5,
    attenuationColor: new THREE.Color("#f3d2ec"),
    attenuationDistance: 9,
  });
  const orbGeo = new THREE.SphereGeometry(2.4, small ? 48 : 72, small ? 32 : 48);
  const ringGeo = new THREE.TorusGeometry(2.95, 0.055, 24, 220);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe4dfe9, metalness: 1, roughness: 0.18 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a2530, metalness: 1, roughness: 0.32 });

  type Core = { group: THREE.Group; update: (t: number) => void };

  // 01 AI: a neural network of glowing nodes and synapses
  const neural = (): Core => {
    const group = new THREE.Group();
    const pts: THREE.Vector3[] = [];
    while (pts.length < 64) {
      const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
      if (v.length() <= 1) pts.push(v.multiplyScalar(1.3));
    }
    const nodeMat = new THREE.MeshBasicMaterial({ color: glow("#f7b5e5", 3) });
    const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), nodeMat, pts.length);
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => nodes.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    const seg: number[] = [];
    pts.forEach((a, i) =>
      pts.forEach((b, j) => {
        if (j > i && a.distanceTo(b) < 0.62) seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }),
    );
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: glow("#e73cc5", 1.6) });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshBasicMaterial({ color: glow("#ffffff", 4) }));
    group.add(nodes, new THREE.LineSegments(lineGeo, lineMat), core);
    return {
      group,
      update: (t) => {
        group.rotation.y = t * 0.25;
        group.rotation.x = Math.sin(t * 0.3) * 0.3;
        lineMat.color.copy(glow("#e73cc5", 1.1 + Math.sin(t * 2.4) * 0.6));
        core.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      },
    };
  };

  // 02 Websites & Apps: interface layers in an exploded view
  const layers = (): Core => {
    const group = new THREE.Group();
    const panes = [0, 1, 2, 3].map((i) => {
      const mat = new THREE.MeshBasicMaterial({ map: drawInterface(i), color: glow("#ffffff", 1.7) });
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.27, 0.02), mat);
      group.add(pane);
      return pane;
    });
    return {
      group,
      update: (t) => {
        const spread = 0.24 + Math.sin(t * 0.9) * 0.1;
        panes.forEach((p, i) => {
          p.position.set((i - 1.5) * 0.06, (i - 1.5) * 0.05, (i - 1.5) * spread);
        });
        group.rotation.set(-0.35 + Math.sin(t * 0.4) * 0.1, 0.6 + Math.sin(t * 0.3) * 0.35, 0.08);
      },
    };
  };

  // 03 Automation: a three-axis gimbal in polished metal around a bright core
  const gimbal = (): Core => {
    const group = new THREE.Group();
    const rings = [1.45, 1.12, 0.8].map((r) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 20, 120), chrome);
      group.add(ring);
      return ring;
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 2), new THREE.MeshBasicMaterial({ color: glow("#e73cc5", 3.2) }));
    group.add(core);
    return {
      group,
      update: (t) => {
        rings[0].rotation.set(t * 0.6, 0, 0);
        rings[1].rotation.set(0, t * 0.85, Math.PI / 2);
        rings[2].rotation.set(t * 1.1, t * 0.7, 0);
        core.rotation.y = t;
      },
    };
  };

  // 04 Experimentation: living plasma, a surface that never settles
  const plasma = (): Core => {
    const group = new THREE.Group();
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime; varying vec3 vN; varying vec3 vView; varying float vD;
        void main(){
          vec3 p=position;
          float d=sin(p.x*4.1+uTime*1.3)*sin(p.y*3.7+uTime*1.1)*sin(p.z*4.4+uTime*0.9);
          d+=0.5*sin(p.y*8.0-uTime*2.0)*sin(p.x*7.0+uTime);
          vD=d;
          p+=normal*d*0.16;
          vN=normalize(normalMatrix*normal);
          vec4 mv=modelViewMatrix*vec4(p,1.0);
          vView=normalize(-mv.xyz);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN; varying vec3 vView; varying float vD;
        void main(){
          float fres=pow(1.0-max(dot(normalize(vN),vView),0.0),2.0);
          vec3 a=vec3(0.643,0.078,0.784); vec3 b=vec3(0.969,0.710,0.898);
          vec3 c=mix(a,b,clamp(vD*0.8+0.5,0.0,1.0));
          gl_FragColor=vec4(c*(1.4+fres*2.6),1.0);
        }`,
    });
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, small ? 12 : 24), mat);
    group.add(blob);
    return {
      group,
      update: (t) => {
        mat.uniforms.uTime.value = t;
        blob.rotation.y = t * 0.2;
      },
    };
  };

  // 05 Video: a camera iris that opens and closes on a point of light
  const iris = (): Core => {
    const group = new THREE.Group();
    const BLADES = 8;
    const bladeGeo = new THREE.BoxGeometry(1.05, 0.42, 0.025);
    bladeGeo.translate(0.52, 0, 0);
    const blades = Array.from({ length: BLADES }, (_, i) => {
      const pivot = new THREE.Group();
      const a = (i / BLADES) * Math.PI * 2;
      pivot.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, (i % 2) * 0.012);
      pivot.rotation.z = a + Math.PI * 0.62;
      const blade = new THREE.Mesh(bladeGeo, darkMetal);
      pivot.add(blade);
      group.add(pivot);
      return { pivot, base: pivot.rotation.z };
    });
    const housing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.12, 20, 120), chrome);
    const light = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ color: glow("#f7b5e5", 3.4) }));
    light.position.z = -0.08;
    group.add(housing, light);
    return {
      group,
      update: (t) => {
        const open = 0.5 + 0.5 * Math.sin(t * 0.9);
        blades.forEach((b) => (b.pivot.rotation.z = b.base + open * 0.55));
        group.rotation.set(Math.sin(t * 0.35) * 0.25, -0.5 + Math.sin(t * 0.3) * 0.3, t * 0.1);
      },
    };
  };

  const builders = [neural, layers, gimbal, plasma, iris];
  const lightColors = [0xf7b5e5, 0xe73cc5, 0xe73cc5, 0xa414c8, 0xf7b5e5];
  const orbs = chapters.map((p, i) => {
    const z = camZ(p) - (small ? 22 : 14);
    // opposite the chapter card: cards sit right for even chapters
    const side = i % 2 === 0 ? -1 : 1;
    // on narrow screens the card sits below, so the orb floats centred above it
    const anchor = new THREE.Vector3(valleyX(camZ(p)) + side * (small ? 2.2 : 6.2), small ? 7.2 : 5.6, z);
    const group = new THREE.Group();
    group.position.copy(anchor);
    const core = builders[i % builders.length]();
    const shell = new THREE.Mesh(orbGeo, glass);
    const ring = new THREE.Mesh(ringGeo, chrome);
    const light = new THREE.PointLight(lightColors[i % lightColors.length], 70, 34, 2);
    group.add(core.group, shell, ring, light);
    group.scale.setScalar(1.2);
    scene.add(group);
    return { group, core, ring, anchor, phase: i * 1.9 };
  });

  // ---- Fireflies over the water ------------------------------------------------------
  const FLIES = small ? 180 : 400;
  const flyPos = new Float32Array(FLIES * 3);
  const flySeed = new Float32Array(FLIES);
  for (let i = 0; i < FLIES; i++) {
    const z = START_Z + 20 - Math.random() * (TRAVEL + 80);
    flyPos[i * 3] = valleyX(z) + (Math.random() - 0.5) * 46;
    flyPos[i * 3 + 1] = 0.6 + Math.random() * 9;
    flyPos[i * 3 + 2] = z;
    flySeed[i] = Math.random();
  }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute("position", new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute("aSeed", new THREE.BufferAttribute(flySeed, 1));
  const flyMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uA: { value: 1 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uA; uniform float uPx; attribute float aSeed; varying float vA;
      void main(){
        vec3 p=position;
        p.x+=sin(uTime*0.4+aSeed*40.0)*1.2;
        p.y+=sin(uTime*0.6+aSeed*25.0)*0.6;
        p.z+=cos(uTime*0.3+aSeed*30.0)*1.2;
        vec4 mv=modelViewMatrix*vec4(p,1.0);
        gl_Position=projectionMatrix*mv;
        float d=-mv.z;
        vA=uA*smoothstep(140.0,15.0,d)*(0.35+0.65*pow(0.5+0.5*sin(uTime*(1.0+aSeed*2.0)+aSeed*60.0),3.0));
        gl_PointSize=(1.2+aSeed*1.6)*uPx*(40.0/max(d,1.0));
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){
        float r=length(gl_PointCoord-0.5);
        float g=smoothstep(0.5,0.0,r);
        gl_FragColor=vec4(vec3(1.0,0.78,0.92)*g*vA*1.6,1.0);
      }`,
  });
  const flies = new THREE.Points(flyGeo, flyMat);
  flies.frustumCulled = false;
  scene.add(flies);

  // ---- Post: a gentle bloom on the sun, glints and orb cores -------------------------
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  if (!small) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.38, 0.6, 1.6);
    // glow is soft by nature: run it at half the usual resolution
    const bloomSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w: number, h: number) => bloomSize(w / 2, h / 2);
    composer.addPass(bloom);
    // Dusk grade: violet in the shadows, a touch of magenta in the mids.
    composer.addPass(
      new ShaderPass({
        uniforms: { tDiffuse: { value: null } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `
          uniform sampler2D tDiffuse; varying vec2 vUv;
          void main(){
            vec4 c=texture2D(tDiffuse,vUv);
            float l=dot(c.rgb,vec3(0.2126,0.7152,0.0722));
            vec3 shadow=vec3(0.30,0.12,0.42);
            vec3 mid=vec3(1.0,0.82,1.0);
            vec3 graded=c.rgb*mix(mid,vec3(1.0),smoothstep(0.4,2.0,l));
            graded=mix(graded,graded+shadow*0.06,1.0-smoothstep(0.0,0.25,l));
            vec2 d=vUv-0.5;
            graded*=1.0-dot(d,d)*0.9;
            gl_FragColor=vec4(graded,c.a);
          }`,
      }),
    );
    composer.addPass(new OutputPass());
  }

  // ---- Time of day ----------------------------------------------------------------------
  const applyLook = (L: Look) => {
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - L.elev), THREE.MathUtils.degToRad(L.az));
    su.sunPosition.value.copy(sunDir);
    su.turbidity.value = L.turbidity;
    su.rayleigh.value = L.rayleigh;
    su.mieCoefficient.value = L.mie;
    su.mieDirectionalG.value = L.mieG;
    su.cloudCoverage.value = L.clouds;
    su.uSkyGain.value = L.skyGain;
    su.showSunDisc.value = L.disc;
    if (bloom) bloom.threshold = L.bloomT;

    // Re-light the scene from the new sky.
    skyScene.add(sky);
    const nextEnv = pmrem.fromScene(skyScene);
    scene.add(sky);
    scene.environment = nextEnv.texture;
    envRT?.dispose();
    envRT = nextEnv;
    scene.environmentIntensity = L.envI;

    baseExposure = L.exposure;
    renderer.toneMappingExposure = L.exposure;
    fog.color.setHex(L.fog);
    fog.density = fogBase * L.fogK;
    sunLight.color.setHex(L.light);
    sunLight.intensity = L.lightI;
    sunLight.position.copy(sunDir).multiplyScalar(300);
    hemi.color.setHex(L.hemiSky);
    hemi.groundColor.setHex(L.hemiGround);
    hemi.intensity = L.hemiI;

    const wu = water.material.uniforms;
    wu.sunDirection.value.copy(sunDir);
    wu.sunColor.value.setHex(L.waterSun);
    wu.waterColor.value.setHex(L.water);

    flyMat.uniforms.uA.value = L.flies;
    flies.visible = L.flies > 0.01;
    starMat.uniforms.uA.value = L.stars;
    stars.visible = L.stars > 0.01;
    moon.material.opacity = L.moon;
    moon.visible = L.moon > 0.01 && !moonParts.has(3);

    if (real) {
      moonDir = sunDir;
      let opacity = L.moon;
      let daylight = false;
      let elev = L.elev;
      // 6: a pale moon in the dusk and dawn sky, up and away from the sun
      if (moonParts.has(6) && L.moon < 0.5 && L.disc > 0 && L.elev < 12) {
        elev = 15;
        dayMoonDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(L.az + 42));
        moonDir = dayMoonDir;
        opacity = 1;
        daylight = true;
      }
      real.setLook(opacity, elev, daylight);
      // 4: moonlight on the river, a brighter, wider glitter path
      if (moonParts.has(4) && L.moon > 0.01) {
        // phones have no bloom or grade to tame it, so they keep the night blue
        if (small) wu.sunColor.value.setHex(L.waterSun).multiplyScalar(1 + 0.6 * L.moon);
        else wu.sunColor.value.setRGB(0.78, 0.82, 0.95).multiplyScalar(1 + 0.6 * L.moon);
        wu.distortionScale.value = 1.6 + (small ? 0.3 : 0.6) * L.moon;
      } else {
        wu.distortionScale.value = 1.6;
      }
    }
  };
  let hour = currentHour();
  applyLook(lookAt(hour));
  // Follow the clock while the page stays open; the light moves slowly, so
  // a check every few minutes is enough.
  const clock = window.setInterval(() => {
    const h = currentHour();
    if (Math.abs(h - hour) < 0.05) return;
    hour = h;
    applyLook(lookAt(h));
  }, 4 * 60 * 1000);

  // ---- Camera, pointer, loop ------------------------------------------------------------
  let target = 0;
  let progress = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    lastInput = performance.now();
  };

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  const look = new THREE.Vector3();
  const bump = (p: number, c: number, w: number) => Math.exp(-((p - c) * (p - c)) / (2 * w * w));
  const t0 = performance.now();
  let last = t0;
  let lastInput = t0;
  let lastDraw = 0;
  // Frame-time governor: lower the resolution when frames run long, and
  // raise it again when there is headroom.
  let acc = 0;
  let count = 0;
  const govern = (ms: number) => {
    acc += ms;
    if (++count < 40) return;
    const avg = acc / count;
    acc = 0;
    count = 0;
    let next = ratio;
    if (avg > 26) next = Math.max(0.6, ratio - 0.15);
    else if (avg < 15) next = Math.min(maxRatio, ratio + 0.1);
    if (bloom) bloom.enabled = next > 0.75;
    if (next !== ratio) {
      ratio = next;
      renderer.setPixelRatio(ratio);
      composer?.setPixelRatio(ratio);
      resize();
    }
  };
  let frame = 0;
  let visible = false;
  let ready = false;

  const render = () => {
    const now = performance.now();
    // When nothing is moving, 30 frames a second is plenty for the idle motion.
    const idle = Math.abs(target - progress) < 0.0005 && now - lastInput > 400;
    if (idle && now - lastDraw < 32) return;
    lastDraw = now;
    const t = (now - t0) / 1000;
    const dt = Math.min(0.1, (now - last) / 1000);
    govern(now - last);
    last = now;
    frameNo++;
    // frame-rate independent glide toward the scroll position
    progress += (target - progress) * (1 - Math.exp(-dt * 3.2));
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    // Bank gently toward whichever orb is close, without turning to face it.
    let bank = 0;
    chapters.forEach((c, i) => (bank += (i % 2 === 0 ? -1 : 1) * bump(progress, c, 0.06)));

    // The dive: past the last orb the camera drops toward the lake, pitches
    // down and widens, while the light swells to white, handing over to the
    // white section that follows.
    const dive = smooth(0.925, 1, progress);
    const dv = dive * dive;
    const z = camZ(progress) - dv * 12;
    const cx = valleyX(z);
    camera.position.set(cx + pointer.x * 1.2, 6.2 + Math.sin(progress * 8) * 0.5 - pointer.y * 0.6 - dv * 4.2, z);
    look.set(cx + (valleyX(z - 30) - cx) * 0.6 + pointer.x * 2.5, 4.4 - pointer.y * 1.2 - dv * 16, z - 30);
    camera.lookAt(look);
    const fov = baseFov + dv * 22;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    renderer.toneMappingExposure = baseExposure * (1 + dv * dv * 9);
    if (dive !== lastDive) {
      lastDive = dive;
      onDive?.(dive);
    }
    camera.rotateZ(-pointer.x * 0.02 + bank * 0.02);

    water.material.uniforms.time.value = t * 0.45;
    flyMat.uniforms.uTime.value = t;
    starMat.uniforms.uTime.value = t;
    stars.position.copy(camera.position);
    moon.position.copy(camera.position).addScaledVector(sunDir, 1900);
    real?.update(camera, moonDir, t);
    for (const o of orbs) {
      o.group.position.y = o.anchor.y + Math.sin(t * 0.8 + o.phase) * 0.35;
      o.ring.rotation.set(Math.PI / 2 + Math.sin(t * 0.4 + o.phase) * 0.45, t * 0.25 + o.phase, 0);
      o.core.update(t + o.phase);
    }

    if (composer) composer.render();
    else renderer.render(scene, camera);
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
  // Compile every shader before the first frame so the scroll never hitches.
  renderer
    .compileAsync(scene, camera)
    .catch(() => {})
    .finally(() => {
      ro.observe(canvas);
      io.observe(canvas);
    });
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);

  return {
    setProgress: (p: number) => {
      target = Math.min(1, Math.max(0, p));
      lastInput = performance.now();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      window.clearInterval(clock);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => {
          Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
          mat.dispose();
        });
      });
      waterNormals.dispose();
      envRT?.dispose();
      pmrem.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
