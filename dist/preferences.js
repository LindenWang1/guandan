import { browserStorage } from "./practice-session.js";
import { playCue } from "./audio.js";

// AI pace: milliseconds each practice AI waits before moving. Leading a new
// trick waits a little longer, so you can see who won the last one.
export const AI_PACES = [
  [1000, "Quick"],
  [1500, "Normal"],
  [2000, "Relaxed"],
  [3000, "Learning"],
];
export const DEFAULT_PACE = 2000;
// Paces saved by earlier versions keep their name: Quick, Relaxed (the old
// default) and Learning. Any other number moves to the nearest choice.
const LEGACY_PACES = { 450: 1000, 950: 2000, 1600: 3000 };
export function paceFrom(saved) {
  const n = Number(saved);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_PACE;
  if (LEGACY_PACES[n]) return LEGACY_PACES[n];
  return AI_PACES.map(([ms]) => ms).reduce((best, ms) =>
    Math.abs(ms - n) < Math.abs(best - n) ? ms : best,
  );
}
export const leadDelay = (pace) => pace + 600;
export const paceSelect = (id, pace) =>
  `<select id="${id}">${AI_PACES.map(([ms, name]) => `<option value="${ms}" ${pace === ms ? "selected" : ""}>${name}</option>`).join("")}</select>`;

// The level a practice seat plays at. Your partner sits opposite you.
const PARTNER_SEAT = 2;
export const practiceLevel = ({ difficulty, partner }, seat) =>
  seat === PARTNER_SEAT && partner !== "same" ? partner : difficulty;
const allowed = {
  // Stored ids stay easy/normal/hard so older saved settings still load.
  difficulty: ["easy", "normal", "hard", "expert", "neural"],
  partner: ["same", "easy", "normal", "hard", "expert", "neural"],
  theme: ["jade", "midnight", "plum"],
  back: ["classic", "lattice", "stars"],
  sound: ["off", "on"],
  takeBack: ["off", "on"],
  shortcuts: ["on", "off"],
};
export function preferences(storage = browserStorage()) {
  const value = {
    difficulty: "normal",
    partner: "same",
    theme: "jade",
    back: "classic",
    sound: "off",
    takeBack: "off",
    shortcuts: "on",
    volume: 50,
  };
  try {
    const saved = JSON.parse(storage?.getItem("guandan-preferences") || "{}");
    for (const key of Object.keys(value))
      if (
        key === "volume"
          ? Number.isFinite(saved[key]) && saved[key] >= 0 && saved[key] <= 100
          : allowed[key].includes(saved[key])
      )
        value[key] = saved[key];
  } catch {}
  return {
    value,
    set(key, next) {
      if (
        key === "volume"
          ? !Number.isFinite(next) || next < 0 || next > 100
          : !allowed[key]?.includes(next)
      )
        return;
      value[key] = next;
      try {
        storage?.setItem("guandan-preferences", JSON.stringify(value));
      } catch {}
    },
  };
}

const justWon = (previous, next) => next.ended && !previous.ended && next.won;
const turnArrived = (previous, next) =>
  next.myTurn && (!previous.myTurn || next.plays !== previous.plays);

// The cue for what changed between two moments at the same table, if any.
export function soundEvent(previous, next) {
  if (!previous || previous.context !== next.context) return null;
  if (justWon(previous, next)) return "win";
  if (turnArrived(previous, next)) return "turn";
  if (next.plays <= previous.plays) return null;
  return next.bomb ? "bomb" : "card";
}

const tableContext = (g, room) =>
  `${room?.code || g.practiceId || "practice"}:${g.round}`;
const lastPlayWasBomb = (g) => !!g.playedCards?.at(-1)?.move.bomb;
// What the sound cues compare from one render to the next.
function tableMoment(g, room) {
  const seated = !room?.spectator;
  return {
    context: tableContext(g, room),
    plays: g.playedCards?.length || 0,
    ended: ["round-over", "game-over"].includes(g.phase),
    won: seated && g.result?.winner === 0,
    bomb: lastPlayWasBomb(g),
    myTurn: seated && g.phase === "playing" && g.turn === 0,
  };
}

