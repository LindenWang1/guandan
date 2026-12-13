// How the AI players in practice react to the table: a partner cheers a bomb
// or a player going out, the player who was bombed looks surprised, and a
// partner bombed by their own teammate looks puzzled. Pure,
// so the odds can be tested with a fixed random source.

const partnerOf = (seat) => (seat + 2) % 4;
const opponents = (a, b) => a % 2 !== b % 2;

function finishReaction(player, order) {
  if (order.at(-1) !== player) return null;
  return { seat: partnerOf(player), emote: "happy", chance: 0.8 };
}
// A bomb over an opponent surprises them; one over your own partner puzzles
// the partner; one that opens a trick gets a cheer from the partner.
function bombReaction(player, move, beaten) {
  if (!move.bomb) return null;
  if (!beaten)
    return { seat: partnerOf(player), emote: "applause", chance: 0.5 };
  return opponents(beaten.player, player)
    ? { seat: beaten.player, emote: "surprised", chance: 0.6 }
    : { seat: beaten.player, emote: "confused", chance: 0.5 };
}

// play: { player, move }; beaten: the trick it beat, or null on a lead.
export function reactionTo({
  play,
  beaten,
  order,
  aiSeat,
  random = Math.random,
}) {
  const reaction =
    finishReaction(play.player, order) ||
    bombReaction(play.player, play.move, beaten);
  if (!reaction || !aiSeat(reaction.seat)) return null;
  return random() < reaction.chance ? reaction : null;
}

// A partner sometimes wishes the table luck as a new hand is dealt.
export function dealReaction({ aiSeat, random = Math.random }) {
  return aiSeat(2) && random() < 0.35 ? { seat: 2, emote: "luck" } : null;
}

export const REACTION_DELAY = 450;
