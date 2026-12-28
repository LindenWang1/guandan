import type { Move, Position } from "./engine.js";

type Layer = { in: number; out: number; w: Float32Array; b: Float32Array };
export type Network = {
  /** Width of the first hidden layer. */
  h: number;
  /** First-layer weights for the state and action inputs, stored input by input. */
  ws: Float32Array;
  wa: Float32Array;
  b1: Float32Array;
  rest: Layer[];
};
export function loadNeural(): Promise<Network>;
export function candidates(position: Position, seat: number): (Move | null)[];
export function chooseNeural(network: Network, position: Position, seat: number): Move | null;
export function qValues(network: Network, state: Float32Array, actions: Float32Array[]): number[];
