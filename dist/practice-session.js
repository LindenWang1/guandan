import { Game, deck } from "./engine.js";
import { readScorebook } from "./scorebook.js";
import { isDailyKey } from "./daily-deal.js";

const KEY = "guandan-practice-v3";
const validCards = new Map(deck().map((c) => [c.id, c]));
export function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

const SAVED_PHASES = ["playing", "tribute", "round-over", "game-over"];
const ENDED_PHASES = ["round-over", "game-over"];
const isSeat = (n) => Number.isInteger(n) && n >= 0 && n < 4;
const isLevelRank = (n) => Number.isInteger(n) && n >= 2 && n <= 14;
const isList = (value, length) =>
  Array.isArray(value) && value.length === length;
const isRealCard = (c) =>
  validCards.get(c?.id)?.r === c.r && validCards.get(c?.id)?.s === c.s;

// Every card of the two decks is either in a hand or already played, once.
function holdsEveryCardOnce(state) {
  const cards = [
    ...state.hands.flat(),
    ...state.playedCards.flatMap((e) => e.move.cards),
  ];
  return (
    cards.length === 108 &&
    new Set(cards.map((c) => c.id)).size === 108 &&
    cards.every(isRealCard)
  );
}
// A save must pass every check, in order; a later check may rely on an
// earlier one (the card count needs hands and playedCards to be lists).
const SAVE_CHECKS = [
  (s) => SAVED_PHASES.includes(s.phase),
  (s) =>
    isList(s.names, 4) &&
    s.names.every((n) => typeof n === "string" && n.length <= 100),
  (s) => Number.isInteger(s.passes) && s.passes >= 0 && s.passes <= 2,
  (s) => isList(s.finishMoves, 4),
  (s) =>
    isSeat(s.turn) &&
    [0, 1].includes(s.declarer) &&
    isLevelRank(s.level) &&
    isList(s.levels, 2) &&
    s.levels.every(isLevelRank),
  (s) =>
    Number.isInteger(s.round) &&
    s.round >= 1 &&
    isList(s.hands, 4) &&
    s.hands.every(Array.isArray),
  (s) =>
    Array.isArray(s.playedCards) &&
    Array.isArray(s.order) &&
    s.order.every(isSeat) &&
    new Set(s.order).size === s.order.length &&
    Array.isArray(s.returns),
  (s) =>
    Array.isArray(s.history) && s.history.every((h) => typeof h === "string"),
  (s) =>
    isList(s.failures, 2) &&
    s.failures.every((n) => Number.isInteger(n) && n >= 0 && n < 3) &&
    isList(s.lastMoves, 4),
  holdsEveryCardOnce,
  (s) =>
    s.playedCards.every(
      (e) =>
        isSeat(e.player) &&
        Array.isArray(e.move.as) &&
        e.move.cards.length === e.move.as.length,
    ),
  (s) =>
    !s.trick || (isSeat(s.trick.player) && Array.isArray(s.trick.move?.cards)),
  (s) => !ENDED_PHASES.includes(s.phase) || !!s.result,
];

// Tribute markers: keep only well-formed records of real cards.
const validTribute = (t) =>
  isSeat(t?.from) &&
  (t.kind === "resist" ||
    (["pay", "return"].includes(t.kind) && isSeat(t.to) && isRealCard(t.card)));

function gameFrom(state) {
  // Select known fields so stored JSON cannot replace Game methods.
  const g = new Game();
  for (const key of Object.keys(g))
    if (key !== "random" && Object.hasOwn(state, key)) g[key] = state[key];
  g.tributes = Array.isArray(state.tributes)
    ? state.tributes.filter(validTribute)
    : [];
  g.lastActualMove = state.lastActualMove || null;
  g.scorebook = readScorebook(state.scorebook);
  g.__statsRecorded = state.__statsRecorded === true;
  g.daily = isDailyKey(state.daily) ? state.daily : null;
  g.practiceId =
    typeof state.practiceId === "string"
      ? state.practiceId
      : String(Date.now());
  return g;
}

// Only local practice state is saved here. Online hands remain server-authoritative.
export function restorePractice(raw) {
  try {
    const { version, state } = JSON.parse(raw);
    if (version !== 1 || !state) return null;
    return SAVE_CHECKS.every((check) => check(state)) ? gameFrom(state) : null;
  } catch {
    return null;
  }
}
export function practiceSession(storage = browserStorage(), key = KEY) {
  let previous = "";
  return {
    load() {
      try {
        return restorePractice(storage?.getItem(key));
      } catch {
        return null;
      }
    },
    save(game) {
      if (game.phase === "ready") return;
      const raw = JSON.stringify({ version: 1, state: game });
      if (raw === previous) return true;
      try {
        if (!storage) return false;
        storage.setItem(key, raw);
        previous = raw;
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      previous = "";
      try {
        storage?.removeItem(key);
      } catch {}
    },
  };
}
