// Hand Review: replays a finished hand from your seat and finds the turns that
// decided it. Nothing extra is recorded while you play. The order of the plays
// and which of them were leads imply every pass, so the whole hand can be
// rebuilt from what was played.
//
// Each of your turns is first compared with what Expert would have done. Where
// the two differ, both choices are played out many times from that exact
// position. The other three hands are dealt at random from the cards you could
// not see, so a choice is judged on what you knew, never on hindsight.

import { Game, chooseAI, deck, label, moves } from "./engine.js";
import { chooseExpert } from "./expert-ai.js";
import { seededRandom } from "./daily-deal.js";

const SEATS = [0, 1, 2, 3];
const CARDS_PER_SEAT = 27;
export const ENDED = ["round-over", "game-over"];

// Every difference gets a first look. Any that shows a gap is then measured
// again on fresh deals, and only that second result counts: a gap noticed
// because it looked large would otherwise be overstated.
export const REVIEW_EFFORT = Object.freeze({ look: 30, confirm: 90 });
const WORTH_CONFIRMING = 0.2;
// A gap counts once it clears both of these.
const MIN_SWING = 0.25;
const MIN_ERRORS = 2;
// At Ace a win ends the match, which is worth more than any promotion.
export const MATCH_VALUE = 4;
const ACE = 14;

const idsOf = (move) => move.cards.map((c) => c.id);
const sameChoice = (a, b) => (a?.key ?? null) === (b?.key ?? null);

// ---------- Rebuilding the hand ----------

const playedBy = (game, seat) =>
  game.playedCards
    .filter((entry) => entry.player === seat)
    .flatMap((entry) => entry.move.cards);

// Everyone's 27 cards as play began, after any tribute. Your own are exact.
// Cards the others still held at the end may be hidden online, so those seats
// are filled from whatever is left over; no decision ever looks at them.
function openingHands(game) {
  const hands = SEATS.map((seat) => playedBy(game, seat));
  hands[0] = [...hands[0], ...game.hands[0]];
  const known = new Set(hands.flat().map((c) => c.id));
  const leftOver = deck().filter((c) => !known.has(c.id));
  return hands.map((hand, seat) =>
    seat
      ? [...hand, ...leftOver.splice(0, CARDS_PER_SEAT - hand.length)]
      : hand,
  );
}
function openingPosition(game) {
  const opening = new Game();
  Object.assign(opening, {
    phase: "playing",
    round: game.round,
    level: game.level,
    levels: [game.level, game.level],
    hands: openingHands(game),
    declarer: game.result?.levelTeam ?? 0,
    tributes: game.tributes ?? [],
    turn: game.playedCards[0].player,
  });
  return opening;
}
export const canReview = (game) =>
  ENDED.includes(game.phase) &&
  !!game.playedCards?.length &&
  game.playedCards.every((entry) => typeof entry.led === "boolean") &&
  playedBy(game, 0).length + game.hands[0].length === CARDS_PER_SEAT;

// A copy that can be played on without touching the original.
function copyOf(game) {
  const copy = Object.assign(new Game(), game);
  copy.hands = game.hands.map((hand) => [...hand]);
  for (const list of ["order", "playedCards", "lastMoves", "finishMoves"])
    copy[list] = [...game[list]];
  copy.failures = [0, 0];
  copy.levels = [game.level, game.level];
  copy.history = [];
  return copy;
}

// Your turns where there was something to decide: at least one legal play, and
// either a trick you could pass on or more than one possible lead.
export function yourDecisions(game) {
  const table = openingPosition(game);
  const decisions = [];
  const consider = (choice) => {
    const options = moves(table.hands[0], table.level, table.trick?.move);
    if (options.length > (table.trick ? 0 : 1))
      decisions.push({ position: copyOf(table), yours: choice });
  };
  for (const { player, move, led } of game.playedCards) {
    while (table.turn !== player || (led && table.trick)) {
      if (table.turn === 0) consider(null);
      table.pass(table.turn);
    }
    if (player === 0) consider(move);
    table.play(player, idsOf(move), move.key);
  }
  return decisions;
}

// ---------- Playing a choice out ----------

