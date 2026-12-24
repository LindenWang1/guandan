import test from "node:test";
import assert from "node:assert/strict";
import { createTableNews, newsSince } from "./dist/table-news.js";
import { lowCardStage } from "./dist/table-status.js";
import { combinationsHTML, explainSelection } from "./dist/combinations.js";
import { hintOptions } from "./dist/hint.js";
import { Game, moves } from "./dist/engine.js";
import { playFeedback } from "./dist/play-feedback.js";
import { dailyRecord } from "./dist/daily-deal.js";
import { translate } from "./dist/i18n.js";

const card = (r, s, copy = 0) => ({ r, s, id: `${r}${s}${copy}` });
const NAMES = ["You", "River", "Jade", "Lotus"];
function tableWith(hand, trickCards, leader = 1) {
  const game = new Game();
  Object.assign(game, { phase: "playing", level: 2, turn: 0, round: 1 });
  game.hands = [hand, ...[1, 2, 3].map(() => [card(3, "♣"), card(4, "♣")])];
  if (trickCards)
    game.trick = { player: leader, move: moves(trickCards, 2, null, true)[0] };
  return game;
}

test("plays and passes are told once, with a reminder on your turn", () => {
  const region = { innerHTML: "" };
  const news = createTableNews({
    region,
    nameOf: (p) => NAMES[p],
    escape: String,
  });
  const text = () => region.innerHTML.replace(/<[^>]+>/g, "");
  const game = { round: 1, playedCards: [], lastMoves: ["", "", "", ""] };
  news.observe(game, "");
  assert.equal(text(), "");
  const [move] = moves([card(9, "♠")], 2, null, true);
  game.playedCards.push({ player: 2, move });
  game.lastMoves = ["", "", "Single · 9", "Pass"];
  news.observe(game, "Your turn.");
  assert.equal(text(), "Jade played Single · 9. Lotus passed. Your turn.");
  region.innerHTML = "";
  news.observe(game, "Your turn.");
  assert.equal(text(), "", "nothing is repeated when nothing happened");
});

test("players are announced as they get down to 8 cards and then to 2", () => {
  const withCards = (counts) => ({ round: 1, phase: "playing", counts });
  assert.deepEqual(
    [9, 8, 3, 2, 1, 0].map((n) => lowCardStage(withCards([n]), 0)),
    [0, 1, 1, 2, 2, 0],
  );
  assert.equal(lowCardStage({ phase: "round-over", counts: [2] }, 0), 0);
  const before = { hand: ":1", plays: 0, moves: [], low: [0, 0, 0, 1] };
  assert.deepEqual(
    newsSince(before, withCards([5, 8, 12, 1]), (p) => NAMES[p]),
    ["River has 8 cards left.", "Lotus has 1 card left."],
  );
});

test("a selection that cannot be played says what is needed", () => {
  const explain = (cards, trick) =>
    explainSelection(cards, 2, trick && moves(trick, 2, null, true)[0]);
  const nines = [card(9, "♠"), card(9, "♥")];
  assert.match(explain([card(5, "♠"), card(9, "♥")]), /pair/);
  assert.equal(
    explain([card(5, "♠"), card(5, "♣")], nines),
    "You need a higher pair or a bomb.",
  );
  assert.equal(explain([card(5, "♠")], nines), "You need a pair or a bomb.");
  const bomb = ["♠", "♥", "♣", "♦"].map((s) => card(9, s));
  assert.equal(explain([card(5, "♠")], bomb), "You need a bigger bomb.");
});

test("Hint leads with Expert's choice and a reason that is true", () => {
  const last = tableWith([card(9, "♠")], [card(5, "♠")]);
  const [first] = hintOptions(last);
  assert.equal(first.move.cards.length, 1);
  assert.equal(first.reason, "It empties your hand.");
  const partner = tableWith(
    [card(14, "♠"), card(14, "♥"), card(6, "♣"), card(8, "♦")],
    [card(13, "♠")],
    2,
  );
  const options = hintOptions(partner);
  assert.equal(options[0].move, null);
  assert.match(options[0].reason, /partner is winning/);
  assert.ok(options.length > 1, "the legal plays still follow a pass");
  assert.deepEqual(
    hintOptions(tableWith([card(3, "♠")], [card(5, "♠")])),
    [],
  );
});

test("the guide marks the combination on the table", () => {
  const asked = (type) =>
    combinationsHTML(() => "", type).match(/class="asked".*?<h3>(.*?)</)?.[1];
  assert.equal(asked("Full house"), "Full House");
  assert.equal(asked("5-card bomb"), "Bomb");
  assert.equal(asked("Straight flush"), "Straight Flush");
  assert.equal(asked("Four-joker bomb"), "Four Jokers");
  assert.equal(asked(""), undefined);
});

test("spectators are never told that they are out of cards", () => {
  const live = { phase: "playing", connected: true, turn: 1, remaining: 0 };
  assert.equal(
    playFeedback({ ...live, watching: true }).label,
    "Watching Live",
  );
  assert.equal(playFeedback(live).label, "You’re Out");
});

test("a Daily Deal streak counts back until the first missed day", () => {
  const store = new Map();
  const record = dailyRecord({
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  });
  for (const day of ["2026-02-26", "2026-02-28", "2026-03-01"])
    record.record(day, { yourPlace: 1, partnerPlace: 2, levels: 3 });
  assert.equal(record.streak("2026-03-01"), 2);
  assert.equal(record.streak("2026-03-02"), 0);
});

test("the new table messages are translated", () => {
  for (const text of [
    "River played Single · 9.",
    "You passed.",
    "River has 8 cards left.",
    "Lotus has 1 card left.",
    "Hint: Pair · 9. It empties your hand.",
    "Hint: Pass. Your partner is winning this trick.",
    "You need a higher full house or a bomb.",
    "Mia takes over from Bo.",
    "That makes 3 days in a row.",
    "At Ace, winning the match counts as 4 levels and a failed attempt as none.",
    "Averaged over 90 replays. Hard AI plays every seat from here, and the cards you could not place are dealt at random each time.",
    "Expert’s choice was worth about 1.2 levels more, give or take 0.4.",
  ])
    assert.match(translate(text), /[\u4e00-\u9fff]/, text);
});
