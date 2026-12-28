import { Game, RuleError, chooseAI, lowestReturnable } from "../dist/engine.js";
import { chooseTributeReturn } from "../dist/expert-ai.js";
import { nextMatchScorebook, rotateScorebook } from "../dist/scorebook.js";
import {
  TURN_SECONDS,
  syncClock,
  controlClock,
  clockExpired,
  timeoutMove,
} from "../dist/turn-clock.js";
import {
  isToken,
  plainName,
  TEAM_NAME_LENGTH,
} from "../dist/table-identity.js";
import {
  validEmote,
  EMOTE_COOLDOWN,
  TABLE_TALK_WINDOW,
} from "../dist/emotes.js";
import { validGesture, GESTURE_COOLDOWN } from "../dist/gestures.js";
const TTL = 24 * 60 * 60 * 1000;
export const BOT_LEVELS = ["easy", "normal", "hard", "expert"];
const REPLACEMENT_LEVEL = "hard"; // plays on for someone who left
const BOT_NAMES = ["River", "Jade", "Lotus", "Willow", "Pine", "Maple"];
const BOT_PACE = 1500; // ms between moves by AI seats
const BOT_LEAD_PACE = 2100; // ...and before an AI seat leads a new trick
const ABSENT_PACE = 1500; // ms between moves made for absent humans
const ONLINE_WINDOW = 25000; // a seat seen this recently shows as online
const HEARTBEAT_INTERVAL = 8000; // polls refresh presence at most this often
const AUTO_PLAY_CHOICES = [0, 1, 2, 5];
const SEAT_INDICES = [0, 1, 2, 3];
const ROOM_CODE = /^[A-Z2-9]{8}$/;
const ROOM_PATH = /^\/api\/rooms(?:\/([A-Z2-9]{8})(\/watch)?)?$/;
const DEFAULT_CLOCK = { seconds: 0, mode: "auto", paused: false };
// "(AI)" marks the host's AI seats, so a person cannot end their name with it.
const LOOKS_LIKE_AI_SEAT = /[(（]\s*ai\s*[)）]$/i;

// ---------- responses and validation ----------

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
class RoomError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const requireThat = (ok, message, status = 400) => {
  if (!ok) throw new RoomError(message, status);
};
const hash = async (token) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
const secureRandom = () =>
  crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const newSpectatorKey = () =>
  crypto.randomUUID().replaceAll("-", "") +
  crypto.randomUUID().replaceAll("-", "");
const isSeatIndex = (n) => Number.isInteger(n) && n >= 0 && n < 4;
function validName(name) {
  const fits = (s) => s.length >= 1 && s.length <= 18;
  requireThat(
    typeof name === "string" && fits(name.trim()),
    "Use a name between 1 and 18 characters.",
  );
  const clean = plainName(name);
  requireThat(fits(clean), "Use a name between 1 and 18 characters.");
  requireThat(
    !LOOKS_LIKE_AI_SEAT.test(clean),
    "Names ending in (AI) are saved for AI players. Choose another name.",
  );
  return clean;
}

// ---------- games ----------

const hydrate = (state) =>
  Object.assign(
    new Game({ random: secureRandom, manualTribute: true }),
    state,
    { random: secureRandom },
  );
const seatName = (room, i) => room.members[i]?.name || `Seat ${i + 1}`;
function newMatch(room) {
  const game = new Game({
    random: secureRandom,
    manualTribute: true,
    playerNames: SEAT_INDICES.map((i) => seatName(room, i)),
  });
  if (room.game) game.scorebook = nextMatchScorebook(room.game.scorebook);
  return game;
}
// A person counts as away once unseen for the host's auto-play timeout.
const awayTooLong = (room, lastSeen, now) =>
  !!room.autoPlayMinutes && now - lastSeen >= room.autoPlayMinutes * 60000;

// ---------- what each seat may see ----------

