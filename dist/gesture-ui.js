// Click a player to send them something. Each seat but your own carries a
// button over it, and one small menu opens beside whichever seat was chosen.
import {
  GESTURES,
  GESTURE_COOLDOWN,
  answerTo,
  validGesture,
} from "./gestures.js";
import { playGesture } from "./gesture-motion.js";
import {
  createEventFeed,
  createPacer,
  createPicker,
  seatFromHere,
} from "./table-talk.js";

const OTHERS = [1, 2, 3];
const EDGE = 10;
const clamp = (low, value, high) => Math.max(low, Math.min(value, high));

const choiceHTML = ([id, { label, art }]) =>
  `<button type="button" data-gesture="${id}"><i class="prop-art" data-prop="${art}" aria-hidden="true"></i><small>${label}</small></button>`;

// Opens toward the middle of the table, and stays inside the window. Beside a
// seat it stands two choices wide, which leaves the cards in play uncovered.
const ROOM_TO_STAND = 520;
function placeBeside(menu, seat) {
  const at = seat.getBoundingClientRect();
  const middle = { x: at.left + at.width / 2, y: at.top + at.height / 2 };
  const onSide = Math.abs(middle.x - innerWidth / 2) > innerWidth / 5,
    onLeft = middle.x < innerWidth / 2;
  menu.classList.toggle("is-standing", onSide && innerHeight > ROOM_TO_STAND);
  const { offsetWidth: width, offsetHeight: height } = menu;
  const beside = onLeft ? at.right + EDGE : at.left - width - EDGE;
  const wanted = onSide
    ? { x: beside, y: middle.y - height / 2 }
    : { x: middle.x - width / 2, y: at.bottom + EDGE };
  const x = clamp(EDGE, wanted.x, innerWidth - width - EDGE),
    y = clamp(EDGE, wanted.y, innerHeight - height - EDGE);
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
  menu.style.transformOrigin = `${middle.x - x}px ${middle.y - y}px`;
}

function createSeatButtons(onPress) {
  return OTHERS.map((seat) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "seat-button";
    button.dataset.player = seat;
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", "gesture-menu");
    button.onclick = () => onPress(button, seat);
    document.getElementById(`player-${seat}`).append(button);
    return button;
  });
}
function createMenu() {
  const menu = document.createElement("div");
  menu.id = "gesture-menu";
  menu.className = "gesture-menu";
  menu.hidden = true;
  menu.setAttribute("role", "group");
  menu.setAttribute("aria-labelledby", "gesture-name");
  menu.innerHTML = `<b id="gesture-name" translate="no"></b><div class="gesture-choices">${Object.entries(GESTURES).map(choiceHTML).join("")}</div>`;
  document.querySelector("main").append(menu);
  return menu;
}
function createStoryteller() {
  const region = document.createElement("div");
  region.className = "visually-hidden";
  region.setAttribute("role", "status");
  document.body.append(region);
  return (story) => (region.textContent = story);
}

const FACE_DELAY = 500,
  RETURN_DELAY = 1500;

// send(id, seat, eventId) passes a gesture on to an online table.
export function createGestures({
  send,
  onError,
  nameOf,
  isAiSeat,
  pointOf,
  isOn,
  cue,
  react,
}) {
  const menu = createMenu(),
    tell = createStoryteller(),
    feed = createEventFeed("gesture");
  let target = null,
    context = "";
  const pacer = createPacer({
    rest: GESTURE_COOLDOWN,
    onRest: (resting) => menu.classList.toggle("is-resting", resting),
  });
  const buttons = createSeatButtons((button, seat) => {
    target = seat;
    document.getElementById("gesture-name").textContent = nameOf(seat);
    picker.toggle(button);
  });
  const later = (delay, work) => {
    const table = context;
    setTimeout(() => context === table && isOn() && work(), delay);
  };

  function answer({ id, from, to, eventId }, landsIn) {
    const { emote, sendsBack } = answerTo(id, eventId);
    later(landsIn + FACE_DELAY, () => react(to, emote));
    if (sendsBack)
      later(landsIn + RETURN_DELAY, () =>
        show({ id: sendsBack, from: to, to: from }),
      );
  }
  function show(gesture) {
    const { id, from, to, eventId } = gesture;
    if (!validGesture(id) || from === to) return;
    const objectName = to === 0 && nameOf(0) === "You" ? "you" : nameOf(to);
    tell(GESTURES[id].story(nameOf(from), objectName));
    const landsIn = playGesture({
      id,
      from: pointOf(from),
      to: pointOf(to),
      struck: document.getElementById(`player-${to}`),
      cue,
    });
    if (eventId && isAiSeat(to)) answer(gesture, landsIn);
  }
  async function sendGesture(id, to) {
    if (pacer.resting) return onError("Give it a second before sending more.");
    const eventId = crypto.randomUUID();
    feed.saw(eventId);
    show({ id, from: 0, to, eventId });
    try {
      await pacer.send(() => send(id, to, eventId));
    } catch (error) {
      onError(error.message);
    }
  }
  const picker = createPicker({
    panel: menu,
    place: placeBeside,
    onChoose: (button) => sendGesture(button.dataset.gesture, target),
  });
  addEventListener("resize", () => picker.close());

  function changeTable(next) {
    if (next === context) return;
    context = next;
    feed.clear();
    pacer.reset();
    picker.close();
  }
  function labelButtons(available) {
    if (!available) picker.close();
    for (const button of buttons) {
      button.hidden = !available;
      const label = `Interact with ${nameOf(Number(button.dataset.player))}`;
      if (button.dataset.label === label) continue;
      button.dataset.label = label;
      button.setAttribute("aria-label", label);
    }
  }
  return {
    sync(room, { practiceId, seated }) {
      changeTable(
        room ? `${room.code}:${room.seat}` : `practice:${practiceId || "new"}`,
      );
      labelButtons(seated && isOn());
      if (!room) return;
      const arrived = feed.fresh(room);
      if (!isOn()) return;
      for (const gesture of arrived)
        show({ ...gesture, to: seatFromHere(room, gesture.to) });
    },
  };
}
