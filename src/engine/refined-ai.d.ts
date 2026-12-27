import type { Move, Position } from "./engine.js";

/** The Neural level: tuned scores and the small network that adjusts them. */
export type Refined = { weights: Record<string, number>; net: Record<string, number | Float32Array>; planners: Record<number, unknown> };
export function loadRefined(): Promise<Refined>;
export function chooseRefined(ai: Refined, position: Position & { order: number[] }, seat: number): Move | null;
