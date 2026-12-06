// Passes belong to the current winning play, not stale lastMoves from earlier plays.

const ENDED_PHASES = ["round-over", "game-over"];

// Where the player finished: the result's full order once the hand is over.
function finishPlace(game, player) {
  const ended = ENDED_PHASES.includes(game.phase) && game.result;
  return (ended ? game.result.order : game.order).indexOf(player);
}
// The players after the trick's owner, one per pass so far.
function passedOnTrick(game, player) {
  if (game.phase !== "playing" || !game.trick) return false;
  return Array.from(
    { length: game.passes },
    (_, i) => (game.trick.player + i + 1) % 4,
  ).includes(player);
}
function statusLabel({ owner, finished, passed, active }) {
  if (owner) return "Cards on Table";
  if (finished) return "Finished";
  if (passed) return "Passed";
  return active ? "To Play" : "";
}

export function tableStatus(game, player) {
  const playing = game.phase === "playing";
  const status = {
    owner: playing && game.trick?.player === player,
    active: playing && game.turn === player,
    passed: passedOnTrick(game, player),
    place: finishPlace(game, player),
    // Only players who actually emptied their hand are "Finished"; the last
    // place at the end of a hand still holds cards.
    finished: (game.order || []).includes(player),
  };
  return { ...status, label: statusLabel(status) };
}
