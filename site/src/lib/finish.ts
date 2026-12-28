export type SeatId = "you" | "right" | "partner" | "left";
export type Team = "yours" | "theirs";

/** Turn order runs counterclockwise: you, then the player on your right, your partner, the player on your left. */
export const SEATS: SeatId[] = ["you", "right", "partner", "left"];

const TEAMS: Record<SeatId, Team> = { you: "yours", partner: "yours", right: "theirs", left: "theirs" };

export const teamOf = (seat: SeatId) => TEAMS[seat];

export type Outcome = {
  winners: Team;
  levels: 1 | 2 | 3;
  /** A first-and-second finish makes both losers pay tribute. */
  bothPay: boolean;
  first: SeatId;
  last: SeatId;
};

/** A hand ends once both players on one team are out. */
export function isHandOver(order: SeatId[]) {
  if (order.length >= 3) return true;
  return order.length === 2 && teamOf(order[0]) === teamOf(order[1]);
}

const LEVELS_BY_PARTNER_PLACE: Record<number, Outcome["levels"]> = { 1: 3, 2: 2, 3: 1 };

export function outcomeOf(order: SeatId[]): Outcome {
  const full = [...order, ...SEATS.filter((seat) => !order.includes(seat))];
  const first = full[0];
  const partnerPlace = full.findIndex((seat, index) => index > 0 && teamOf(seat) === teamOf(first));
  return {
    winners: teamOf(first),
    levels: LEVELS_BY_PARTNER_PLACE[partnerPlace],
    bothPay: partnerPlace === 1,
    first,
    last: full[3],
  };
}