// An emote or a gesture, for as long as others may still need to see it.
function recentTalk(event, now) {
  if (!event || now - event.at >= TABLE_TALK_WINDOW) return null;
  const { at: _at, ...seen } = event;
  return seen;
}
function memberView(m, lastSeen, room, now) {
  if (!m) return null;
  const ai = !!m.bot;
  return {
    name: m.name,
    ready: m.ready,
    online: ai || now - lastSeen < ONLINE_WINDOW,
    ai,
    token: m.token,
    level: ai ? m.level : undefined,
    bot: ai || awayTooLong(room, lastSeen, now),
    emote: recentTalk(m.emote, now),
    gesture: recentTalk(m.gesture, now),
  };
}
function lobbyView(row, room, seat, spectator, now) {
  const seen = JSON.parse(row.presence || "[0,0,0,0]");
  return {
    code: row.code,
    version: row.version,
    seat,
    spectator,
    spectatorKey: spectator ? undefined : room.spectatorKey,
    autoPlayMinutes: room.autoPlayMinutes || 0,
    turnClock: room.turnClock || DEFAULT_CLOCK,
    serverNow: now,
    host: room.host,
    teamNames: room.teamNames || ["", ""],
    stage: room.stage,
    expiresAt: row.expires_at,
    members: room.members.map((m, i) => memberView(m, seen[i], room, now)),
  };
}
// Team values are stored as [team A, team B]; each seat sees its own team first.
const ownTeamFirst = (pair, seat) => (seat % 2 ? [pair[1], pair[0]] : pair);
const relativeTeam = (team, seat) => (team - (seat % 2) + 2) % 2;
function relativeTribute(t, rel) {
  const view = { ...t, from: rel(t.from) };
  if (t.to !== undefined) view.to = rel(t.to);
  return view;
}
function resultView(result, seat, rel) {
  if (!result) return null;
  return {
    ...result,
    winner: relativeTeam(result.winner, seat),
    levelTeam: relativeTeam(result.levelTeam ?? 0, seat),
    levelsBefore:
      result.levelsBefore && ownTeamFirst(result.levelsBefore, seat),
    order: result.order.map(rel),
  };
}
// A player who is out looks on with their partner, as at a real table.
function partnerHand(g, seat, spectator) {
  const out = g.phase === "playing" && !g.hands[seat].length;
  return out && !spectator ? g.hands[(seat + 2) % 4] : undefined;
}
function gameView(g, room, seat, spectator) {
  const rel = (p) => (p - seat + 4) % 4,
    indices = SEAT_INDICES.map((i) => (i + seat) % 4);
  return {
    phase: g.phase,
    scorebook: rotateScorebook(g.scorebook, seat),
    round: g.round,
    level: g.level,
    levels: ownTeamFirst(g.levels, seat),
    failures: ownTeamFirst(g.failures, seat),
    declarer: relativeTeam(g.declarer, seat),
    turn: rel(g.turn),
    names: indices.map((i) => seatName(room, i)),
    hand: spectator ? [] : g.hands[seat],
    partnerHand: partnerHand(g, seat, spectator),
    counts: indices.map((i) => g.hands[i].length),
    order: g.order.map(rel),
    trick: g.trick ? { ...g.trick, player: rel(g.trick.player) } : null,
    passes: g.passes,
    lastMoves: indices.map((i) => g.lastMoves[i]),
    history: g.history.slice(-120),
    playedCards: (g.playedCards || []).map((e) => ({
      ...e,
      player: rel(e.player),
    })),
    // Tribute cards are shown face up at a real table, so every seat sees them.
    tributes: (g.tributes || []).map((t) => relativeTribute(t, rel)),
    returns: g.returns
      .filter((x) => !spectator && x.from === seat)
      .map((x) => ({ ...x, from: 0, to: rel(x.to) })),
    result: resultView(g.result, seat, rel),
  };
}
export function publicView(row, seat, now = Date.now()) {
  const spectator = seat === null,
    viewer = spectator ? 0 : seat,
    room = JSON.parse(row.state);
  return {
    room: lobbyView(row, room, viewer, spectator, now),
    game: room.game ? gameView(room.game, room, viewer, spectator) : null,
  };
}

// ---------- moves made by the server ----------

