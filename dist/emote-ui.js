import {
  EMOTES,
  EMOTE_DURATION,
  EMOTE_COOLDOWN,
  validEmote,
} from "./emotes.js";
import { emoteIcon } from "./emote-icons.js";
import { createEventFeed, createPacer, createPicker } from "./table-talk.js";

const emoteFace = (emote) =>
  `<span class="emote-face" data-mood="${emote.mood}">${emoteIcon(emote.icon)}</span>`;

// The wheel opens above its button; near either edge of the window it slides
// inward so every emote stays in view, and it still grows out of the button.
const EDGE = 8;
function placeWheel(wheel, toggle) {
  wheel.style.removeProperty("translate");
  const r = wheel.getBoundingClientRect();
  const shift =
    Math.max(0, EDGE - r.left) - Math.max(0, r.right - (innerWidth - EDGE));
  if (shift) wheel.style.translate = `${shift}px 0`;
  const button = toggle.getBoundingClientRect();
  const originX = button.left + button.width / 2 - (r.left + shift);
  wheel.style.transformOrigin = `${originX}px calc(100% + ${button.height / 2 + 10}px)`;
}

// Upright phones leave your own seat out, so your emotes rise from your hand.
function bubbleHost(seat) {
  const player = document.getElementById(`player-${seat}`);
  return player.offsetWidth ? player : document.querySelector(".hand-panel");
}

export function createEmotes({ send, onError }) {
  const host = document.createElement("div");
  host.className = "emote-control";
  host.innerHTML = `<button type="button" class="quiet" id="emote-toggle" aria-expanded="false" aria-controls="emote-wheel">${emoteIcon("Smiley")}<span>Emotes</span></button><div id="emote-wheel" class="emote-wheel" role="group" aria-label="Choose an Expression" hidden>${Object.entries(
    EMOTES,
  )
    .map(
      ([id, emote]) =>
        `<button type="button" data-emote="${id}">${emoteFace(emote)}<small>${emote.label}</small></button>`,
    )
    .join("")}</div>`;
  document.querySelector(".hand-tools").prepend(host);
  const toggle = host.querySelector("#emote-toggle");
  const wheel = host.querySelector("#emote-wheel");
  const slots = [...wheel.children];
  wheel.style.setProperty("--slots", slots.length);
  slots.forEach((button, slot) => button.style.setProperty("--slot", slot));

  const feed = createEventFeed("emote"),
    bubbles = new Map();
  let context = "";
  const pacer = createPacer({
    rest: EMOTE_COOLDOWN,
    onRest(resting) {
      toggle.setAttribute("aria-disabled", String(resting));
      toggle.title = resting ? "Emotes are cooling down." : "";
    },
  });
  function clear(seat) {
    const shown = bubbles.get(seat);
    clearTimeout(shown?.timer);
    shown?.bubble.remove();
    bubbles.delete(seat);
  }
  function show(seat, id) {
    if (!validEmote(id)) return;
    clear(seat);
    const bubble = document.createElement("span");
    bubble.className = "emote-bubble";
    bubble.setAttribute("role", "status");
    bubble.innerHTML = `${emoteFace(EMOTES[id])}<small>${EMOTES[id].label}</small>`;
    bubbleHost(seat).append(bubble);
    const timer = setTimeout(() => clear(seat), EMOTE_DURATION);
    bubbles.set(seat, { bubble, timer });
  }
  // Your own emote shows at once; it is taken back if it could not be sent.
  async function sendEmote(id) {
    const eventId = crypto.randomUUID();
    feed.saw(eventId);
    show(0, id);
    try {
      await pacer.send(() => send(id, eventId));
    } catch (error) {
      clear(0);
      onError(error.message);
    }
  }
  const picker = createPicker({
    panel: wheel,
    place: placeWheel,
    onChoose: (button) => sendEmote(button.dataset.emote),
  });
  toggle.onclick = () => {
    if (!pacer.resting) picker.toggle(toggle);
  };
  function changeTable(next) {
    if (next === context) return;
    context = next;
    feed.clear();
    [...bubbles.keys()].forEach(clear);
    pacer.reset();
    picker.close();
  }
  return {
    // An AI seat reacts to the table the same way a person would.
    react: show,
    sync(room, practiceId) {
      changeTable(
        room ? `${room.code}:${room.seat}` : `practice:${practiceId || "new"}`,
      );
      if (room) feed.fresh(room).forEach(({ from, id }) => show(from, id));
    },
  };
}
