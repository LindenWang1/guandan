// Says what just happened at the table, for people who hear the game.
import { label } from "./engine.js";
import { cardsLeft, lowCardStage } from "./table-status.js";

const SEATS = [0, 1, 2, 3];
const snapshotOf = (game) => ({
  hand: `${game.practiceId ?? ""}:${game.round}`,
  plays: game.playedCards?.length ?? 0,
  moves: [...(game.lastMoves ?? [])],
  low: SEATS.map((seat) => lowCardStage(game, seat)),
});
const leftText = (n) => `${n} card${n === 1 ? "" : "s"} left`;
// You can count your own hand; everyone else is announced once at each stage.
const runningLow = (before, after, game, nameOf) =>
  SEATS.filter(
    (seat) => after.low[seat] > before.low[seat] && nameOf(seat) !== "You",
  ).map((seat) => `${nameOf(seat)} has ${leftText(cardsLeft(game, seat))}.`);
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
  return [...plays, ...passes, ...runningLow(before, after, game, nameOf)];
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
