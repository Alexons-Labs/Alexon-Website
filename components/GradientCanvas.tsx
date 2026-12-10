"use client";

import { useEffect, useRef } from "react";

/**
 * The brand gradient (midnight purple → magenta → petal pink) as a slow,
 * flowing WebGL field with fine folded lines that bend toward the pointer.
 *
 * With `fluid`, the pointer also stirs the field like liquid: its movement is
 * written into a small velocity buffer that drifts along itself and fades,
 * and the field is read through that buffer, so the gradient and its lines
 * smear along the stroke. Where the wake is strong, the red and blue
 * channels part a little, like light through a lens.
 *
 * The CSS gradient on the wrapper is the fallback: it shows before the first
 * frame, when WebGL is unavailable, and under reduced motion (where a single
 * still frame is drawn instead of animating, with no fluid). Rendering pauses
 * while the canvas is off screen or the tab is hidden.
 */
const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform sampler2D uFlow;
uniform float uFluid;

vec3 palette(float t) {
  vec3 c0 = vec3(0.306, 0.008, 0.557);
  vec3 c1 = vec3(0.451, 0.012, 0.710);
  vec3 c2 = vec3(0.643, 0.078, 0.784);
  vec3 c3 = vec3(0.906, 0.235, 0.773);
  vec3 c4 = vec3(0.969, 0.710, 0.898);
  t = clamp(t, 0.0, 1.0);
  if (t < 0.25) return mix(c0, c1, t / 0.25);
  if (t < 0.50) return mix(c1, c2, (t - 0.25) / 0.25);
  if (t < 0.75) return mix(c2, c3, (t - 0.50) / 0.25);
  return mix(c3, c4, (t - 0.75) / 0.25);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

vec3 field(vec2 uv) {
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 m = vec2(uMouse.x * aspect, uMouse.y);
  float t = uTime * 0.06;

  float n = noise(p * 1.6 + vec2(t, -t)) * 0.6 + noise(p * 3.2 - vec2(t * 1.3, t)) * 0.3;
  float pull = exp(-distance(p, m) * 3.0);

  float g = uv.x * 0.7 + uv.y * 0.3 + (n - 0.45) * 0.35 + 0.12 * pull;
  vec3 col = palette(g);

  float warp = n * 2.2 + 0.35 * pull;
  float lines = sin((p.x + p.y * 0.6 + warp) * 90.0);
  return col + smoothstep(0.9, 1.0, lines) * 0.11;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col;
  if (uFluid > 0.5) {
    vec4 f = texture2D(uFlow, uv);
    vec2 v = f.xy * 2.0 - 1.0;
    float ink = f.z;
    // read the field from upstream of the wake, so it smears along the stroke
    vec2 q = uv - v * 0.095;
    if (ink > 0.01) {
      vec2 dir = v / (length(v) + 1e-4);
      vec2 ca = dir * (0.006 + 0.024 * ink);
      col = vec3(field(q + ca).r, field(q).g, field(q - ca).b);
      col += ink * 0.05;
    } else {
      col = field(q);
    }
  } else {
    col = field(uv);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

/** The wake: velocity in rg (0.5 is still), how much has been stirred in b. */
const FLOW = `
precision mediump float;
uniform sampler2D uPrev;
uniform vec2 uSize;
uniform vec2 uPos;
uniform vec2 uVel;
uniform float uAspect;

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 v0 = texture2D(uPrev, uv).xy * 2.0 - 1.0;
  // carry the wake along its own velocity
  vec4 prev = texture2D(uPrev, uv - v0 * 0.012);
  vec2 v = (prev.xy * 2.0 - 1.0) * 0.962;
  float ink = prev.z * 0.95;
  // an 8-bit buffer never quite reaches zero by multiplying: shave the rest
  v = sign(v) * max(abs(v) - 0.006, 0.0);
  ink = max(ink - 0.004, 0.0);

  vec2 d = uv - uPos;
  d.x *= uAspect;
  float s = exp(-dot(d, d) / 0.0035);
  v += uVel * s;
  ink += length(uVel) * s * 1.5;

  gl_FragColor = vec4(clamp(v, -1.0, 1.0) * 0.5 + 0.5, clamp(ink, 0.0, 1.0), 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function link(gl: WebGLRenderingContext, frag: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

export default function GradientCanvas({
  className = "",
  style,
  children,
  fluid = false,
}: {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  /** Let the pointer stir the field (the hero panel). */
  fluid?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const program = link(gl, FRAG);
    if (!program) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const bindQuad = (p: WebGLProgram) => {
      const loc = gl.getAttribLocation(p, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    };

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uFluid = gl.getUniformLocation(program, "uFluid");
    const uFlow = gl.getUniformLocation(program, "uFlow");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- The wake: two small buffers, read from one and written to the other.
    const flowProgram = fluid && !reduced ? link(gl, FLOW) : null;
    const FW = 128;
    let FH = 100;
    type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer };
    let targets: Target[] = [];
    let readIdx = 0;
    const fu = flowProgram
      ? {
          prev: gl.getUniformLocation(flowProgram, "uPrev"),
          size: gl.getUniformLocation(flowProgram, "uSize"),
          pos: gl.getUniformLocation(flowProgram, "uPos"),
          vel: gl.getUniformLocation(flowProgram, "uVel"),
          aspect: gl.getUniformLocation(flowProgram, "uAspect"),
        }
      : null;
    const makeTargets = () => {
      targets.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      });
      targets = [0, 1].map(() => {
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fbo = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0.5, 0.5, 0, 1); // still water
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { tex, fbo };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const mouse = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5 };
    // raw pointer in canvas space, and where it was last frame
    const pen = { x: -1, y: -1, lx: -1, ly: -1, inside: false };
    let frame = 0;
    let visible = true;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      if (flowProgram) {
        FH = Math.max(16, Math.round((FW * canvas.height) / canvas.width));
        makeTargets();
      }
    };

    const stepFlow = () => {
      if (!flowProgram || !fu || targets.length < 2) return;
      let vx = 0;
      let vy = 0;
      if (pen.inside && pen.lx >= 0) {
        vx = (pen.x - pen.lx) * 22;
        vy = (pen.y - pen.ly) * 22;
        const len = Math.hypot(vx, vy);
        if (len > 1) {
          vx /= len;
          vy /= len;
        }
      }
      pen.lx = pen.x;
      pen.ly = pen.y;

      const write = 1 - readIdx;
      gl.useProgram(flowProgram);
      bindQuad(flowProgram);
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[write].fbo);
      gl.viewport(0, 0, FW, FH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[readIdx].tex);
      gl.uniform1i(fu.prev, 0);
      gl.uniform2f(fu.size, FW, FH);
      gl.uniform2f(fu.pos, pen.x, pen.y);
      gl.uniform2f(fu.vel, vx, vy);
      gl.uniform1f(fu.aspect, canvas.width / Math.max(1, canvas.height));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      readIdx = write;
    };

    const draw = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      stepFlow();
      gl.useProgram(program);
      bindQuad(program);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      const live = targets.length === 2;
      gl.uniform1f(uFluid, live ? 1 : 0);
      if (live) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, targets[readIdx].tex);
        gl.uniform1i(uFlow, 0);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.dataset.ready = "true";
    };

    const loop = (now: number) => {
      draw(now);
      if (visible && !document.hidden) frame = requestAnimationFrame(loop);
    };

    const play = () => {
      cancelAnimationFrame(frame);
      if (reduced) draw(start + 8000);
      else frame = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      mouse.tx = x;
      mouse.ty = y;
      const inside = x > -0.05 && x < 1.05 && y > -0.05 && y < 1.05;
      if (inside && !pen.inside) {
        // entering: start the stroke here rather than streaking in from afar
        pen.lx = x;
        pen.ly = y;
      }
      pen.inside = inside;
      pen.x = x;
      pen.y = y;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
    });
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(start + 8000);
    });
    const onVisibility = () => !document.hidden && visible && play();

    resize();
    play();
    io.observe(canvas);
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [fluid]);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      data-fluid={fluid || undefined}
      style={{
        ...style,
        background:
          "linear-gradient(120deg, #4E028E 0%, #7303B5 30%, #A414C8 52%, #E73CC5 78%, #F7B5E5 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 data-[ready=true]:opacity-100"
      />
      {children}
    </div>
  );
}
