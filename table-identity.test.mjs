import test from "node:test";
import assert from "node:assert/strict";
import {
  createTableIdentity,
  seatTokens,
  swapToken,
  teamNameIdea,
  TEAM_NAME_LENGTH,
} from "./dist/table-identity.js";
import { playFeedback } from "./dist/play-feedback.js";
import { translate } from "./dist/i18n.js";
import { handleRooms, publicView, RoomStore } from "./server/rooms.js";
import { localDB } from "./server/local-db.mjs";

function memory(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  };
}
const USUAL = ["coin", "river", "jade", "lotus"];

test("every seat keeps a token of its own", () => {
  assert.deepEqual(seatTokens([null, null, null, null]), USUAL);
  const chosen = seatTokens([null, "coin", "koi", "coin"]);
  assert.equal(chosen[1], "coin");
  assert.equal(chosen[2], "koi");
  assert.equal(new Set(chosen).size, 4);
  assert.deepEqual(seatTokens(["<script>", undefined, 7, {}]), USUAL);
  assert.deepEqual(swapToken(USUAL, 0, "jade"), [
    "jade",
    "river",
    "coin",
    "lotus",
  ]);
});

test("practice names and tokens are saved, tidied and reset", () => {
  const storage = memory();
  const open = () => createTableIdentity({ storage, getRoom: () => null });
  const table = open();
  table.renameTeam(0, "  Red Dragons of the North ");
  table.renamePlayer(2, "Grandma\u200b Lin");
  table.chooseToken(0, "moon");
  const again = open();
  assert.equal(again.teamName(0), "Red Dragons of t");
  assert.equal(again.teamName(1), "");
  assert.equal(again.tokens()[0], "moon");
  assert.deepEqual(again.seatPlayers({}).names, [
    "You",
    "River",
    "Grandma Lin",
    "Lotus",
  ]);
  again.reset();
  assert.deepEqual(open().tokens(), USUAL);
  assert.deepEqual(open().seatPlayers({}).names[2], "Jade");
});

test("a damaged save falls back to the usual table", () => {
  for (const saved of ["{", "null", "[]", '{"teams":5,"tokens":"koi"}']) {
    const storage = memory({ "guandan-teams-v1": saved });
    const table = createTableIdentity({ storage, getRoom: () => null });
    assert.equal(table.teamName(0), "");
    assert.deepEqual(table.tokens(), USUAL);
  }
});

test("online, each player sees their own team first", () => {
  const room = {
    seat: 1,
    teamNames: ["Tea House", "Night Owls"],
    members: [{ token: "koi" }, { token: "moon" }, null, null],
  };
  const table = createTableIdentity({ storage: null, getRoom: () => room });
  assert.equal(table.teamName(0), "Night Owls");
  assert.equal(table.teamName(1), "Tea House");
  assert.equal(table.tokens()[0], "moon");
  assert.equal(table.tokens()[3], "koi");
});

test("a player who is out is told whose cards they see", () => {
  const table = { phase: "playing", connected: true, turn: 2, remaining: 0 };
  const { label } = playFeedback({ ...table, partner: "Lin" });
  assert.equal(label, "Watching Lin’s Hand");
  assert.equal(translate(label), "正在看 Lin 的牌");
  assert.equal(playFeedback(table).label, "You’re Out");
});

const TOKENS = [1, 2, 3, 4].map((n) => String(n).repeat(64));
async function room(friends = [1, 2, 3]) {
  const db = localDB();
  const request = async (p, body) => {
    const path = body.action === "create" ? "" : "/ABCDEFGH";
    const response = await handleRooms(
      new Request("https://game.example/api/rooms" + path, {
        method: "POST",
        headers: {
          "X-Seat-Token": TOKENS[p],
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ requestId: crypto.randomUUID(), ...body }),
      }),
      { DB: db },
    );
    return { status: response.status, data: await response.json() };
  };
  const row = () => new RoomStore(db).get("ABCDEFGH");
  const act = async (p, body) =>
    request(p, { ...body, version: (await row()).version });
  await request(0, { action: "create", code: "ABCDEFGH", name: "Host" });
  for (const p of friends)
    await request(p, { action: "join", name: `Friend ${p}` });
  return { act, row };
}

