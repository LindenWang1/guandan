import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "./dist/engine.js";
import { match, seeded } from "./ai/arena.mjs";
import {
  ACTION_DIM,
  STATE_DIM,
  encodeAction,
  encodeState,
} from "./dist/neural-features.js";
import {
  candidates,
  chooseNeural,
  loadNeural,
  qValues,
} from "./dist/neural-ai.js";
import weights from "./dist/neural-weights.js";
import { preferences } from "./dist/preferences.js";

const net = await loadNeural();
const deal = (seed, level = 2) => {
  const g = new Game({ random: seeded(seed), manualTribute: true });
  g.levels = [level, level];
  g.deal();
  return g;
};
const neural = Object.assign((g, p) => chooseNeural(net, g, p), {
  label: "neural",
});

test("the bundled network has the trained shape", () => {
  assert.equal(weights.state_dim, STATE_DIM);
  assert.equal(weights.action_dim, ACTION_DIM);
  assert.deepEqual(
    weights.layers.map((l) => [l.in, l.out]),
    [
      [517, 256],
      [256, 128],
      [128, 64],
      [64, 1],
    ],
  );
  assert.match(weights.sha256, /^[0-9a-f]{64}$/);
});

test("scores match the trained network on a fixed position", () => {
  // Values from agents/neural.mjs in LindenWang1/guandan-model on the same
  // deal: the browser copy reproduces the network it was trained as.
  const g = deal(7),
    p = g.turn,
    cands = candidates(g, p);
  assert.equal(p, 0);
  assert.equal(cands.length, 75);
  const q = qValues(
    net,
    encodeState(g, p),
    cands.map((m) => encodeAction(g, p, m)),
  );
  const expected = [-0.348921, -0.23418, -0.267128, -0.414724, -0.628905];
  expected.forEach((v, i) => assert.ok(Math.abs(q[i] - v) < 1e-5, `${i}`));
  assert.equal(chooseNeural(net, g, p).key, "Full house/8//3");
});

test("plays only legal moves and finishes every hand", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const g = deal(seed, 2 + seed);
    while (g.phase === "playing") {
      const p = g.turn,
        m = chooseNeural(net, g, p);
      if (m)
        g.play(
          p,
          m.cards.map((c) => c.id),
          m.key,
        );
      else g.pass(p);
    }
    assert.equal(g.phase, "round-over");
  }
});

test("lets a winning partner keep the trick but always takes a finishing play", () => {
  let partnerTricks = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const g = deal(seed);
    while (g.phase === "playing") {
      const p = g.turn,
        m = chooseNeural(net, g, p);
      const hand = g.hands[p].length;
      if (g.trick && g.trick.player % 2 === p % 2) {
        partnerTricks++;
        if (m) assert.equal(m.cards.length, hand, "only a finishing play");
      }
      if (m)
        g.play(
          p,
          m.cards.map((c) => c.id),
          m.key,
        );
      else g.pass(p);
    }
  }
  assert.ok(partnerTricks > 0);
});

test("beats Medium on duplicate deals", () => {
  const r = match(neural, "normal", 30, 500);
  assert.equal(r.hands, 60);
  assert.ok(r.pointsPerHand > 0, `net levels per hand ${r.pointsPerHand}`);
});

test("Neural is a saved practice level", () => {
  const store = new Map();
  const storage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  preferences(storage).set("difficulty", "neural");
  assert.equal(preferences(storage).value.difficulty, "neural");
});
