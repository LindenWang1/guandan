import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { clientFiles, contentType } from "./assets.mjs";
import { answersIn } from "./dist/answers.js";
import { cues } from "./dist/audio.js";
import { draw } from "./dist/draw.js";
import { translate } from "./dist/i18n.js";
import { climbHTML } from "./dist/climb.js";
import { filesForLater } from "./dist/offline.js";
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
  for (const file of ["sw.js", ...filesForLater])
    assert.ok(clientFiles.includes(file), file);
});

test("a straight flush keeps only its own suit bright", () => {
  const hand = cards("5♠", "6♠", "7♠", "8♠", "9♠", "5♦", "9♦");
  const bomb = playOf("3♠", "3♥", "3♦", "3♣");
  const { idle } = answersIn(hand, LEVEL, bomb);
  assert.deepEqual([...idle].sort(), [hand[5].id, hand[6].id].sort());
});

test("a hand is only redrawn when it changes", () => {
  let written = 0;
  // As a browser would, this one hands back its own version of the markup.
  const hand = {
    set innerHTML(html) {
      written++;
    },
    get innerHTML() {
      return "<path></path>";
    },
  };
  assert.equal(draw(hand, "<path/>"), true);
  assert.equal(draw(hand, "<path/>"), false);
  assert.equal(draw(hand, ""), true);
  assert.equal(written, 2);
});

test("the last play of a hand reads fully in Chinese", () => {
  assert.equal(
    translate("River played the last cards of the hand.", "zh-CN"),
    "River 打出了本局最后一手牌。",
  );
  assert.equal(translate("You passed.", "zh-CN"), "你不出。");
});

test("a lost hand has a sound of its own", () => {
  assert.ok(cues.loss.length);
  assert.notDeepEqual(cues.loss, cues.win);
});

function offlineWorker(network, { full = false } = {}) {
  const listeners = {};
  const store = new Map();
  const waiting = [];
  const waitUntil = (work) => waiting.push(work);
  const settled = () => Promise.all(waiting);
  const save = async (name, response) => {
    if (full) throw new Error("QuotaExceededError");
    store.set(new URL(name, "https://table.test/").href, response);
  };
  const cache = {
    put: save,
    add: (name) => save(name, new Response(name)),
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (url) => store.delete(url),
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
      waitUntil,
    });
    return answer;
  };
  const keep = (files) => {
    listeners.message({ data: { keep: files }, waitUntil });
    return settled();
  };
  return { request, store, keep, settled };
}

test("the offline copy answers only when the network cannot", async () => {
  let online = true;
  const { request, store, settled } = offlineWorker(async () => {
    if (!online) throw new TypeError("offline");
    return new Response("fresh");
  });
  assert.equal(await (await request("/app.js")).text(), "fresh");
  await request("/?room=SECRET12", "navigate");
  await settled();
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

test("a full device still gets the page it asked for", async () => {
  const { request, settled } = offlineWorker(async () => new Response("page"), {
    full: true,
  });
  assert.equal(await (await request("/app.js")).text(), "page");
  await settled();
});

test("a struggling server falls back to the kept copy", async () => {
  let status = 200;
  const { request, settled } = offlineWorker(
    async () => new Response(`answer ${status}`, { status }),
  );
  await request("/", "navigate");
  await settled();
  status = 503;
  assert.equal(await (await request("/", "navigate")).text(), "answer 200");
  assert.equal((await request("/never-seen.js")).status, 503);
});

test("a new build replaces the old one in the offline copy", async () => {
  const { keep, store } = offlineWorker(async () => new Response(""));
  await keep(["./", "app-AAAAAAAA.js", "later-CCCCCCCC.js"]);
  await keep(["./", "app-BBBBBBBB.js"]);
  assert.deepEqual([...store.keys()].sort(), [
    "https://table.test/",
    "https://table.test/app-BBBBBBBB.js",
    "https://table.test/later-CCCCCCCC.js",
  ]);
});

test("the first Neural AI leaves the offline copy, and the new one stays", async () => {
  const { keep, store } = offlineWorker(async () => new Response(""));
  await keep(["neural-weights-AAAAAAAA.js", "refined-weights-CCCCCCCC.js"]);
  await keep(["./", "app-BBBBBBBB.js"]);
  assert.deepEqual([...store.keys()].sort(), [
    "https://table.test/",
    "https://table.test/app-BBBBBBBB.js",
    "https://table.test/refined-weights-CCCCCCCC.js",
  ]);
});
