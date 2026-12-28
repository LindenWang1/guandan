// Each emote's icon names a shape in emote-icons.js; its mood picks the colour
// the wheel and the seat bubble draw it in (style.css, "Emotes").
export const EMOTES = Object.freeze({
  happy: { icon: "Smiley", mood: "warm", label: "Happy" },
  applause: { icon: "HandsClapping", mood: "warm", label: "Nice Play" },
  thanks: { icon: "HandsPraying", mood: "calm", label: "Thanks" },
  luck: { icon: "Clover", mood: "calm", label: "Good Luck" },
  surprised: { icon: "SmileyXEyes", mood: "bright", label: "Surprised" },
  confused: { icon: "SmileyMeh", mood: "bright", label: "Confused" },
  oops: { icon: "SmileyMelting", mood: "bright", label: "Oops" },
  angry: { icon: "SmileyAngry", mood: "hot", label: "Angry" },
});
export const EMOTE_DURATION = 5000;
export const EMOTE_COOLDOWN = 3000;
// How long the server passes on an emote or a gesture. It outlasts a slow
// connection's next look at the table, so nobody misses one.
export const TABLE_TALK_WINDOW = 9000;
export const validEmote = (id) => Object.hasOwn(EMOTES, id);
