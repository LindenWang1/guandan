import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clientFiles } from "./assets.mjs";
import { cues } from "./dist/audio.js";
import { EMOTES } from "./dist/emotes.js";
import { GESTURES, answerTo, validGesture } from "./dist/gestures.js";
import { translate } from "./dist/i18n.js";
import { filesForLater } from "./dist/offline.js";
import { OnlineRoom } from "./dist/online.js";
import { createEventFeed, createPacer } from "./dist/table-talk.js";

const eventIds = Array.from({ length: 200 }, () => crypto.randomUUID());

test("an AI player's answer depends only on the event, so every screen agrees", () => {
  for (const id of Object.keys(GESTURES)) {
    const answers = eventIds.map((eventId) => answerTo(id, eventId));
    assert.deepEqual(
      answers,
      eventIds.map((eventId) => answerTo(id, eventId)),
    );
    for (const { emote, sendsBack } of answers) {
      assert.ok(Object.hasOwn(EMOTES, emote));
      assert.ok(sendsBack === null || validGesture(sendsBack));
    }
    const returned = answers.filter(({ sendsBack }) => sendsBack).length;
    assert.ok(returned > 20 && returned < 110, `${id}: ${returned}`);
  }
});

test("only listed gestures are valid", () => {
  for (const wrong of ["anvil", "toString", "", null, 3, ["egg"]])
    assert.equal(validGesture(wrong), false);
});

test("every gesture has Chinese words for its label and both sides of its story", () => {
  for (const { label, story } of Object.values(GESTURES)) {
    assert.match(translate(label, "zh-CN"), /^[\u4e00-\u9fff]+$/);
    const yours = translate(story("You", "Ann"), "zh-CN"),
      theirs = translate(story("Ann", "you"), "zh-CN");
    assert.match(yours, /^你.*Ann.*。$/);
    assert.match(theirs, /^Ann.*你.*。$/);
    assert.doesNotMatch(yours + theirs, /you|egg|tomato|water|tea/i);
  }
  assert.equal(translate("Interact with Ann", "zh-CN"), "与Ann互动");
});

test("every prop is drawn, shipped and kept for playing offline", () => {
  const styles = readFileSync("dist/style.css", "utf8");
  const props = [...styles.matchAll(/"(art\/prop-[a-z-]+\.webp)"/g)].map(
    ([, file]) => file,
  );
  assert.equal(props.length, 12);
  for (const { art } of Object.values(GESTURES))
    assert.ok(props.includes(`art/prop-${art}.webp`));
  for (const file of props) {
    assert.ok(clientFiles.includes(file));
    assert.ok(filesForLater.includes(file));
  }
  for (const cue of ["throw", "splat", "splash", "gift", "pour"])
    assert.ok(cues[cue].length);
});

test("each event shows once, turned to where you sit, and never twice for the sender", () => {
  const feed = createEventFeed("gesture");
  const room = {
    seat: 1,
    members: [
      { gesture: { id: "egg", to: 1, eventId: "a" } },
      { gesture: { id: "tea", to: 3, eventId: "mine" } },
      null,
      {},
    ],
  };
  feed.saw("mine");
  assert.deepEqual(feed.fresh(room), [
    { id: "egg", to: 1, eventId: "a", from: 3 },
  ]);
  assert.deepEqual(feed.fresh(room), []);
});

test("sending rests afterwards, and a failed send can be tried again at once", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const pacer = createPacer({ rest: 2500 });
  await pacer.send(async () => {});
  assert.equal(pacer.resting, true);
  t.mock.timers.tick(2500);
  assert.equal(pacer.resting, false);
  await assert.rejects(
    pacer.send(async () => {
      throw Error("offline");
    }),
    /offline/,
  );
  assert.equal(pacer.resting, false);
});

function busyRoom(answer) {
  const sent = [];
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const view = (version) => ({ room: { version, members: [] }, game: null });
  const room = new OnlineRoom(
    () => {},
    () => {},
    {
      storage,
      fetcher: async (_, { body }) => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (body) sent.push(JSON.parse(body));
        return body ? answer(sent.length, view) : Response.json(view(9));
      },
    },
  );
  room.credentials = { code: "ABCDEFGH", token: "a".repeat(64) };
  room.latest = view(1);
  return { room, sent };
}

test("a play and a gesture sent together both go through, one after the other", async () => {
  const { room, sent } = busyRoom((n, view) => Response.json(view(n + 1)));
  await Promise.all([
    room.action("gesture", {
      gesture: "egg",
      to: 1,
      requestId: "x".repeat(16),
    }),
    room.action("play", { cardIds: ["a"] }),
    room.action("emote", { emote: "happy" }),
  ]);
  assert.deepEqual(
    sent.map(({ action }) => action),
    ["gesture", "play", "emote"],
  );
  assert.equal(sent[0].requestId, "x".repeat(16));
  assert.deepEqual(
    sent.map(({ version }) => version),
    [1, 2, 3],
  );
});

test("two plays at once are still refused", async () => {
  const { room } = busyRoom((n, view) => Response.json(view(n + 1)));
  const first = room.action("play", { cardIds: ["a"] });
  await assert.rejects(room.action("pass"), /still being confirmed/);
  await first;
});

test("a gesture keeps trying while others change the table", async () => {
  const { room, sent } = busyRoom((n, view) =>
    n < 4
      ? Response.json({ error: "The table changed." }, { status: 409 })
      : Response.json(view(10)),
  );
  await room.action("gesture", { gesture: "tea", to: 2 });
  assert.equal(sent.length, 4);
});
