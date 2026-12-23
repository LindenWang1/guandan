import { promotionFor, readScorebook } from "./scorebook.js";

const TEAM_NAMES = {
  seated: ["Your Team", "Opponents"],
  watching: ["Team A", "Team B"],
};
const signed = (n) => (n > 0 ? `+${n}` : String(n));
const scoringKey = () =>
  [2, 3, 4]
    .map((place) => `<span>1–${place} <b>+${promotionFor(place)}</b></span>`)
    .join("");

export function createScoreboard({
  getGame,
  getRoom,
  nameHTML,
  showModal,
  closeModal,
  canDeal,
  playAgain,
}) {
  const teamName = (i) =>
    TEAM_NAMES[getRoom()?.spectator ? "watching" : "seated"][i];
  function teamCardHTML(i, book, winner) {
    const won = winner === i;
    const seal = won
      ? '<span class="winner-seal">★ <span>Match Winners</span></span>'
      : "";
    return `<section class="tally-team tally-team-${i} ${won ? "tally-winner" : ""}"><div class="tally-heading"><h3>${teamName(i)}</h3>${seal}</div><p class="tally-names">${nameHTML(i)} &amp; ${nameHTML(i + 2)}</p><div class="tally-points"><strong translate="no">${book.points[i]}</strong><span>Points Earned</span></div><dl><div><dt>Net Points</dt><dd translate="no">${signed(book.points[i] - book.points[1 - i])}</dd></div><div><dt>Hands Won</dt><dd translate="no">${book.handWins[i]}</dd></div><div><dt>Matches Won</dt><dd translate="no">${book.matchWins[i]}</dd></div></dl></section>`;
  }
  const playerRowHTML = (p, book) =>
    `<tr><th scope="row"><i class="tally-dot team-${p % 2}" aria-hidden="true"></i>${nameHTML(p)}</th><td translate="no">${book.handWins[p % 2]}</td><td translate="no">${book.firsts[p]}</td><td translate="no">${book.matchWins[p % 2]}</td></tr>`;
  function scoreboardHTML(book, finished, winner) {
    const teamCards = [0, 1].map((i) => teamCardHTML(i, book, winner)).join("");
    const rows = [0, 2, 1, 3].map((p) => playerRowHTML(p, book)).join("");
    const again =
      finished && canDeal()
        ? '<button id="scoreboard-again" class="gold-btn">Play Again</button>'
        : "";
    return `<div class="scoreboard-wrap ${finished ? "match-complete" : ""}"><div class="tally-teams">${teamCards}</div><div class="tally-table-scroll" tabindex="0" role="region" aria-label="Player scoreboard"><table class="tally-table"><caption>Player Results</caption><thead><tr><th scope="col">Player</th><th scope="col">Hands Won</th><th scope="col">First Finishes</th><th scope="col">Matches Won</th></tr></thead><tbody>${rows}</tbody></table></div><p class="scoreboard-note">Both partners receive a hand win. First finishes count who emptied their hand first.</p><div class="scoring-key">${scoringKey()}</div><p class="scoreboard-note">Net points subtract the other team's earned points. Level promotion is unchanged.</p><p class="scoreboard-note">Table totals carry into Play Again. New Game or a new room starts a fresh record.</p><div class="form-actions"><button id="scoreboard-back">Back to Table</button>${again}</div></div>`;
  }
  function open() {
    const game = getGame(),
      book = readScorebook(game.scorebook),
      finished = game.phase === "game-over";
    showModal(
      finished ? "Final Scoreboard" : "Scoreboard",
      scoreboardHTML(book, finished, finished ? game.result.winner : null),
    );
    document.getElementById("scoreboard-back").onclick = closeModal;
    const again = document.getElementById("scoreboard-again");
    if (again)
      again.onclick = () => {
        closeModal();
        playAgain();
      };
  }
  function observe() {
    document.getElementById("scoreboard-btn").disabled =
      getRoom()?.stage === "lobby";
  }
  document.getElementById("scoreboard-btn").onclick = () => open();
  return { open, observe };
}