export function createPreferences({
  showModal,
  getGame,
  getRoom,
  isPaused = () => false,
  onChange = () => {},
  getPace = () => DEFAULT_PACE,
  setPace = () => {},
}) {
  const prefs = preferences();
  let audio,
    previous,
    lastSelection = 0;
  function apply() {
    document.documentElement.dataset.theme = prefs.value.theme;
    document.documentElement.dataset.back = prefs.value.back;
    const button = document.getElementById("sound-btn");
    if (button) {
      button.textContent =
        prefs.value.sound === "on" ? "Sound On" : "Sound Off";
      button.setAttribute("aria-pressed", String(prefs.value.sound === "on"));
    }
  }
  async function unlock() {
    if (prefs.value.sound !== "on") return;
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return false;
      audio ||= new Audio();
      if (audio.state === "suspended") await audio.resume();
      return audio.state === "running";
    } catch {
      return false;
    }
  }
  function play(kind) {
    if (
      prefs.value.sound !== "on" ||
      document.hidden ||
      audio?.state !== "running"
    )
      return;
    try {
      return playCue(audio, kind, prefs.value.volume);
    } catch {
      return false;
    }
  }
  document.addEventListener("pointerdown", unlock, { passive: true });
  document.addEventListener("keydown", unlock);
  apply();
  const select = (key, title, labels) =>
    `<label for="pref-${key}">${title}</label><select id="pref-${key}" data-pref="${key}">${allowed[key].map((v, i) => `<option value="${v}" ${prefs.value[key] === v ? "selected" : ""}>${labels[i]}</option>`).join("")}</select>`;
  return {
    async toggleSound() {
      prefs.set("sound", prefs.value.sound === "on" ? "off" : "on");
      apply();
      if (prefs.value.sound === "on") {
        await unlock();
        play("turn");
      }
    },
    selection() {
      if (Date.now() - lastSelection < 55) return;
      lastSelection = Date.now();
      play("select");
    },
    get difficulty() {
      return prefs.value.difficulty;
    },
    levelFor(seat) {
      return practiceLevel(prefs.value, seat);
    },
    get usesNeural() {
      return [prefs.value.difficulty, prefs.value.partner].includes("neural");
    },
    get takeBack() {
      return prefs.value.takeBack === "on";
    },
    get shortcuts() {
      return prefs.value.shortcuts === "on";
    },
    open() {
      showModal(
        "Table Settings",
        `<div class="settings-grid"><section><h3>Practice</h3>${select("difficulty", "AI Difficulty", ["Beginner", "Medium", "Hard", "Expert", "Neural"])}<p class="muted">Beginner often plays a random legal move. Medium balances cards and teamwork. Hard also protects useful combinations. Expert plans its whole hand, tracks every card played, and saves bombs.</p><p class="muted">Neural is a network that taught itself by playing over a million hands against copies of itself. It beats Hard and loses to Expert.</p>${select("partner", "Partner Difficulty", ["Same as Opponents", "Beginner", "Medium", "Hard", "Expert", "Neural"])}<p class="muted">Want a stronger partner while you learn, or a tougher pair of opponents? Set your partner on their own here. Changes apply on each AI's next turn.</p><label for="pref-pace">AI Pace</label>${paceSelect("pref-pace", getPace())}<p class="muted">How long each AI player waits before moving. A new trick starts after a slightly longer pause.</p>${select("takeBack", "Take Back Moves", ["Off", "On"])}<p class="muted">AI Practice only. Adds a Take Back button that returns the table to just before your last play or pass in this hand.</p></section><section><h3>Sound & Appearance</h3>${select("sound", "Sound Effects", ["Off", "On"])}<label for="sound-volume">Volume <output id="volume-label" for="sound-volume" translate="no">${prefs.value.volume}%</output></label><input id="sound-volume" type="range" min="0" max="100" step="5" value="${prefs.value.volume}"><button id="test-sound" type="button">Test Sound</button><p id="audio-status" class="muted" role="status">Short cues only. No background music.</p>${select("theme", "Table Theme", ["Jade", "Midnight", "Plum"])}${select("back", "Card Backs", ["Classic", "Lattice", "Stars"])}<div class="back-preview" aria-hidden="true"><i class="card-back"></i><i class="card-back"></i><i class="card-back"></i></div></section><section><h3>Keyboard</h3>${select("shortcuts", "Letter Shortcuts", ["On", "Off"])}<p class="muted">H asks for a hint and P passes. Turn these off if you use speech input or tend to press keys by accident. Enter and Esc keep working.</p></section></div><p class="muted">Saved on this device. Your friends can choose their own look and sound.</p>`,
      );
      document.getElementById("pref-pace").onchange = (e) =>
        setPace(Number(e.target.value));
      const slider = document.getElementById("sound-volume"),
        test = document.getElementById("test-sound");
      const updateAudioControls = () => {
        test.disabled = prefs.value.sound !== "on" || prefs.value.volume === 0;
      };
      updateAudioControls();
      slider.oninput = () => {
        prefs.set("volume", Number(slider.value));
        document.getElementById("volume-label").textContent =
          `${prefs.value.volume}%`;
        updateAudioControls();
      };
      test.onclick = async () => {
        const ready = await unlock();
        const played = ready && play("turn");
        document.getElementById("audio-status").textContent = played
          ? "Playing a sample turn cue."
          : "Audio is unavailable. Check your browser or device sound settings.";
      };
      document.querySelectorAll("[data-pref]").forEach(
        (el) =>
          (el.onchange = async () => {
            prefs.set(el.dataset.pref, el.value);
            apply();
            onChange(el.dataset.pref);
            updateAudioControls();
            if (el.dataset.pref === "sound" && el.value === "on") {
              await unlock();
              play("turn");
            }
          }),
      );
    },
    observe() {
      const next = tableMoment(getGame(), getRoom());
      const event = soundEvent(previous, next);
      previous = next;
      if (event && !isPaused()) play(event);
    },
  };
}
