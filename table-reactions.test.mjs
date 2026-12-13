import test from "node:test";
import assert from "node:assert/strict";
import { dealReaction, reactionTo } from "./dist/table-reactions.js";
import { EMOTES } from "./dist/emotes.js";

const always = () => 0;
const never = () => 0.99;
const aiOnly = (seat) => seat !== 0;
const bomb = { bomb: true };
const pair = { bomb: false };

test("a bombed opponent looks surprised and a partner cheers an opening bomb", () => {
  const bombed = reactionTo({
    play: { player: 0, move: bomb },
    beaten: { player: 1 },
    order: [],
    aiSeat: aiOnly,
    random: always,
  });
  assert.deepEqual([bombed.seat, bombed.emote], [1, "surprised"]);
  const lead = reactionTo({
    play: { player: 1, move: bomb },
    beaten: null,
    order: [],
    aiSeat: aiOnly,
    random: always,
  });
  assert.deepEqual([lead.seat, lead.emote], [3, "applause"]);
});

test("bombing your own partner leaves them puzzled", () => {
  const own = reactionTo({
    play: { player: 0, move: bomb },
    beaten: { player: 2 },
    order: [],
    aiSeat: aiOnly,
    random: always,
  });
  assert.deepEqual([own.seat, own.emote], [2, "confused"]);
});

test("going out makes the partner happy, and you never react for yourself", () => {
  const out = reactionTo({
    play: { player: 2, move: pair },
    beaten: null,
    order: [2],
    aiSeat: aiOnly,
    random: always,
  });
  assert.equal(out, null, "your own seat is not an AI");
  const partnerOut = reactionTo({
    play: { player: 1, move: pair },
    beaten: null,
    order: [1],
    aiSeat: aiOnly,
    random: always,
  });
  assert.deepEqual([partnerOut.seat, partnerOut.emote], [3, "happy"]);
});

test("ordinary plays, unlucky rolls and online seats stay quiet", () => {
  const base = { beaten: null, order: [], aiSeat: aiOnly, random: always };
  assert.equal(reactionTo({ ...base, play: { player: 1, move: pair } }), null);
  assert.equal(
    reactionTo({ ...base, random: never, play: { player: 1, move: bomb } }),
    null,
  );
  assert.equal(
    reactionTo({
      ...base,
      aiSeat: () => false,
      play: { player: 1, move: bomb },
    }),
    null,
  );
  assert.equal(dealReaction({ aiSeat: aiOnly, random: never }), null);
  assert.equal(dealReaction({ aiSeat: aiOnly, random: always }).emote, "luck");
});

test("every reaction is a real emote", () => {
  for (const emote of ["surprised", "applause", "confused", "happy", "luck"])
    assert.ok(Object.hasOwn(EMOTES, emote));
});
