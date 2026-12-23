import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { clientFiles, contentType } from "./assets.mjs";
import { answersIn } from "./dist/answers.js";
import { climbHTML } from "./dist/climb.js";
import { picturesForLater } from "./dist/offline.js";
import { deck, moves } from "./dist/engine.js";

const LEVEL = 2;
const cards = (...names) => {
  const pack = deck();
  return names.map((name) => {
    const at = pack.findIndex((c) => `${c.r}${c.s}` === name);
    return pack.splice(at, 1)[0];
  });
};
const playOf = (...names) => moves(cards(...names), LEVEL, null, true)[0];

test("a hand with no answer says so, and leaves every card bright", () => {
  const { none, idle } = answersIn(
    cards("3♠", "4♦", "5♣"),
    LEVEL,
    playOf("9♠"),
  );
  assert.equal(none, true);
  assert.equal(idle.size, 0);
});

test("cards that cannot answer are idle; every copy of a useful rank is not", () => {
  const hand = cards("3♠", "13♠", "13♦", "13♣", "2♥");
  const { none, idle } = answersIn(hand, LEVEL, playOf("9♠", "9♦"));
  assert.equal(none, false);
  assert.deepEqual([...idle], [hand[0].id]);
});

test("the climb runs from 2 to Ace and lights the steps already reached", () => {
  const html = climbHTML([5, 3]);
  assert.equal(html.match(/<li/g).length, 13);
  assert.equal(html.match(/class="reached"/g).length, 4);
  assert.match(html, />2<\/li>.*>A<\/li>/);
});

test("the installable app names only files that are served", () => {
  const manifest = JSON.parse(
    readFileSync("dist/manifest.webmanifest", "utf8"),
  );
  assert.equal(
    contentType("manifest.webmanifest"),
    "application/manifest+json",
  );
  for (const { src } of manifest.icons) {
    assert.ok(clientFiles.includes(src), src);
    assert.equal(contentType(src), "image/png");
  }
  for (const file of ["sw.js", ...picturesForLater])
    assert.ok(clientFiles.includes(file), file);
});

function offlineWorker(network) {
  const listeners = {};
  const store = new Map();
  const cache = {
    put: async (name, response) => void store.set(name, response),
    add: async (name) => void store.set(name, new Response(name)),
  };
  vm.runInNewContext(readFileSync("dist/sw.js", "utf8"), {
    URL,
    Response,
    Promise,
    fetch: network,
    caches: { open: async () => cache, match: async (name) => store.get(name) },
    self: {
      location: { origin: "https://table.test" },
      registration: { scope: "https://table.test/" },
      addEventListener: (type, listener) => (listeners[type] = listener),
    },
  });
  const request = (path, mode = "no-cors") => {
    let answer = null;
    listeners.fetch({
      request: { url: `https://table.test${path}`, method: "GET", mode },
      respondWith: (response) => (answer = response),
    });
    return answer;
  };
  return { request, store };
}

test("the offline copy answers only when the network cannot", async () => {
  let online = true;
  const { request, store } = offlineWorker(async () => {
    if (!online) throw new TypeError("offline");
    return new Response("fresh");
  });
  assert.equal(await (await request("/app.js")).text(), "fresh");
  await request("/?room=SECRET12", "navigate");
  assert.deepEqual(
    [...store.keys()],
    ["https://table.test/app.js", "https://table.test/"],
  );
  online = false;
  assert.equal(await (await request("/app.js")).text(), "fresh");
  assert.equal((await request("/never-seen.js")).type, "error");
});

test("online rooms never pass through the offline copy", () => {
  const { request } = offlineWorker(async () => new Response("room"));
  assert.equal(request("/api/rooms/ABCD2345"), null);
});
