import test from "node:test";
import assert from "node:assert/strict";
import { handleRooms, publicView } from "./server/rooms.js";
import { localDB } from "./server/local-db.mjs";
import { Game, chooseAI } from "./dist/engine.js";
const tokens = Array.from({ length: 5 }, (_, i) => String(i + 1).repeat(64));
function client(db) {
  return async (p, body, code = "ABCDEFGH", extra = {}) => {
    const response = await handleRooms(
      new Request(
        "https://game.example/api/rooms" +
          (body?.action === "create" ? "" : "/" + code),
        {
          method: body ? "POST" : "GET",
          headers: {
            "X-Seat-Token": tokens[p],
            "Content-Type": "application/json",
            ...extra,
          },
          ...(body
            ? {
                body: JSON.stringify({
                  requestId: crypto.randomUUID(),
                  ...body,
                }),
              }
            : {}),
        },
      ),
      { DB: db },
    );
    return { status: response.status, data: await response.json() };
  };
}
async function lobby() {
  const db = localDB(),
    call = client(db);
  let r = await call(0, {
    action: "create",
    code: "ABCDEFGH",
    name: "Host",
  });
  assert.equal(r.status, 201);
  for (let i = 1; i < 4; i++)
    assert.equal(
      (await call(i, { action: "join", name: "Friend " + i })).status,
      200,
    );
  return { db, call };
}
async function start(call) {
  for (let i = 0; i < 4; i++) {
    let view = (await call(i)).data;
    assert.equal(
      (
        await call(i, {
          action: "ready",
          ready: true,
          version: view.room.version,
        })
      ).status,
      200,
    );
  }
  let view = (await call(0)).data;
  let r = await call(0, { action: "start", version: view.room.version });
  assert.equal(r.status, 200);
  return r.data;
}