// Who the server is about to move for, and how long that seat should wait.
function autoActor(g, absent) {
  if (g.phase === "tribute") return g.returns.find((x) => absent(x.from))?.from;
  return g.turn;
}
function autoPace(g, actorIsBot) {
  if (!actorIsBot) return ABSENT_PACE;
  return g.phase === "playing" && !g.trick ? BOT_LEAD_PACE : BOT_PACE;
}
function returnTributeFor(g, item, isBot) {
  const card = isBot(item.from)
    ? chooseTributeReturn(g.hands[item.from], item.received, g.level)
    : lowestReturnable(g.hands[item.from], item.received, g.level);
  g.returnTribute(card.id, item.from);
}
function playFor(g, p, level) {
  const move = chooseAI(g, p, level || "normal");
  if (move)
    g.play(
      p,
      move.cards.map((c) => c.id),
      move.key,
    );
  else g.pass(p);
}
// Makes at most one move on someone's behalf. Returns whether it moved.
function makeAutoMove(g, room, { timedOut, absent, isBot }) {
  if (timedOut && (g.phase === "tribute" || !isBot(g.turn))) {
    timeoutMove(g);
    return true;
  }
  if (g.phase === "tribute") {
    const item = g.returns.find((x) => absent(x.from));
    if (item) returnTributeFor(g, item, isBot);
    return !!item;
  }
  if (g.phase !== "playing" || !absent(g.turn)) return false;
  playFor(g, g.turn, room.members[g.turn]?.level);
  return true;
}
function mayAutoPlay(room, timedOut) {
  if (room.stage !== "playing" || !room.game) return false;
  const hasBots = room.members.some((m) => m?.bot);
  return !!room.autoPlayMinutes || timedOut || hasBots;
}

export class RoomStore {
  constructor(db) {
    this.db = db;
  }
  async get(code) {
    return this.db
      .prepare("SELECT * FROM rooms WHERE code = ?")
      .bind(code)
      .first();
  }
  async insert(code, state, expiresAt, presence) {
    return this.db
      .prepare(
        "INSERT INTO rooms (code, state, version, expires_at, presence) VALUES (?, ?, 0, ?, ?) ON CONFLICT(code) DO NOTHING",
      )
      .bind(code, JSON.stringify(state), expiresAt, JSON.stringify(presence))
      .run();
  }
  async update(row, state) {
    if (state.turnClock) syncClock(state.turnClock, state.game);
    return this.db
      .prepare(
        "UPDATE rooms SET state = ?, version = version + 1, expires_at = ? WHERE code = ? AND version = ?",
      )
      .bind(JSON.stringify(state), Date.now() + TTL, row.code, row.version)
      .run();
  }
  async touch(code, seat) {
    return this.db
      .prepare(
        "UPDATE rooms SET presence = json_set(presence, ?, ?) WHERE code = ?",
      )
      .bind(`$[${seat}]`, Date.now(), code)
      .run();
  }
  async autoPlay(row, now = Date.now()) {
    const room = JSON.parse(row.state),
      seen = JSON.parse(row.presence);
    const timedOut = clockExpired(room.turnClock, room.game, now);
    if (!mayAutoPlay(room, timedOut)) return row;
    const isBot = (p) => !!room.members[p]?.bot;
    const absent = (p) => isBot(p) || awayTooLong(room, seen[p], now);
    const g = hydrate(room.game);
    // AI seats move at a readable pace; substitutes for absent people wait longer.
    const actor = autoActor(g, absent);
    const pace = autoPace(g, actor !== undefined && isBot(actor));
    if (now - (room.botMovedAt || 0) < pace) return row;
    if (!makeAutoMove(g, room, { timedOut, absent, isBot })) return row;
    room.game = g;
    if (room.turnClock) syncClock(room.turnClock, g, now);
    room.botMovedAt = now;
    // Heartbeats do not change the version. Compare presence too so a reconnect
    // racing this decision cancels it, while concurrent polls cannot double-play.
    await this.db
      .prepare(
        "UPDATE rooms SET state = ?, version = version + 1, expires_at = ? WHERE code = ? AND version = ? AND presence = ?",
      )
      .bind(
        JSON.stringify(room),
        now + TTL,
        row.code,
        row.version,
        row.presence,
      )
      .run();
    return this.get(row.code);
  }
  async prune() {
    return this.db
      .prepare("DELETE FROM rooms WHERE expires_at < ?")
      .bind(Date.now())
      .run();
  }
}

// ---------- reading a request ----------

