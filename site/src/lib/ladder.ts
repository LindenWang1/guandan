export type AiLevel = "expert" | "neural" | "hard" | "medium" | "beginner";

/** Strongest first, as measured in the arena. */
export const AI_LEVELS: AiLevel[] = ["neural", "expert", "hard", "medium", "beginner"];

export type Matchup = { stronger: AiLevel; weaker: AiLevel; winRate: number; levelsPerHand: number };

/** From ai/arena.mjs in version 4.3 of the game: 1,000 hands per pairing at level 2, each deal replayed with the teams swapped. */
export const MATCHUPS: Matchup[] = [
  { stronger: "neural", weaker: "expert", winRate: 75.7, levelsPerHand: 1.5 },
  { stronger: "neural", weaker: "hard", winRate: 85.5, levelsPerHand: 2.1 },
  { stronger: "neural", weaker: "medium", winRate: 98.6, levelsPerHand: 2.83 },
  { stronger: "neural", weaker: "beginner", winRate: 99.6, levelsPerHand: 2.94 },
  { stronger: "expert", weaker: "hard", winRate: 70.9, levelsPerHand: 1.12 },
  { stronger: "expert", weaker: "medium", winRate: 88.1, levelsPerHand: 2.19 },
  { stronger: "expert", weaker: "beginner", winRate: 96.3, levelsPerHand: 2.68 },
  { stronger: "hard", weaker: "medium", winRate: 73.8, levelsPerHand: 1.33 },
  { stronger: "hard", weaker: "beginner", winRate: 85.2, levelsPerHand: 2.02 },
  { stronger: "medium", weaker: "beginner", winRate: 70.4, levelsPerHand: 1.23 },
];

export const PLAY_URL = "https://guandan-game.lindenwang.workers.dev/";
export const REPO_URL = "https://github.com/LindenWang1/guandan";
export const DEPLOY_URL = `${REPO_URL}/blob/main/docs/DEPLOY.md`;
export const MODEL_REPO_URL = "https://github.com/LindenWang1/guandan-model";
