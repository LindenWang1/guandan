export type ShapeId =
  | "single"
  | "pair"
  | "triple"
  | "full-house"
  | "straight"
  | "tube"
  | "plate"
  | "bomb"
  | "straight-flush"
  | "jokers";

/** Every combination you can play, with example cards. Names and descriptions live in the copy. */
export const SHAPES: { id: ShapeId; cards: string }[] = [
  { id: "single", cards: "Ks" },
  { id: "pair", cards: "9h 9c" },
  { id: "triple", cards: "6s 6d 6c" },
  { id: "full-house", cards: "Js Jh Jd 4c 4s" },
  { id: "straight", cards: "8d 9s Th Jc Qd" },
  { id: "tube", cards: "5s 5d 6h 6c 7s 7d" },
  { id: "plate", cards: "Ts Td Tc Js Jh Jc" },
  { id: "bomb", cards: "8s 8h 8c 8d 8s" },
  { id: "straight-flush", cards: "9c Tc Jc Qc Kc" },
  { id: "jokers", cards: "SJ SJ BJ BJ" },
];

/** Cards in each bomb, weakest first. Names come from the copy in the same order. */
export const BOMB_SIZES = [4, 5, 5, 6, 7, 8, 9, 10, 4];
