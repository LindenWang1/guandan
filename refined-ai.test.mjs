import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Game, lowestReturnable, moves } from "./dist/engine.js";
import { chooseTributeReturn } from "./dist/expert-ai.js";
import { translate } from "./dist/i18n.js";
import { chooseRefined, loadRefined, readRefined } from "./dist/refined-ai.js";
import { optionNumbers, passesSoFar } from "./dist/refined-view.js";
import bundled from "./dist/refined-weights.js";
import { match, seeded } from "./ai/arena.mjs";
import { digest, playShortMatch } from "./ai/check-refined.mjs";

const ai = await loadRefined();
const neural = (g, p) => chooseRefined(ai, g, p);
const deal = (seed, level = 2) => {
  const g = new Game({ random: seeded(seed), manualTribute: true });
  g.levels = [level, level];
  return g.deal();
};
const playMove = (g, p, m) =>
  m
    ? g.play(
        p,
        m.cards.map((c) => c.id),
        m.key,
      )
    : g.pass(p);

test("the bundled numbers are the ones from the research repository", () => {
  assert.equal(Object.keys(bundled.weights).length, 65);
  assert.deepEqual(
    bundled.sources.map((s) => s.file),
    [
      "LindenWang1/guandan-model, models/deep/weights.json",
      "LindenWang1/guandan-model, models/deep/refiner.json",
    ],
  );
  for (const { sha256 } of bundled.sources)
    assert.match(sha256, /^[0-9a-f]{64}$/);
  // Every number: a new set needs a new hash here and new hands to replay.
  assert.equal(
    createHash("sha256")
      .update(JSON.stringify([bundled.weights, bundled.net]))
      .digest("hex"),
    "adf5f085039a045d7a206e7e9f6367d56f86af391ba11e0d9f06f926641a0944",
  );
  const cut = Buffer.from(bundled.net, "base64").subarray(4).toString("base64");
  assert.throws(() => readRefined({ ...bundled, net: cut }), /numbers, not/);
});

test("plays the research version's hands move for move, tribute included", () => {
  // Written by ai/check-refined.mjs from the compiled original.
  const hands = JSON.parse(readFileSync("ai/refined-hands.json", "utf8")),
    seeds = [...new Set(hands.map((h) => h.seed))];
  const replayed = seeds.flatMap((seed) =>
    playShortMatch(seed, neural).map((played) => ({
      seed,
      moves: played.length,
      sha256: digest(played),
    })),
  );
  assert.ok(hands.length >= 30);
  assert.deepEqual(replayed, hands);
});

test("plays only legal moves and always takes a finishing play", () => {
  let overPartner = 0;
  for (let seed = 1; seed <= 13; seed++) {
    const g = deal(seed, 1 + seed);
    while (g.phase === "playing") {
      const p = g.turn,
        legal = moves(g.hands[p], g.level, g.trick?.move),
        m = neural(g, p);
      if (m) assert.ok(legal.some((x) => x.key === m.key));
      if (legal.some((x) => x.cards.length === g.hands[p].length))
        assert.equal(m.cards.length, g.hands[p].length);
      if (m && g.trick?.player === (p + 2) % 4) overPartner++;
      playMove(g, p, m);
    }
    assert.match(g.phase, /over$/);
  }
  assert.ok(overPartner > 0, "it may take the trick from its partner");
});

test("never reads other players' card faces", () => {
  const g = deal(7);
  while (g.phase === "playing") {
    const p = g.turn,
      m = neural(g, p);
    const masked = {
      ...g,
      hands: g.hands.map((h, i) => (i === p ? h : Array(h.length).fill(null))),
    };
    assert.equal(neural(masked, p)?.key, m?.key);
    playMove(g, p, m);
  }
});

test("a saved game plays on the same after a reload", () => {
  const g = deal(11);
  for (let i = 0; i < 30; i++) {
    const p = g.turn,
      m = neural(g, p);
    assert.equal(neural(JSON.parse(JSON.stringify(g)), p)?.key, m?.key);
    playMove(g, p, m);
  }
});

test("works out who passed on what from the plays alone", () => {
  const pair = (value) => ({ type: "Pair", value, cards: [] });
  const g = {
    order: [],
    turn: 0,
    trick: { player: 2, move: pair(10) },
    playedCards: [
      { player: 0, move: pair(5) }, // seats 1 and 2 pass
      { player: 3, move: pair(8) }, // seats 0 and 1 pass
      { player: 2, move: pair(10) }, // seat 3 passes
    ],
  };
  // 20 less the value, and nothing for letting a partner keep the trick.
  assert.deepEqual(
    passesSoFar(g).map((forms) => forms[1]),
    [12, 15, 0, 10],
  );
  assert.ok(passesSoFar(g).every((forms) => forms[0] === 0));
  // Seat 0 goes out on the 5s and its partner plays next: read as both
  // opponents passing and the partner leading.
  const out = {
    order: [0],
    turn: 3,
    trick: { player: 2, move: pair(7) },
    playedCards: [
      { player: 0, move: pair(5) },
      { player: 2, move: pair(7) },
    ],
  };
  assert.deepEqual(
    passesSoFar(out).map((forms) => forms[1]),
    [0, 15, 0, 15],
  );
});

test("beats Expert on duplicate deals", () => {
  const r = match(neural, "expert", 40, 500);
  assert.equal(r.hands, 80);
  assert.ok(r.pointsPerHand > 0, `net levels per hand ${r.pointsPerHand}`);
});

test("AI players return their lowest card unless told otherwise", () => {
  // The hand after a 1-2 finish: both losers pay, and seats 1 and 3 return.
  const second = (seed, options) => {
    const g = new Game({ random: seeded(seed) });
    g.round = 1;
    g.declarer = 1;
    g.result = { order: [1, 3, 0, 2], partnerPlace: 2 };
    return g.deal(options);
  };
  const cardFrom = (g, seat) =>
    g.tributes.find((t) => t.kind === "return" && t.from === seat)?.card.id;
  // Seat 1 plans its return and seat 3 does not.
  const chooseReturn = (hand, received, level, seat) =>
    seat === 1
      ? chooseTributeReturn(hand, received, level)
      : lowestReturnable(hand, received, level);
  let changed = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const plain = second(seed),
      planned = second(seed, { chooseReturn });
    assert.equal(cardFrom(planned, 3), cardFrom(plain, 3));
    if (cardFrom(planned, 1) !== cardFrom(plain, 1)) changed++;
    assert.equal(planned.phase, "playing");
    assert.equal(new Set(planned.hands.flat().map((c) => c.id)).size, 108);
  }
  assert.ok(changed > 0);
});

test("the pass comes first among the options and shows what it leaves", () => {
  const view = { hand: { size: 9 }, now: { plays: 4 } };
  const [pass] = optionNumbers(view, [{ move: null, score: 3 }]);
  assert.equal(pass.length, 36);
  assert.deepEqual(pass.slice(0, 5), [0, 1, 1, 0, 4]);
  assert.equal(pass[20], 9);
});

test("Neural's messages are translated", () => {
  const source = (file) => readFileSync("dist/" + file, "utf8"),
    [about] = source("preferences.js").match(/Neural is the strongest[^<]+/),
    [missing] = source("app.js").match(/The Neural AI could not load[^"]+/);
  for (const text of [about, missing])
    assert.match(translate(text), /神经网络/);
});
