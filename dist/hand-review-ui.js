// The Hand Review dialog: a strip of your turns, and the chosen turn laid out
// with what you played beside what Expert would have played.

import { canReview, choiceLabel, reviewHand } from "./hand-review.js";
import { arrange } from "./hand-sort.js";
import { verdictIcons } from "./icons.js";

const VERDICTS = {
  agreed: "Same as Expert",
  even: "About Even",
  better: "Better Than Expert",
  worse: "Cost You Levels",
};
// Long enough to get through the work, short enough to keep the page smooth.
const SLICE_MS = 10;
const nextTask = () => new Promise((resolve) => setTimeout(resolve));

// Runs the review in short slices and stops early once it is not wanted.
async function runInSlices(work, wanted, onProgress) {
  let step = work.next();
  while (!step.done) {
    const pauseAt = performance.now() + SLICE_MS;
    while (!step.done && performance.now() < pauseAt) step = work.next();
    if (step.done) break;
    onProgress(step.value);
    await nextTask();
    if (!wanted()) return null;
  }
  return step.value;
}

const levels = (swing) => Math.abs(swing).toFixed(1);
const FINDINGS = {
  agreed: () => "You made the same choice as Expert.",
  even: () => "These two choices come out about even.",
  better: ({ swing }) =>
    `Your choice was worth about ${levels(swing)} levels more than Expert’s.`,
  worse: ({ swing }) =>
    `Expert’s choice was worth about ${levels(swing)} levels more.`,
};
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
  let finished = null,
    chosen = 0;
  const body = () => document.getElementById("hand-review");

  const cardsHTML = (cards, position, lifted = new Set()) =>
    cards
      .map((c) =>
        cardHTML(c, { level: position.level, raised: lifted.has(c.id) }),
      )
      .join("");
  function choiceHTML(who, move, position) {
    const cards = move
      ? `<div class="review-cards">${cardsHTML(move.cards, position)}</div>`
      : "";
    return `<div class="review-choice"><h4>${who}</h4>${cards}<p>${choiceLabel(move)}</p></div>`;
  }
  function toBeatHTML({ trick }) {
    if (!trick) return "<p>You had the lead.</p>";
    return `<p><span>To Beat</span>: <span translate="no">${escape(playerName(trick.player))}</span> · <span>${choiceLabel(trick.move)}</span></p>`;
  }
  function choicesHTML({ position, yours, expert, verdict }) {
    if (verdict === "agreed")
      return choiceHTML("You and Expert Played", yours, position);
    return (
      choiceHTML("You Played", yours, position) +
      choiceHTML("Expert Would Play", expert, position)
    );
  }
  function turnHTML(review) {
    const turn = review.turns[chosen];
    const { position, yours, verdict } = turn;
    const played = new Set(yours?.cards.map((c) => c.id));
    const basis =
      turn.swing === undefined
        ? ""
        : `<p class="muted">Averaged over ${review.deals} replays, with the cards you could not see dealt at random each time.</p>`;
    return `<section class="review-turn" data-verdict="${verdict}"><h3>${headingOf(review, turn)}</h3><p class="review-finding">${FINDINGS[verdict](turn)}</p>${basis}<div class="review-felt">${toBeatHTML(position)}<div class="review-choices">${choicesHTML(turn)}</div></div><h4>Your Hand at That Moment</h4><div class="review-hand">${cardsHTML(arrange(position.hands[0], position.level), position, played)}</div></section>`;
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
    show(finished.review);
    body().querySelector(`[data-review-turn="${index}"]`).focus();
  }
  function showProgress(done) {
    const bar = body()?.querySelector("progress");
    if (bar) bar.value = done;
  }
  async function start(key) {
    const wanted = () =>
      !!body() && document.getElementById("modal").open && getKey() === key;
    const review = await runInSlices(
      reviewHand(getGame()),
      wanted,
      showProgress,
    );
    if (!review || !wanted()) return;
    finished = { key, review };
    chosen = opensOn(review);
    show(review);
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
    const key = getKey();
    if (finished?.key === key) show(finished.review);
    else start(key);
  }
  return { open, available: () => canReview(getGame()) };
}
