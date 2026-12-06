import { promotionFor, readScorebook } from "./scorebook.js";

const TEAM_NAMES = {
  seated: ["Your Team", "Opponents"],
  watching: ["Team A", "Team B"],
};
const CONFETTI_COLOURS = ["#f5d99b", "#7ad8bf", "#efac9e", "#fff3cc"];
const MEDALLION =
  '<div class="victory-medallion" aria-hidden="true"><svg viewBox="0 0 80 100"><path d="M40 20C23 20 12 52 12 67c0 32 56 32 56 0C68 52 57 20 40 20Z"/><path d="m24 24-4-18 14 10 6-13 7 13L61 6l-5 18Z"/><path d="m28 56 8 7 17-20"/></svg></div>';
const signed = (n) => (n > 0 ? `+${n}` : String(n));
// One celebration per match, per room or practice game.
const matchKey = (game, room, book) =>
  `${room?.code || game.practiceId || "practice"}:${book.matchNumber}`;
const scoringKey = () =>
  [2, 3, 4]
    .map((place) => `<span>1–${place} <b>+${promotionFor(place)}</b></span>`)
    .join("");

function confetti() {
  const layer = document.createElement("div");
  layer.className = "confetti-layer";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 42; i++) {
    const bit = document.createElement("i");
    const spin = (i % 2 ? 1 : -1) * (180 + i * 17);
    bit.style.cssText = `--x:${(i * 37) % 100}%;--drift:${((i * 43) % 160) - 80}px;--delay:${(i % 8) * 0.07}s;--spin:${spin}deg;--confetti:${CONFETTI_COLOURS[i % 4]}`;
    layer.append(bit);
  }
  document.querySelector(".scoreboard-wrap").append(layer);
  setTimeout(() => layer.remove(), 4200);
}
const mayCelebrate = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches && !document.hidden;

export function createScoreboard({
  getGame,
  getRoom,
  playerName,
  escape,
  showModal,
  closeModal,
  canDeal,
  playAgain,
}) {
  const seen = new Set();
  let queued = false;
  const teamName = (i) =>
    TEAM_NAMES[getRoom()?.spectator ? "watching" : "seated"][i];
  function teamCardHTML(i, book, winner) {
    const won = winner === i;
    const seal = won
      ? '<span class="winner-seal">★ <span>Match Winners</span></span>'
      : "";
    return `<section class="tally-team tally-team-${i} ${won ? "tally-winner" : ""}"><div class="tally-heading"><h3>${teamName(i)}</h3>${seal}</div><p class="tally-names" translate="no">${escape(playerName(i))} &amp; ${escape(playerName(i + 2))}</p><div class="tally-points"><strong translate="no">${book.points[i]}</strong><span>Points Earned</span></div><dl><div><dt>Net Points</dt><dd translate="no">${signed(book.points[i] - book.points[1 - i])}</dd></div><div><dt>Hands Won</dt><dd translate="no">${book.handWins[i]}</dd></div><div><dt>Matches Won</dt><dd translate="no">${book.matchWins[i]}</dd></div></dl></section>`;
  }
  const playerRowHTML = (p, book) =>
    `<tr><th scope="row"><i class="tally-dot team-${p % 2}" aria-hidden="true"></i><span translate="no">${escape(playerName(p))}</span></th><td translate="no">${book.handWins[p % 2]}</td><td translate="no">${book.firsts[p]}</td><td translate="no">${book.matchWins[p % 2]}</td></tr>`;
  function scoreboardHTML(book, finished, winner) {
    const teamCards = [0, 1].map((i) => teamCardHTML(i, book, winner)).join("");
    const rows = [0, 2, 1, 3].map((p) => playerRowHTML(p, book)).join("");
    const again =
      finished && canDeal()
        ? '<button id="scoreboard-again" class="gold-btn">Play Again ↗</button>'
        : "";
    return `<div class="scoreboard-wrap ${finished ? "match-complete" : ""}">${finished ? MEDALLION : ""}<div class="tally-teams">${teamCards}</div><div class="tally-table-scroll" tabindex="0" role="region" aria-label="Player scoreboard"><table class="tally-table"><caption>Player Results</caption><thead><tr><th scope="col">Player</th><th scope="col">Hands Won</th><th scope="col">First Finishes</th><th scope="col">Matches Won</th></tr></thead><tbody>${rows}</tbody></table></div><p class="scoreboard-note">Both partners receive a hand win. First finishes count who emptied their hand first.</p><div class="scoring-key">${scoringKey()}</div><p class="scoreboard-note">Net points subtract the other team's earned points. Level promotion is unchanged.</p><p class="scoreboard-note">Table totals carry into Play Again. New Game or a new room starts a fresh record.</p><div class="form-actions"><button id="scoreboard-back">Back to Table</button>${again}</div></div>`;
  }
  function open(celebrate = false) {
    const game = getGame(),
      book = readScorebook(game.scorebook),
      finished = game.phase === "game-over";
    if (finished) seen.add(matchKey(game, getRoom(), book));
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
    if (celebrate && mayCelebrate()) confetti();
  }
  // The final scoreboard opens by itself once, when a match ends.
  const waitingToCelebrate = (g, room) =>
    g.phase === "game-over" &&
    (!room || room.stage === "playing") &&
    !document.getElementById("modal").open &&
    !queued;
  function observe() {
    const g = getGame(),
      room = getRoom();
    document.getElementById("scoreboard-btn").disabled =
      room?.stage === "lobby";
    if (!waitingToCelebrate(g, room)) return;
    const key = matchKey(g, room, readScorebook(g.scorebook));
    if (seen.has(key)) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (getGame() !== g || document.getElementById("modal").open) return;
      seen.add(key);
      open(true);
    });
  }
  document.getElementById("scoreboard-btn").onclick = () => open();
  document.getElementById("modal").addEventListener("close", observe);
  return { observe };
}