// Tribute changes hands face up, so everyone knows who holds those cards
// until they are played.
function knownHolders(position, seen) {
  const holders = new Map();
  for (const { to, card } of position.tributes)
    if (card && !seen.has(card.id)) holders.set(card.id, { to, card });
  return [...holders.values()].filter(({ to }) => to !== 0);
}
function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
// The position with the three hands you could not see dealt afresh.
export function dealUnseen(position, random) {
  const table = copyOf(position);
  const seen = new Set(
    [
      ...position.hands[0],
      ...position.playedCards.flatMap((entry) => entry.move.cards),
    ].map((c) => c.id),
  );
  const holders = knownHolders(position, seen);
  for (const { card } of holders) seen.add(card.id);
  const unseen = shuffle(
    deck().filter((c) => !seen.has(c.id)),
    random,
  );
  for (const seat of [1, 2, 3]) {
    const known = holders.filter(({ to }) => to === seat).map((h) => h.card);
    const open = position.hands[seat].length - known.length;
    table.hands[seat] = [...known, ...unseen.splice(0, open)];
  }
  return table;
}
const choose = (table, seat, move) =>
  move ? table.play(seat, idsOf(move), move.key) : table.pass(seat);

// Levels the winners gain. The level team's 1–4 finish at Ace gains nothing.
function valueOf({ gameWon, winner, delta, levelTeam }, level) {
  if (gameWon) return MATCH_VALUE;
  return level === ACE && winner === levelTeam ? 0 : delta;
}
// Plays to the end and gives the levels your team gains, or loses. Pauses
// after every move so the page can stay responsive.
function* playOut(position, move) {
  const table = copyOf(position);
  choose(table, 0, move);
  while (table.phase === "playing") {
    choose(table, table.turn, chooseAI(table, table.turn, "hard"));
    yield;
  }
  const value = valueOf(table.result, table.level);
  return table.result.winner === 0 ? value : -value;
}
// Both choices meet the same deals, so luck in the cards cancels out.
function* compare(decision, deals, random) {
  const gaps = [];
  for (let i = 0; i < deals; i++) {
    const table = dealUnseen(decision.position, random);
    const yours = yield* playOut(table, decision.yours);
    gaps.push(yours - (yield* playOut(table, decision.expert)));
  }
  return gaps;
}
export function summarize(gaps) {
  const swing = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  const variance =
    gaps.reduce((sum, gap) => sum + (gap - swing) ** 2, 0) /
    Math.max(1, gaps.length - 1);
  return { swing, error: Math.sqrt(variance / gaps.length) };
}
function verdictOf({ swing, error }) {
  if (Math.abs(swing) < Math.max(MIN_SWING, MIN_ERRORS * error)) return "close";
  return swing > 0 ? "better" : "worse";
}

// ---------- The review ----------

// The same hand always gets the same review.
const seedOf = (game) =>
  game.playedCards.flatMap((entry) => idsOf(entry.move)).join();

function* judge(turn, effort, random, onDeal) {
  function* measure(deals) {
    const work = compare(turn, deals, random);
    let step = work.next();
    for (; !step.done; step = work.next()) yield onDeal();
    return { ...summarize(step.value), deals };
  }
  const look = yield* measure(effort.look);
  if (Math.abs(look.swing) < WORTH_CONFIRMING)
    return { ...look, verdict: "close" };
  const confirmed = yield* measure(effort.confirm);
  return { ...confirmed, verdict: verdictOf(confirmed) };
}
// What the dialog shows of a turn. Plain data, so a worker can send it.
const turnView = ({
  position,
  yours,
  expert,
  verdict,
  swing,
  error,
  deals,
}) => ({
  hand: position.hands[0],
  level: position.level,
  trick: position.trick,
  yours,
  expert,
  verdict,
  swing,
  error,
  deals,
});
// The parts of a game a review needs, ready to be sent to a worker.
export const reviewInput = ({
  round,
  level,
  phase,
  hands,
  playedCards,
  result,
  tributes,
}) => ({ round, level, phase, hands, playedCards, result, tributes });

// Yields a number from 0 to 1 as it works and returns the finished review.
export function* reviewHand(
  game,
  { random = seededRandom(seedOf(game)), effort = REVIEW_EFFORT } = {},
) {
  const turns = [];
  for (const decision of yourDecisions(game)) {
    const expert = chooseExpert(decision.position, 0);
    const agreed = sameChoice(decision.yours, expert);
    turns.push({ ...decision, expert, verdict: agreed ? "agreed" : null });
    yield 0;
  }
  const different = turns.filter((turn) => !turn.verdict);
  for (const [i, turn] of different.entries()) {
    const progress = () => i / different.length;
    Object.assign(turn, yield* judge(turn, effort, random, progress));
  }
  return finishedReview(turns.map(turnView));
}
function finishedReview(turns) {
  const ranked = turns
    .filter((turn) => ["better", "worse"].includes(turn.verdict))
    .sort((a, b) => a.swing - b.swing);
  return {
    turns,
    agreed: turns.filter((turn) => turn.verdict === "agreed").length,
    costliest: ranked.find((turn) => turn.verdict === "worse") ?? null,
    best: ranked.findLast((turn) => turn.verdict === "better") ?? null,
  };
}
export const choiceLabel = (move) => (move ? label(move) : "Pass");
