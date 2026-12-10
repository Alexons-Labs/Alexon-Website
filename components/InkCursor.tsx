"use client";

import { useEffect, useRef } from "react";

/**
 * Magenta ink that trails the pointer and drifts away like smoke. A small
 * WebGL2 feedback loop at half resolution: each frame the previous frame is
 * advected by a gentle flow field and faded, and the pointer's path since the
 * last frame is painted in. A plain transparent layer (no blend mode, which
 * would force the page to be re-blended on every scroll frame), hidden
 * entirely whenever the ink has faded. Fine pointers only, no reduced motion.
 */
const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const STEP = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uPrev; uniform vec2 uA; uniform vec2 uB; uniform float uR;
uniform float uStrength; uniform float uTime; uniform float uAspect; uniform vec3 uColor;
float segDist(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
void main(){
  vec2 uv = vUv;
  vec2 flow = vec2(
    sin(uv.y * 9.0 + uTime * 0.7) + sin(uv.y * 23.0 - uTime * 1.1) * 0.4,
    cos(uv.x * 8.0 - uTime * 0.6) + cos(uv.x * 19.0 + uTime) * 0.4
  ) * 0.0011 + vec2(0.0, 0.0007);
  vec4 prev = texture(uPrev, uv - flow) * 0.968;
  vec2 asp = vec2(uAspect, 1.0);
  float d = segDist(uv * asp, uA * asp, uB * asp);
  float s = exp(-d * d / (uR * uR)) * uStrength;
  vec4 add = vec4(uColor * s, s);
  o = min(prev + add * (1.0 - prev.a * 0.6), vec4(1.0));
}`;

const SHOW = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex;
void main(){
  vec4 c = texture(uTex, vUv);
  float a = smoothstep(0.0, 0.9, c.a) * 0.32;
  vec3 col = c.a > 0.001 ? c.rgb / c.a : vec3(0.0);
  o = vec4(col * a, a); // premultiplied
}`;

export default function InkCursor() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = (frag: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("ink shader");
      return p;
    };

    let step: WebGLProgram, show: WebGLProgram;
    try {
      step = program(STEP);
      show = program(SHOW);
    } catch {
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const half = gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float");
    type Target = { tex: WebGLTexture; fb: WebGLFramebuffer };
    let targets: Target[] = [];
    let w = 0;
    let h = 0;

    const makeTarget = (): Target => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fb };
    };
    const freeTargets = () => {
      targets.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fb);
      });
      targets = [];
    };
    const resize = () => {
      w = Math.max(2, Math.round(window.innerWidth / 2));
      h = Math.max(2, Math.round(window.innerHeight / 2));
      canvas.width = w;
      canvas.height = h;
      freeTargets();
      targets = [makeTarget(), makeTarget()];
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    };
    resize();

    const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const U = {
      prev: u(step, "uPrev"), a: u(step, "uA"), b: u(step, "uB"), r: u(step, "uR"),
      strength: u(step, "uStrength"), time: u(step, "uTime"), aspect: u(step, "uAspect"), color: u(step, "uColor"),
      tex: u(show, "uTex"),
    };

    const ptr = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, speed: 0, seen: false };
    let lastMove = 0;
    let frame = 0;
    let running = false;
    const t0 = performance.now();

    const tick = () => {
      const now = performance.now();
      const t = (now - t0) / 1000;
      const [src, dst] = targets;

      gl.viewport(0, 0, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.useProgram(step);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(U.prev, 0);
      gl.uniform2f(U.a, ptr.px, ptr.py);
      gl.uniform2f(U.b, ptr.x, ptr.y);
      gl.uniform1f(U.r, 0.018 + Math.min(ptr.speed, 0.08) * 0.25);
      gl.uniform1f(U.strength, ptr.seen ? Math.min(ptr.speed * 9, 0.85) : 0);
      gl.uniform1f(U.time, t);
      gl.uniform1f(U.aspect, w / h);
      const k = 0.5 + 0.5 * Math.sin(t * 0.6);
      // brand ramp: orchid #A414C8 → magenta #E73CC5
      gl.uniform3f(U.color, 0.643 + 0.263 * k, 0.078 + 0.157 * k, 0.784 - 0.011 * k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(show);
      gl.bindTexture(gl.TEXTURE_2D, dst.tex);
      gl.uniform1i(U.tex, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      targets = [dst, src];
      ptr.px = ptr.x;
      ptr.py = ptr.y;
      ptr.speed *= 0.6;

      if (now - lastMove < 2500 && !document.hidden) frame = requestAnimationFrame(tick);
      else {
        running = false;
        canvas.style.visibility = "hidden";
      }
    };

    const onMove = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = 1 - e.clientY / window.innerHeight;
      if (!ptr.seen) {
        ptr.px = x;
        ptr.py = y;
        ptr.seen = true;
      }
      // A fluid panel (the hero) answers the pointer itself: lay no ink over it.
      const own = (e.target as Element | null)?.closest?.("[data-fluid]");
      if (!own) ptr.speed = Math.max(ptr.speed, Math.hypot(x - ptr.x, y - ptr.y));
      ptr.x = x;
      ptr.y = y;
      lastMove = performance.now();
      if (!running) {
        running = true;
        canvas.style.visibility = "visible";
        frame = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      freeTargets();
      gl.deleteProgram(step);
      gl.deleteProgram(show);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{ visibility: "hidden" }}
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );
}
