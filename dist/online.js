import { browserStorage } from "./practice-session.js";
const KEY = "guandan-seat-v2";
// Milliseconds between table checks. A hidden tab checks rarely but often
// enough to stay "online" for the others (the server's window is 25 s).
const POLL_EVERY = 1800,
  POLL_AI_TURN = 900,
  POLL_HIDDEN = 10000,
  POLL_LONGEST = 15000;
const randomHex = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
export const roomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32],
  ).join("");
const validSeat = (s) =>
  s && /^[A-Z2-9]{8}$/.test(s.code) && /^[a-f0-9]{64}$/.test(s.token);
// Moves that only make sense at the exact point in the hand they were made for.
const SEAT_GONE = [401, 403, 404, 410];
const GAME_MOVES = new Set(["play", "pass", "tribute"]);
// Emotes and gestures never get in the way of a play: whichever comes second
// waits its turn, and they try harder when the table is busy.
const TABLE_TALK = new Set(["emote", "gesture"]);
const TRIES = 2,
  TALK_TRIES = 5;
const gamePoint = ({ game }) =>
  game &&
  [
    game.phase,
    game.round,
    game.turn,
    game.passes,
    game.playedCards?.length,
    game.returns?.length,
  ].join();
export class OnlineRoom {
  constructor(
    onUpdate,
    onConnection,
    {
      storage = browserStorage(),
      fetcher = (...args) => globalThis.fetch(...args),
      setTimer = (...args) => globalThis.setTimeout(...args),
      clearTimer = (...args) => globalThis.clearTimeout(...args),
      isHidden = () => globalThis.document?.hidden === true,
    } = {},
  ) {
    Object.assign(this, {
      onUpdate,
      onConnection,
      storage,
      fetcher,
      setTimer,
      clearTimer,
      isHidden,
    });
    this.credentials = null;
    this.latest = null;
    this.timer = null;
    this.pending = null;
    this.settling = null;
    this.stopped = false;
    this.failures = 0;
  }
  saved() {
    try {
      const s = JSON.parse(this.storage?.getItem(KEY) || "null");
      return validSeat(s) ? s : null;
    } catch {
      return null;
    }
  }
  save() {
    try {
      if (!this.storage) throw Error();
      this.storage.setItem(KEY, JSON.stringify(this.credentials));
    } catch {
      throw Error("Allow browser storage to keep your seat when reconnecting.");
    }
  }
  async request(body, collection = false) {
    const response = await this.fetcher(
      "/api/rooms" +
        (collection ? "" : "/" + this.credentials.code) +
        (this.watching
          ? "/watch?key=" + encodeURIComponent(this.watchKey)
          : ""),
      {
        method: body ? "POST" : "GET",
        headers: {
          "X-Seat-Token": this.credentials.token,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(12000),
      },
    );
    let data;
    try {
      data = await response.json();
    } catch {
      throw Error(
        "Online rooms are temporarily unavailable. Practice mode is still available.",
      );
    }
    if (!response.ok) {
      const error = new Error(data.error || "Unable to reach the room.");
      error.status = response.status;
      throw error;
    }
    return data;
  }
  accept(data) {
    if (data.left || this.stopped) return;
    if (!this.latest || data.room.version >= this.latest.room.version) {
      this.latest = data;
      this.onUpdate(data);
    }
    this.failures = 0;
    this.onConnection(true);
  }
  async enter(credentials, body, collection) {
    this.watching = false;
    const previous = this.saved();
    this.credentials = credentials;
    this.stopped = false;
    // Save first so an uncertain POST result can be recovered. Only a definitive rejection restores the old seat.
    this.save();
    try {
      const data = await this.request(body, collection);
      this.accept(data);
      this.poll();
    } catch (error) {
      if (error.status) {
        this.credentials = previous;
        try {
          previous
            ? this.storage.setItem(KEY, JSON.stringify(previous))
            : this.storage.removeItem(KEY);
        } catch {}
      }
      throw error;
    }
  }
  create(name) {
    const credentials = { code: roomCode(), token: randomHex() };
    return this.enter(
      credentials,
      { action: "create", code: credentials.code, name },
      true,
    );
  }
  join(code, name) {
    const saved = this.saved();
    return this.enter(
      saved?.code === code ? saved : { code, token: randomHex() },
      { action: "join", name, requestId: crypto.randomUUID() },
      false,
    );
  }
  async resume() {
    const saved = this.saved();
    if (!saved) return false;
    this.credentials = saved;
    this.stopped = false;
    try {
      this.accept(await this.request());
      this.poll();
      return true;
    } catch (error) {
      this.failed(error);
      if (!this.stopped) this.poll();
      throw error;
    }
  }
  async watch(code, key) {
    this.watching = true;
    this.watchKey = key;
    this.credentials = { code, token: "" };
    this.stopped = false;
    this.accept(await this.request());
    this.poll();
  }
  requireCanAct() {
    if (this.watching) throw Error("Spectators can only watch.");
    if (this.pending)
      throw Error("Your previous action is still being confirmed.");
    if (!this.latest || this.stopped) throw Error("Reconnect before playing.");
  }
  // A request that got no answer is sent once more with the same requestId;
  // the server recognises it, so the action is never applied twice.
  async sendOnceMore(body) {
    try {
      return await this.request(body);
    } catch (error) {
      if (error.status) throw error;
      return this.request(body);
    }
  }
  // After a refused action: a conflict refreshes the table, and a lost
  // connection or a closed room is reported.
  async recoverFrom(error) {
    if (error.status === 409) {
      try {
        this.accept(await this.request());
      } catch (refreshError) {
        this.failed(refreshError);
      }
    } else if (!error.status || [401, 404, 410].includes(error.status))
      this.failed(error);
  }
  // An emote or a setting from someone else changes the table's version but
  // not the hand. If nothing that matters moved, the action goes again.
  async sendPastConflict(action, payload) {
    const send = () => {
      this.pending = {
        requestId: crypto.randomUUID(),
        ...payload,
        action,
        version: this.latest.room.version,
      };
      return this.sendOnceMore(this.pending);
    };
    const before = gamePoint(this.latest);
    const outdated = () =>
      this.stopped ||
      (GAME_MOVES.has(action) && gamePoint(this.latest) !== before);
    for (let left = TABLE_TALK.has(action) ? TALK_TRIES : TRIES; ; left--)
      try {
        return await send();
      } catch (error) {
        if (error.status !== 409 || left === 1) throw error;
        await this.recoverFrom(error);
        if (outdated()) throw error;
      }
  }
  waitsItsTurn(action) {
    return (
      this.pending &&
      (TABLE_TALK.has(action) || TABLE_TALK.has(this.pending.action))
    );
  }
  async action(action, payload = {}) {
    while (this.waitsItsTurn(action)) await this.settling;
    this.requireCanAct();
    let settled;
    this.settling = new Promise((resolve) => (settled = resolve));
    try {
      const data = await this.sendPastConflict(action, payload);
      if (action === "leave") this.forget();
      else this.accept(data);
      return data;
    } catch (error) {
      // The first "leave" can arrive while its answer is lost: the seat is gone.
      if (action === "leave" && SEAT_GONE.includes(error.status))
        return this.forget();
      await this.recoverFrom(error);
      throw error;
    } finally {
      this.pending = null;
      settled();
    }
  }
  failed(error) {
    if (this.stopped) return;
    this.failures++;
    if ([401, 404, 410].includes(error.status)) this.stop();
    this.onConnection(false, error.message);
  }
  // An AI seat is about to move, so its play should appear promptly.
  aiAboutToMove() {
    const g = this.latest?.game,
      r = this.latest?.room;
    if (!g || !r) return false;
    if (g.phase === "tribute") return true;
    return g.phase === "playing" && !!r.members[(r.seat + g.turn) % 4]?.ai;
  }
  pollDelay() {
    let base = this.aiAboutToMove() ? POLL_AI_TURN : POLL_EVERY;
    if (this.isHidden()) base = POLL_HIDDEN;
    return Math.min(base * 2 ** Math.min(this.failures, 4), POLL_LONGEST);
  }
  poll() {
    this.clearTimer(this.timer);
    if (this.stopped) return;
    this.timer = this.setTimer(() => this.reconnect(), this.pollDelay());
  }
  async reconnect() {
    this.clearTimer(this.timer);
    if (this.stopped || this.refreshing) return;
    this.refreshing = true;
    try {
      this.accept(await this.request());
    } catch (error) {
      this.failed(error);
    } finally {
      this.refreshing = false;
      this.poll();
    }
  }
  stop() {
    this.stopped = true;
    this.clearTimer(this.timer);
  }
  forget() {
    this.stop();
    try {
      if (!this.watching) this.storage?.removeItem(KEY);
    } catch {}
    this.credentials = null;
    this.latest = null;
  }
}