test("emotes are authenticated, preset-only, rate-limited, public and expire without changing gameplay", async () => {
  const { db, call } = await lobby();
  const initial = await start(call);
  const version = initial.room.version;
  assert.equal(
    (await call(4, { action: "emote", emote: "happy", version })).status,
    401,
  );
  assert.equal(
    (await call(0, { action: "emote", emote: "<script>", version })).status,
    400,
  );
  const requestId = crypto.randomUUID();
  const sent = await call(0, {
    action: "emote",
    emote: "happy",
    version,
    requestId,
  });
  assert.equal(sent.status, 200);
  assert.deepEqual(sent.data.game, initial.game);
  const other = (await call(1)).data;
  assert.equal(other.room.members[0].emote.id, "happy");
  assert.equal(other.room.members[0].emote.eventId, requestId);
  assert.equal(other.room.members[0].emote.at, undefined);
  assert.equal(
    (await call(0, { action: "emote", emote: "happy", version, requestId }))
      .status,
    200,
  );
  assert.equal(
    (
      await call(0, {
        action: "emote",
        emote: "angry",
        version: sent.data.room.version,
      })
    ).status,
    429,
  );
  const row = await db
    .prepare("SELECT * FROM rooms WHERE code = ?")
    .bind("ABCDEFGH")
    .first();
  assert.equal(
    publicView(row, 1, Date.now() + 10000).room.members[0].emote,
    null,
  );
});
test("a gesture reaches every seat and spectators, names its target, and leaves the game alone", async () => {
  const { db, call } = await lobby();
  const early = (await call(0)).data.room.version;
  const egg = { action: "gesture", gesture: "egg", to: 2 };
  assert.equal((await call(0, { ...egg, version: early })).status, 400);
  const initial = await start(call);
  const version = initial.room.version;
  for (const wrong of [
    { gesture: "anvil" },
    { gesture: "constructor" },
    { gesture: ["egg"] },
    { to: 0 },
    { to: 4 },
    { to: "2" },
    { to: undefined },
  ])
    assert.equal((await call(0, { ...egg, ...wrong, version })).status, 400);
  assert.equal((await call(4, { ...egg, version })).status, 401);

  const requestId = crypto.randomUUID();
  const sent = await call(0, { ...egg, version, requestId });
  assert.equal(sent.status, 200);
  assert.deepEqual(sent.data.game, initial.game);
  const expected = { id: "egg", to: 2, eventId: requestId };
  for (const seat of [0, 1, 2, 3])
    assert.deepEqual((await call(seat)).data.room.members[0].gesture, expected);
  const row = await db
    .prepare("SELECT * FROM rooms WHERE code = ?")
    .bind("ABCDEFGH")
    .first();
  const later = (ms, seat = 1) =>
    publicView(row, seat, Date.now() + ms).room.members[0].gesture;
  assert.deepEqual(later(0, null), expected);
  assert.deepEqual(later(6000), expected);
  assert.equal(later(10000), null);

  const again = sent.data.room.version;
  assert.equal((await call(0, { ...egg, version: again })).status, 429);
  assert.equal((await call(1, { ...egg, version: again })).status, 200);
});
test("four seats, unique room codes, readiness, host-only start, private hands, reconnect", async () => {
  const { db, call } = await lobby();
  assert.equal((await call(4, { action: "join", name: "Fifth" })).status, 409);
  let r = await call(0);
  assert.equal(
    (await call(0, { action: "start", version: r.data.room.version })).status,
    400,
  );
  await start(call);
  for (let i = 0; i < 4; i++) {
    const { data } = await call(i);
    assert.equal(data.game.hand.length, 27);
    assert.deepEqual(data.game.counts, [27, 27, 27, 27]);
    assert.equal(data.game.hands, undefined);
    assert.equal(
      data.game.names[2],
      i === 2 ? "Host" : "Friend " + ((i + 2) % 4),
    );
    assert(!JSON.stringify(data).includes("tokenHash"));
    assert(!JSON.stringify(data).includes(tokens[i]));
    const reconnect = await call(i);
    assert.deepEqual(reconnect.data.game.hand, data.game.hand);
  }
  assert.equal((await call(4)).status, 401);
  db.sqlite.close();
});
test("turn authority, forged cards, cross-origin requests, and replay protection", async () => {
  const { db, call } = await lobby();
  await start(call);
  const row = await db
      .prepare("SELECT * FROM rooms WHERE code = ?")
      .bind("ABCDEFGH")
      .first(),
    raw = JSON.parse(row.state),
    turn = raw.game.turn;
  const view = (await call(turn)).data;
  assert.equal(
    (
      await call((turn + 1) % 4, {
        action: "play",
        version: view.room.version,
        cardIds: [view.game.hand[0].id],
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call(turn, {
        action: "play",
        version: view.room.version,
        cardIds: ["forged"],
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call(turn, undefined, "ABCDEFGH", {
        Origin: "https://evil.example",
      })
    ).status,
    403,
  );
  const id = crypto.randomUUID(),
    body = {
      action: "play",
      version: view.room.version,
      cardIds: [view.game.hand[0].id],
      requestId: id,
    };
  const r = await call(turn, body);
  assert.equal(r.status, 200);
  assert.equal(r.data.game.hand.length, 26);
  const replay = await call(turn, body);
  assert.equal(replay.status, 200);
  assert.equal(replay.data.game.hand.length, 26);
  db.sqlite.close();
});
test("simultaneous updates cannot overwrite each other", async () => {
  const { db, call } = await lobby(),
    v = (await call(0)).data.room.version;
  const results = await Promise.all([
    call(0, { action: "ready", ready: true, version: v }),
    call(1, { action: "ready", ready: true, version: v }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const room = (await call(0)).data.room;
  assert.equal(room.members.filter((m) => m.ready).length, 1);
  db.sqlite.close();
});
test("lobby seat changes preserve credentials and opposite partnerships", async () => {
  const db = localDB(),
    call = client(db);
  await call(0, { action: "create", code: "ABCDEFGH", name: "Host" });
  await call(1, { action: "join", name: "Partner" });
  let r = await call(1);
  r = await call(1, { action: "seat", seat: 2, version: r.data.room.version });
  assert.equal(r.data.room.seat, 2);
  assert.equal(r.data.room.members[1], null);
  assert.equal((await call(1)).data.room.seat, 2);
  db.sqlite.close();
});
test("human tribute returns for both winners; no unauthorized return", () => {
  let n = 0;
  const c = (r) => ({ id: String(n++), r, s: "♠" });
  const g = new Game({
    manualTribute: true,
    playerNames: ["A", "B", "C", "D"],
  });
  g.result = { order: [1, 3, 0, 2], partnerPlace: 2 };
  g.hands = [
    [c(15), c(5)],
    [c(3), c(4)],
    [c(14), c(7)],
    [c(9), c(10)],
  ];
  g.phase = "playing";
  g.tribute();
  assert.equal(g.returns.length, 2);
  assert.throws(() => g.returnTribute(g.hands[0][0].id, 0));
  g.returnTribute(g.hands[1][0].id, 1);
  assert.equal(g.phase, "tribute");
  g.returnTribute(g.hands[3][0].id, 3);
  assert.equal(g.phase, "playing");
  assert.deepEqual(
    g.hands.map((h) => h.length),
    [2, 2, 2, 2],
  );
});
test("three full online hands with human actions, tribute and next-hand transitions", async () => {
  const { db, call } = await lobby();
  await start(call);
  for (let hand = 0; hand < 3; hand++) {
    let turns = 0;
    while (turns++ < 650) {
      const row = await db
          .prepare("SELECT * FROM rooms WHERE code = ?")
          .bind("ABCDEFGH")
          .first(),
        raw = JSON.parse(row.state),
        g = Object.assign(new Game(), raw.game);
      if (g.phase === "tribute") {
        for (const item of [...g.returns]) {
          const v = (await call(item.from)).data;
          assert.equal(
            (
              await call(item.from, {
                action: "tribute",
                version: v.room.version,
                cardId: v.game.hand[0].id,
              })
            ).status,
            200,
          );
        }
        continue;
      }
      if (g.phase !== "playing") break;
      const p = g.turn,
        view = (await call(p)).data,
        m = chooseAI(g, p),
        r = await call(p, {
          action: m ? "play" : "pass",
          version: view.room.version,
          ...(m
            ? { cardIds: m.cards.map((c) => c.id), declaration: m.key }
            : {}),
        });
      assert.equal(r.status, 200, JSON.stringify(r.data));
    }
    assert(turns < 650);
    const v = (await call(0)).data;
    assert(["round-over", "game-over"].includes(v.game.phase));
    if (hand < 2)
      assert.equal(
        (await call(0, { action: "next", version: v.room.version })).status,
        200,
      );
  }
  db.sqlite.close();
});
test("an AI plays on for a leaver, expiry invalidates credentials, stale state rejected", async () => {
  const { db, call } = await lobby();
  await start(call);
  let v = (await call(0)).data;
  assert.equal((await call(0, { action: "pass", version: -1 })).status, 409);
  assert.equal(
    (await call(1, { action: "leave", version: v.room.version })).status,
    200,
  );
  v = (await call(0)).data;
  assert.equal(v.room.stage, "playing");
  assert.equal(v.room.members[1].bot, true);
  assert.equal(v.game.names[1], v.room.members[1].name);
  assert.equal((await call(1)).status, 401, "the old seat no longer opens");
  // Someone with the code can take the seat back from the AI.
  assert.equal(
    (await call(4, { action: "join", name: "Back Again" })).status,
    200,
  );
  v = (await call(4)).data;
  assert.equal(v.room.seat, 1);
  assert.equal(v.game.hand.length, v.game.counts[0]);
  assert.equal(v.room.members[1].bot, false);
  // The table closes once nobody is left, passing the host on until then.
  for (const seat of [0, 2, 3, 4]) {
    const { version, host } = (await call(seat)).data.room;
    if (seat) assert.notEqual(host, 0);
    assert.equal((await call(seat, { action: "leave", version })).status, 200);
  }
  assert.equal(
    (await call(1, { action: "join", name: "Too Late" })).status,
    410,
  );
  db.sqlite.prepare("UPDATE rooms SET expires_at = 0").run();
  assert.equal((await call(0)).status, 404);
  db.sqlite.close();
});

test("names are stripped of invisible characters", async () => {
  const { db, call } = await lobby();
  const { version } = (await call(3)).data.room;
  await call(3, { action: "leave", version });
  const hidden = { action: "join", name: "\u200b\u202e" };
  assert.equal((await call(4, hidden)).status, 400);
  const disguised = { action: "join", name: "Ho\u200bst" };
  assert.notEqual((await call(4, disguised)).status, 200, "Host is taken");
  await call(4, { action: "join", name: "Mi\u200ba" });
  assert.equal((await call(4)).data.room.members[3].name, "Mia");
  db.sqlite.close();
});

test("public played history rotates seats without exposing unplayed hands", async () => {
  const { db, call } = await lobby();
  await start(call);
  const raw = JSON.parse(
      (
        await db
          .prepare("SELECT * FROM rooms WHERE code = ?")
          .bind("ABCDEFGH")
          .first()
      ).state,
    ),
    p = raw.game.turn,
    v = (await call(p)).data,
    id = v.game.hand[0].id;
  await call(p, { action: "play", version: v.room.version, cardIds: [id] });
  for (let seat = 0; seat < 4; seat++) {
    const game = (await call(seat)).data.game;
    assert.equal(game.playedCards[0].player, (p - seat + 4) % 4);
    assert.deepEqual(
      game.playedCards[0].move.cards.map((c) => c.id),
      [id],
    );
    assert.equal(game.hands, undefined);
  }
  db.sqlite.close();
});
test("changing partners clears readiness and control-only names are rejected", async () => {
  const db = localDB(),
    call = client(db);
  await call(0, { action: "create", code: "ABCDEFGH", name: "Host" });
  assert.equal(
    (await call(1, { action: "join", name: "\u0001\u0002" })).status,
    400,
  );
  await call(1, { action: "join", name: "Friend" });
  let v = (await call(0)).data;
  await call(0, { action: "ready", ready: true, version: v.room.version });
  v = (await call(1)).data;
  await call(1, { action: "seat", seat: 2, version: v.room.version });
  const after = (await call(0)).data.room;
  assert.equal(after.members[0].ready, false);
  assert.equal(after.members[2].ready, false);
  db.sqlite.close();
});

test("rule errors explain themselves; internal failures stay private", async (t) => {
  const { db, call } = await lobby();
  const view = await start(call);
  const waiting = [0, 1, 2, 3].find((p) => p !== view.game.turn);
  const before = (await call(waiting)).data;
  const notYourTurn = await call(waiting, {
    action: "pass",
    version: before.room.version,
  });
  assert.equal(notYourTurn.status, 400);
  assert.equal(notYourTurn.data.error, "It is not your turn.");

  const row = db.sqlite
    .prepare("SELECT state, version FROM rooms WHERE code = ?")
    .get("ABCDEFGH");
  const state = JSON.parse(row.state);
  state.game.hands = null;
  db.sqlite
    .prepare("UPDATE rooms SET state = ? WHERE code = ?")
    .run(JSON.stringify(state), "ABCDEFGH");
  const logged = t.mock.method(console, "error", () => {});
  const broken = await call(view.game.turn, {
    action: "play",
    cardIds: ["0-2-♠"],
    version: row.version,
  });
  assert.equal(broken.status, 503);
  assert.doesNotMatch(broken.data.error, /undefined|null|reading/i);
  assert(logged.mock.callCount() >= 1, "internal failures are logged");
});

test("people cannot name themselves like an AI seat", async () => {
  const db = localDB(),
    call = client(db);
  for (const name of [
    "River (AI)",
    "jade (ai)",
    "Pine（AI）",
    "Lotus ( AI )",
  ]) {
    const r = await call(0, { action: "create", code: "ABCDEFGH", name });
    assert.equal(r.status, 400, name);
    assert.match(r.data.error, /saved for AI players/);
  }
  const ok = await call(0, {
    action: "create",
    code: "ABCDEFGH",
    name: "AI Fan (Kai)",
  });
  assert.equal(ok.status, 201);
});

test("room creation respects the optional rate limit", async () => {
  const db = localDB(),
    keys = [];
  let allow = true;
  const ROOM_CREATE_LIMIT = {
    limit: async ({ key }) => (keys.push(key), { success: allow }),
  };
  const create = (code) =>
    handleRooms(
      new Request("https://game.example/api/rooms", {
        method: "POST",
        headers: {
          "X-Seat-Token": tokens[0],
          "Content-Type": "application/json",
          "CF-Connecting-IP": "203.0.113.7",
        },
        body: JSON.stringify({ action: "create", code, name: "Host" }),
      }),
      { DB: db, ROOM_CREATE_LIMIT },
    );
  assert.equal((await create("ABCDEFGH")).status, 201);
  allow = false;
  const limited = await create("HGFEDCBA");
  assert.equal(limited.status, 429);
  assert.match((await limited.json()).error, /Too many new rooms/);
  assert.deepEqual(keys, ["203.0.113.7", "203.0.113.7"]);
  const host = client(db);
  assert.equal((await host(0)).status, 200, "existing rooms keep working");
});
