// What emotes and gestures share: a small panel of choices that opens from a
// button, a pause between sends, and telling new events from ones already seen.

const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
const movesFocus = (key) =>
  key === "Home" || key === "End" || Object.hasOwn(STEPS, key);
function nextIndex(key, current, count) {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return (current + STEPS[key] + count) % count;
}

// The panel closes on a choice, on Escape, and on anything outside it.
export function createPicker({ panel, place, onChoose }) {
  let opener = null;
  const inside = (node) => panel.contains(node) || opener?.contains(node);
  function close(restoreFocus = false) {
    if (!opener) return;
    const button = opener;
    opener = null;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus({ preventScroll: true });
  }
  function open(button) {
    close();
    opener = button;
    panel.hidden = false;
    place(panel, button);
    button.setAttribute("aria-expanded", "true");
    panel.querySelector("button").focus({ preventScroll: true });
  }
  panel.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    close(true);
    onChoose(button);
  });
  document.addEventListener("click", (event) => {
    if (!inside(event.target)) close();
  });
  panel.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !inside(event.relatedTarget)) close();
  });
  document.addEventListener(
    "keydown",
    (event) => {
      if (!opener || !inside(event.target)) return;
      if (event.key === "Escape") close(true);
      else if (movesFocus(event.key)) stepFocus(event.key);
      else return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  function stepFocus(key) {
    const buttons = [...panel.querySelectorAll("button")];
    const current = buttons.indexOf(document.activeElement);
    buttons[nextIndex(key, current, buttons.length)].focus();
  }
  return {
    close,
    toggle: (button) => (opener === button ? close() : open(button)),
  };
}

// One send at a time, with a short rest after each. onRest hears when sending
// has to wait and when it can go on.
export function createPacer({ rest, onRest = () => {} }) {
  let resting = false,
    timer = null;
  function reset() {
    clearTimeout(timer);
    resting = false;
    onRest(false);
  }
  return {
    reset,
    get resting() {
      return resting;
    },
    async send(work) {
      resting = true;
      onRest(true);
      const started = Date.now();
      try {
        await work();
        clearTimeout(timer);
        timer = setTimeout(reset, Math.max(0, started + rest - Date.now()));
      } catch (error) {
        reset();
        throw error;
      }
    },
  };
}

// Reads each member's latest event of one kind, once. Your own are shown the
// moment you send them, so they are marked as seen before they come back.
export function createEventFeed(kind) {
  const seen = new Set();
  return {
    saw: (eventId) => seen.add(eventId),
    clear: () => seen.clear(),
    fresh(room) {
      const found = [];
      room.members.forEach((member, seat) => {
        const event = member?.[kind];
        if (!event || seen.has(event.eventId)) return;
        seen.add(event.eventId);
        found.push({ ...event, from: seatFromHere(room, seat) });
      });
      return found;
    },
  };
}
export const seatFromHere = (room, seat) => (seat - room.seat + 4) % 4;
