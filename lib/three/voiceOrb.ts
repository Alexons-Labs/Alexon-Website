import * as THREE from "three";

/**
 * The Contact page's orb: a liquid sphere in the brand gradient that listens
 * to the form. Its surface is moved by 3D noise; "energy" makes it ripple
 * harder and faster, and "voice" adds rings of waves that travel from pole to
 * pole, like a voice visualiser. The page feeds it energy as the visitor types.
 */
export type OrbHandle = {
  /** Add a burst of energy (a keystroke, a click). */
  pulse: (amount: number) => void;
  /** Set the resting level it returns to (idle, listening, sending). */
  setBase: (level: number) => void;
  /** A one-off bloom: it swells and settles (message sent). */
  bloom: () => void;
  dispose: () => void;
};

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

export function mountVoiceOrb(canvas: HTMLCanvasElement, { still = false }: { still?: boolean } = {}): OrbHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = 5.6;

  const uniforms = {
    uTime: { value: 0 },
    uEnergy: { value: 0.15 },
    uVoice: { value: 0 },
    uSwell: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uEnergy; uniform float uVoice; uniform float uSwell;
      varying vec3 vN; varying vec3 vView; varying float vD;
      ${NOISE}
      float field(vec3 p) {
        float t = uTime * (0.35 + uEnergy * 0.9);
        float n = snoise(p * 1.2 + vec3(0.0, t, t * 0.6)) * (0.07 + uEnergy * 0.15);
        n += snoise(p * 2.2 - vec3(t * 1.2)) * (0.012 + uEnergy * 0.025);
        // voice: rings of waves travelling from pole to pole
        n += sin(p.y * 9.0 - uTime * 7.0) * 0.035 * uVoice * (1.0 - abs(p.y));
        return n + uSwell * 0.22;
      }
      void main() {
        vec3 p = position;
        float d = field(normal);
        vec3 moved = p + normal * d;
        // a normal for the moved surface, from two nearby points
        vec3 tA = normalize(cross(normal, vec3(0.0, 1.0, 0.0)) + vec3(1e-4));
        vec3 tB = normalize(cross(normal, tA));
        float e = 0.02;
        vec3 nA = normalize(normal + tA * e); vec3 nB = normalize(normal + tB * e);
        vec3 pA = nA + nA * field(nA); vec3 pB = nB + nB * field(nB);
        vN = normalize(normalMatrix * normalize(cross(pA - moved, pB - moved)));
        if (dot(vN, normalMatrix * normal) < 0.0) vN = -vN;
        vec4 mv = modelViewMatrix * vec4(moved, 1.0);
        vView = normalize(-mv.xyz);
        vD = d;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uEnergy;
      varying vec3 vN; varying vec3 vView; varying float vD;
      void main() {
        vec3 n = normalize(vN);
        float fres = pow(1.0 - max(dot(n, vView), 0.0), 2.2);
        vec3 deep = vec3(0.306, 0.008, 0.557);
        vec3 violet = vec3(0.451, 0.012, 0.710);
        vec3 magenta = vec3(0.906, 0.235, 0.773);
        vec3 petal = vec3(0.969, 0.710, 0.898);
        // the gradient runs diagonally, nudged by the surface waves
        float g = clamp(0.5 + n.x * 0.32 + n.y * 0.38 + vD * 1.6, 0.0, 1.0);
        vec3 col = g < 0.5 ? mix(deep, violet, g * 2.0) : mix(violet, magenta, g * 2.0 - 1.0);
        col = mix(col, petal, smoothstep(0.55, 1.0, fres));
        // a soft key light from the top left, and a glossy highlight
        vec3 L = normalize(vec3(-0.5, 0.7, 0.6));
        col *= 0.72 + 0.4 * max(dot(n, L), 0.0);
        float spec = pow(max(dot(reflect(-L, n), vView), 0.0), 40.0);
        col += spec * 0.55 + fres * 0.12 * (1.0 + uEnergy);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 48), material);
  scene.add(orb);

  let energy = 0.15;
  let base = 0.15;
  let kick = 0;
  let voice = 0;
  let swell = 0;
  let swellV = 0;

  const resize = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  let frame = 0;
  let visible = false;
  const t0 = performance.now();
  let last = t0;
  const render = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    kick *= Math.exp(-dt * 2.2);
    energy += (base + kick - energy) * (1 - Math.exp(-dt * 6));
    voice += (Math.min(1, kick * 1.4) - voice) * (1 - Math.exp(-dt * 5));
    // a damped spring for the bloom
    swellV += (-swell * 40 - swellV * 7) * dt;
    swell += swellV * dt;
    uniforms.uEnergy.value = Math.min(1.2, energy);
    uniforms.uVoice.value = voice;
    uniforms.uSwell.value = swell;
    uniforms.uTime.value = still ? 6 : (now - t0) / 1000;
    orb.rotation.y += dt * (0.12 + energy * 0.3);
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
  document.addEventListener("visibilitychange", onVis);

  return {
    pulse: (a) => {
      kick = Math.min(1.1, kick + a);
    },
    setBase: (l) => {
      base = l;
    },
    bloom: () => {
      swellV += 6;
      kick = Math.min(1.1, kick + 0.6);
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      orb.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
