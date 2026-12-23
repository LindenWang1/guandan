// Says what just happened at the table, for people who hear the game.
import { label } from "./engine.js";

const snapshotOf = (game) => ({
  hand: `${game.practiceId ?? ""}:${game.round}`,
  plays: game.playedCards?.length ?? 0,
  moves: [...(game.lastMoves ?? [])],
});
// Sentences about every play and pass since the last look.
export function newsSince(before, game, nameOf) {
  const after = snapshotOf(game);
  if (before?.hand !== after.hand) return [];
  const plays = (game.playedCards ?? [])
    .slice(before.plays)
    .map(({ player, move }) => `${nameOf(player)} played ${label(move)}.`);
  const passes = after.moves.flatMap((move, seat) =>
    move === "Pass" && before.moves[seat] !== "Pass"
      ? [`${nameOf(seat)} passed.`]
      : [],
  );
  return [...plays, ...passes];
}
export function createTableNews({ region, nameOf, escape }) {
  let before = null,
    lastPrompt = "";
  return {
    // `prompt` is what you should do now, or empty while others are playing.
    observe(game, prompt) {
      const news = newsSince(before, game, nameOf);
      const reminder = news.length || prompt !== lastPrompt ? prompt : "";
      const lines = [...news, reminder].filter(Boolean);
      lastPrompt = prompt;
      before = snapshotOf(game);
      const html = lines
        .map((line) => `<span>${escape(line)}</span>`)
        .join(" ");
      if (lines.length) region.innerHTML = html;
    },
  };
}
