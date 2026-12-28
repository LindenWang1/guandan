import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chooseAI, type Difficulty } from "@/engine/engine.js";
import { chooseRefined, loadRefined } from "@/engine/refined-ai.js";
import { type Endgame, ENDGAMES, endgameOfTheDay, openingState, type EndgameTier } from "./endgames";
import { EndgameSession } from "./endgameSession";
import { createSolver, ENDGAME_LEVEL } from "./endgameSolver";

const LEVELS: Difficulty[] = ["normal", "hard", "expert"];
const faces = (cards: { r: number; s: string }[]) => cards.map((card) => `${card.r}${card.s}`).sort().join();

function tierByAi(endgame: Endgame, answer: string): EndgameTier {
  const position = { ...openingState(endgame), level: ENDGAME_LEVEL, passes: 0, playedCards: [] };
  const missed = LEVELS.filter((level) => faces(chooseAI(position, 0, level)?.cards ?? []) !== answer);
  if (missed.length === 0) return "warmUp";
  return missed.length === LEVELS.length ? "stumpsExpert" : "tricky";
}

describe("every endgame", () => {
  it.each(ENDGAMES)("$id has one winning lead and sits in the right tier", (endgame) => {
    const winning = createSolver().winningChoices(openingState(endgame));
    expect(winning).toHaveLength(1);
    expect(tierByAi(endgame, faces(winning[0]?.cards ?? []))).toBe(endgame.tier);
  });

  it("that stumps Expert stumps Neural too, as the page says", async () => {
    const neural = await loadRefined();
    for (const endgame of ENDGAMES.filter(({ tier }) => tier === "stumpsExpert")) {
      const state = openingState(endgame);
      const [winning] = createSolver().winningChoices(state);
      const lead = chooseRefined(neural, { ...state, level: ENDGAME_LEVEL, passes: 0, playedCards: [], order: [] }, 0);
      expect(faces(lead?.cards ?? [])).not.toBe(faces(winning?.cards ?? []));
    }
  });

  it("comes round once before any repeats", () => {
    const month = ENDGAMES.map((_, day) => endgameOfTheDay(new Date(2026, 0, 1 + day)).id);
    expect(new Set(month).size).toBe(ENDGAMES.length);
  });
});

describe("an endgame in play", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(ENDGAMES)("$id can be won to the end by following the hints", (endgame) => {
    const session = new EndgameSession(endgame, 1);
    for (let turn = 0; turn < 20 && session.getView().status === "playing"; turn++) {
      const cards = session.suggest();
      if (cards.length > 0) session.play(cards);
      else session.pass();
      vi.runAllTimers();
    }
    expect(session.getView().status).toBe("won");
    expect(["you", "partner"]).toContain(session.getView().winner);
  });

  it("spots a losing lead, shows the answer to it and lets you take it back", () => {
    const session = new EndgameSession(ENDGAMES[0], 1);
    const start = session.getView().hands;
    const answer = session.suggest();
    const wrong = start.you.find((card) => answer.length > 1 || card.id !== answer[0]);
    session.play([wrong?.id ?? ""]);
    vi.runAllTimers();
    expect(session.getView().status).toBe("lost");
    expect(session.suggest()).toEqual([]);
    session.takeBack();
    expect(session.getView().status).toBe("playing");
    expect(session.getView().hands).toEqual(start);
  });
});