test("partners name their team and players choose tokens nobody else has", async () => {
  const { act, row } = await room();
  const named = await act(2, {
    action: "team-name",
    name: " Tea\u200b House ",
  });
  assert.deepEqual(named.data.room.teamNames, ["Tea House", ""]);
  await act(1, { action: "team-name", name: "Night Owls" });
  assert.deepEqual(publicView(await row(), 3).room.teamNames, [
    "Tea House",
    "Night Owls",
  ]);
  for (const name of ["x".repeat(17), 5, null])
    assert.equal((await act(0, { action: "team-name", name })).status, 400);
  assert.equal((await act(0, { action: "token", token: "koi" })).status, 200);
  for (const token of ["koi", "dragon", "constructor", null])
    assert.equal((await act(1, { action: "token", token })).status, 400);
  assert.equal(publicView(await row(), 1).room.members[0].token, "koi");
});

test("a team name follows the last person to leave that side", async () => {
  const teamNames = async (row) => JSON.parse((await row()).state).teamNames;
  const { act, row } = await room([]);
  await act(0, { action: "team-name", name: "My Crew" });
  await act(0, { action: "seat", seat: 1 });
  assert.deepEqual(await teamNames(row), ["", "My Crew"]);
  await act(0, { action: "seat", seat: 3 });
  assert.deepEqual(await teamNames(row), ["", "My Crew"]);
  const shared = await room([1, 2]);
  await shared.act(0, { action: "team-name", name: "Tea House" });
  await shared.act(0, { action: "seat", seat: 3 });
  assert.deepEqual(await teamNames(shared.row), ["Tea House", ""]);
});

test("a suggested team name fits, and is one nobody is using", () => {
  for (const language of ["en", "zh-CN", "fr"]) {
    const inUse = [];
    for (let i = 0; i < 9; i++) inUse.push(teamNameIdea(language, inUse));
    assert.equal(new Set(inUse).size, 9);
    assert.ok(inUse.every((name) => [...name].length <= TEAM_NAME_LENGTH));
  }
});

test("clearing the names can be undone", () => {
  const identity = createTableIdentity({
    storage: memory(),
    getRoom: () => null,
  });
  identity.renameTeam(0, "Red Dragons");
  identity.chooseToken(0, "koi");
  const before = identity.reset();
  assert.equal(identity.teamName(0), "");
  identity.restore(before);
  assert.equal(identity.teamName(0), "Red Dragons");
  assert.equal(identity.tokens()[0], "koi");
});

test("a chosen name is never translated or mistaken for code", () => {
  const zh = (text) => translate(text, "zh-CN");
  assert.equal(zh("constructor"), "constructor");
  assert.equal(zh("Level Team: Pass · Level 2"), "Pass打级 · 打 2");
  assert.equal(zh("Level Team: Opponents · Level 2"), "对方打级 · 打 2");
  assert.equal(zh("Icon for Jade"), "Jade 的图标");
  assert.equal(zh("Golden Koi · Taken by Pass"), "锦鲤 · Pass 已选用");
});

test("only a player who is out sees a partner's cards", async () => {
  const { act, row } = await room();
  for (const p of [0, 1, 2, 3]) await act(p, { action: "ready", ready: true });
  await act(0, { action: "start" });
  const saved = await row();
  const state = JSON.parse(saved.state);
  const seen = (seat, change = {}) => {
    const game = { ...state.game, ...change };
    const view = { ...saved, state: JSON.stringify({ ...state, game }) };
    return publicView(view, seat).game.partnerHand;
  };
  for (const seat of [0, 1, 2, 3, null]) assert.equal(seen(seat), undefined);
  const hands = [[], ...state.game.hands.slice(1)];
  assert.deepEqual(seen(0, { hands }), state.game.hands[2]);
  for (const seat of [1, 2, 3, null])
    assert.equal(seen(seat, { hands }), undefined);
  assert.equal(seen(0, { hands, phase: "round-over" }), undefined);
});
