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
    };
  });
  root.addEventListener("pointermove", (event) => {
    if (!sweep) return;
    const card = cardAt(event.clientX, event.clientY);
    if (!card || card === sweep.last || !root.contains(card)) return;
    if (!sweep.moved) {
      sweep.moved = true;
      begin();
      apply(sweep.first.dataset.card, sweep.adding);
    }
    sweep.last = card;
    apply(card.dataset.card, sweep.adding);
  });
  const finish = () => {
    if (sweep?.moved) swallowNextClick();
    sweep = null;
  };
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", () => (sweep = null));
}
