import { rankName, strength, wild } from "./engine.js";

// The card counter: how many of each rank you have not seen yet this hand,
// counting your own cards, any card you handed over in tribute and every card
// played. Two decks hold eight of each
// rank from 2 to Ace (two of them the wild hearts at the level rank) and two
// of each joker.
const COPIES_PER_RANK = 8;
const COPIES_PER_JOKER = 2;
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

const copiesOf = (rank) => (rank >= 15 ? COPIES_PER_JOKER : COPIES_PER_RANK);

// Every card you have seen, once each: a card you gave away in tribute may
// since have been played.
function seenCards(game, viewer) {
  const givenAway = (game.tributes || [])
    .filter((t) => t.from === viewer && t.card)
    .map((t) => t.card);
  const cards = [
    ...(game.hands?.[viewer] || []),
    ...givenAway,
    ...(game.playedCards || []).flatMap((event) => event.move.cards),
  ];
  return [...new Map(cards.map((c) => [c.id, c])).values()];
}

export function unseenCards(game, viewer = 0) {
  const seen = seenCards(game, viewer);
  const level = game.level;
  const unseen = RANKS.map((rank) => ({
    rank,
    total: copiesOf(rank),
    left: copiesOf(rank) - seen.filter((c) => c.r === rank).length,
  }));
  const wildsLeft = 2 - seen.filter((c) => wild(c, level)).length;
  return {
    ranks: unseen.sort(
      (a, b) => strength(a.rank, level) - strength(b.rank, level),
    ),
    wildsLeft,
  };
}

const shortRank = (rank) => ({ 15: "SJ", 16: "BJ" })[rank] || rankName(rank);

function counterCell({ rank, left }, level) {
  const name = rankName(rank);
  return `<li class="counter-cell" ${left === 0 ? 'data-gone="true"' : ""} ${rank === level ? 'data-level="true"' : ""}><span class="counter-rank" aria-hidden="true">${shortRank(rank)}</span><span class="counter-left" aria-hidden="true">${left}</span><span class="visually-hidden">${name}: ${left} left</span></li>`;
}

export function cardCounterHTML(game, viewer = 0) {
  if (game.phase !== "playing") return "";
  const { ranks, wildsLeft } = unseenCards(game, viewer);
  return `<section class="card-counter" aria-labelledby="card-counter-title"><h3 id="card-counter-title">Still Out</h3><p class="muted">Cards you haven't seen yet: not in your hand and not played. The level rank sits just below the jokers.</p><ol class="counter-grid">${ranks.map((r) => counterCell(r, game.level)).join("")}</ol><p class="muted counter-wilds">Wild hearts still out: <b>${wildsLeft}</b></p></section>`;
}
