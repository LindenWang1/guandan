// Motion at the table: the deal travelling from the middle of the table to
// every seat, a play arriving from the seat that made it, and the hand gliding
// to its new order when it is re-sorted. Animations use the individual
// translate, rotate and scale properties, so they never fight the transform a
// selected or hovered card already has. Nothing moves under reduced motion.

// The curves come from the stylesheet's tokens, so CSS and script motion match.
const token = (name) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
  "ease-out";
const SETTLE = token("--ease-settle");
const EASE_OUT = token("--ease-out");
const FLIGHT = 440;
const DEAL_STEP = 36;
const SEATS = 4;

export const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export const dealDuration = (cardsPerSeat) =>
  reducedMotion() ? 0 : cardsPerSeat * DEAL_STEP + FLIGHT;

export function centreOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
const offset = (from, to) => `${from.x - to.x}px ${from.y - to.y}px`;

function dealLayer() {
  const layer = document.createElement("div");
  layer.className = "deal-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  return layer;
}
// The deck stays put while cards leave it and fades as the last one lands.
function deckAt(layer, point, duration) {
  const deck = document.createElement("div");
  deck.className = "deal-deck";
  deck.style.left = `${point.x}px`;
  deck.style.top = `${point.y}px`;
  deck.style.animationDuration = `${duration}ms`;
  deck.innerHTML = '<i class="card-back"></i>'.repeat(3);
  layer.append(deck);
  return deck;
}
function flyBack(layer, from, to, delay) {
  const back = document.createElement("i");
  back.className = "card-back flying-back";
  back.style.left = `${from.x}px`;
  back.style.top = `${from.y}px`;
  layer.append(back);
  const tilt = (Math.random() - 0.5) * 24;
  back.animate(
    [
      { translate: "0 0", rotate: "0deg", opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.8 },
      { translate: offset(to, from), rotate: `${tilt}deg`, opacity: 0 },
    ],
    { duration: FLIGHT, delay, easing: EASE_OUT, fill: "backwards" },
  ).onfinish = () => back.remove();
}
function flyIntoHand(card, from, delay) {
  card.animate(
    [
      {
        translate: offset(from, centreOf(card)),
        rotate: "-10deg",
        scale: 0.5,
        opacity: 0,
      },
      { opacity: 1, offset: 0.2 },
      { translate: "0 0", rotate: "0deg", scale: 1, opacity: 1 },
    ],
    { duration: FLIGHT + 120, delay, easing: SETTLE, fill: "backwards" },
  );
}

// Deals cardsPerSeat rounds, one card to each seat per round. Seats other than
// yours receive a card back every other round, enough to read as a stream
// without crowding the felt; your hand's cards fly in themselves. onLand(seat,
// count) runs as each card arrives, so a seat can count up to its full hand.
export function dealToTable({
  deck,
  seats,
  handCards,
  cardsPerSeat,
  onLand,
  wait = 0,
}) {
  if (reducedMotion()) return;
  const layer = dealLayer(),
    origin = centreOf(deck);
  const pack = deckAt(layer, origin, dealDuration(cardsPerSeat));
  pack.style.animationDelay = `${wait}ms`;
  const targets = seats.map((seat) => seat && centreOf(seat));
  for (let round = 0; round < cardsPerSeat; round++)
    for (let seat = 0; seat < SEATS; seat++) {
      const delay = wait + round * DEAL_STEP + (seat * DEAL_STEP) / SEATS;
      if (seat === 0 && handCards[round])
        flyIntoHand(handCards[round], origin, delay);
      else if (seat && targets[seat] && round % 2 === 0)
        flyBack(layer, origin, targets[seat], delay);
      setTimeout(() => onLand(seat, round + 1), delay + FLIGHT);
    }
  setTimeout(() => layer.remove(), wait + dealDuration(cardsPerSeat) + 200);
}

// A tribute card shows its face, crosses the table and joins the other hand.
export const TRIBUTE_STEP = 700;
export function flyTribute({ html, from, to, wait }) {
  const layer = dealLayer();
  layer.innerHTML = html;
  const card = layer.firstElementChild;
  card.classList.add("flying-card");
  card.style.left = `${from.x}px`;
  card.style.top = `${from.y}px`;
  const there = offset(to, from);
  card.animate(
    [
      { translate: "0 0", scale: 0.5, opacity: 0 },
      { translate: "0 0", scale: 1.1, opacity: 1, offset: 0.2 },
      { translate: there, scale: 1, opacity: 1, offset: 0.8 },
      { translate: there, scale: 0.5, opacity: 0 },
    ],
    { duration: 1300, delay: wait, easing: "ease-in-out", fill: "both" },
  ).onfinish = () => layer.remove();
}

// A finished trick leaves with the player who won it.
export function sweepPile(pile, to) {
  if (reducedMotion()) return;
  const was = pile.getBoundingClientRect(),
    table = pile.closest(".table"),
    frame = table.getBoundingClientRect(),
    swept = pile.cloneNode(true);
  swept.classList.add("swept");
  swept.setAttribute("aria-hidden", "true");
  swept.style.left = `${was.left - frame.left}px`;
  swept.style.top = `${was.top - frame.top}px`;
  swept.style.width = `${was.width}px`;
  const away = offset(to, centreOf(pile));
  table.append(swept);
  swept.animate(
    [
      { translate: "0 0", scale: 1, opacity: 1 },
      { translate: away, scale: 0.25, opacity: 0 },
    ],
    { duration: 420, easing: "cubic-bezier(0.5, 0, 0.8, 0.4)" },
  ).onfinish = () => swept.remove();
}

