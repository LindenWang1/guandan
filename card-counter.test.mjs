import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "./dist/engine.js";
import { unseenCards, cardCounterHTML } from "./dist/card-counter.js";
import { translate } from "./dist/i18n.js";

const card = (r, s = "♠", d = 0) => ({ id: `${d}-${r}-${s}`, r, s });

function tableAt(level, hand, played = []) {
  const game = new Game();
  game.phase = "playing";
  game.level = level;
  game.hands = [hand, [], [], []];
  game.playedCards = played.map((cards, i) => ({
    player: (i % 3) + 1,
    move: { cards, as: cards },
  }));
  return game;
}
const leftOf = (game, rank) =>
  unseenCards(game).ranks.find((r) => r.rank === rank).left;

test("the counter starts from two full decks minus your own hand", () => {
  const game = tableAt(5, [card(3), card(3, "♥"), card(16, "★")]);
  assert.equal(leftOf(game, 3), 6);
  assert.equal(leftOf(game, 16), 1);
  assert.equal(leftOf(game, 15), 2);
  assert.equal(leftOf(game, 9), 8);
});
test("played cards are subtracted, including wild hearts", () => {
  const game = tableAt(
    5,
    [card(5, "♥")],
    [[card(7), card(7, "♦")], [card(5, "♥", 1)]],
  );
  const { wildsLeft } = unseenCards(game);
  assert.equal(leftOf(game, 7), 6);
  assert.equal(leftOf(game, 5), 6);
  assert.equal(wildsLeft, 0);
});
test("ranks run in playing strength, with the level rank below the jokers", () => {
  const order = unseenCards(tableAt(9, [])).ranks.map((r) => r.rank);
  assert.deepEqual(order.slice(-3), [9, 15, 16]);
  assert.equal(order[0], 2);
  assert.equal(order.length, 15);
});
test("the counter only shows while a hand is being played", () => {
  const game = tableAt(2, []);
  assert.match(cardCounterHTML(game), /Still Out/);
  game.phase = "round-over";
  assert.equal(cardCounterHTML(game), "");
});
test("counter labels translate to Chinese", () => {
  assert.equal(translate("Small Joker: 2 left"), "小王：剩 2 张");
  assert.equal(translate("Q: 0 left"), "Q：剩 0 张");
  assert.equal(translate("Still Out"), "记牌器");
});
test("a card you handed over in tribute counts as seen, once", () => {
  const given = card(14, "♠");
  const game = tableAt(2, [], [[given]]);
  game.tributes = [{ kind: "pay", from: 0, to: 1, card: given }];
  assert.equal(leftOf(game, 14), 7);
  game.playedCards = [];
  assert.equal(leftOf(game, 14), 7);
  game.tributes = [{ kind: "pay", from: 3, to: 0, card: given }];
  assert.equal(leftOf(game, 14), 8);
});
