import type { Move, Position } from "@/engine/engine.js";
import { candidates, type Network, qValues } from "@/engine/neural-ai.js";
import { encodeAction, encodeState, STATE_DIM } from "@/engine/neural-features.js";

/** The network was trained on results divided by three, the most levels one hand can win. */
const LEVELS_PER_POINT = 3;

export type ScoredMove = { move: Move | null; levels: number };

/** Every move the network weighs up from this seat, best first, scored in levels its team can expect to win. */
export function scoreMoves(network: Network, position: Position, seat: number): ScoredMove[] {
  const options = candidates(position, seat);
  const state = encodeState(position, seat);
  const scores = qValues(network, state, options.map((move) => encodeAction(position, seat, move)));
  return options.map((move, index) => ({ move, levels: scores[index] * LEVELS_PER_POINT })).sort((a, b) => b.levels - a.levels);
}

/** One real connection: how much a unit adds to, or takes from, a unit in the next layer. */
export type Link = { layer: number; from: number; to: number; push: number };
export type Trace = { layers: Float32Array[]; links: Link[] };

type WeightAt = (from: number, to: number) => number;

function weightReaders(network: Network): WeightAt[] {
  const firstLayer: WeightAt = (from, to) =>
    from < STATE_DIM ? network.ws[from * network.h + to] : network.wa[(from - STATE_DIM) * network.h + to];
  return [firstLayer, ...network.rest.map((layer): WeightAt => (from, to) => layer.w[to * layer.in + from])];
}

function forward(input: Float32Array, weightAt: WeightAt, bias: Float32Array, isOutput: boolean) {
  const output = Float32Array.from(bias);
  input.forEach((value, from) => {
    if (value === 0) return;
    for (let to = 0; to < output.length; to += 1) output[to] += value * weightAt(from, to);
  });
  return isOutput ? output : output.map((value) => Math.max(0, value));
}

const LINKS_PER_LAYER = 70;

function strongestLinks(layer: number, input: Float32Array, output: Float32Array, weightAt: WeightAt): Link[] {
  const active = [...input.keys()].filter((from) => input[from] !== 0);
  const lit = [...output.keys()].filter((to) => output[to] !== 0);
  const strengths = Float32Array.from(active.flatMap((from) => lit.map((to) => Math.abs(input[from] * weightAt(from, to)))));
  const cutoff = strengths.toSorted().at(-LINKS_PER_LAYER) ?? 0;
  const links: Link[] = [];
  strengths.forEach((strength, index) => {
    if (strength < cutoff || links.length === LINKS_PER_LAYER) return;
    const from = active[Math.floor(index / lit.length)];
    const to = lit[index % lit.length];
    links.push({ layer, from, to, push: input[from] * weightAt(from, to) });
  });
  return links;
}

/** Runs one move through the network and keeps every unit's value and the connections that mattered most. */
export function traceMove(network: Network, position: Position, seat: number, move: Move | null): Trace {
  const input = Float32Array.from([...encodeState(position, seat), ...encodeAction(position, seat, move)]);
  const biases = [network.b1, ...network.rest.map((layer) => layer.b)];
  const layers = [input];
  const links: Link[] = [];
  weightReaders(network).forEach((weightAt, index) => {
    const output = forward(layers[index], weightAt, biases[index], index === biases.length - 1);
    links.push(...strongestLinks(index, layers[index], output, weightAt));
    layers.push(output);
  });
  return { layers, links };
}