function checkOrigin(request, url) {
  const origin = request.headers.get("Origin");
  requireThat(
    !origin || origin === url.origin,
    "This request must come from the game website.",
    403,
  );
}
async function seatTokenHash(request) {
  const token = request.headers.get("X-Seat-Token");
  requireThat(
    typeof token === "string" && /^[a-f0-9]{64}$/.test(token),
    "Your seat could not be verified. Rejoin the room.",
    401,
  );
  return hash(token);
}
function parseInput(raw) {
  requireThat(raw.length <= 4096, "Request is too large.", 413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    throw new RoomError("Invalid request.");
  }
  requireThat(
    input && typeof input === "object" && !Array.isArray(input),
    "Invalid request.",
  );
  return input;
}
async function readInput(request) {
  if (request.method === "GET") return {};
  requireThat(request.method === "POST", "Method not allowed.", 405);
  requireThat(
    request.headers.get("Content-Type")?.startsWith("application/json"),
    "Send a JSON request.",
  );
  return parseInput(await request.text());
}
const liveRoom = (row) => !!row && row.expires_at > Date.now();
const seatOf = (room, tokenHash) =>
  room.members.findIndex((m) => m?.tokenHash === tokenHash);

// ---------- watching, creating and polling ----------

async function watchRoom(request, store, code, url) {
  requireThat(request.method === "GET", "Spectators can only watch.", 405);
  const row = await store.get(code);
  const key = url.searchParams.get("key");
  requireThat(
    liveRoom(row) && key && JSON.parse(row.state).spectatorKey === key,
    "Spectator link is invalid or expired.",
    404,
  );
  return json(publicView(row, null));
}
// Optional Cloudflare rate limit (ROOM_CREATE_LIMIT in wrangler.toml). Its
// counts are approximate and kept per Cloudflare location.
async function requireCreateAllowance(request, env) {
  if (!env.ROOM_CREATE_LIMIT) return;
  const key = request.headers.get("CF-Connecting-IP") || "unknown";
  const { success } = await env.ROOM_CREATE_LIMIT.limit({ key });
  requireThat(
    success,
    "Too many new rooms from this connection. Wait a minute and try again.",
    429,
  );
}
function newRoom(name, tokenHash) {
  return {
    stage: "lobby",
    host: 0,
    autoPlayMinutes: 2,
    spectatorKey: newSpectatorKey(),
    members: [{ name, tokenHash, ready: false }, null, null, null],
    game: null,
    requests: [],
  };
}
async function createRoom({ request, env, store, input, tokenHash }) {
  requireThat(
    request.method === "POST" && input.action === "create",
    "Choose Create Room to begin.",
  );
  requireThat(ROOM_CODE.test(input.code), "Invalid room code.");
  const name = validName(input.name);
  await requireCreateAllowance(request, env);
  await store.prune();
  const existing = await store.get(input.code);
  if (existing) {
    // The same browser retrying its own create gets its room back.
    const seat = seatOf(JSON.parse(existing.state), tokenHash);
    requireThat(
      seat >= 0,
      "That room code was just taken. Please create another room.",
      409,
    );
    return json(publicView(existing, seat));
  }
  const now = Date.now();
  const inserted = await store.insert(
    input.code,
    newRoom(name, tokenHash),
    now + TTL,
    [now, 0, 0, 0],
  );
  requireThat(
    inserted.meta.changes === 1,
    "That room code was just taken. Please try again.",
    409,
  );
  return json(publicView(await store.get(input.code), 0), 201);
}
async function pollRoom(store, row, seat) {
  requireThat(
    seat >= 0,
    "This browser does not have a seat in that room.",
    401,
  );
  // Reads still return fresh room state; heartbeat writes need not happen on every poll.
  const presence = JSON.parse(row.presence);
  if (Date.now() - presence[seat] >= HEARTBEAT_INTERVAL)
    await store.touch(row.code, seat);
  const current = await store.autoPlay(await store.get(row.code));
  return json(publicView(current, seat));
}

// ---------- room actions ----------

const requireHost = (ctx, message) =>
  requireThat(ctx.seat === ctx.room.host, message, 403);
const requireLobby = (ctx) =>
  requireThat(
    ctx.room.stage === "lobby",
    "Seats are fixed once the match starts.",
  );
const requirePlaying = (ctx) =>
  requireThat(ctx.room.stage === "playing", "Start the match first.");
const requireRested = (last, rest, message) =>
  requireThat(!last || Date.now() - last.at >= rest, message, 429);
const requireOpenSeat = (ctx) =>
  requireThat(
    isSeatIndex(ctx.input.seat) && !ctx.room.members[ctx.input.seat],
    "Choose an open seat.",
  );
// Lineup changes clear readiness for people; AI seats are always ready.
const unready = (room) =>
  room.members.forEach((m) => {
    if (m) m.ready = !!m.bot;
  });
