"use client";

import { useEffect, useRef, useState } from "react";
import type { Trace } from "@/lib/networkTrace";
import { useSettledReducedMotion } from "../useSettledReducedMotion";
import { drawNetwork, heightFor, layoutUnits, type NetworkColors, type NetworkLayout } from "./networkCanvas";

const WAVE_MS = 1100;

function readColors(element: Element): NetworkColors {
  const styles = getComputedStyle(element);
  const token = (name: string) => styles.getPropertyValue(name).trim();
  return { idle: token("--color-wire"), lit: token("--color-text"), adds: token("--color-gold"), takes: token("--color-accent") };
}

function useMeasuredWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function prepareCanvas(canvas: HTMLCanvasElement, layout: NetworkLayout) {
  const density = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = layout.width * density;
  canvas.height = layout.height * density;
  const context = canvas.getContext("2d");
  context?.scale(density, density);
  return context;
}

/** Every unit in the network at its true strength, with a wave of light each time a new move goes through. */
export function NetworkFigure({ trace, label }: { trace: Trace | null; label: string }) {
  const { ref, width } = useMeasuredWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useSettledReducedMotion();
  const height = heightFor(width || 640);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0) return;
    const layout = layoutUnits(width, height);
    const context = prepareCanvas(canvas, layout);
    if (!context) return;
    const colors = readColors(canvas);
    if (!trace || reduceMotion) {
      drawNetwork(context, layout, trace, colors, 1);
      return;
    }
    let frame = 0;
    const startedAt = performance.now();
    const draw = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / WAVE_MS));
      drawNetwork(context, layout, trace, colors, progress);
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [trace, width, height, reduceMotion]);

  return (
    <div ref={ref} style={{ height }} className="w-full">
      <canvas ref={canvasRef} role="img" aria-label={label} className="block size-full" />
    </div>
  );
}
