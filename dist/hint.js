// What Hint suggests and why. The advice comes from Expert, the same player
// Hand Review compares you with, so the two never contradict each other.
import { beats, chooseAI, moves, strength } from "./engine.js";

const LONG_PLAY = 5;
const LOW_CARD = 10;
const partnerLeads = (game) => game.trick?.player === 2;

const isFinish = (move, { game }) => move.cards.length === game.hands[0].length;
const onlyBombsWin = (move, { game, options }) =>
  !!game.trick && move.bomb && options.every((option) => option.bomb);
const isSmallestWinner = (move, { game, options }) =>
  !!game.trick &&
  !move.bomb &&
  !options.some((other) => !other.bomb && beats(move, other));
const isLongLead = (move, { game }) =>
  !game.trick && move.cards.length >= LONG_PLAY;
const isLowLead = (move, { game }) =>
  !game.trick &&
  move.cards.every((card) => strength(card.r, game.level) <= LOW_CARD);

const REASONS = [
  [isFinish, "It empties your hand."],
  [onlyBombsWin, "Only a bomb can beat this."],
  [isSmallestWinner, "It is your smallest play that wins."],
  [isLongLead, "It clears a lot of cards at once."],
  [isLowLead, "It clears low cards while you have the lead."],
];
function reasonFor(move, context) {
  if (move) return REASONS.find(([fits]) => fits(move, context))?.[1] ?? "";
  return partnerLeads(context.game)
    ? "Your partner is winning this trick."
    : "Save your cards for a better moment.";
}

// Expert's choice first, then every other legal play. A null move is a pass.
export function hintOptions(game) {
  const options = moves(game.hands[0], game.level, game.trick?.move);
  if (!options.length) return [];
  const advised = chooseAI(game, 0, "expert");
  const others = options.filter((move) => move.key !== advised?.key);
  const reason = reasonFor(advised, { game, options });
  return [{ move: advised, reason }, ...others.map((move) => ({ move }))];
}
