import type { Move, Position } from "./engine.js";

export const STATE_DIM: number;
export const ACTION_DIM: number;
export function encodeState(position: Position, seat: number): Float32Array;
export function encodeAction(position: Position, seat: number, move: Move | null): Float32Array;