// A play lands on the table from where it came from: each card's own place in
// your hand, or the seat of the player who made it.
const FLY_IN = 380;
const landing = (from, card, i, count, fromScale) => ({
  translate: offset(from, centreOf(card)),
  scale: fromScale,
  rotate: `${(i - count / 2) * 3}deg`,
  opacity: 0.4,
});
const LANDED = { translate: "0 0", scale: 1, rotate: "0deg", opacity: 1 };
// A bomb overshoots as it lands, so it hits the table harder than a pair.
const BOMB_LANDED = [{ ...LANDED, scale: 1.12, offset: 0.6 }, LANDED];

export function flyPlayIn(cards, origins, fromScale, bomb = false) {
  if (reducedMotion()) return;
  cards.forEach((card, i) => {
    const from = origins[i] || origins[0];
    if (!from) return;
    const start = landing(from, card, i, cards.length, fromScale);
    card.animate([start, ...(bomb ? BOMB_LANDED : [LANDED])], {
      duration: bomb ? FLY_IN + 120 : FLY_IN,
      delay: Math.min(i, 6) * 26,
      easing: SETTLE,
    });
  });
  if (bomb && cards[0]) bombLands(cards[0].parentElement);
}

const IMPACT = FLY_IN * 0.6;
const SPARKS = 22;
// The table jolts, the felt lights up and embers scatter as a bomb hits it.
function bombLands(pile) {
  bombRing(pile);
  const table = pile.closest(".table");
  if (!table) return;
  jolt(table);
  const flash = document.createElement("span");
  flash.className = "bomb-flash";
  flash.setAttribute("aria-hidden", "true");
  const sparks = Array.from({ length: SPARKS }, () => {
    const spark = document.createElement("i");
    flash.append(spark);
    return spark;
  });
  table.append(flash);
  sparks.forEach(scatter);
  setTimeout(() => flash.remove(), IMPACT + 1200);
}
const JOLT = [0, 7, -5, 3, -2, 1, 0];
function jolt(table) {
  for (const part of table.querySelectorAll(".table-surface, .player, .trick"))
    part.animate(
      { transform: JOLT.map((y) => `translateY(${y}px)`) },
      { duration: 380, delay: IMPACT, easing: "ease-out", composite: "add" },
    );
}
function scatter(spark, i) {
  const angle = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.4;
  const reach = 120 + Math.random() * 190;
  const x = Math.cos(angle) * reach * 1.5,
    y = Math.sin(angle) * reach * 0.6;
  spark.animate(
    [
      { translate: "0 0", scale: 1.6, opacity: 1 },
      { translate: `${x * 0.8}px ${y - 50}px`, opacity: 1, offset: 0.5 },
      { translate: `${x}px ${y + 16}px`, scale: 0.3, opacity: 0 },
    ],
    {
      duration: 620 + Math.random() * 420,
      delay: IMPACT,
      easing: EASE_OUT,
    },
  );
}

// A gold ring spreads from under a bomb once its cards have landed.
function bombRing(pile) {
  const ring = document.createElement("span");
  ring.className = "bomb-ring";
  ring.setAttribute("aria-hidden", "true");
  pile.append(ring);
  ring.animate(
    [
      { scale: 0.25, opacity: 1 },
      { scale: 1.5, opacity: 0 },
    ],
    { duration: 700, delay: IMPACT, easing: EASE_OUT, fill: "backwards" },
  ).onfinish = () => ring.remove();
}

// A seat running low on cards glows once as its play lands.
export function flagLowCards(nameplate) {
  if (reducedMotion()) return;
  const ring = document.createElement("i");
  ring.className = "low-cards-ring";
  ring.setAttribute("aria-hidden", "true");
  nameplate.append(ring);
  ring.animate(
    [
      { scale: 1, opacity: 0 },
      { scale: 1, opacity: 1, offset: 0.2 },
      { scale: "1.16 1.4", opacity: 0 },
    ],
    { duration: 900, delay: FLIGHT, easing: EASE_OUT, fill: "backwards" },
  ).onfinish = () => ring.remove();
}

// The camera settles: the table glides from where it stood in one scene to
// where it stands in the next.
export const GLIDE = 1000;
export function glideTable(surface, changeScene) {
  const was = surface.getBoundingClientRect();
  changeScene();
  const now = surface.getBoundingClientRect();
  if (reducedMotion() || !was.width || !now.width) return;
  surface.animate(
    [
      {
        transformOrigin: "0 0",
        translate: `${was.left - now.left}px ${was.top - now.top}px`,
        scale: `${was.width / now.width} ${was.height / now.height}`,
      },
      { transformOrigin: "0 0", translate: "0 0", scale: "1 1" },
    ],
    { duration: GLIDE, easing: "cubic-bezier(0.6, 0, 0.15, 1)" },
  );
}

// Where each card of the hand sits now, keyed by card id.
export function cardPositions(container) {
  const positions = new Map();
  container.querySelectorAll("[data-card]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width) positions.set(el.dataset.card, r);
  });
  return positions;
}

// After the hand is redrawn, cards slide from where they were to where they
// now sit instead of jumping.
export function glideHand(container, before) {
  if (reducedMotion() || !before?.size) return;
  container.querySelectorAll("[data-card]").forEach((el) => {
    const was = before.get(el.dataset.card);
    if (!was) return;
    const now = el.getBoundingClientRect();
    const dx = was.left - now.left,
      dy = was.top - now.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], {
      duration: 320,
      easing: SETTLE,
    });
  });
}