// A play or pass must not race a move the server is about to make.
async function requireNoPendingAutoMove(ctx) {
  const current = await ctx.store.autoPlay(ctx.row);
  requireThat(
    current.version === ctx.row.version,
    "The turn timer expired. The table has been refreshed.",
    409,
  );
}
function withGame(ctx, move) {
  const g = hydrate(ctx.room.game);
  move(g);
  ctx.room.game = g;
}
const validCardIds = (ids) =>
  Array.isArray(ids) &&
  ids.length >= 1 &&
  ids.length <= 10 &&
  ids.every((x) => typeof x === "string" && x.length <= 30);
const validDeclaration = (d) => !d || (typeof d === "string" && d.length < 100);
const hostAway = (ctx) => {
  const presence = JSON.parse(ctx.row.presence);
  return awayTooLong(ctx.room, presence[ctx.room.host], Date.now());
};
function changeClockSettings(clock, input, game) {
  requireThat(
    TURN_SECONDS.includes(input.seconds) &&
      ["auto", "warn"].includes(input.mode),
    "Invalid timer setting.",
  );
  Object.assign(clock, {
    seconds: input.seconds,
    mode: input.mode,
    paused: false,
  });
  syncClock(clock, game, Date.now(), true);
}
function nextBotName(room) {
  const taken = new Set(
    room.members.filter(Boolean).map((m) => m.name.toLowerCase()),
  );
  const base = BOT_NAMES.find((n) => !taken.has(`${n} (AI)`.toLowerCase()));
  return `${base} (AI)`;
}

// Who sits in a seat can change mid-match; the hand carries on.
function seatMember(room, seat, member) {
  const before = room.members[seat].name;
  room.members[seat] = member;
  withGame({ room }, (g) => {
    g.names[seat] = member.name;
    g.log(`${member.name} takes over from ${before}.`);
  });
}
const replacementFor = (room) => ({
  name: nextBotName(room),
  tokenHash: null,
  bot: true,
  level: REPLACEMENT_LEVEL,
  ready: true,
  // A person can still take this seat with the room code.
  open: true,
});
// The last person to leave a team takes its name along, unless the team they
// join already has one.
function moveTeamName(room, from, to) {
  const names = room.teamNames;
  const stillThere = room.members.some((m, i) => m && !m.bot && i % 2 === from);
  if (!names || from === to || stillThere) return;
  names[to] ||= names[from];
  names[from] = "";
}
// The host must be a person; a table of only AI players closes.
function passHostOn(room, leaving) {
  if (room.host === leaving)
    room.host = room.members.findIndex((m) => m && !m.bot);
  if (room.host < 0) room.stage = "closed";
}

