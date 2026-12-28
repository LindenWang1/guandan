// What players can send across the table. The server checks these ids, the menu
// lists them in this order, and gesture-motion.js acts each one out. `story`
// says what happened for people who hear the game.
export const GESTURES = Object.freeze({
  flowers: {
    label: "Send Flowers",
    art: "flowers",
    friendly: true,
    story: (from, to) => `${from} sent flowers to ${to}.`,
  },
  thumb: {
    label: "Thumbs Up",
    art: "thumb",
    friendly: true,
    story: (from, to) => `${from} gave ${to} a thumbs up.`,
  },
  tea: {
    label: "Pour Tea",
    art: "teapot",
    friendly: true,
    story: (from, to) => `${from} poured tea for ${to}.`,
  },
  egg: {
    label: "Throw Egg",
    art: "egg",
    friendly: false,
    story: (from, to) => `${from} threw an egg at ${to}.`,
  },
  tomato: {
    label: "Throw Tomato",
    art: "tomato",
    friendly: false,
    story: (from, to) => `${from} threw a tomato at ${to}.`,
  },
  water: {
    label: "Splash Water",
    art: "pail",
    friendly: false,
    story: (from, to) => `${from} splashed water on ${to}.`,
  },
});
export const GESTURE_COOLDOWN = 2500;
export const validGesture = (id) =>
  typeof id === "string" && Object.hasOwn(GESTURES, id);

// How an AI player takes it. The answer comes from the event's own id, so
// everyone at an online table sees the same one.
const FACES = {
  flowers: ["thanks", "happy"],
  thumb: ["happy", "thanks"],
  tea: ["thanks", "applause"],
  egg: ["angry", "surprised"],
  tomato: ["angry", "oops"],
  water: ["surprised", "angry"],
};
const RETURNS = {
  flowers: "thumb",
  thumb: "thumb",
  tea: "flowers",
  egg: "egg",
  tomato: "egg",
  water: "water",
};
const RETURN_ODDS = 30;
function percentFrom(eventId) {
  let sum = 7;
  for (const letter of eventId) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  return sum % 100;
}
export function answerTo(id, eventId) {
  const roll = percentFrom(eventId);
  return {
    emote: FACES[id][roll % 2],
    sendsBack: roll < RETURN_ODDS ? RETURNS[id] : null,
  };
}
