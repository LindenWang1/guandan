import { beforeAll, describe, expect, it, vi } from "vitest";
import { chooseAI, moves } from "@/engine/engine.js";
import { chooseNeural, loadNeural, type Network } from "@/engine/neural-ai.js";
import { chooseRefined, loadRefined } from "@/engine/refined-ai.js";
import { classify } from "./combos";
import { toCard, toCombo } from "./engineCards";
import { AI_LEVELS, MATCHUPS } from "./ladder";
import { scoreMoves, traceMove } from "./networkTrace";
import { OPENINGS, sitDownAt } from "./openings";
import { TableSession } from "./tableSession";

const EVERY_OPENING = OPENINGS.map((_, index) => index);
let network: Network;
beforeAll(async () => {
  network = await loadNeural();
});

describe("openings", () => {
  it("replay through the engine to your turn, with every card accounted for", () => {
    for (const index of EVERY_OPENING) {
      const game = sitDownAt(index);
      const played = game.playedCards.flatMap((entry) => entry.move.cards);
      const ids = [...game.hands.flat(), ...played].map((card) => card.id);
      expect(new Set(ids).size).toBe(108);
      expect([game.phase, game.turn]).toEqual(["playing", 0]);
      expect(game.hands[0].length).toBeGreaterThanOrEqual(9);
      expect(moves(game.hands[0], game.level, game.trick?.move).length).toBeGreaterThan(5);
    }
  });
});

describe("combination names", () => {
  it("agree with the page's own rules for every legal move in every opening", () => {
    for (const index of EVERY_OPENING) {
      const { hands, level } = sitDownAt(index);
      for (const move of moves(hands[0], level)) {
        if (move.cards.some((card) => card.s === "♥" && card.r === level)) continue;
        const page = classify(move.cards.map(toCard), level);
        const engine = toCombo(move);
        expect(page?.kind).toBe(engine.kind);
        if (page?.low !== undefined) expect([page.low, page.high]).toEqual([engine.low, engine.high]);
        else expect(page?.rank).toBe(engine.kind === "jokerBomb" ? undefined : engine.rank);
      }
    }
  });
});

describe("the AI ladder", () => {
  it("has every pairing once, won by the level listed first", () => {
    const pairs = AI_LEVELS.flatMap((stronger, index) => AI_LEVELS.slice(index + 1).map((weaker) => `${stronger} ${weaker}`));
    expect(MATCHUPS.map(({ stronger, weaker }) => `${stronger} ${weaker}`)).toEqual(pairs);
    expect(MATCHUPS.every(({ winRate, levelsPerHand }) => winRate > 50 && levelsPerHand > 0)).toBe(true);
  });
});

describe("the first network", () => {
  it("ranks first the move it actually plays", () => {
    for (const index of EVERY_OPENING) {
      const game = sitDownAt(index);
      expect(scoreMoves(network, game, 0)[0].move?.key).toBe(chooseNeural(network, game, 0)?.key);
    }
  });

  it("traces every layer to the same score it ranks by", () => {
    const game = sitDownAt(0);
    for (const { move, levels } of scoreMoves(network, game, 0)) {
      const { layers, links } = traceMove(network, game, 0, move);
      expect(layers.map((layer) => layer.length)).toEqual([517, 256, 128, 64, 1]);
      expect(layers[4][0] * 3).toBeCloseTo(levels, 3);
      expect(links.every((link) => layers[link.layer][link.from] !== 0)).toBe(true);
    }
  });
});

describe("a hand at the table", () => {
  const playOut = async (session: TableSession) => {
    for (let step = 0; step < 200 && !session.getView().over; step += 1) {
      const { turn } = session.getView();
      if (turn === "you") {
        const cards = session.suggest();
        if (cards.length > 0) session.play(cards);
        else session.pass();
      }
      await vi.runAllTimersAsync();
    }
  };

  it.each(AI_LEVELS)("plays to a result against %s", async (level) => {
    vi.useFakeTimers();
    const session = new TableSession(1);
    await session.loadNeural();
    session.sitWith(level);
    await playOut(session);
    const view = session.getView();
    expect(view.over).toBe(true);
    expect(new Set(view.finished).size).toBe(4);
    expect(view.agreements.asked).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it("compares your move with the one the game's Neural would make", async () => {
    const session = new TableSession();
    await session.loadNeural();
    const favorite = chooseRefined(await loadRefined(), sitDownAt(0), 0);
    if (favorite) session.play(favorite.cards.map((card) => card.id));
    else session.pass();
    expect(session.getView().opinion).toEqual({ agreed: true, favorite: favorite && toCombo(favorite) });
    session.stop();
  });

  it("refuses cards that aren't a legal play and leaves the hand alone", () => {
    const session = new TableSession();
    const before = session.getView().hand;
    session.play([before[0].id, before[1].id, before[4].id, before[7].id]);
    expect(session.getView().hand).toEqual(before);
  });

  it("ignores a late AI turn after a new hand is dealt", async () => {
    vi.useFakeTimers();
    const session = new TableSession(10);
    const cards = session.suggest();
    if (cards.length > 0) session.play(cards);
    else session.pass();
    session.dealNext();
    await vi.runAllTimersAsync();
    expect(session.getView().turn).toBe("you");
    expect(session.getView().hand).toHaveLength(sitDownAt(1).hands[0].length);
    vi.useRealTimers();
  });

  it("picks a saved hand up exactly where it was left", async () => {
    vi.useFakeTimers();
    const session = new TableSession(10);
    session.dealNext();
    for (let turn = 0; turn < 2; turn += 1) {
      const cards = session.suggest();
      if (cards.length > 0) session.play(cards);
      else session.pass();
      await vi.runAllTimersAsync();
    }
    const resumed = new TableSession(10);
    resumed.resume(JSON.parse(JSON.stringify(session.save())));
    const { deal, hand, cardCounts, leader, turn, opponent, lastMove, actions } = session.getView();
    expect(resumed.getView()).toMatchObject({ deal, hand, cardCounts, leader, turn, opponent, lastMove, actions });
    vi.useRealTimers();
  });

  it("lets the AI finish its turn after a hand is resumed", async () => {
    vi.useFakeTimers();
    const session = new TableSession(10);
    const cards = session.suggest();
    if (cards.length > 0) session.play(cards);
    else session.pass();
    session.stop();
    const resumed = new TableSession(10);
    resumed.resume(session.save());
    expect(resumed.getView().turn).not.toBe("you");
    await vi.runAllTimersAsync();
    expect(resumed.getView().over || resumed.getView().turn === "you").toBe(true);
    vi.useRealTimers();
  });

  it("suggests the move Expert would make", () => {
    const session = new TableSession();
    const move = chooseAI(sitDownAt(0), 0, "expert");
    expect(session.suggest()).toEqual(move?.cards.map((card) => card.id) ?? []);
  });
});
