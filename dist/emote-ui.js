import {
  EMOTES,
  EMOTE_DURATION,
  EMOTE_COOLDOWN,
  validEmote,
} from "./emotes.js";
import { emoteIcon } from "./emote-icons.js";

const emoteFace = (emote) =>
  `<span class="emote-face" data-mood="${emote.mood}">${emoteIcon(emote.icon)}</span>`;
const WHEEL_KEYS = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};
function nextWheelIndex(key, current, count) {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return (current + WHEEL_KEYS[key] + count) % count;
}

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
  const seen = new Map(),
    timers = new Map();
  let cooldown = 0,
    cooldownTimer = null,
    pending = false,
    context = "";
  function close(restore = false) {
    wheel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (restore) toggle.focus();
  }
  function show(seat, id, duration = EMOTE_DURATION) {
    if (!validEmote(id) || duration <= 0) return;
    const player = document.getElementById(`player-${seat}`);
    player.querySelector(".emote-bubble")?.remove();
    clearTimeout(timers.get(seat));
    const bubble = document.createElement("span");
    bubble.className = "emote-bubble";
    bubble.setAttribute("role", "status");
    bubble.innerHTML = `${emoteFace(EMOTES[id])}<small>${EMOTES[id].label}</small>`;
    player.append(bubble);
    timers.set(
      seat,
      setTimeout(() => bubble.remove(), duration),
    );
  }
  toggle.onclick = () => {
    if (!wheel.hidden) return close();
    wheel.hidden = false;
    placeWheel(wheel, toggle);
    toggle.setAttribute("aria-expanded", "true");
    wheel.querySelector("button").focus();
  };
  host.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !wheel.hidden) {
      event.stopPropagation();
      close(true);
    }
    const movesFocus =
      event.key === "Home" ||
      event.key === "End" ||
      Object.hasOwn(WHEEL_KEYS, event.key);
    if (wheel.hidden || !movesFocus) return;
    event.preventDefault();
    event.stopPropagation();
    const buttons = [...wheel.querySelectorAll("button")];
    const current = buttons.indexOf(document.activeElement);
    buttons[nextWheelIndex(event.key, current, buttons.length)].focus();
  });
  document.addEventListener("click", (event) => {
    if (!host.contains(event.target)) close();
  });
  host.addEventListener("focusout", (event) => {
    if (!host.contains(event.relatedTarget)) close();
  });
  wheel.addEventListener("click", async (event) => {
    const id = event.target.closest("[data-emote]")?.dataset.emote;
    if (!id) return;
    close(true);
    if (pending || Date.now() < cooldown)
      return onError("Wait a moment before sending another emote.");
    pending = true;
    toggle.disabled = true;
    try {
      const local = await send(id);
      if (local) show(0, id);
      cooldown = Date.now() + EMOTE_COOLDOWN;
      toggle.title = "Emotes are cooling down.";
    } catch (error) {
      onError(error.message);
    } finally {
      pending = false;
      clearTimeout(cooldownTimer);
      cooldownTimer = setTimeout(
        () => {
          toggle.disabled = false;
          toggle.removeAttribute("title");
        },
        Math.max(0, cooldown - Date.now()),
      );
    }
  });
  return {
    // An AI seat in practice reacts to the table the same way a person would.
    react: (seat, id) => show(seat, id),
    sync(room, practiceId) {
      const next = room
        ? `${room.code}:${room.seat}`
        : `practice:${practiceId || "new"}`;
      if (next !== context) {
        context = next;
        seen.clear();
        timers.forEach(clearTimeout);
        timers.clear();
        clearTimeout(cooldownTimer);
        toggle.disabled = false;
        toggle.removeAttribute("title");
        document.querySelectorAll(".emote-bubble").forEach((el) => el.remove());
        cooldown = 0;
        close();
      }
      room?.members.forEach((member, seat) => {
        const emote = member?.emote;
        if (!emote || seen.get(seat) === emote.eventId) return;
        seen.set(seat, emote.eventId);
        show(
          (seat - room.seat + 4) % 4,
          emote.id,
          Math.min(EMOTE_DURATION, emote.remainingMs),
        );
      });
    },
  };
}
