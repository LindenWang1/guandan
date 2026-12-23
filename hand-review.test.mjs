import test from "node:test";
import assert from "node:assert/strict";
import { Game, chooseAI, moves } from "./dist/engine.js";
import {
  canReview,
  dealUnseen,
  reviewHand,
  summarize,
  yourDecisions,
} from "./dist/hand-review.js";

const seeded = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const ids = (cards) => cards.map((c) => c.id).sort();
const finish = (work) => {
  for (let step = work.next(); ; step = work.next())
    if (step.done) return step.value;
};
const optionsFor = (game) =>
  moves(game.hands[0], game.level, game.trick?.move).length;
const facedNow = (game, move) => ({
  hand: ids(game.hands[0]),
  left: game.hands.map((hand) => hand.length),
  trick: game.trick?.move.key ?? null,
  options: optionsFor(game),
  key: move?.key ?? null,
});
function takeTurn(game, move) {
  if (!move) return game.pass(game.turn);
  return game.play(
    game.turn,
    move.cards.map((c) => c.id),
    move.key,
  );
}
function returnTributes(game) {
  while (game.phase === "tribute")
    game.returnTribute(
      game.hands[0].find((c) => c.id !== game.returns[0].received).id,
    );
}
// Plays one hand and keeps what you really faced at each of your turns.
function playHand(game, random, yours) {
  const faced = [];
  game.deal();
  returnTributes(game);
  while (game.phase === "playing") {
    const level = game.turn ? "hard" : yours;
    const move = chooseAI(game, game.turn, level, random);
    if (game.turn === 0) faced.push(facedNow(game, move));
    takeTurn(game, move);
  }
  return faced;
}
function playedHand(seed, { rounds = 1, yours = "easy" } = {}) {
  const random = seeded(seed);
  const game = new Game({ random });
  let faced = [];
  for (let round = 0; round < rounds; round++)
    faced = playHand(game, random, yours);
  return { game, faced };
}

test("a finished hand is rebuilt exactly, passes included", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { game, faced } = playedHand(seed);
    const real = faced.filter((f) => f.options > (f.trick ? 0 : 1));
    const rebuilt = yourDecisions(game).map(({ position, yours }) => ({
      hand: ids(position.hands[0]),
      left: position.hands.map((hand) => hand.length),
      trick: position.trick?.move.key ?? null,
      key: yours?.key ?? null,
    }));
    assert.deepEqual(
      rebuilt,
      real.map(({ options, ...rest }) => rest),
      `seed ${seed}`,
    );
  }
});

test("a hand that began with tribute can be rebuilt too", () => {
  const { game, faced } = playedHand(21, { rounds: 2 });
  assert.equal(canReview(game), true);
  assert.deepEqual(
    yourDecisions(game).at(-1).position.hands[0].length,
    faced.filter((f) => f.options > (f.trick ? 0 : 1)).at(-1).hand.length,
  );
});

test("only a finished hand played from your seat can be reviewed", () => {
  const game = new Game({ random: seeded(4) });
  assert.equal(canReview(game), false);
  game.deal();
  assert.equal(canReview(game), false);
  const { game: done } = playedHand(4);
  assert.equal(canReview(done), true);
  assert.equal(canReview({ ...done, hands: [[], [], [], []] }), false);
});

test("the review never looks at cards you could not see", () => {
  const { game } = playedHand(6);
  const { position } = yourDecisions(game)[3];
  const seen = new Set(position.hands[0].map((c) => c.id));
  const dealt = dealUnseen(position, seeded(1));
  assert.deepEqual(ids(dealt.hands[0]), ids(position.hands[0]));
  assert.deepEqual(
    dealt.hands.map((hand) => hand.length),
    position.hands.map((hand) => hand.length),
  );
  assert.notDeepEqual(ids(dealt.hands[1]), ids(position.hands[1]));
  assert.ok(
    dealt.hands
      .slice(1)
      .flat()
      .every((c) => !seen.has(c.id)),
  );
  // Swapping the hidden hands changes nothing about the result.
  const hidden = { ...game, hands: [game.hands[0], [], [], []] };
  const effort = { look: 2, confirm: 2 };
  const swings = (g) =>
    finish(reviewHand(g, { random: seeded(9), effort })).turns.map(
      (turn) => turn.swing,
    );
  assert.deepEqual(swings(hidden), swings(game));
});

test("a review leaves the game untouched and accounts for every turn", () => {
  const { game } = playedHand(8);
  const before = JSON.stringify(game);
  const effort = { look: 2, confirm: 4 };
  const review = finish(reviewHand(game, { random: seeded(2), effort }));
  assert.equal(JSON.stringify(game), before);
  assert.equal(review.turns.length, yourDecisions(game).length);
  assert.equal(
    review.agreed,
    review.turns.filter((turn) => turn.verdict === "agreed").length,
  );
  if (review.costliest) assert.ok(review.costliest.swing < 0);
  if (review.best) assert.ok(review.best.swing > 0);
});

test("the same hand always gets the same review", () => {
  const { game } = playedHand(8);
  const effort = { look: 2, confirm: 4 };
  const review = () => finish(reviewHand(game, { effort }));
  assert.deepEqual(review(), review());
});

test("a gap is only called when fresh deals confirm it", () => {
  const { game } = playedHand(8);
  const effort = { look: 4, confirm: 6 };
  for (const turn of finish(reviewHand(game, { effort })).turns) {
    if (turn.verdict === "agreed") continue;
    assert.ok(["close", "better", "worse"].includes(turn.verdict));
    if (turn.verdict !== "close") {
      assert.equal(turn.deals, effort.confirm);
      assert.ok(Math.abs(turn.swing) >= 2 * turn.error);
    }
  }
});

test("a card seen in tribute stays with its holder until it is played", () => {
  const { game } = playedHand(6);
  const { position } = yourDecisions(game)[0];
  const card = position.hands[2][0];
  position.tributes = [{ kind: "pay", from: 1, to: 2, card }];
  for (let seed = 1; seed < 12; seed++) {
    const { hands } = dealUnseen(position, seeded(seed));
    assert.ok(hands[2].some((c) => c.id === card.id));
    const dealt = hands.flat();
    assert.equal(new Set(dealt.map((c) => c.id)).size, dealt.length);
  }
});

test("the average gap comes with its margin of error", () => {
  assert.deepEqual(summarize([1, 1, 1, 1]), { swing: 1, error: 0 });
  const { swing, error } = summarize([3, -3, 3, -3]);
  assert.equal(swing, 0);
  assert.ok(Math.abs(error - Math.sqrt(3)) < 1e-9);
});