const ACTIONS = {
  "turn-clock"(ctx) {
    requireHost(ctx, "Only the host can change room settings.");
    const { room, input } = ctx;
    room.turnClock ||= { ...DEFAULT_CLOCK };
    if (!input.command)
      return changeClockSettings(room.turnClock, input, room.game);
    requireThat(
      ["pause", "resume", "restart"].includes(input.command),
      "Invalid timer setting.",
    );
    controlClock(room.turnClock, input.command, room.game);
  },
  settings(ctx) {
    requireHost(ctx, "Only the host can change room settings.");
    requireThat(
      AUTO_PLAY_CHOICES.includes(ctx.input.autoPlayMinutes),
      "Choose an available timeout.",
    );
    ctx.room.autoPlayMinutes = ctx.input.autoPlayMinutes;
  },
  "spectator-link"(ctx) {
    ctx.room.spectatorKey ||= newSpectatorKey();
  },
  emote(ctx) {
    requirePlaying(ctx);
    const { emote, requestId } = ctx.input,
      member = ctx.room.members[ctx.seat];
    requireThat(
      typeof emote === "string" && validEmote(emote),
      "Choose an available emote.",
    );
    requireRested(
      member.emote,
      EMOTE_COOLDOWN,
      "Wait a moment before sending another emote.",
    );
    member.emote = { id: emote, eventId: requestId, at: Date.now() };
  },
  // Flowers, an egg and so on, from one seat to another.
  gesture(ctx) {
    requirePlaying(ctx);
    const { gesture, to, requestId } = ctx.input,
      member = ctx.room.members[ctx.seat];
    requireThat(validGesture(gesture), "Choose something from the menu.");
    requireThat(
      isSeatIndex(to) && to !== ctx.seat && ctx.room.members[to],
      "Choose another player at the table.",
    );
    requireRested(
      member.gesture,
      GESTURE_COOLDOWN,
      "Give it a second before sending more.",
    );
    member.gesture = { id: gesture, to, eventId: requestId, at: Date.now() };
  },
  "team-name"(ctx) {
    const { name } = ctx.input;
    requireThat(typeof name === "string", "Invalid team name.");
    const clean = plainName(name);
    requireThat(
      clean.length <= TEAM_NAME_LENGTH,
      `Use a team name of up to ${TEAM_NAME_LENGTH} characters.`,
    );
    ctx.room.teamNames ||= ["", ""];
    ctx.room.teamNames[ctx.seat % 2] = clean;
  },
  token(ctx) {
    const { token } = ctx.input;
    requireThat(isToken(token), "Choose one of the icons.");
    requireThat(
      !ctx.room.members.some((m, i) => i !== ctx.seat && m?.token === token),
      "Someone at the table has that icon. Choose another.",
    );
    ctx.room.members[ctx.seat].token = token;
  },
  seat(ctx) {
    requireLobby(ctx);
    requireOpenSeat(ctx);
    const { room } = ctx,
      from = ctx.seat,
      to = ctx.input.seat;
    room.members[to] = room.members[from];
    room.members[from] = null;
    moveTeamName(room, from % 2, to % 2);
    if (room.host === ctx.seat) room.host = to;
    ctx.seat = to;
    unready(room);
  },
  "add-bot"(ctx) {
    requireHost(ctx, "Only the host can add AI players.");
    requireLobby(ctx);
    requireOpenSeat(ctx);
    requireThat(BOT_LEVELS.includes(ctx.input.level), "Choose an AI level.");
    ctx.room.members[ctx.input.seat] = {
      name: nextBotName(ctx.room),
      tokenHash: null,
      bot: true,
      level: ctx.input.level,
      ready: true,
    };
    unready(ctx.room);
  },
  "remove-bot"(ctx) {
    requireHost(ctx, "Only the host can remove AI players.");
    requireLobby(ctx);
    requireThat(
      Number.isInteger(ctx.input.seat) && ctx.room.members[ctx.input.seat]?.bot,
      "That seat is not an AI player.",
    );
    ctx.room.members[ctx.input.seat] = null;
    unready(ctx.room);
  },
  ready(ctx) {
    requireThat(ctx.room.stage === "lobby", "The match has already started.");
    requireThat(typeof ctx.input.ready === "boolean", "Invalid ready status.");
    ctx.room.members[ctx.seat].ready = ctx.input.ready;
  },
  start(ctx) {
    const { room } = ctx;
    requireThat(
      room.stage === "lobby" && ctx.seat === room.host,
      "Only the host can start the match.",
    );
    requireThat(
      room.members.every((m) => m?.ready),
      "All four players must be seated and ready.",
    );
    room.game = newMatch(room);
    room.game.deal();
    room.stage = "playing";
  },
  async play(ctx) {
    await requireNoPendingAutoMove(ctx);
    requirePlaying(ctx);
    const { input } = ctx;
    requireThat(validCardIds(input.cardIds), "Select a legal combination.");
    requireThat(validDeclaration(input.declaration), "Invalid declaration.");
    withGame(ctx, (g) => g.play(ctx.seat, input.cardIds, input.declaration));
  },
  async pass(ctx) {
    await requireNoPendingAutoMove(ctx);
    requirePlaying(ctx);
    withGame(ctx, (g) => g.pass(ctx.seat));
  },
  tribute(ctx) {
    requirePlaying(ctx);
    requireThat(
      typeof ctx.input.cardId === "string",
      "Select a card to return.",
    );
    withGame(ctx, (g) => g.returnTribute(ctx.input.cardId, ctx.seat));
  },
  next(ctx) {
    const { room } = ctx;
    requireThat(
      ctx.seat === room.host || hostAway(ctx),
      "The host deals the next hand.",
    );
    requireThat(
      room.stage === "playing" &&
        ["round-over", "game-over"].includes(room.game.phase),
      "Finish the current hand first.",
    );
    const g =
      room.game.phase === "game-over" ? newMatch(room) : hydrate(room.game);
    g.deal();
    room.game = g;
  },
  leave(ctx) {
    const { room } = ctx;
    if (room.stage === "playing")
      seatMember(room, ctx.seat, replacementFor(room));
    else {
      room.members[ctx.seat] = null;
      unready(room);
    }
    passHostOn(room, ctx.seat);
  },
};

