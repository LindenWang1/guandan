// Press on a card and sweep across its neighbours to pick several at once. The
// first card decides the direction: sweeping from an unselected card selects,
// from a selected one deselects. A plain tap is left to the click handler.

const cardAt = (x, y) =>
  document.elementFromPoint(x, y)?.closest("[data-card]") || null;

// The click that ends a sweep must not toggle the last card a second time.
function swallowNextClick() {
  const stop = (event) => {
    event.stopPropagation();
    event.preventDefault();
  };
  document.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => document.removeEventListener("click", stop, true), 0);
}

// Points along the line the pointer travelled, so a fast sweep skips nothing.
const PATH_STEP = 8;
function pathTo({ x, y }, { clientX, clientY }) {
  const steps =
    Math.ceil(Math.hypot(clientX - x, clientY - y) / PATH_STEP) || 1;
  return Array.from({ length: steps }, (_, i) => [
    x + ((clientX - x) * (i + 1)) / steps,
    y + ((clientY - y) * (i + 1)) / steps,
  ]);
}

export function installCardSwipe({ root, canPick, begin, apply }) {
  let sweep = null;
  root.addEventListener("pointerdown", (event) => {
    const card = event.target.closest("[data-card]");
    if (!card || event.button !== 0 || !canPick()) return;
    sweep = {
      first: card,
      last: card,
      adding: card.getAttribute("aria-pressed") !== "true",
      moved: false,
      x: event.clientX,
      y: event.clientY,
    };
  });
  root.addEventListener("pointermove", (event) => {
    if (!sweep) return;
    for (const [x, y] of pathTo(sweep, event)) reach(cardAt(x, y));
    sweep.x = event.clientX;
    sweep.y = event.clientY;
  });
  function reach(card) {
    if (!card || card === sweep.last || !root.contains(card)) return;
    if (!sweep.moved) {
      sweep.moved = true;
      begin();
      apply(sweep.first.dataset.card, sweep.adding);
    }
    sweep.last = card;
    apply(card.dataset.card, sweep.adding);
  }
  const finish = () => {
    if (sweep?.moved) swallowNextClick();
    sweep = null;
  };
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", () => (sweep = null));
}
