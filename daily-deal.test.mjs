import test from "node:test";
import assert from "node:assert/strict";
import { Game, chooseAI } from "./dist/engine.js";
import {
  dailyKey,
  seededRandom,
  dailyOutcome,
  dailyRecord,
  shareText,
  isDailyKey,
} from "./dist/daily-deal.js";
import { restorePractice } from "./dist/practice-session.js";
import { translate } from "./dist/i18n.js";

const dealFor = (key) => {
  const game = new Game({ random: seededRandom(key) });
  game.daily = key;
  return game.deal();
};
const handIds = (game) => game.hands.map((h) => h.map((c) => c.id).join());

test("the date key uses the local calendar day", () => {
  assert.equal(dailyKey(new Date(2026, 11, 8, 23, 59)), "2026-12-08");
  assert.ok(isDailyKey("2026-12-08"));
  assert.ok(!isDailyKey("tomorrow"));
});
test("everyone gets the same cards and lead on the same day", () => {
  const a = dealFor("2026-12-18"),
    b = dealFor("2026-12-18");
  assert.deepEqual(handIds(a), handIds(b));
  assert.equal(a.turn, b.turn);
});
test("a different day deals different cards", () => {
  assert.notDeepEqual(
    handIds(dealFor("2026-12-18")),
    handIds(dealFor("2026-12-19")),
  );
});
test("the same Expert plays out identically from the same deal", () => {
  const playOut = () => {
    const game = dealFor("2026-12-18");
    const plays = [];
    for (let i = 0; i < 400 && game.phase === "playing"; i++) {
      const move = chooseAI(game, game.turn, "expert");
      plays.push(move ? move.cards.map((c) => c.id).join() : "pass");
      if (move)
        game.play(
          game.turn,
          move.cards.map((c) => c.id),
          move.key,
        );
      else game.pass(game.turn);
    }
    return plays;
  };
  assert.deepEqual(playOut(), playOut());
});
test("the outcome is told from your seat", () => {
  assert.deepEqual(dailyOutcome({ order: [0, 1, 2, 3], winner: 0, delta: 2 }), {
    yourPlace: 1,
    partnerPlace: 3,
    levels: 2,
  });
  assert.deepEqual(dailyOutcome({ order: [1, 3, 0, 2], winner: 1, delta: 3 }), {
    yourPlace: 3,
    partnerPlace: 4,
    levels: -3,
  });
});
test("only the first finish of a day is kept", () => {
  const store = new Map(),
    storage = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    };
  const record = dailyRecord(storage);
  const first = { yourPlace: 2, partnerPlace: 1, levels: 3 };
  record.record("2026-12-18", first);
  record.record("2026-12-18", { yourPlace: 4, partnerPlace: 3, levels: -2 });
  assert.deepEqual(dailyRecord(storage).get("2026-12-18"), first);
  assert.equal(dailyRecord(storage).get("2026-12-19"), null);
});
test("the share line names the day, both places and the swing", () => {
  assert.equal(
    shareText(
      "2026-12-18",
      { yourPlace: 1, partnerPlace: 2, levels: 3 },
      "https://x.test/",
    ),
    "Guandan Daily Deal 2026-12-18: I finished 1st, my partner 2nd, +3 levels. Same cards for everyone: https://x.test/",
  );
});
test("a saved Daily Deal is restored as one", () => {
  const game = dealFor("2026-12-18");
  const restored = restorePractice(JSON.stringify({ version: 1, state: game }));
  assert.equal(restored.daily, "2026-12-18");
  const forged = restorePractice(
    JSON.stringify({ version: 1, state: { ...game, daily: "<b>" } }),
  );
  assert.equal(forged.daily, null);
});
test("Daily Deal results read naturally in Chinese", () => {
  assert.equal(
    translate("You finished 1st, your partner 3rd."),
    "你是头游，对家是三游。",
  );
  assert.equal(translate("Your team went up 1 level."), "你们队升了 1 级。");
  assert.equal(translate("Today's Deal"), "今日牌局");
  assert.equal(
    translate("Your first try today counts:"),
    "今天以第一次的成绩为准：",
  );
  assert.equal(translate("The opponents went up 3 levels."), "对手升了 3 级。");
});
