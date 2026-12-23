// The Hand Review dialog: a strip of your turns, and the chosen turn laid out
// with what you played beside what Expert would have played.

import { MATCH_VALUE, canReview, choiceLabel } from "./hand-review.js";
import { startReview } from "./review-runner.js";
import { arrange } from "./hand-sort.js";
import { verdictIcons } from "./icons.js";

const VERDICTS = {
  agreed: "Same as Expert",
  close: "Too Close to Call",
  better: "Better Than Expert",
  worse: "Cost You Levels",
};
const ACE = 14;

const levels = (swing) => Math.abs(swing).toFixed(1);
const margin = ({ error }) => (2 * error).toFixed(1);
const FINDINGS = {
  agreed: () => "You made the same choice as Expert.",
  close: () => "The replays did not separate these two choices.",
  better: (turn) =>
    `Your choice was worth about ${levels(turn.swing)} levels more than Expert’s, give or take ${margin(turn)}.`,
  worse: (turn) =>
    `Expert’s choice was worth about ${levels(turn.swing)} levels more, give or take ${margin(turn)}.`,
};
function basisHTML({ deals, level }) {
  if (!deals) return "";
  const ace =
    level === ACE
      ? ` <span>At Ace, winning the match counts as ${MATCH_VALUE} levels and a failed attempt as none.</span>`
      : "";
  return `<p class="muted"><span>Averaged over ${deals} replays. Hard AI plays every seat from here, and the cards you could not place are dealt at random each time.</span>${ace}</p>`;
}
function summaryHTML({ turns, agreed, costliest }) {
  const verdict = costliest
    ? ""
    : "<p>No single turn clearly cost you levels.</p>";
  return `<p class="review-summary">You matched Expert on ${agreed} of ${turns.length} turns.</p>${verdict}`;
}
const legendHTML = () =>
  `<ul class="review-legend">${Object.entries(VERDICTS)
    .map(
      ([verdict, name]) =>
        `<li data-verdict="${verdict}">${verdictIcons[verdict]}<span>${name}</span></li>`,
    )
    .join("")}</ul>`;
function stripHTML(turns, chosen) {
  const buttons = turns.map(
    (turn, i) =>
      `<button type="button" data-review-turn="${i}" data-verdict="${turn.verdict}" aria-pressed="${i === chosen}" aria-label="Turn ${i + 1}: ${VERDICTS[turn.verdict]}"><span aria-hidden="true">${i + 1}</span>${verdictIcons[turn.verdict]}</button>`,
  );
  return `<div class="review-strip" role="group" aria-label="Your turns">${buttons.join("")}</div>`;
}
function headingOf(review, turn) {
  if (turn === review.costliest) return "Your Costliest Turn";
  return turn === review.best ? "Your Best Turn" : VERDICTS[turn.verdict];
}
const opensOn = ({ turns, costliest, best }) =>
  Math.max(0, turns.indexOf(costliest ?? best));

export function createHandReview({
  getGame,
  getKey,
  cardHTML,
  playerName,
  escape,
  showModal,
}) {
  // The latest review: { key, progress, review, stop }.
  let latest = null,
    chosen = 0;
  const body = () => document.getElementById("hand-review");

  const cardsHTML = (cards, level, lifted = new Set()) =>
    cards.map((c) => cardHTML(c, { level, raised: lifted.has(c.id) })).join("");
  function choiceHTML(who, move, level) {
    const cards = move
      ? `<div class="review-cards">${cardsHTML(move.cards, level)}</div>`
      : "";
    return `<div class="review-choice"><h4>${who}</h4>${cards}<p>${choiceLabel(move)}</p></div>`;
  }
  function toBeatHTML({ trick }) {
    if (!trick) return "<p>You had the lead.</p>";
    return `<p><span>To Beat</span>: <span translate="no">${escape(playerName(trick.player))}</span> · <span>${choiceLabel(trick.move)}</span></p>`;
  }
  function choicesHTML({ level, yours, expert, verdict }) {
    if (verdict === "agreed")
      return choiceHTML("You and Expert Played", yours, level);
    return (
      choiceHTML("You Played", yours, level) +
      choiceHTML("Expert Would Play", expert, level)
    );
  }
  function turnHTML(review) {
    const turn = review.turns[chosen];
    const { hand, level, yours, verdict } = turn;
    const played = new Set(yours?.cards.map((c) => c.id));
    return `<section class="review-turn" data-verdict="${verdict}"><h3>${headingOf(review, turn)}</h3><p class="review-finding">${FINDINGS[verdict](turn)}</p>${basisHTML(turn)}<div class="review-felt">${toBeatHTML(turn)}<div class="review-choices">${choicesHTML(turn)}</div></div><h4>Your Hand at That Moment</h4><div class="review-hand">${cardsHTML(arrange(hand, level), level, played)}</div></section>`;
  }
  function show(review) {
    body().innerHTML =
      summaryHTML(review) +
      stripHTML(review.turns, chosen) +
      legendHTML() +
      turnHTML(review);
  }
  function choose(index) {
    chosen = index;
    show(latest.review);
    body().querySelector(`[data-review-turn="${index}"]`).focus();
  }
  function showProgress() {
    const bar = body()?.querySelector("progress");
    if (bar) bar.value = latest.progress;
  }
  // Begins as soon as a hand ends, so the review is usually ready when asked for.
  function observe() {
    const key = getKey();
    if (latest?.key === key) return;
    latest?.stop();
    latest = null;
    if (!canReview(getGame())) return;
    const review = { key, progress: 0, review: null };
    const { done, stop } = startReview(getGame(), (progress) => {
      review.progress = progress;
      if (latest === review) showProgress();
    });
    review.stop = stop;
    latest = review;
    done.then((result) => {
      if (!result || latest !== review) return;
      review.review = result;
      chosen = opensOn(result);
      if (body()) show(result);
    });
  }
  function open() {
    showModal(
      "Hand Review",
      '<div id="hand-review"><label class="review-progress"><span>Replaying your turns against Expert…</span><progress max="1" value="0"></progress></label></div>',
    );
    body().addEventListener("click", (event) => {
      const button = event.target.closest("[data-review-turn]");
      if (button) choose(Number(button.dataset.reviewTurn));
    });
    observe();
    if (latest.review) show(latest.review);
    else showProgress();
  }
  return { open, observe, available: () => canReview(getGame()) };
}