function joinRoom(ctx) {
  const { room, input } = ctx;
  requireThat(room.stage !== "closed", "This match has ended.", 410);
  const name = validName(input.name);
  const playing = room.stage === "playing";
  const seat = room.members.findIndex((m) => (playing ? m.open : !m));
  requireThat(
    seat >= 0,
    playing
      ? "This match has already started. Ask the host for a new room."
      : "This room already has four players.",
    409,
  );
  requireThat(
    !room.members.some((m) => m?.name.toLowerCase() === name.toLowerCase()),
    "That name is taken at this table. Choose another.",
  );
  const member = { name, tokenHash: ctx.tokenHash, ready: playing };
  ctx.seat = seat;
  if (playing) return seatMember(room, seat, member);
  room.members[seat] = member;
  unready(room);
}
async function runSeatedAction(ctx) {
  const { room, input } = ctx;
  requireThat(
    ctx.seat >= 0,
    "This browser does not have a seat in that room.",
    401,
  );
  requireThat(
    room.stage !== "closed",
    "This match has ended. Create another room.",
    410,
  );
  requireThat(
    input.version === ctx.row.version,
    "The table changed. Your hand has been refreshed; try your action again.",
    409,
  );
  const action = Object.hasOwn(ACTIONS, input.action)
    ? ACTIONS[input.action]
    : null;
  requireThat(action, "Unknown action.");
  await action(ctx);
}
async function saveAction(ctx) {
  const { room, input, store, row } = ctx;
  room.requests = [
    ...room.requests.slice(-31),
    { id: input.requestId, tokenHash: ctx.tokenHash },
  ];
  const updated = await store.update(row, room);
  requireThat(
    updated.meta.changes === 1,
    "Another player acted at the same time. Refreshing the table; please try again.",
    409,
  );
  if (input.action === "leave") return json({ left: true });
  await store.touch(row.code, ctx.seat);
  return json(publicView(await store.get(row.code), ctx.seat));
}
const alreadyHandled = (room, input, tokenHash) =>
  room.requests.some(
    (r) => r.id === input.requestId && r.tokenHash === tokenHash,
  );
async function actInRoom(ctx) {
  const { room, input } = ctx;
  requireThat(
    typeof input.requestId === "string" &&
      /^[a-f0-9-]{16,64}$/.test(input.requestId),
    "Missing action identifier.",
  );
  // A retried request that already succeeded gets the current table back.
  if (alreadyHandled(room, input, ctx.tokenHash)) {
    requireThat(ctx.seat >= 0, "You have left this room.", 401);
    return json(publicView(ctx.row, ctx.seat));
  }
  if (input.action === "join" && ctx.seat >= 0)
    return json(publicView(ctx.row, ctx.seat));
  if (input.action === "join") joinRoom(ctx);
  else await runSeatedAction(ctx);
  return saveAction(ctx);
}
async function handleRoomRequest(request, env, url) {
  requireThat(
    env.DB,
    "Online rooms are temporarily unavailable. Practice mode is still available.",
    503,
  );
  const match = url.pathname.match(ROOM_PATH);
  requireThat(match, "Room not found.", 404);
  const [, code, watching] = match;
  const store = new RoomStore(env.DB);
  if (watching) return watchRoom(request, store, code, url);
  const tokenHash = await seatTokenHash(request);
  const input = await readInput(request);
  if (!code) return createRoom({ request, env, store, input, tokenHash });
  const row = await store.get(code);
  requireThat(
    liveRoom(row),
    "This room has expired or does not exist. Check the code or create a new room.",
    404,
  );
  const room = JSON.parse(row.state),
    seat = seatOf(room, tokenHash);
  if (request.method === "GET") return pollRoom(store, row, seat);
  return actInRoom({ store, row, room, seat, input, tokenHash });
}
function errorResponse(error) {
  if (error instanceof RoomError)
    return json({ error: error.message }, error.status);
  if (error instanceof RuleError) return json({ error: error.message }, 400);
  console.error("Room request failed", error);
  return json(
    {
      error:
        "The table could not be reached. Please retry; your seat is saved in this browser.",
    },
    503,
  );
}
export async function handleRooms(request, env) {
  try {
    const url = new URL(request.url);
    checkOrigin(request, url);
    return await handleRoomRequest(request, env, url);
  } catch (error) {
    return errorResponse(error);
  }
}
