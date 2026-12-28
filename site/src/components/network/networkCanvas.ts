import type { Link, Trace } from "@/lib/networkTrace";

/** Each block of units, in columns, laid out left to right. The two input blocks share the first stage. */
const STATE_UNITS = 376;
const BLOCKS = [
  { stage: 0, start: 0, units: STATE_UNITS, columns: 12, row: 0 },
  { stage: 0, start: STATE_UNITS, units: 141, columns: 12, row: 33.5 },
  { stage: 1, start: 0, units: 256, columns: 8, row: 6.75 },
  { stage: 2, start: 0, units: 128, columns: 4, row: 6.75 },
  { stage: 3, start: 0, units: 64, columns: 2, row: 6.75 },
];
const ROWS = 45.5;
const COLUMNS_IN_TOTAL = 26;
const STAGES = 5;

type Point = { x: number; y: number };
export type NetworkLayout = { width: number; height: number; pitch: number; stages: Point[][] };

export const heightFor = (width: number) => Math.round(Math.min(500, Math.max(300, width * 0.62)));

/** Where every one of the 966 units sits for a canvas of this size. */
export function layoutUnits(width: number, height: number): NetworkLayout {
  const outputRoom = width * 0.09;
  const pitch = Math.min(height / (ROWS + 1), (width * 0.55) / COLUMNS_IN_TOTAL);
  const gap = (width - outputRoom - COLUMNS_IN_TOTAL * pitch) / (STAGES - 1);
  const top = (height - ROWS * pitch) / 2;
  const stages: Point[][] = Array.from({ length: STAGES }, () => []);
  const columnsBefore = [0, 12, 20, 24];
  for (const block of BLOCKS) {
    const left = columnsBefore[block.stage] * pitch + block.stage * gap;
    for (let unit = 0; unit < block.units; unit += 1) {
      stages[block.stage][block.start + unit] = {
        x: left + ((unit % block.columns) + 0.5) * pitch,
        y: top + (block.row + Math.floor(unit / block.columns) + 0.5) * pitch,
      };
    }
  }
  stages[STAGES - 1] = [{ x: width - outputRoom / 2, y: height / 2 }];
  return { width, height, pitch, stages };
}

export type NetworkColors = { idle: string; lit: string; adds: string; takes: string };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** How far the wave has filled a stage (0 to 1), given progress across the whole network. */
const stageGlow = (progress: number, stage: number) => clamp(progress * STAGES - stage);

function drawLink(context: CanvasRenderingContext2D, layout: NetworkLayout, link: Link, reach: number) {
  const from = layout.stages[link.layer][link.from];
  const to = layout.stages[link.layer + 1][link.to];
  const bend = (to.x - from.x) * 0.5;
  const length = Math.hypot(to.x - from.x, to.y - from.y) * 1.15;
  context.setLineDash(reach < 1 ? [length * reach, length * 2] : []);
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.bezierCurveTo(from.x + bend, from.y, to.x - bend, to.y, to.x, to.y);
  context.stroke();
}

function drawLinks(context: CanvasRenderingContext2D, layout: NetworkLayout, trace: Trace, colors: NetworkColors, progress: number) {
  const strongest = trace.layers.map((_, layer) =>
    trace.links.reduce((most, link) => (link.layer === layer ? Math.max(most, Math.abs(link.push)) : most), 0),
  );
  for (const link of trace.links) {
    const reach = stageGlow(progress, link.layer + 0.4);
    if (reach === 0) continue;
    const strength = Math.abs(link.push) / strongest[link.layer];
    context.strokeStyle = link.push > 0 ? colors.adds : colors.takes;
    context.globalAlpha = 0.12 + strength * 0.6;
    context.lineWidth = 0.6 + strength * 1.6;
    drawLink(context, layout, link, reach);
  }
  context.setLineDash([]);
}

function drawDots(context: CanvasRenderingContext2D, points: Point[], radius: number, alphaOf: (unit: number) => number) {
  points.forEach((point, unit) => {
    const alpha = alphaOf(unit);
    if (alpha <= 0) return;
    context.globalAlpha = alpha;
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    context.fill();
  });
}

function drawStage(context: CanvasRenderingContext2D, layout: NetworkLayout, stage: number, values: Float32Array | null, glow: number, colors: NetworkColors) {
  const points = layout.stages[stage];
  context.fillStyle = colors.idle;
  drawDots(context, points, layout.pitch * 0.22, () => 0.55);
  if (!values || glow === 0) return;
  const brightest = values.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
  context.fillStyle = colors.lit;
  drawDots(context, points, layout.pitch * 0.36, (unit) => glow * Math.sqrt(Math.abs(values[unit]) / brightest));
}

function drawOutput(context: CanvasRenderingContext2D, layout: NetworkLayout, score: number | null, glow: number, colors: NetworkColors) {
  const [point] = layout.stages[STAGES - 1];
  const radius = Math.min(16, layout.pitch * 1.6);
  context.globalAlpha = 1;
  context.fillStyle = colors.idle;
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, Math.PI * 2);
  context.fill();
  if (score === null || glow === 0) return;
  context.fillStyle = score >= 0 ? colors.adds : colors.takes;
  context.globalAlpha = glow;
  context.beginPath();
  context.arc(point.x, point.y, radius * glow, 0, Math.PI * 2);
  context.fill();
}

/** Draws one frame of a move passing through the network, from nothing lit (0) to a finished score (1). */
export function drawNetwork(context: CanvasRenderingContext2D, layout: NetworkLayout, trace: Trace | null, colors: NetworkColors, progress: number) {
  context.clearRect(0, 0, layout.width, layout.height);
  if (trace) drawLinks(context, layout, trace, colors, progress);
  for (let stage = 0; stage < STAGES - 1; stage += 1) {
    drawStage(context, layout, stage, trace?.layers[stage] ?? null, stageGlow(progress, stage), colors);
  }
  drawOutput(context, layout, trace ? trace.layers[STAGES - 1][0] : null, stageGlow(progress, STAGES - 1), colors);
  context.globalAlpha = 1;
}
