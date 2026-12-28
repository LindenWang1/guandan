"use client";

import { motion, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const FRAGMENT = `
precision mediump float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float total = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 4; octave++) {
    total += amplitude * noise(p);
    p *= 2.03;
    amplitude *= 0.5;
  }
  return total;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * resolution) / resolution.y;
  vec2 toPointer = uv - pointer;
  float pull = exp(-dot(toPointer, toPointer) * 3.0);
  float angle = 1.4 * pull + 0.35 * sin(time * 0.05);
  uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;

  vec2 warp = vec2(fbm(uv * 1.6 + time * 0.03), fbm(uv * 1.6 - time * 0.025 + 4.2));
  float paint = fbm(uv * 2.2 + warp * 2.4);
  float streak = smoothstep(0.55, 0.62, fbm(uv * 3.0 + warp * 3.0 + 9.0));

  vec3 lacquer = vec3(0.075, 0.045, 0.04);
  vec3 oxblood = vec3(0.36, 0.06, 0.05);
  vec3 cinnabar = vec3(0.78, 0.22, 0.13);
  vec3 gold = vec3(0.85, 0.66, 0.32);

  vec3 color = mix(lacquer, oxblood, smoothstep(0.35, 0.7, paint));
  color = mix(color, cinnabar, smoothstep(0.68, 0.86, paint) * 0.55);
  color += gold * streak * 0.07;

  float vignette = smoothstep(1.25, 0.2, length(uv * vec2(0.8, 1.0)));
  gl_FragColor = vec4(color * vignette, 1.0);
}
`;

const RESOLUTION_SCALE = 0.5;
const FRAME_INTERVAL = 1000 / 30;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function createProgram(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  return program;
}

function useSwirl(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    const program = gl && !gl.isContextLost() ? createProgram(gl) : null;
    if (!canvas) return;
    canvas.dataset.ready = program ? "true" : "false";
    if (!gl || !program) return;

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const target = { x: 0.25, y: 0.1 };
    const pointer = { x: 0.25, y: 0.1 };
    let visible = true;
    let frame = 0;
    let last = 0;

    const resize = () => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * RESOLUTION_SCALE));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * RESOLUTION_SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden || now - last < FRAME_INTERVAL) return;
      last = now;
      pointer.x += (target.x - pointer.x) * 0.06;
      pointer.y += (target.y - pointer.y) * 0.06;
      gl.uniform2f(uniform("resolution"), canvas.width, canvas.height);
      gl.uniform2f(uniform("pointer"), pointer.x, pointer.y);
      gl.uniform1f(uniform("time"), now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const onPointer = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      target.x = (event.clientX - box.left - box.width / 2) / box.height;
      target.y = -(event.clientY - box.top - box.height / 2) / box.height;
    };

    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    const resizer = new ResizeObserver(resize);
    observer.observe(canvas);
    resizer.observe(canvas);
    window.addEventListener("pointermove", onPointer, { passive: true });
    resize();
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizer.disconnect();
      window.removeEventListener("pointermove", onPointer);
    };
  }, [canvasRef]);
}

/** Slow-moving lacquer paint behind the hero deck. It leans toward the pointer and pauses when off screen. */
export function LacquerSwirl({ opacity }: { opacity: MotionValue<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useSwirl(canvasRef);
  return (
    <motion.canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full data-[ready=false]:hidden" style={{ opacity }} />
  );
}
