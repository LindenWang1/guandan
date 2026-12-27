import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chooseAI } from "@/engine/engine.js";
import { chooseRefined, loadRefined, type Refined } from "@/engine/refined-ai.js";
import { toCombo } from "./engineCards";
import { sitDownAt } from "./openings";
import { TableSession } from "./tableSession";

vi.mock("@/engine/refined-ai.js", () => ({ loadRefined: vi.fn(), chooseRefined: vi.fn() }));

const PACE_MS = 10;
const goOffline = () => vi.mocked(loadRefined).mockRejectedValueOnce(new Error("offline"));

/** The first opening after you play what Expert suggests, with the next seat to move. */
function afterYourTurn() {
  const game = sitDownAt(0);
  const yours = chooseAI(game, 0, "expert");
  if (yours) game.play(0, yours.cards.map((card) => card.id), yours.key);
  else game.pass(0);
  return game;
}

function takeYourTurn(session: TableSession) {
  const cards = session.suggest();
  if (cards.length > 0) session.play(cards);
  else session.pass();
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it("gives Neural's seats to Expert when it can't load, even in the middle of a turn", async () => {
  goOffline();
  const session = new TableSession(PACE_MS);
  session.sitWith("neural");
  takeYourTurn(session);
  await vi.advanceTimersByTimeAsync(PACE_MS);
  expect(session.getView()).toMatchObject({ opponent: "expert", expertStandsIn: true });
  expect(session.save().opponent).toBe("neural");
  const game = afterYourTurn();
  const move = chooseAI(game, game.turn, "expert");
  expect(session.getView().lastMove).toEqual({ seat: "right", combo: move && toCombo(move) });
  session.stop();
});

it("tries again when Neural is picked again", async () => {
  goOffline();
  const session = new TableSession(PACE_MS);
  session.sitWith("neural");
  await vi.advanceTimersByTimeAsync(0);
  vi.mocked(loadRefined).mockResolvedValueOnce({} as Refined);
  vi.mocked(chooseRefined).mockImplementation((_, position, seat) => chooseAI(position, seat, "hard"));
  session.sitWith("neural");
  takeYourTurn(session);
  await vi.advanceTimersByTimeAsync(PACE_MS);
  expect(session.getView()).toMatchObject({ opponent: "neural", expertStandsIn: false });
  expect(vi.mocked(chooseRefined).mock.lastCall?.[2]).toBe(1);
  session.stop();
});

it("gives Neural its seats back when a later download works", async () => {
  goOffline();
  const session = new TableSession(PACE_MS);
  session.sitWith("neural");
  await vi.advanceTimersByTimeAsync(0);
  vi.mocked(loadRefined).mockResolvedValueOnce({} as Refined);
  await session.loadNeural();
  expect(session.getView()).toMatchObject({ opponent: "neural", expertStandsIn: false });
});

it("says nothing about Neural when you play against another level", async () => {
  goOffline();
  const session = new TableSession(PACE_MS);
  await session.loadNeural();
  expect(session.getView()).toMatchObject({ opponent: "medium", expertStandsIn: false, opinion: null });
});
