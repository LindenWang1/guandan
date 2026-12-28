import { type Card, hand } from "./cards";

export type Puzzle = {
  opponent: string;
  table: Card[];
  hand: Card[];
  solution: string[];
};

function puzzle(index: number, spec: Omit<Puzzle, "table" | "hand" | "solution"> & { table: string; hand: string; solution: number[] }): Puzzle {
  const cards = hand(spec.hand, `p${index}`);
  return {
    ...spec,
    table: hand(spec.table, `t${index}`),
    hand: cards,
    solution: spec.solution.map((position) => cards[position].id),
  };
}

/** Every puzzle is played at level 2, so the two of hearts is wild. */
export const PUZZLE_LEVEL = 2;

export const PUZZLES: Puzzle[] = [
  puzzle(0, {
    opponent: "River",
    table: "8s 8d",
    hand: "3c 5d 9s Jc Jd Qh As 2h",
    solution: [3, 4],
  }),
  puzzle(1, {
    opponent: "Lotus",
    table: "5s 6d 7h 8c 9s",
    hand: "4d 6c 7s 9d Ts Kc Kh 2h",
    solution: [1, 2, 7, 3, 4],
  }),
  puzzle(2, {
    opponent: "River",
    table: "Qs Qd Qc 6h 6s",
    hand: "3s 4c 5s 5h 5c 5d 9h Jd",
    solution: [2, 3, 4, 5],
  }),
  puzzle(3, {
    opponent: "Lotus",
    table: "Ks Kd Kc Kh",
    hand: "3d 3h 3c 3s 7d 8c 2h Ad",
    solution: [0, 1, 2, 3, 6],
  }),
];
