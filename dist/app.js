import { browserStorage, practiceSession } from "./practice-session.js";
import { createPlayedHistory } from "./played-history.js";
import { createHandGrouping, stacksHTML } from "./hand-group-ui.js";
import { arrange, rankStacks, validSort } from "./hand-sort.js";
import { createTableIdentity } from "./table-identity.js";
import { createTeamEditor, tokenHTML, OPEN_SEAT_HTML } from "./team-editor.js";
import { createTakeBack } from "./take-back.js";
import { createTutorial } from "./tutorial.js";
import { installLanguageToggle } from "./i18n.js";
import {
  Game,
  rankName,
  wild,
  moves,
  label,
  declarationLabel,
  chooseAI,
  lowestReturnable,
  returnableCards,
} from "./engine.js";
import { OnlineRoom } from "./online.js";
import { createEmotes } from "./emote-ui.js";
import { createGestures } from "./gesture-ui.js";
import { ENDED } from "./hand-review.js";
import { createHandReview } from "./hand-review-ui.js";
import { playFeedback } from "./play-feedback.js";
import { combinationsHTML, explainSelection } from "./combinations.js";
import { confettiOver } from "./celebration.js";
import { climbHTML, placeClimbers } from "./climb.js";
import { answersIn } from "./answers.js";
import { hintOptions } from "./hint.js";
import { createTableNews } from "./table-news.js";
import { showRules } from "./rules.js";
import { practiceStats } from "./stats.js";
import {
  createPreferences,
  paceFrom,
  DEFAULT_PACE,
  leadDelay,
} from "./preferences.js";
import { SelectionHistory, selectionRange } from "./selection.js";
import {
  cardsLeft as cardsLeftIn,
  lowCardStage,
  tableStatus,
} from "./table-status.js";
import { nextMatchScorebook } from "./scorebook.js";
import { createScoreboard } from "./scoreboard-ui.js";
import { timeoutMove } from "./turn-clock.js";
import { createTurnClock } from "./turn-clock-ui.js";
import { cardHTML, isRedCard } from "./card-view.js";
import { controlSelector, draw, drawKeepingFocus, isDrawn } from "./draw.js";
import {
  cardPositions,
  centreOf,
  dealDuration,
  dealToTable,
  flagLowCards,
  flyPlayIn,
  flyTribute,
  GLIDE,
  glideHand,
  glideTable,
  reducedMotion,
  sweepPile,
  TRIBUTE_STEP,
} from "./table-motion.js";
import { installCardSwipe } from "./card-swipe.js";
import { dealReaction, reactionTo, REACTION_DELAY } from "./table-reactions.js";
import { closeIcon, tableIcons } from "./icons.js";
import { chooseTributeReturn } from "./expert-ai.js";
import { chooseRefined, loadRefined } from "./refined-ai.js";
import {
  DAILY_AI_LEVEL,
  dailyKey,
  dailyOutcome,
  dailyRecord,
  levelsText,
  placeName,
  seededRandom,
  shareText,
} from "./daily-deal.js";
const $ = (id) => document.getElementById(id),
  escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const loadPref = (key, fallback) => {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  },
  savePref = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };
const stats = practiceStats(browserStorage()),
  session = practiceSession(),
  // The Daily Deal keeps its own save, so a practice match waits for you.
  dailySession = practiceSession(browserStorage(), "guandan-daily-table-v1");
const identity = createTableIdentity({
  storage: browserStorage(),
  getRoom: () => room,
});
const playedDailyLast = () => loadPref("guandan-table", "practice") === "daily";
const savedDaily = () => {
  const saved = dailySession.load();
  return saved && identity.seatPlayers(saved);
};
const savedPractice = () => {
  const saved = session.load();
  return saved && !saved.daily ? identity.seatPlayers(saved) : null;
};
const newPracticeGame = (options) => identity.seatPlayers(new Game(options));
const recovered = (playedDailyLast() && savedDaily()) || savedPractice();
// The published demo page has no server, so it leaves out online rooms.
const HAS_ROOMS = document.documentElement.dataset.rooms !== "off";
const selectionHistory = new SelectionHistory();
let visualSignature = "",
  selectionAnchor = null;
let paused = recovered?.phase === "playing";
// Take Back keeps a snapshot before each of your practice moves.
const takeBack = createTakeBack();
let game = recovered || newPracticeGame(),
  mode = "practice",
  net = null,
  room = null,
  selected = new Set(),
  sortMode = validSort(loadPref("guandan-sort", "rank")),
  stacked = loadPref("guandan-layout", "row") === "stacks",
  timer = null,
  hintIndex = 0,
  hints = null,
  declared = "",
  speed = paceFrom(loadPref("guandan-speed", String(DEFAULT_PACE))),
  busy = false,
  connected = true,
  toastTimer = null;
const playerName = (p) =>
  p === 0 && !room?.spectator
    ? "You"
    : game.names?.[p] || ["You", "River", "Jade", "Lotus"][p];
const canPlay = () =>
  !room?.spectator &&
  game.phase === "playing" &&
  game.turn === 0 &&
  !paused &&
  (!room || room.stage === "playing") &&
  !busy &&
  (mode === "practice" || connected);
const owesTribute = () =>
  !room?.spectator && game.phase === "tribute" && game.returns.length > 0;
// Cards the player may hand back during tribute (10 or lower when they have one).
const returnable = (id) =>
  returnableCards(game.hands[0], game.returns?.[0]?.received).some(
    (c) => c.id === id,
  );
// The practice timer only acts for you, never for an AI seat.
const yourClockedMove = () =>
  (game.phase === "playing" && game.turn === 0) || owesTribute();
const tributeReady = () => selected.size === 1 && returnable([...selected][0]);
const canDeal = () =>
  !room?.spectator &&
  (!room ||
    room.seat === room.host ||
    (room.autoPlayMinutes && room.members[room.host]?.bot));
const TOAST_MS = 6000;
function hideToast() {
  clearTimeout(toastTimer);
  $("toast").hidden = true;
}
// Errors stay until dismissed or replaced, so they can be read at any pace;
// other messages fade on their own.
function showToast(message, isError) {
  $("toast-text").textContent = message;
  $("toast").classList.toggle("is-error", isError);
  $("toast-close").hidden = !isError;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  if (!isError) toastTimer = setTimeout(hideToast, TOAST_MS);
}
const toast = (message) => showToast(message, false);
const showError = (message) => showToast(message, true);
$("toast-close").innerHTML = closeIcon;
$("toast-close").onclick = hideToast;
let statusText = "";
function status(message) {
  statusText = message;
  if ($("status").textContent !== message) $("status").textContent = message;
}
let modalOpener = null;
function modal(title, html) {
  const opening = !$("modal").open;
  if (opening) modalOpener = document.activeElement;
  clearTimeout(timer);
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = html;
  if (!opening) return;
  $("modal").showModal();
  $("modal-title").focus({ preventScroll: true });
}
function closeModal() {
  $("modal").close();
}
// The lobby may have been redrawn while the dialog was open.
function redrawnOpener() {
  const selector = controlSelector(modalOpener);
  return selector && $("lobby").querySelector(selector);
}
// A menu item has gone back into its closed menu, so focus goes to the menu.
function returnFocus() {
  const opener = modalOpener?.isConnected ? modalOpener : redrawnOpener();
  const target = opener?.checkVisibility() ? opener : $("menu-btn");
  target.focus({ preventScroll: true });
}
const cardsHTML = (c, interactive = false) =>
  cardHTML(c, {
    level: game.level,
    interactive,
    unavailable: interactive && owesTribute() && !returnable(c.id),
    // The tribute just received is outlined while you choose what to return.
    received:
      interactive && owesTribute() && c.id === game.returns?.[0]?.received,
  });
// Tribute marker beside a seat: what that player paid, returned or received
// this hand. Shown while the hand is played; hidden on the first hand.
const tributeCardName = (c) =>
  c.r >= 15 ? rankName(c.r) : `${rankName(c.r)}${c.s}`;
const tributeLabel = (text) => `<span class="tribute-label">${text}</span>`;
const TRIBUTE_ROLES = [
  { kind: "pay", side: "from", text: "Paid", dir: "out" },
  { kind: "pay", side: "to", text: "Got", dir: "in" },
  { kind: "return", side: "from", text: "Returned", dir: "out" },
  { kind: "return", side: "to", text: "Got Back", dir: "in" },
];
function tributePart(t, p) {
  const role = TRIBUTE_ROLES.find((r) => r.kind === t.kind && t[r.side] === p);
  return role && { ...role, card: t.card };
}
// Payments come first, newest first; returns follow in the order made.
function tributeParts(list, p) {
  const partsOf = (kind) =>
    list
      .filter((t) => t.kind === kind)
      .map((t) => tributePart(t, p))
      .filter(Boolean);
  return [...partsOf("pay").reverse(), ...partsOf("return")];
}
const tributeCardHTML = ({ text, card: c, dir }) =>
  `${tributeLabel(text)}<span class="tribute-card${isRedCard(c) ? " red" : ""}" data-dir="${dir}"${c.r >= 15 ? "" : ' translate="no"'}>${tributeCardName(c)}</span>`;
function tributeMarker(p) {
  const list = game.tributes || [];
  if (!list.length || !["tribute", "playing"].includes(game.phase)) return "";
  if (list.some((t) => t.kind === "resist"))
    return tributeLabel(
      list.some((t) => t.from === p) ? "Resisted" : "No Tribute",
    );
  const parts = tributeParts(list, p);
  if (!parts.length) return tributeLabel("No Tribute");
  return parts.map(tributeCardHTML).join("");
}
// Your answers to the play on the table, worked out once for each turn.
let answered = {};
function yourAnswers() {
  if (!canPlay() || !game.trick) return { none: false, idle: new Set() };
  const [hand] = game.hands,
    { move } = game.trick;
  if (answered.hand !== hand || answered.move !== move)
    answered = { hand, move, ...answersIn(hand, game.level, move) };
  return answered;
}
const nothingBeats = () => yourAnswers().none;
const selectedCards = () => game.hands[0].filter((c) => selected.has(c.id));
function legalSelection() {
  if (!selected.size) return [];
  return moves(selectedCards(), game.level, game.trick?.move, true);
}
function connectionLabel(ok) {
  if (mode !== "online") return "You + 3 AI Players";
  if (!ok) return "Reconnecting… your seat is saved";
  return `Room ${room?.code || net?.credentials?.code || ""} · Connected`;
}
function connection(ok, message) {
  connected = ok;
  const stopped = !!net?.stopped;
  $("connection-banner").hidden = !net?.credentials || ok;
  $("connection-banner").querySelector("span").textContent = stopped
    ? "Room unavailable. Choose another table."
    : "Connection interrupted. Your seat is reserved.";
  $("retry-btn").disabled = stopped;
  $("connection").textContent = connectionLabel(ok);
  $("connection").classList.toggle("warning", !ok);
  $("connection").title = !ok && message ? message : "";
  renderActions();
}
// Someone can leave or take a seat mid-match; tell the rest of the table.
function seatChange(before, after) {
  const underWay = [before?.stage, after.stage].every((s) => s === "playing");
  if (!underWay || before.code !== after.code) return "";
  const seat = after.members.findIndex(
    (m, i) => m && before.members[i] && m.name !== before.members[i].name,
  );
  if (seat < 0) return "";
  return `${after.members[seat].name} takes over from ${before.members[seat].name}.`;
}
function setOnline(data) {
  const changed =
    !room ||
    room.version !== data.room.version ||
    room.members.some(
      (m, i) =>
        m?.online !== data.room.members[i]?.online ||
        m?.bot !== data.room.members[i]?.bot,
    );
  const newcomer = seatChange(room, data.room);
  if (newcomer) toast(newcomer);
  room = data.room;
  room.clockReceivedAt = Date.now();
  mode = "online";
  paused = false;
  if (data.game) {
    const own = data.game.hand;
    game = {
      ...data.game,
      hands: data.game.counts.map((n, i) =>
        i === 0 ? own : Array(n).fill(null),
      ),
    };
  } else {
    game = new Game();
    game.names = [0, 1, 2, 3].map(
      (i) => room.members[(room.seat + i) % 4]?.name || "Open Seat",
    );
  }
  selected = new Set(
    [...selected].filter((id) => game.hands[0].some((c) => c.id === id)),
  );
  if (changed) render();
  connection(true);
}
function newNetwork() {
  net?.stop();
  net = new OnlineRoom(setOnline, connection);
  return net;
}
const AI_LEVEL_NAMES = {
  easy: "Beginner",
  normal: "Medium",
  hard: "Hard",
  expert: "Expert",
};
const aiLevelName = (level) => AI_LEVEL_NAMES[level] || "Medium";
// Online AI seats run on the server, which has no Neural AI, so a practice
// choice of Neural starts the room's picker at Expert instead.
const roomBotLevel = () =>
  botLevel ||
  (AI_LEVEL_NAMES[preferences.difficulty] ? preferences.difficulty : "expert");
const cardCount = (n) => `${n} card${n === 1 ? "" : "s"}`;
let botLevel = null;
function lobbySeatStatus(m, host) {
  if (m?.ai) return `AI · ${aiLevelName(m.level)}`;
  if (!m) return host ? "Invite a friend or add an AI" : "Invite a friend";
  if (m.ready) return "Ready to play";
  return m.online ? "Getting ready" : "Away · seat reserved";
}
function lobbySeatButtons(m, i, host) {
  if (i === room.seat)
    return '<button class="quiet" data-action="teams">Team Name & Icon</button>';
  if (m)
    return m.ai && host
      ? `<button class="quiet" data-remove-bot="${i}">Remove AI</button>`
      : "";
  const addAI = host
    ? `<button class="quiet" data-add-bot="${i}">Add AI</button>`
    : "";
  return `<button class="quiet" data-seat="${i}">Take Seat</button>${addAI}`;
}
function lobbySeatHTML(i) {
  const m = room.members[i],
    host = room.seat === room.host,
    mine = i === room.seat,
    token = identity.tokens()[(i - room.seat + 4) % 4];
  const name = m
    ? `<span translate="no">${escape(m.name)}</span>`
    : "Open Seat";
  return `<div class="lobby-seat ${mine ? "mine" : ""}">${m ? tokenHTML(token) : OPEN_SEAT_HTML}<div><b>${name}${mine ? " · You" : ""}</b><small>${lobbySeatStatus(m, host)}</small></div><div class="seat-buttons">${lobbySeatButtons(m, i, host)}</div></div>`;
}
function renderLobby() {
  if (room.spectator) {
    drawKeepingFocus(
      $("lobby"),
      `<div class="lobby-heading"><h1>Waiting for the Players</h1><p>You can watch the table without taking a seat.</p></div><div class="lobby-teams">${room.members.map((m, i) => `<div class="lobby-seat"><b translate="no">${m ? escape(m.name) : "—"}</b><span>${teamTitleHTML(i % 2)}</span><small>${m?.ready ? "Ready to play" : "Getting ready"}</small></div>`).join("")}</div>`,
    );
    return;
  }
  const allReady = room.members.every((m) => m?.ready);
  drawKeepingFocus(
    $("lobby"),
    `<div class="lobby-heading"><h1>Your table is waiting.</h1><p>Share the code. Take a seat opposite your partner.</p><p class="muted">Short on players? The host can fill any open seat with an AI.</p></div><div class="invite"><span>Room Code</span><strong>${room.code}</strong><button data-action="copy">Copy Invite Link</button></div><div class="lobby-teams"><div><h2>${lobbyTeamNameHTML(0)} <small>Seats 1 & 3</small></h2>${lobbySeatHTML(0)}${lobbySeatHTML(2)}</div><div><h2>${lobbyTeamNameHTML(1)} <small>Seats 2 & 4</small></h2>${lobbySeatHTML(1)}${lobbySeatHTML(3)}</div></div>${
      room.seat === room.host
        ? `<div class="bot-level"><label for="bot-level">AI Level for New Seats</label><select id="bot-level">${Object.entries(
            AI_LEVEL_NAMES,
          )
            .map(
              ([v, label]) =>
                `<option value="${v}" ${roomBotLevel() === v ? "selected" : ""}>${label}</option>`,
            )
            .join("")}</select></div>`
        : ""
    }<div class="lobby-bottom"><p>${room.members.filter(Boolean).length}/4 players<br><small>Rooms expire after 24 hours without a game action.</small></p><div class="actions"><button data-action="leave">Leave Room</button><button data-action="ready" ${busy ? "disabled" : ""}>${room.members[room.seat].ready ? "Not Ready" : "I’m Ready"}</button>${room.seat === room.host ? `<button class="gold-btn" data-action="start" ${!allReady || busy ? "disabled" : ""}>Start Match</button>` : '<span class="waiting-host">The host starts when everyone is ready.</span>'}</div></div>`,
  );
  const levelPicker = $("bot-level");
  if (levelPicker) levelPicker.onchange = (e) => (botLevel = e.target.value);
}
const tableId = () => room?.code || game.practiceId || "practice";
const usualTeam = (team) => {
  if (room?.spectator) return team ? "Team B" : "Team A";
  return team ? "Opponents" : "Your Team";
};
const teamTitle = (team) => identity.teamName(team) || usualTeam(team);
// A name someone chose is never translated.
const nameOrUsualHTML = (name, usual) =>
  name
    ? `<span translate="no">${escape(name)}</span>`
    : `<span>${usual}</span>`;
const teamTitleHTML = (team) =>
  nameOrUsualHTML(identity.teamName(team), usualTeam(team));
const lobbyTeamNameHTML = (team) =>
  nameOrUsualHTML(room.teamNames?.[team], team ? "Team B" : "Team A");
// Narrow screens have room for a chosen name or a single word.
const shortTeamHTML = (team) =>
  room?.spectator
    ? teamTitleHTML(team)
    : nameOrUsualHTML(identity.teamName(team), team ? "Them" : "Us");
function render() {
  scoreboard.observe();
  document.body.dataset.teamPerspective =
    room && !room.spectator && room.seat % 2 ? "b" : "a";
  turnClock.tick();
  selectionHistory.sync(`${mode}:${tableId()}:${game.round}`);
  preferences.observe();
  document.body.classList.toggle("spectating", !!room?.spectator);
  emotes.sync(room, game.practiceId);
  gestures.sync(room, {
    practiceId: game.practiceId,
    seated: !room?.spectator && game.phase !== "ready",
  });
  teamEditor.refresh();
  renderModeChrome();
  const lobby = mode === "online" && room?.stage === "lobby";
  $("lobby").hidden = !lobby;
  $("board").hidden = lobby;
  setScene(sceneNow(lobby));
  if (lobby) renderLobby();
  else renderBoard();
}
// Before a hand you face the moon window; to play, you look down at the table.
// The page opens on the right scene without any travel.
function openOn(scene) {
  document.body.dataset.scene = scene;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => (document.body.dataset.settled = "")),
  );
}
let takingSeat = false,
  cameraStopsAt = 0;
const cameraRemaining = () => Math.max(0, cameraStopsAt - Date.now());
const sceneNow = (lobby) => {
  if (takingSeat) return "table";
  return lobby || game.phase === "ready" ? "title" : "table";
};
function setScene(scene) {
  if (!("settled" in document.body.dataset)) return openOn(scene);
  if (document.body.dataset.scene === scene) return;
  const table = document.querySelector(".table");
  glideTable(table.querySelector(".table-surface"), () => {
    document.body.dataset.scene = scene;
  });
  if (reducedMotion()) return;
  cameraStopsAt = Date.now() + GLIDE;
  markFor(table, "arriving", GLIDE);
}
// Keeps a class on an element for a moment.
const markTimers = new Map();
function markFor(el, name, duration) {
  clearTimeout(markTimers.get(name));
  el.classList.add(name);
  markTimers.set(
    name,
    setTimeout(() => el.classList.remove(name), duration),
  );
}
async function takeYourSeat() {
  if (document.body.dataset.scene === "table") return;
  takingSeat = true;
  setScene("table");
  await new Promise((resolve) => setTimeout(resolve, cameraRemaining()));
  takingSeat = false;
}
function renderModeChrome() {
  const online = mode === "online",
    watching = !!room?.spectator;
  $("mode-label").textContent = watching
    ? "Spectating"
    : online
      ? "Online 2v2"
      : "AI Practice";
  for (const [id, chosen] of [
    ["practice-mode", mode === "practice"],
    ["online-mode", online],
  ]) {
    $(id).classList.toggle("chosen", chosen);
    $(id).setAttribute("aria-pressed", String(chosen));
  }
  $("room-btn").hidden = !online;
  $("teams-btn").hidden = watching;
  for (const button of document.querySelectorAll(".team-name"))
    button.disabled = watching;
  $("new-btn").textContent = watching
    ? "Stop Watching"
    : online
      ? "Leave Room"
      : "New Game";
}
function renderBoard() {
  renderScores();
  const tokens = identity.tokens();
  for (let p = 0; p < 4; p++) renderSeat(p, tokens[p]);
  renderHand();
  $("hand-count").textContent =
    game.phase === "ready"
      ? "27 cards to begin"
      : cardCount((partnerCards() ?? game.hands[0]).length);
  $("sort-select").disabled = $("stack-btn").disabled = game.phase === "ready";
  document.querySelector(".table").dataset.phase = game.phase;
  centerView()($("table-center"));
  $("status").classList.toggle("warning", canPlay() || owesTribute());
  animateTributes();
  renderPracticeControls();
  $("organize-btn").disabled = !game.hands[0].length || game.phase === "ready";
  renderTakeBack();
  const latestPlay = game.playedCards?.at(-1);
  savePractice();
  renderSpectatorLabels();
  playedHistory.refresh();
  renderActions();
  recordHandEnd();
  tableNews.observe(game, callToAct());
  if (!room?.spectator) handReview.observe();
  animateNewPlay(latestPlay);
}
// What the player should do now, as spoken to screen readers.
const callToAct = () =>
  canPlay() || owesTribute() || ENDED.includes(game.phase) ? statusText : "";
function renderScores() {
  $("our-level").textContent = rankName(game.levels[0]);
  $("their-level").textContent = rankName(game.levels[1]);
  flashLevels();
  $("our-names").innerHTML =
    `<span>${room?.spectator ? escape(playerName(0)) : "You"}</span> & <span translate="no">${escape(playerName(2))}</span>`;
  $("their-names").textContent = `${playerName(1)} & ${playerName(3)}`;
  $("round").textContent = `Hand ${Math.max(1, game.round)}`;
  $("level-label").textContent = `Playing Level ${rankName(game.level)}`;
  $("wild-label").textContent = `${rankName(game.level)}♥ is wild`;
}

// Each seat around the table: name, cards left, finish place, its play in
// the current trick and any tribute marker.
const seatMember = (p) => room?.members[(room.seat + p) % 4];
const cardsLeft = (p) => cardsLeftIn(game, p);
const isAiSeat = (p) => (mode === "practice" ? p !== 0 : !!seatMember(p)?.bot);
const FINISH_PLACES = ["1st", "2nd", "3rd", "4th"];
// A seat's badge, card back, trick play and tribute chip are created on first use.
function seatPart(el, className, tag = "span") {
  const selector = "." + className.split(" ").at(-1);
  let part = el.querySelector(selector);
  if (!part) {
    part = document.createElement(tag);
    part.className = className;
    el.append(part);
  }
  return part;
}
// "You" is translated; the names people chose are not.
const nameHTML = (p) =>
  p === 0 && !room?.spectator
    ? "<span>You</span>"
    : `<span translate="no">${escape(playerName(p))}</span>`;
function seatNameHTML(p) {
  const seated = !room?.spectator;
  const name = nameHTML(p);
  return (
    name + (p === 2 && seated ? '<span class="partner-tag">Partner</span>' : "")
  );
}
function seatNote(p) {
  if (seatMember(p)?.bot) return " · AI";
  return room && !seatMember(p)?.online ? " · Away" : "";
}
function seatCaption(p, place) {
  if (place >= 0) return `${FINISH_PLACES[place]} place`;
  if (game.phase === "ready") return p === 0 ? "Your seat" : "27 cards";
  return `${cardCount(cardsLeft(p))}${seatNote(p)}`;
}
function renderSeatBadge(el, text) {
  const badge = seatPart(el, "seat-status");
  badge.textContent = text;
  badge.hidden = !text;
}
// The seat holds as many backs as the player has cards, spread like a hand.
const MAX_FAN = 78,
  FAN_STEP = 6;
function drawFan(fan, count) {
  if (fan.childElementCount === count) return;
  fan.innerHTML = '<i class="card-back"></i>'.repeat(count);
  const step = Math.min(FAN_STEP, MAX_FAN / Math.max(1, count - 1));
  [...fan.children].forEach((back, i) =>
    back.style.setProperty("--lean", `${(i - (count - 1) / 2) * step}deg`),
  );
}
function renderSeatFan(el, p) {
  const fan = seatPart(el, "seat-fan", "div");
  fan.setAttribute("aria-hidden", "true");
  const yours = p === 0 && !room?.spectator;
  fan.hidden = yours || game.phase === "ready" || !cardsLeft(p);
  drawFan(fan, fan.hidden ? 0 : cardsLeft(p));
}
// What this seat did in the current trick, so the whole trick can be read
// at a glance rather than only the play on top.
function renderSeatPlay(el, p, owner) {
  const seatPlay = seatPart(el, "seat-play");
  const lastMove = game.phase === "playing" ? game.lastMoves?.[p] || "" : "";
  const shown = lastMove && lastMove !== "Finished" && !owner ? lastMove : "";
  if (seatPlay.textContent !== shown) seatPlay.textContent = shown;
  seatPlay.hidden = !shown;
  seatPlay.classList.toggle("is-pass", lastMove === "Pass");
}
function renderTributeChip(el, p) {
  const tribute = seatPart(el, "tribute-chip");
  const marker = tributeMarker(p);
  if (tribute.dataset.marker !== marker) {
    tribute.dataset.marker = marker;
    tribute.innerHTML = marker;
  }
  tribute.hidden = !marker;
  tribute.classList.toggle("is-none", marker.includes(">No Tribute<"));
}
// Few cards left: a player close to going out deserves attention. The seat
// lights up once as they get there, and the colored count stays.
function renderCardWarning(el, p) {
  const stage = lowCardStage(game, p);
  const hand = `${game.practiceId ?? room?.code}:${game.round}`;
  const sameHand = el.dataset.warnedHand === hand;
  if (sameHand && stage > Number(el.dataset.cardWarning))
    flagLowCards(el.querySelector(".nameplate"));
  el.dataset.warnedHand = hand;
  el.dataset.cardWarning = stage;
  el.classList.toggle("low-cards", stage > 0);
  el.classList.toggle("critical-cards", stage > 1);
}
function renderSeat(p, token) {
  const el = $(`player-${p}`),
    seatStatus = tableStatus(game, p),
    place = seatStatus.place,
    onTurn = game.phase === "playing" && game.turn === p;
  el.dataset.team = p % 2 ? "b" : "a";
  el.title = identity.teamName(p % 2) ? "" : usualTeam(p % 2);
  el.querySelector(".seat-token").dataset.token = token;
  el.classList.toggle("table-owner", seatStatus.owner);
  el.classList.toggle("has-passed", seatStatus.passed && place < 0);
  renderSeatBadge(el, seatStatus.label);
  el.classList.toggle("active", onTurn);
  // A soft pulse shows when an AI seat is choosing its move.
  el.classList.toggle("thinking", isAiSeat(p) && !paused && onTurn);
  el.querySelector("b").innerHTML = seatNameHTML(p);
  renderSeatFan(el, p);
  const caption = el.querySelector("small");
  caption.textContent = seatCaption(p, place);
  caption.classList.toggle("finish-place", place >= 0);
  renderSeatPlay(el, p, seatStatus.owner);
  renderTributeChip(el, p);
  renderCardWarning(el, p);
  caption.dataset.place = place >= 0 ? place + 1 : "";
}

// The middle of the table, by stage of the hand.
function centerView() {
  if (room?.stage === "closed") return renderClosedRoom;
  if (["round-over", "game-over"].includes(game.phase))
    return finalPlayShowing() ? renderFinalPlay : renderResult;
  if (game.phase === "tribute") return renderTributeCenter;
  return game.phase === "playing" ? renderPlayingCenter : renderWelcome;
}
function renderClosedRoom(center) {
  center.innerHTML =
    '<p class="table-title">Everyone has left this table.</p><p class="table-subtitle">Create another room to play again.</p><button class="gold-btn" data-action="another-room">Find a New Table</button>';
  status("This match has ended. You can start a new room or practice.");
}
// Counted when the hand ends, whether or not the results are opened.
function recordHandEnd() {
  if (!ENDED.includes(game.phase) || countedHand === finalPlayKey()) return;
  countedHand = finalPlayKey();
  savePref("guandan-hands", String(handsPlayed() + 1));
  if (mode === "practice" && !game.daily) recordPracticeMatch();
}
function recordPracticeMatch() {
  if (game.phase !== "game-over" || game.__statsRecorded) return;
  game.__statsRecorded = true;
  stats.record(game.result.winner === 0);
  savePractice();
}
const handsPlayed = () => Number(loadPref("guandan-hands", "0")) || 0;
// The first few hands get fuller explanations of what can be played.
const LEARNING_HANDS = 3;
const isLearning = () => handsPlayed() < LEARNING_HANDS;
const WINNER_LINES = {
  hand: {
    watching: ["Team A wins the hand.", "Team B wins the hand."],
    seated: ["Your team wins the hand.", "Your opponents win the hand."],
  },
  match: {
    watching: ["Team A wins the match!", "Team B wins the match!"],
    seated: ["You won the match!", "Your opponents won the match."],
  },
};
function winnerLine({ winner, gameWon }) {
  const prize = gameWon ? "match" : "hand";
  if (!room?.spectator) return WINNER_LINES[prize].seated[winner];
  const name = identity.teamName(winner);
  if (!name) return WINNER_LINES[prize].watching[winner];
  return `${escape(name)} wins the ${prize}${gameWon ? "!" : "."}`;
}
function resultSubtitle(result) {
  if (result.gameWon) return "Winning a hand at Ace wins it all.";
  return `1st & ${FINISH_PLACES[result.partnerPlace - 1]} · Now on ${rankName(game.levels[result.winner])}`;
}
const reviewButtonHTML = () =>
  !room?.spectator && handReview.available()
    ? '<button data-action="review-hand">Review This Hand</button>'
    : "";
function nextHandHTML(result) {
  if (!canDeal())
    return '<p class="table-subtitle">Waiting for the host to deal.</p>';
  return `<button id="next-btn" class="gold-btn">${result.gameWon ? "Play Again" : "Deal Next Hand"}</button>`;
}
function resultStatus(result) {
  if (result.demotion) return "The failed Ace team returns to level 2.";
  const finish =
    result.partnerPlace === 2 ? "double-up" : `1–${result.partnerPlace}`;
  const outcome = result.gameWon
    ? "Match complete."
    : `Winning promotion: +${result.delta}.`;
  return `A ${finish} finish. ${outcome}`;
}
// The play that ended the hand stays face up until the player moves on to
// the results, so the finish is seen rather than skipped past.
let resultsSeenFor = null;
let countedHand = null,
  celebratedMatch = null;
const finalPlayKey = () => `${handContext()}:${playsMade()}`;
const finalPlayShowing = () =>
  !!game.trick && resultsSeenFor !== finalPlayKey();
function finishingOrder(result) {
  return result.order.map((p, i) => `${i + 1}. ${playerName(p)}`).join(" · ");
}
function renderFinalPlay(center) {
  const result = game.result;
  drawTrick(
    center,
    `${trickHTML()}<p class="table-subtitle">${winnerLine(result)}</p><button class="gold-btn" data-action="see-results">See Results</button>`,
  );
  $("last-action").textContent = finishingOrder(result);
  status(`${playerName(game.trick.player)} played the last cards of the hand.`);
}
function showResults() {
  resultsSeenFor = finalPlayKey();
  renderBoard();
  $("next-btn")?.focus();
}
function renderResult(center) {
  const result = game.result;
  if (game.daily) return renderDailyResult(center, result);
  center.innerHTML = `<p class="table-title${result.gameWon ? " match-won" : ""}">${winnerLine(result)}</p><p class="table-subtitle">${resultSubtitle(result)}</p>${levelSummary(result)}<div class="start-actions">${nextHandHTML(result)}${reviewButtonHTML()}${result.gameWon ? '<button data-action="scoreboard">Scoreboard</button>' : ""}</div>`;
  walkTheClimb(center.querySelector(".climb"), result);
  celebrate(result);
  $("last-action").textContent = finishingOrder(result);
  status(resultStatus(result));
}
// The tokens walk once per hand; a redraw finds them already in place.
let climbedFor = null;
function walkTheClimb(climb, result) {
  const fresh = climbedFor !== finalPlayKey() && !reducedMotion();
  climbedFor = finalPlayKey();
  placeClimbers(climb, game.levels, fresh ? result.levelsBefore : null);
}
function celebrate(result) {
  const yours = result.gameWon && result.winner === 0 && !room?.spectator;
  if (!yours || celebratedMatch === finalPlayKey()) return;
  celebratedMatch = finalPlayKey();
  confettiOver(document.querySelector(".table"));
}
function renderTributeCenter(center) {
  const owes = owesTribute();
  center.innerHTML = `<p class="table-title">A little give and take.</p><p class="table-subtitle">${owes ? "Select a card of 10 or lower to return." : "Waiting for tribute returns."}</p>`;
  status(
    owes
      ? `Return one card to ${playerName(game.returns[0].to)}.`
      : "Your hand is ready. Waiting for the other players to return tribute.",
  );
  $("last-action").textContent = "The highest tribute payer will lead.";
}
// Level-rank hearts played as other cards, e.g. "2♥ → 9♠".
const wildDeclarations = (m) =>
  m.cards.flatMap((c, i) =>
    wild(c, game.level) && m.as[i].r !== c.r
      ? [`${rankName(c.r)}♥ → ${rankName(m.as[i].r)}${m.as[i].s}`]
      : [],
  );
const playedCardsHTML = (move) =>
  `<div class="played-cards" data-count="${move.cards.length}">${move.cards.map((c) => cardsHTML(c)).join("")}</div>`;
// The play that was just beaten stays in sight under the one that beat it.
function beatenPlayHTML() {
  const [below, top] = (game.playedCards || []).slice(-2);
  if (!top || top.led !== false) return "";
  return `<div class="beaten-play" aria-hidden="true">${playedCardsHTML(below.move)}</div>`;
}
function trickHTML() {
  const { player, move } = game.trick;
  return `<div class="trick">${beatenPlayHTML()}${playedCardsHTML(move)}</div><p class="played-by" data-team="${player % 2 ? "b" : "a"}"><b>${nameHTML(player)}</b> <button type="button" class="combo-name${move.bomb ? " bomb-label" : ""}" data-action="combinations" data-combination="${move.type}" title="See what beats this">${label(move)}</button></p>`;
}
// Redrawn only when the trick changes, so a play still flying in is not cut short.
let drawnTrick = "";
const trickContext = () => `${handContext()}:${playsMade()}`;
function drawTrick(center, html) {
  drawnTrick = trickContext();
  if (center.dataset.trick !== html || !center.querySelector(".played-cards"))
    center.innerHTML = html;
  center.dataset.trick = html;
}
function renderTrick(center) {
  const m = game.trick.move;
  drawTrick(center, trickHTML());
  const subs = wildDeclarations(m);
  if (subs.length)
    $("last-action").textContent = `Declared: ${subs.join(" · ")}`;
  else
    $("last-action").innerHTML =
      `<span>${game.passes} / 3</span> <span>Passes</span>`;
}
function lastPlayHTML() {
  const last = game.playedCards?.at(-1);
  if (!last) return "";
  return `<p class="previous-trick"><span>Last Play</span>: ${nameHTML(last.player)} · <span>${label(last.move)}</span></p>`;
}
// Three passes win the trick: its cards leave the table with the winner.
function sweepWonTrick(center) {
  const pile = center.querySelector(".trick"),
    winner = game.playedCards?.at(-1)?.player;
  if (pile && winner !== undefined && drawnTrick === trickContext())
    sweepPile(pile, seatPoint(winner));
}
function renderOpenLead(center) {
  sweepWonTrick(center);
  const yours = game.turn === 0 && !room?.spectator;
  center.innerHTML = `<p class="table-title">${yours ? "The table is yours." : `${escape(playerName(game.turn))} has the lead.`}</p><p class="table-subtitle">A fresh trick. Any legal combination.</p>${lastPlayHTML()}`;
  $("last-action").textContent =
    `Level Team: ${teamTitle(game.declarer)} · Level ${rankName(game.level)}`;
}
const leadStatus = () =>
  isLearning()
    ? "You have the lead. Play any combination; low cards are a good start."
    : "Your lead. Play any legal combination.";
function playingStatus() {
  if (game.turn !== 0)
    return `${playerName(game.turn)} ${mode === "online" ? "is up." : "is thinking…"}`;
  return game.trick ? answerStatus() : leadStatus();
}
function answerStatus() {
  if (nothingBeats()) return "Nothing in your hand beats this, so it’s a pass.";
  if (game.trick.player === 2 && !room?.spectator)
    return "Your partner is winning this trick. Pass to let it stand, or play over it.";
  const { type, bomb } = game.trick.move;
  if (isLearning() && !bomb)
    return `Play a higher ${type.toLowerCase()} or a bomb, or pass.`;
  return `Your turn. Beat the ${type.toLowerCase()} or pass.`;
}
// Said once, on the player's first turn ever.
function dragTip() {
  if (!canPlay() || loadPref("guandan-drag-tip", "")) return;
  savePref("guandan-drag-tip", "shown");
  toast("Tip: drag across your cards to pick several at once.");
}
// Said once, a little into a hand, while someone else is thinking.
const PLAYS_BEFORE_SEAT_TIP = 6;
function seatTip() {
  if (
    canPlay() ||
    room?.spectator ||
    !preferences.gestures ||
    playsMade() < PLAYS_BEFORE_SEAT_TIP ||
    loadPref("guandan-seat-tip", "")
  )
    return;
  savePref("guandan-seat-tip", "shown");
  toast("Tip: choose another player to send flowers or throw an egg.");
}
function renderPlayingCenter(center) {
  if (game.trick) renderTrick(center);
  else renderOpenLead(center);
  status(playingStatus());
  dragTip();
  seatTip();
}
const WELCOME_HAND = [10, 11, 12, 13, 14].map((r) => ({ r, s: "♥" }));
const isNewcomer = () =>
  !handsPlayed() && !stats.get().matches && !loadPref("guandan-tutorial", "");
const WELCOME_BUTTONS = {
  learn: '<button id="tutorial-btn">Learn to Play</button>',
  deal: '<button id="start-btn">Deal a Practice Hand</button>',
  daily: '<button data-action="daily">Today’s Deal</button>',
  friends: HAS_ROOMS
    ? '<button data-action="play-online">Play with Friends</button>'
    : "",
};
// Someone new is offered the lessons first; everyone else goes to the cards.
function welcomeButtons() {
  const order = isNewcomer()
    ? ["learn", "deal", "daily", "friends"]
    : ["deal", "friends", "daily", "learn"];
  return order
    .map((name) => WELCOME_BUTTONS[name])
    .join("")
    .replace("<button", '<button class="gold-btn"');
}
function pastMatches() {
  const { matches, wins } = stats.get();
  return matches
    ? `You have won ${wins} of ${matches} practice matches.`
    : "108 Cards · 4 Players · 2 Teams";
}
// Set while a saved online seat is being found again.
let returning = false;
function renderWelcome(center) {
  if (returning) {
    center.innerHTML = '<p class="table-title">Returning to your table…</p>';
    return;
  }
  center.innerHTML = `<div class="welcome-hand" aria-hidden="true" translate="no">${WELCOME_HAND.map((c) => cardHTML(c)).join("")}</div><div class="start-actions">${welcomeButtons()}</div><p class="table-subtitle welcome-line">Empty your hand before the other pair does, and climb from level 2 to Ace.</p>`;
  $("last-action").textContent = pastMatches();
  status(
    HAS_ROOMS
      ? "Play with an AI partner, or invite friends to an online table."
      : "Your partner sits across the table and is played by AI.",
  );
}

const toolHTML = (icon, text) => `${tableIcons[icon]}<span>${text}</span>`;
for (const [id, icon, text] of [
  ["takeback-btn", "takeBack", "Take Back"],
  ["played-btn", "cards", "Played Cards"],
  ["menu-btn", "menu", "Menu"],
])
  $(id).innerHTML = toolHTML(icon, text);
$("turn-clock-btn").insertAdjacentHTML("afterbegin", tableIcons.timer);
const PAUSED_NOTICE = "Practice paused. Resume when you are ready.";
function renderPracticeControls() {
  const practice = mode === "practice";
  $("pause-btn").hidden = !practice || game.phase !== "playing";
  $("pause-btn").innerHTML = toolHTML(
    paused ? "play" : "pause",
    paused ? "Resume" : "Pause",
  );
  $("pause-btn").setAttribute("aria-pressed", String(paused));
  $("daily-switch").hidden = !practice;
  $("daily-switch").textContent = game.daily
    ? "Back to Practice"
    : "Today’s Deal";
  $("practice-notice").hidden = !practice || game.phase === "ready";
  $("practice-notice").textContent = paused
    ? PAUSED_NOTICE
    : "Practice saved on this device.";
  if (paused) status(PAUSED_NOTICE);
}
const currentSession = () => (game.daily ? dailySession : session);
function savePractice() {
  if (mode !== "practice") return;
  if (game.phase !== "ready")
    savePref("guandan-table", game.daily ? "daily" : "practice");
  const saved = currentSession().save(game);
  if (!paused && !saved)
    $("practice-notice").textContent = "Practice · Session Only";
}
function renderSpectatorLabels() {
  const watching = !!room?.spectator;
  if (watching) {
    status("Watching live · All hands are private.");
    $("hand-count").textContent = "Spectator";
  }
  document.querySelectorAll(".team-title").forEach((title, team) => {
    draw(title, teamTitleHTML(team));
  });
  document.querySelectorAll(".team-short").forEach((title, team) => {
    draw(title, shortTeamHTML(team));
  });
  $("hand-title").firstChild.textContent = `${handTitle()} `;
}
function handTitle() {
  if (room?.spectator) return "Live Table";
  return partnerCards() ? `${playerName(2)}’s Hand` : "Your Hand";
}
// A new play flies onto the table from the seat that made it, or from the
// cards' own places in your hand (not on first load, nor under reduced motion).
let ownPlayOrigins = null;
function rememberOwnPlay() {
  ownPlayOrigins = new Map(
    [...selected].map((id) => {
      const card = document.querySelector(
        `#hand [data-card="${CSS.escape(id)}"]`,
      );
      return [id, card && centreOf(card)];
    }),
  );
}
// Phones leave your own seat out, so your hand stands in for it.
function seatPoint(p) {
  const seat = $(`player-${p}`);
  return centreOf(seat.offsetWidth ? seat : $("hand"));
}
function playOrigins(latestPlay) {
  const fromSeat = [seatPoint(latestPlay.player)];
  if (latestPlay.player !== 0 || !ownPlayOrigins) return [fromSeat, 0.45];
  const fromHand = latestPlay.move.cards.map(
    (c) => ownPlayOrigins.get(c.id) || fromSeat[0],
  );
  return [fromHand, 1.1];
}
function animateNewPlay(latestPlay) {
  const nextVisual = `${mode}:${tableId()}:${game.round}:${game.playedCards?.length || 0}`;
  if (visualSignature === nextVisual) return;
  const initial = !visualSignature;
  visualSignature = nextVisual;
  if (initial || !latestPlay || !game.trick) return;
  const [origins, scale] = playOrigins(latestPlay);
  ownPlayOrigins = null;
  flyPlayIn(
    [...$("table-center").querySelectorAll(".trick > .played-cards .card")],
    origins,
    scale,
    !!latestPlay.move.bomb,
  );
}
// Both teams' levels after a hand, with the winners' promotion called out.
// Only the old Ace declarers can be demoted. Winners otherwise climb to at
// least 3, so a winner on 2 means the winners themselves were demoted.
function demotedTeam(result) {
  if (!result.demotion) return -1;
  return game.levels[result.winner] === 2 ? result.winner : 1 - result.winner;
}
function levelChange(t, result, demoted) {
  if (demoted === t) return "Back to 2";
  if (result.winner !== t) return "";
  return result.gameWon ? "Match Won" : `+${result.delta}`;
}
// Both levels are shown when one changed, so the climb can be seen.
function levelStep(t, result) {
  const now = rankName(game.levels[t]),
    before = result.levelsBefore && rankName(result.levelsBefore[t]);
  if (!before || before === now) return now;
  return `<s>${before}</s><i aria-hidden="true">→</i>${now}`;
}
function levelSummary(result) {
  const demoted = demotedTeam(result);
  const team = (t) => {
    const won = result.winner === t,
      change = levelChange(t, result, demoted);
    return `<div class="level-result ${won ? "won" : ""}" data-team="${t ? "b" : "a"}"><span>${teamTitleHTML(t)}</span><strong translate="no">${levelStep(t, result)}</strong>${change ? `<em>${change}</em>` : ""}</div>`;
  };
  return `<div class="level-results">${team(0)}${team(1)}</div>${climbHTML(game.levels)}`;
}
// Briefly highlight a team level that just changed.
let shownLevels = null;
function flashLevels() {
  const now = `${game.levels[0]}:${game.levels[1]}`;
  if (shownLevels && shownLevels !== now) {
    const [a, b] = shownLevels.split(":").map(Number);
    [
      [$("our-level"), a !== game.levels[0]],
      [$("their-level"), b !== game.levels[1]],
    ].forEach(([el, changed]) => {
      if (!changed) return;
      el.classList.remove("level-changed");
      void el.offsetWidth;
      el.classList.add("level-changed");
    });
  }
  shownLevels = now;
}
// Once you are out you look on with your partner until the hand ends.
function partnerCards() {
  const out = game.phase === "playing" && !game.hands[0].length;
  if (!out || room?.spectator) return null;
  return (room ? game.partnerHand : game.hands[2]) ?? null;
}
function partnerHandHTML() {
  const cards = partnerCards();
  if (!cards) return "";
  const viewOnly = (c) => cardHTML(c, { level: game.level });
  const inOrder = arrange(cards, game.level, stacked ? "rank" : sortMode);
  return stacked
    ? stacksHTML(rankStacks(inOrder), viewOnly)
    : inOrder.map(viewOnly).join("");
}
function handHTML() {
  if (ENDED.includes(game.phase) && !game.hands[0].length) return "";
  if (game.phase === "ready")
    return '<div class="empty-hand">Your cards appear here after the deal.</div>';
  return (
    grouping.renderHand() ||
    partnerHandHTML() ||
    '<div class="empty-hand">You’re out. Cheer on your partner.</div>'
  );
}
// The card or group name that had focus, found again after a redraw.
function focusedHandSelector() {
  const data = document.activeElement?.dataset;
  if (data?.card) return `[data-card="${CSS.escape(data.card)}"]`;
  return data?.pickGroup
    ? `[data-pick-group="${CSS.escape(data.pickGroup)}"]`
    : null;
}
// The longest row when a hand is split evenly into at most this many rows.
const cardsPerRow = (count, longest, rows) =>
  Math.ceil(count / Math.min(rows, Math.ceil(count / longest)));
// Card count drives the overlap that keeps the hand on the table (table.css).
function fitHand(hand) {
  const stackCount = hand.querySelectorAll(":scope > .rank-stack").length;
  hand.classList.toggle("stacked", stackCount > 0);
  const count = Math.max(
    1,
    stackCount || hand.querySelectorAll(".card").length,
  );
  hand.style.setProperty("--n", count);
  hand.style.setProperty("--two-rows", cardsPerRow(count, 10, 2));
  hand.style.setProperty("--three-rows", cardsPerRow(count, 8, 3));
}
// Redraws the hand when it changed, returning where each card sat before.
function writeHand(html) {
  const hand = $("hand");
  if (isDrawn(hand, html)) return null;
  const before = cardPositions(hand);
  draw(hand, html);
  return before;
}
function renderHand() {
  const hand = $("hand");
  if (room?.spectator) {
    writeHand(
      '<div class="empty-hand">Spectating · All hands are private. Watch the table and Played Cards.</div>',
    );
    return;
  }
  const selector = focusedHandSelector();
  const before = writeHand(handHTML());
  showSelected();
  hand.classList.toggle("partner-hand", !!partnerCards());
  fitHand(hand);
  setCardTabStops();
  if (!animateDeal()) glideHand(hand, before);
  if (selector)
    document.querySelector(selector)?.focus({ preventScroll: true });
}
// A new deal travels from the middle of the table to every seat once per
// hand; the other seats count up to their 27 cards as theirs arrive.
const CARDS_PER_SEAT = 27;
let dealtKey = null,
  dealEndsAt = 0;
const dealRemaining = () => Math.max(0, dealEndsAt - Date.now());
// The count stops at the seat's real hand size, which tribute can change.
function countSeatUp(seat, count) {
  if (seat === 0 || !freshDeal()) return;
  const shown = count < CARDS_PER_SEAT ? count : cardsLeft(seat);
  $(`player-${seat}`).querySelector("small").textContent = cardCount(shown);
  drawFan($(`player-${seat}`).querySelector(".seat-fan"), shown);
}
// Only a hand dealt while you watch: not one restored on page load, joined
// mid-way, or already under way.
const freshDeal = () =>
  game.phase !== "ready" &&
  !game.playedCards?.length &&
  game.hands[0].length >= 20;
function animateDeal() {
  const key = `${mode}:${tableId()}:${game.round}`;
  if (key === dealtKey) return false;
  const firstLook = dealtKey === null;
  dealtKey = key;
  if (firstLook || !freshDeal()) return false;
  tributesShown = { hand: handContext(), count: 0 };
  const wait = cameraRemaining();
  if (dealDuration(CARDS_PER_SEAT)) {
    dealEndsAt = Date.now() + wait + dealDuration(CARDS_PER_SEAT);
    markFor(document.querySelector(".table"), "dealing", dealRemaining());
    [1, 2, 3].forEach((p) => countSeatUp(p, 0));
  }
  dealToTable({
    deck: $("table-center"),
    seats: [0, 1, 2, 3].map((p) => p && dealTarget(p)),
    handCards: dealOrder([...$("hand").querySelectorAll(".card")]),
    cardsPerSeat: CARDS_PER_SEAT,
    onLand: countSeatUp,
    wait,
  });
  return true;
}
// Tribute travels face up from the seat that pays to the seat that receives.
let tributesShown = { hand: null, count: 0 };
function animateTributes() {
  const moved = (game.tributes || []).filter((t) => t.card);
  // A hand opened midway has already seen its tribute change hands.
  const count =
    tributesShown.hand === handContext()
      ? Math.min(tributesShown.count, moved.length)
      : moved.length;
  tributesShown = { hand: handContext(), count: moved.length };
  if (reducedMotion()) return;
  for (const { card, from, to } of moved.slice(count)) {
    const wait = dealRemaining();
    flyTribute({
      html: cardHTML(card, { level: game.level }),
      from: seatPoint(from),
      to: seatPoint(to),
      wait,
    });
    dealEndsAt = Date.now() + wait + TRIBUTE_STEP;
  }
}
// Card backs land in the seat's own fan when it shows one.
function dealTarget(p) {
  const seat = $(`player-${p}`);
  const fan = seat.querySelector(".seat-fan");
  return fan && !fan.hidden && fan.offsetWidth ? fan : seat;
}
// Your cards arrive in a shuffled order, as a real deal would bring them.
function dealOrder(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
function showSelected() {
  document.querySelectorAll("[data-card]").forEach((card) => {
    const chosen = selected.has(card.dataset.card);
    card.classList.toggle("selected", chosen);
    card.setAttribute("aria-pressed", String(chosen));
  });
}
function renderSelection() {
  showSelected();
  renderActions();
}
let declarationHTML = "";
// When the selected cards can be read more than one way, choose which to play.
function renderDeclaration(legal) {
  if (!legal.some((m) => m.key === declared)) declared = legal[0]?.key || "";
  $("declaration").hidden = legal.length < 2 || owesTribute();
  const choices = legal
    .map(
      (m) =>
        `<option value="${m.key}" ${m.key === declared ? "selected" : ""}>${declarationLabel(m)}</option>`,
    )
    .join("");
  if (choices !== declarationHTML) {
    $("declaration").innerHTML = choices;
    declarationHTML = choices;
  }
}
function playDisabled(legal) {
  if (busy || (mode === "online" && !connected)) return true;
  if (room?.stage === "closed") return true;
  return owesTribute() ? !tributeReady() : !canPlay() || !legal.length;
}
function playButtonLabel() {
  if (busy) return "Sending…";
  if (owesTribute()) return "Return Card";
  if (!selected.size) return "Play Cards";
  return `Play ${selected.size} card${selected.size > 1 ? "s" : ""}`;
}
function renderActionButtons(legal) {
  $("clear-btn").disabled = !selected.size || busy;
  $("undo-selection").disabled = !selectionHistory.stack.length || busy;
  $("hint-btn").disabled = !canPlay() || nothingBeats();
  $("pass-btn").classList.toggle("gold-btn", nothingBeats());
  $("pass-btn").disabled = !canPlay() || !game.trick;
  $("play-btn").disabled = playDisabled(legal);
  $("play-btn").textContent = playButtonLabel();
}
const actionFeedback = () =>
  playFeedback({
    phase: game.phase,
    paused,
    connected: mode !== "online" || connected,
    closed: room?.stage === "closed",
    busy,
    tribute: owesTribute(),
    turn: game.turn,
    remaining: game.hands[0].length,
    partner: partnerCards() ? playerName(2) : "",
    watching: !!room?.spectator,
  });
function selectionLabel(legal, feedback) {
  if (!selected.size) return feedback.help;
  if (owesTribute())
    return tributeReady()
      ? "Ready to return this card."
      : "Return a card of 10 or lower.";
  if (legal.length)
    return label(legal.find((m) => m.key === declared) || legal[0]);
  return explainSelection(selectedCards(), game.level, game.trick?.move);
}
function dimIdleCards() {
  const { idle } = yourAnswers();
  for (const card of document.querySelectorAll(
    "#hand [data-card], #grouped-cards [data-card]",
  ))
    markIdle(card, preferences.dimming && idle.has(card.dataset.card));
  $("hand").classList.toggle("answering", preferences.dimming && idle.size > 0);
}
function markIdle(card, idle) {
  if (card.hasAttribute("data-idle") === idle) return;
  card.toggleAttribute("data-idle", idle);
  if (idle) card.setAttribute("aria-description", "Can’t beat this play");
  else card.removeAttribute("aria-description");
}
function renderActions() {
  grouping.refreshControls();
  dimIdleCards();
  const legal = legalSelection();
  renderDeclaration(legal);
  renderActionButtons(legal);
  const feedback = actionFeedback();
  $("turn-indicator").textContent = feedback.label;
  $("turn-indicator").dataset.state = feedback.state;
  $("selection-label").textContent = selectionLabel(legal, feedback);
  const bar = document.querySelector(".action-bar");
  bar.dataset.state = feedback.state;
  bar.dataset.choosing = String(selected.size > 0);
}
// The Neural AI's numbers load on first use. Until they arrive no AI turn is
// scheduled; if they cannot load, Expert plays in its place.
let neuralAI = null,
  neuralState = "idle";
window.addEventListener("online", () => {
  if (neuralState === "failed") neuralState = "idle";
});
function neuralReady() {
  if (
    game.daily ||
    !preferences.usesNeural ||
    neuralAI ||
    neuralState === "failed"
  )
    return true;
  if (neuralState === "idle") {
    neuralState = "loading";
    loadRefined().then(
      (ai) => {
        neuralAI = ai;
        neuralState = "ready";
        schedule();
      },
      () => {
        neuralState = "failed";
        toast(
          "The Neural AI could not load, so Expert is playing instead. Reload to try again.",
        );
        schedule();
      },
    );
  }
  return false;
}
function practiceMove(p) {
  const level = game.daily ? DAILY_AI_LEVEL : preferences.levelFor(p);
  if (level !== "neural") return chooseAI(game, p, level);
  return neuralAI
    ? chooseRefined(neuralAI, game, p)
    : chooseAI(game, p, "expert");
}
// After a tribute, Neural hands back the card its plan can best spare.
function practiceReturn(hand, received, level, seat) {
  const choose =
    preferences.levelFor(seat) === "neural"
      ? chooseTributeReturn
      : lowestReturnable;
  return choose(hand, received, level);
}
// Once you are out, the others finish the hand at a brisker pace.
const FINISHING_PACE = 650;
const aiPace = () =>
  game.hands[0].length ? speed : Math.min(speed, FINISHING_PACE);
const AUTO_PASS_DELAY = 1100;
const passesForYou = () =>
  mode === "practice" &&
  preferences.autoPass &&
  !$("modal").open &&
  !document.hidden &&
  nothingBeats();
function schedule() {
  clearTimeout(timer);
  if (passesForYou())
    timer = setTimeout(() => act("pass", { automatic: true }), AUTO_PASS_DELAY);
  if (
    mode === "practice" &&
    game.phase === "playing" &&
    game.turn !== 0 &&
    !$("modal").open &&
    !paused &&
    !document.hidden &&
    neuralReady()
  )
    timer = setTimeout(
      () => {
        const p = game.turn,
          m = practiceMove(p);
        try {
          if (m)
            practicePlay(
              p,
              m.cards.map((c) => c.id),
              m.key,
            );
          else game.pass(p);
          render();
          schedule();
        } catch (e) {
          showError(e.message);
        }
      },
      (game.trick ? aiPace() : leadDelay(aiPace())) + dealRemaining(),
    );
}
function setSpeed(value) {
  speed = paceFrom(value);
  savePref("guandan-speed", String(speed));
}
const isPracticeBot = (seat) => mode === "practice" && seat !== 0;
// A reaction still waiting when the hand changes (new game, next hand, going
// online) or when its play is taken back is dropped, not shown out of place.
const handContext = () => `${mode}:${tableId()}:${game.round}`;
const playsMade = () => game.playedCards?.length || 0;
function queueReaction(reaction, delay = REACTION_DELAY) {
  if (!reaction) return;
  const hand = handContext(),
    plays = playsMade();
  setTimeout(() => {
    if (handContext() === hand && playsMade() >= plays)
      emotes.react(reaction.seat, reaction.emote);
  }, delay);
}
function practicePlay(p, ids, key) {
  const beaten = game.trick;
  const move = game.play(p, ids, key);
  queueReaction(
    reactionTo({
      play: { player: p, move },
      beaten,
      order: game.order,
      aiSeat: isPracticeBot,
    }),
  );
}
// Practice deals continue the table record; after a finished match the next
// deal starts a new match.
function dealPractice() {
  if (game.daily && game.phase !== "ready") return leaveDaily();
  if (game.phase === "game-over") {
    const scorebook = nextMatchScorebook(game.scorebook);
    game = newPracticeGame();
    game.scorebook = scorebook;
  }
  game.practiceId ??= crypto.randomUUID();
  game.deal({ chooseReturn: practiceReturn });
  queueReaction(
    dealReaction({ aiSeat: isPracticeBot }),
    dealDuration(CARDS_PER_SEAT),
  );
}
const PRACTICE_ACTIONS = {
  play: (payload) => practicePlay(0, payload.cardIds, payload.declaration),
  pass: () => game.pass(0),
  tribute: (payload) => game.returnTribute(payload.cardId),
  start: dealPractice,
  next: dealPractice,
};
// Moves Take Back can undo.
const UNDOABLE_ACTIONS = new Set(["play", "pass", "tribute"]);
const takeBackCovers = (action, { automatic }) =>
  !automatic &&
  mode === "practice" &&
  preferences.takeBack &&
  !game.daily &&
  UNDOABLE_ACTIONS.has(action);
function clearChoice() {
  selected.clear();
  selectionHistory.clear();
  declared = "";
  hintIndex = 0;
  hints = null;
}
async function send(action, payload) {
  // Practice moves apply at once; only online actions wait on the network.
  if (mode === "online") {
    await teamEditor.saved();
    return net.action(action, payload);
  }
  const table = game;
  if (action === "start") await takeYourSeat();
  // An online seat can come back while the camera is still moving.
  if (mode !== "practice" || game !== table) return;
  PRACTICE_ACTIONS[action]?.(payload);
}
async function act(action, payload = {}) {
  if (room?.spectator || busy) return;
  const byKeyboard = document.activeElement?.matches(":focus-visible");
  busy = true;
  renderActions();
  const snapshot = takeBackCovers(action, payload);
  if (snapshot) takeBack.remember(game);
  try {
    await send(action, payload);
    clearChoice();
    hideToast();
  } catch (e) {
    if (snapshot) takeBack.discard();
    showError(e.message);
  } finally {
    busy = false;
    render();
    schedule();
    if (byKeyboard) keepKeyboardPlace();
  }
}
// The button just used may be gone or disabled; the hand is where play goes on.
function keepKeyboardPlace() {
  const at = document.activeElement;
  if (at && at !== document.body && !at.disabled) return;
  document
    .querySelector(
      '#next-btn, [data-action="see-results"], #hand [tabindex="0"]',
    )
    ?.focus({ preventScroll: true });
}
// Interactive tutorial: lessons in the dialog; your saved game is untouched.
const tutorial = createTutorial({
  showModal: modal,
  closeModal,
  cardHTML: (card, level) => cardHTML(card, { level }),
  onFinish: () => {
    if (mode === "practice" && game.phase === "ready") act("start");
  },
  finishLabel: () =>
    mode === "practice" && game.phase === "ready"
      ? "Deal a Practice Hand"
      : "Back to Table",
});
$("takeback-btn").onclick = () => {
  if (busy || mode !== "practice") return;
  clearTimeout(timer);
  const restored = takeBack.restore(game);
  if (!restored) return;
  game = identity.seatPlayers(restored);
  clearChoice();
  toast("Took back your last move.");
  render();
  schedule();
};
function renderTakeBack() {
  const button = $("takeback-btn");
  button.hidden = mode !== "practice" || !preferences.takeBack;
  button.disabled = busy || !takeBack.available(game);
}
function showOnline(joinCode = "") {
  if (mode === "online" && room) {
    showRoomDetails();
    return;
  }
  modal(
    joinCode ? "Join Your Friends’ Table" : "Bring Your Table Together",
    `<p>${joinCode ? "Tell the table your name and take a seat." : "Four players, two teams. Create a room or enter a friend’s code. The host can fill open seats with AI."}</p><form id="online-form"><label for="player-name">Your Name</label><input id="player-name" name="playerName" autocomplete="nickname" maxlength="18" placeholder="Name at the table" required><label for="join-code">Room Code <span>(to join a friend)</span></label><input id="join-code" name="roomCode" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${escape(joinCode)}" placeholder="8-character code"><p id="form-error" role="alert"></p><div class="form-actions"><button type="button" id="create-room"${joinCode ? "" : ' class="gold-btn"'}>Create Room</button><button type="submit" id="join-room"${joinCode ? ' class="gold-btn"' : ""}>Join Room</button></div><p class="muted">Your seat stays in this browser if you reload. A match starts when all four players are ready.</p></form>`,
  );
  const submit = async (join) => {
    const name = $("player-name").value.trim(),
      code = $("join-code").value.trim().toUpperCase();
    if (!name) {
      $("player-name").reportValidity();
      return;
    }
    if (join && !/^[A-Z2-9]{8}$/.test(code)) {
      $("form-error").textContent = "Enter the 8-character room code.";
      return;
    }
    $("create-room").disabled = $("join-room").disabled = true;
    $("form-error").textContent = "Connecting…";
    const n = newNetwork();
    try {
      join ? await n.join(code, name) : await n.create(name);
      closeModal();
      history.replaceState(null, "", `?room=${room.code}`);
      toast(
        join
          ? "You’re at the table."
          : "Share your room code with three friends.",
      );
    } catch (e) {
      $("form-error").textContent = e.message;
      $("create-room").disabled = $("join-room").disabled = false;
    }
  };
  $("online-form").onsubmit = (e) => {
    e.preventDefault();
    submit(true);
  };
  $("create-room").onclick = () => submit(false);
  $("player-name").focus();
}
function showRoomDetails() {
  if (room.spectator) {
    modal(
      "Spectator",
      '<p>You can watch the table without taking a seat.</p><p>All hands are private. Use Played Cards to review the action.</p><button data-action="stop-watching">Stop Watching</button>',
    );
    return;
  }
  modal(
    "Your Online Table",
    `<p>Room <b>${room.code}</b> · You are on <b>Team ${room.seat % 2 ? "B" : "A"}</b>.</p><p>Your partner is <b${room.members[(room.seat + 2) % 4] ? ' translate="no"' : ""}>${escape(room.members[(room.seat + 2) % 4]?.name || "the open seat opposite you")}</b>. ${room.stage === "lobby" ? "Choose an open seat in the lobby to change teams." : "Seats stay fixed for this match."}</p><p>Reloading reconnects to this seat. An absent player keeps their seat and takes control again when they reconnect.</p><button class="gold-btn" data-action="copy">Copy Invite Link</button><p class="muted">The room expires after 24 hours without a game action. If you leave during a match, an AI plays on in your seat.</p>`,
  );
  const settings = document.createElement("section");
  settings.className = "room-settings";
  settings.innerHTML = `<h3>Keep the Table Moving</h3><label for="absent-timeout">Auto-Play Absent Seats</label><select id="absent-timeout" ${room.seat !== room.host ? "disabled" : ""}>${[
    [0, "Off"],
    [1, "After 1 Minute"],
    [2, "After 2 Minutes"],
    [5, "After 5 Minutes"],
  ]
    .map(
      ([v, label]) =>
        `<option value="${v}" ${room.autoPlayMinutes === v ? "selected" : ""}>${label}</option>`,
    )
    .join(
      "",
    )}</select><p class="muted">Only the host can change this. Bots act while another player has the room open. Reconnecting returns control immediately. If the host is away, another player can deal the next hand.</p><p id="room-setting-status" role="status"></p><h3>Invite a Spectator</h3><p>Share a read-only link. Spectators see plays and card counts, never private hands.</p><button data-action="copy-spectator">Copy Spectator Link</button>`;
  $("modal-body").append(settings);
  $("absent-timeout").onchange = async (e) => {
    e.target.disabled = true;
    try {
      await net.action("settings", { autoPlayMinutes: Number(e.target.value) });
      $("room-setting-status").textContent = "Room settings saved.";
    } catch (error) {
      showError(error.message);
      e.target.value = String(room.autoPlayMinutes);
    } finally {
      e.target.disabled = false;
    }
  };
}
function leaveConfirmation(toPractice = false) {
  if (room?.spectator) {
    resetPractice();
    return;
  }
  modal(
    "Leave this table?",
    `<p>${room?.stage === "lobby" ? "Your seat will become available." : "An AI will take over your seat so the others can finish. You can sit down again later with the room code."}</p><button id="confirm-leave" class="gold-btn">${toPractice ? "Leave & Practice" : "Leave Room"}</button>`,
  );
  $("confirm-leave").onclick = async () => {
    if (busy) return;
    busy = true;
    try {
      await net.action("leave");
      resetPractice();
      closeModal();
      if (!toPractice) showOnline();
    } catch (e) {
      showError(e.message);
    } finally {
      busy = false;
      render();
    }
  };
}
function resetPractice() {
  paused = false;
  grouping.reset();
  net?.stop();
  net = null;
  room = null;
  mode = "practice";
  game = savedPractice() || newPracticeGame();
  paused = game.phase === "playing";
  selected.clear();
  history.replaceState(null, "", location.pathname);
  connection(true);
  render();
  schedule();
}
// The Daily Deal can be opened at any time; the practice match waits, saved,
// until you come back to it.
const dailyResults = dailyRecord(browserStorage());
// A match left paused is still paused when you come back to it.
let practicePaused = true;
function showGame(next, startPaused = false) {
  clearTimeout(timer);
  game = next;
  paused = startPaused && game.phase === "playing";
  clearChoice();
  render();
  schedule();
}
function startDaily() {
  if (mode !== "practice" || busy) return;
  if (!game.daily) practicePaused = paused;
  const key = dailyKey(),
    saved = savedDaily();
  if (saved?.daily === key && !ENDED.includes(saved.phase))
    return showGame(saved);
  const fresh = newPracticeGame({ random: seededRandom(key) });
  fresh.daily = key;
  clearTimeout(timer);
  paused = false;
  game = fresh;
  act("start");
}
function leaveDaily() {
  if (ENDED.includes(game.phase)) dailySession.clear();
  savePref("guandan-table", "practice");
  showGame(savedPractice() || newPracticeGame(), practicePaused);
}
const dailyURL = () => `${location.origin}${location.pathname}`;
async function shareDaily() {
  const outcome = dailyResults.get(game.daily);
  if (!outcome) return;
  const text = shareText(game.daily, outcome, dailyURL());
  try {
    await navigator.clipboard.writeText(text);
    toast("Result copied. Paste it anywhere to share.");
  } catch {
    modal(
      "Share Your Result",
      `<p>Copy this:</p><textarea readonly rows="4" aria-label="Daily Deal result">${escape(text)}</textarea>`,
    );
  }
}
const sameOutcome = (a, b) =>
  a.yourPlace === b.yourPlace && a.levels === b.levels;
function dailyFirstTry(outcome, first) {
  if (sameOutcome(first, outcome)) return "";
  return `<p class="table-subtitle"><span>Your first try today counts:</span> <span>You finished ${placeName(first.yourPlace)}, your partner ${placeName(first.partnerPlace)}.</span></p>`;
}
function renderDailyResult(center, result) {
  const outcome = dailyOutcome(result);
  const first = dailyResults.record(game.daily, outcome);
  const streak = dailyResults.streak(game.daily);
  center.innerHTML = `<p class="table-title">You finished ${placeName(outcome.yourPlace)}, your partner ${placeName(outcome.partnerPlace)}.</p><p class="table-subtitle"><span>${levelsText(outcome.levels)}</span>${streak > 1 ? ` <span>That makes ${streak} days in a row.</span>` : ""}</p>${dailyFirstTry(outcome, first)}<div class="start-actions"><button id="daily-share" class="gold-btn">Copy Result</button>${reviewButtonHTML()}<button id="daily-done">Back to Practice</button></div>`;
  $("last-action").textContent = finishingOrder(result);
  status("Everyone gets these same cards today. A new deal arrives tomorrow.");
}
function newPractice() {
  const s = stats.get();
  modal(
    "A Fresh Climb",
    `<p>Start a new practice match with both teams on level 2.</p><p class="muted"><span>Matches</span>: ${s.matches} · <span>Wins</span>: ${s.wins}</p>${s.streak >= 2 ? `<p class="muted"><span>Current Win Streak</span>: ${s.streak}</p>` : ""}<button id="confirm-new" class="gold-btn">Deal a New Game</button>`,
  );
  $("confirm-new").onclick = () => {
    session.clear();
    paused = false;
    grouping.reset();
    game = newPracticeGame();
    selected.clear();
    closeModal();
    act("start");
  };
}
async function copyInvite(spectator = false) {
  if (spectator && !room.spectatorKey) {
    try {
      await net.action("spectator-link");
    } catch (error) {
      showError(error.message);
      return;
    }
  }
  const url = new URL(location.href);
  url.hash = "";
  url.search = spectator
    ? `?watch=${room.code}&key=${room.spectatorKey}`
    : `?room=${room.code}`;
  try {
    await navigator.clipboard.writeText(url.href);
    toast(
      spectator
        ? "Spectator link copied."
        : "Invite link copied. Send it to three friends.",
    );
  } catch {
    modal(
      "Invite Your Friends",
      `<p>Copy this link:</p><input readonly value="${escape(url.href)}" aria-label="Room invite link"><p>Room code: <b>${room.code}</b></p>`,
    );
  }
}
function selectRange(card, id) {
  const cards = [
    ...card.closest("#hand, #grouped-cards").querySelectorAll("[data-card]"),
  ].map((el) => el.dataset.card);
  selectionRange(cards, selectionAnchor, id).forEach((value) =>
    selected.add(value),
  );
}
function pickCard(card, extend) {
  if (busy || !["playing", "tribute"].includes(game.phase)) return;
  const id = card.dataset.card;
  selectionHistory.remember(selected, declared);
  preferences.selection();
  if (extend && selectionAnchor) selectRange(card, id);
  else if (selected.has(id)) selected.delete(id);
  else selected.add(id);
  selectionAnchor = id;
  declared = "";
  renderSelection();
}
const PAGE_ACTIONS = {
  ready: () => act("ready", { ready: !room.members[room.seat].ready }),
  start: () => act("start"),
  copy: () => copyInvite(),
  "copy-spectator": () => copyInvite(true),
  "stop-watching": () => {
    closeModal();
    resetPractice();
  },
  leave: () => leaveConfirmation(),
  "see-results": showResults,
  teams: () => teamEditor.open(),
  "play-online": () => showOnline(),
  daily: () => (game.daily ? leaveDaily() : startDaily()),
  scoreboard: () => scoreboard.open(),
  combinations: (el) =>
    modal(
      "Combinations",
      combinationsHTML((card) => cardHTML(card), el.dataset.combination),
    ),
  "review-hand": () => handReview.open(),
  "turn-timer": () => $("turn-clock-btn").click(),
  "another-room": () => {
    net?.forget();
    resetPractice();
    showOnline();
  },
};
const CLICK_TARGETS = [
  ["#start-btn", () => act("start")],
  ["#tutorial-btn", () => tutorial.open()],
  ["#daily-share", () => shareDaily()],
  ["#daily-done", () => leaveDaily()],
  ["#next-btn", () => act("next")],
  [
    "[data-add-bot]",
    (el) =>
      act("add-bot", {
        seat: Number(el.dataset.addBot),
        level: $("bot-level")?.value || roomBotLevel(),
      }),
  ],
  [
    "[data-remove-bot]",
    (el) => act("remove-bot", { seat: Number(el.dataset.removeBot) }),
  ],
  ["[data-seat]", (el) => act("seat", { seat: Number(el.dataset.seat) })],
  ["[data-action]", (el) => PAGE_ACTIONS[el.dataset.action]?.(el)],
];
document.addEventListener("click", (e) => {
  const card = e.target.closest("[data-card]");
  if (card) return pickCard(card, e.shiftKey);
  for (const [selector, handle] of CLICK_TARGETS) {
    const target = e.target.closest(selector);
    if (target) handle(target);
  }
});
$("play-btn").onclick = () => {
  if (owesTribute()) return act("tribute", { cardId: [...selected][0] });
  rememberOwnPlay();
  act("play", { cardIds: [...selected], declaration: declared });
};
installCardSwipe({
  root: $("hand").closest(".hand-scroll") || $("hand"),
  canPick: () => !busy && ["playing", "tribute"].includes(game.phase),
  begin: () => {
    selectionHistory.remember(selected, declared);
    declared = "";
  },
  apply: (id, adding) => {
    if (adding === selected.has(id)) return;
    if (adding) selected.add(id);
    else selected.delete(id);
    selectionAnchor = id;
    preferences.selection();
    renderSelection();
  },
});
$("pass-btn").onclick = () => act("pass");
$("clear-btn").onclick = () => {
  selectionHistory.remember(selected, declared);
  selected.clear();
  declared = "";
  renderSelection();
};
$("undo-selection").onclick = () => {
  if (busy) return;
  const previous = selectionHistory.restore(game.hands[0]);
  if (!previous) return;
  selected = previous.ids;
  declared = previous.declaration;
  renderSelection();
};
$("sort-select").onchange = (e) => {
  sortMode = validSort(e.target.value);
  savePref("guandan-sort", sortMode);
  renderSortLabel();
  renderHand();
};
$("stack-btn").onclick = () => {
  stacked = !stacked;
  savePref("guandan-layout", stacked ? "stacks" : "row");
  renderSortLabel();
  renderHand();
  renderActions();
};
$("declaration").onchange = (e) => {
  declared = e.target.value;
  renderActions();
};
function showHint({ move, reason }) {
  selectionHistory.remember(selected, declared);
  selected = new Set(move?.cards.map((c) => c.id));
  declared = move?.key || "";
  renderSelection();
  if (!move) $("pass-btn").focus({ preventScroll: true });
  toast(
    `Hint: ${move ? label(move) : "Pass"}. ${reason || "Tap Hint again for another option."}`,
  );
}
$("hint-btn").onclick = () => {
  hints ??= hintOptions(game);
  if (!hints.length) toast("No legal response. Pass to continue.");
  else showHint(hints[hintIndex++ % hints.length]);
};
$("rules-btn").onclick = () =>
  showRules({
    speed,
    setSpeed,
    showModal: modal,
    $,
    startTutorial: () => tutorial.open(),
  });
$("history-btn").onclick = () =>
  modal(
    "Around the Table",
    game.history.length
      ? game.history
          .slice(-120)
          .reverse()
          .map((s) => `<div class="history-row">${escape(s)}</div>`)
          .join("")
      : "<p>Your hand history begins after the deal.</p>",
  );
$("new-btn").onclick = () =>
  mode === "online" ? leaveConfirmation() : newPractice();
$("online-mode").onclick = () => showOnline();
$("practice-mode").onclick = () => {
  if (mode === "online") leaveConfirmation(true);
};
$("room-btn").onclick = showRoomDetails;
$("close-modal").onclick = closeModal;
$("modal").addEventListener("close", () => {
  returnFocus();
  schedule();
});
const typingIn = (el) =>
  el.isContentEditable || ["SELECT", "INPUT", "TEXTAREA"].includes(el.tagName);
// Shortcuts stay out of the way of browser keys, dialogs and text fields.
const shortcutsOff = (e) =>
  e.ctrlKey ||
  e.metaKey ||
  e.altKey ||
  e.repeat ||
  $("modal").open ||
  !!document.querySelector(":popover-open") ||
  typingIn(document.activeElement);
const SHORTCUT_BUTTONS = new Map([
  ["h", "hint-btn"],
  ["p", "pass-btn"],
]);
// Enter presses a focused button, except on a card that is already chosen.
function enterPlays() {
  const focused = document.activeElement;
  const onButton =
    focused.tagName === "BUTTON" && !selected.has(focused.dataset.card);
  return !onButton && !$("play-btn").disabled;
}
document.addEventListener("keydown", (e) => {
  if (shortcutsOff(e)) return;
  if (e.key === "Enter" && enterPlays()) {
    e.preventDefault();
    $("play-btn").click();
  }
  const shortcut =
    preferences.shortcuts && SHORTCUT_BUTTONS.get(e.key.toLowerCase());
  if (shortcut && !$(shortcut).disabled) $(shortcut).click();
  if (e.key === "Escape") $("clear-btn").click();
});
const context = document.modelContext;
if (context?.registerTool) {
  for (const tool of [
    {
      name: "read_guandan_table",
      description:
        "Read your own hand and the public game state. Other players’ hands are never returned.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: () => ({
        mode,
        phase: game.phase,
        room: room ? { code: room.code, stage: room.stage } : null,
        turn: playerName(game.turn),
        level: game.level,
        hand: game.hands[0],
        counts: game.hands.map((h) => h.length),
        trick: game.trick,
      }),
    },
    {
      name: "play_guandan_cards",
      description:
        "Play selected card IDs on your turn, with an optional declaration key.",
      inputSchema: {
        type: "object",
        properties: {
          cardIds: { type: "array", items: { type: "string" } },
          declaration: { type: "string" },
        },
        required: ["cardIds"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: async (input) => {
        if (
          !input ||
          !Array.isArray(input.cardIds) ||
          !input.cardIds.every((id) => typeof id === "string")
        )
          throw Error("cardIds must be an array.");
        if (busy) throw Error("Wait for the current action.");
        if (!canPlay()) throw Error("It is not your turn.");
        await act("play", input);
        return {
          phase: game.phase,
          remaining: game.hands[0].length,
          turn: playerName(game.turn),
        };
      },
    },
  ])
    try {
      Promise.resolve(context.registerTool(tool)).catch(() => {});
    } catch {}
}
// Emotes and gestures: practice shows them here, a room passes them on.
async function sendTableTalk(action, payload) {
  if (mode !== "online") return;
  if (!connected) throw Error("Reconnect before playing.");
  await net.action(action, payload);
}
const emotes = createEmotes({
  send: (emote, requestId) => sendTableTalk("emote", { emote, requestId }),
  onError: showError,
});
// What is sent lands on the player's token, or at the top of your hand where
// your own seat is left out.
const ABOVE_HAND = 38;
function gesturePoint(p) {
  const seat = $(`player-${p}`),
    token = seat.querySelector(".seat-token");
  if (token.offsetWidth) return centreOf(token);
  if (seat.offsetWidth) return centreOf(seat);
  const hand = $("hand").getBoundingClientRect();
  return { x: hand.left + hand.width / 2, y: hand.top - ABOVE_HAND };
}
const gestures = createGestures({
  send: (gesture, to, requestId) =>
    sendTableTalk("gesture", {
      gesture,
      to: room && (room.seat + to) % 4,
      requestId,
    }),
  onError: showError,
  nameOf: playerName,
  isAiSeat,
  pointOf: gesturePoint,
  isOn: () => preferences.gestures,
  cue: (kind, delay) => preferences.cue(kind, delay),
  react: (seat, emote) => emotes.react(seat, emote),
});
const handReview = createHandReview({
  getGame: () => game,
  getKey: finalPlayKey,
  playerName,
  cardHTML,
  escape,
  showModal: modal,
});
const tableNews = createTableNews({
  region: $("table-news"),
  nameOf: playerName,
  escape,
});
const playedHistory = createPlayedHistory({
  getGame: () => game,
  playerName,
  cardHTML: cardsHTML,
  escape,
  showModal: modal,
});
$("played-btn").onclick = playedHistory.open;
const CARD_KEYS = {
  Home: () => 0,
  End: (index, count) => count - 1,
  ArrowLeft: (index) => Math.max(0, index - 1),
  ArrowRight: (index, count) => Math.min(count - 1, index + 1),
};
$("hand")
  .closest(".hand-panel")
  .addEventListener("keydown", (event) => {
    const move = Object.hasOwn(CARD_KEYS, event.key) && CARD_KEYS[event.key];
    if (!move || !event.target.matches("[data-card]")) return;
    const cards = [
      ...event.target
        .closest("#hand, #grouped-cards")
        .querySelectorAll("[data-card]"),
    ];
    event.preventDefault();
    cards[move(cards.indexOf(event.target), cards.length)]?.focus({
      preventScroll: true,
    });
  });
// The loose hand and the grouped cards are each one stop in the Tab order.
// Tab returns to the card used last; the arrow keys move between cards.
let rovingCardId = null;
function setCardTabStops() {
  for (const list of document.querySelectorAll("#hand, #grouped-cards")) {
    const cards = [...list.querySelectorAll("[data-card]")];
    const current =
      cards.find((card) => card.dataset.card === rovingCardId) || cards[0];
    for (const card of cards) card.tabIndex = card === current ? 0 : -1;
  }
}
document.addEventListener("focusin", (event) => {
  const card = event.target.closest?.(
    "#hand [data-card], #grouped-cards [data-card]",
  );
  if (!card) return;
  rovingCardId = card.dataset.card;
  setCardTabStops();
});
$("pause-btn").onclick = () => {
  paused = !paused;
  render();
  schedule();
};
$("retry-btn").onclick = () => net?.reconnect();
$("recover-btn").onclick = () => {
  if (net?.stopped || !room) {
    net?.forget();
    resetPractice();
    showOnline();
  } else leaveConfirmation();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return clearTimeout(timer);
  schedule();
  // Hidden tabs check the room rarely; catch up as soon as you look again.
  if (mode === "online") net?.reconnect();
});
const grouping = createHandGrouping({
  getGame: () => game,
  getSelected: () => selected,
  setSelected: (ids, key) => {
    selectionHistory.remember(selected, declared);
    selected = ids;
    declared = key;
  },
  getContext: () =>
    `${mode}:${room?.code || game.practiceId || "new"}:${game.round}`,
  onChange: () => {
    renderHand();
    renderActions();
  },
  isBusy: () => busy,
  getSort: () => sortMode,
  getLayout: () => (stacked ? "stacks" : "row"),
  notify: (message) => toast(message),
  cardHTML: cardsHTML,
  escape,
});
function renderSortLabel() {
  $("sort-select").value = sortMode;
  $("stack-btn").setAttribute("aria-pressed", String(stacked));
}
renderSortLabel();
const preferences = createPreferences({
  showModal: modal,
  getGame: () => game,
  getRoom: () => room,
  isPaused: () => paused,
  onChange: () => render(),
  getPace: () => speed,
  setPace: setSpeed,
});
$("table-menu").addEventListener("click", (event) => {
  if (event.target.closest("button:not(#sound-btn)"))
    $("table-menu").hidePopover();
});
$("sound-btn").onclick = () => preferences.toggleSound();
document.querySelector("[data-sound-toggle]").onclick = () =>
  preferences.toggleSound();
$("settings-btn").onclick = () => preferences.open();
const turnClock = createTurnClock({
  getGame: () => game,
  getRoom: () => room,
  isHeld: () => paused || document.hidden || $("modal").open,
  showModal: modal,
  send: (payload) => net.action("turn-clock", payload),
  expire: () => {
    if (busy || !yourClockedMove()) return;
    timeoutMove(game);
    clearChoice();
    render();
    schedule();
  },
  onError: (e) => showError(e.message),
});
installLanguageToggle();
const scoreboard = createScoreboard({
  getGame: () => game,
  getRoom: () => room,
  nameHTML,
  showModal: modal,
  closeModal,
  canDeal,
  playAgain: () => act("next"),
  teamHTML: teamTitleHTML,
});
const teamEditor = createTeamEditor({
  identity,
  getRoom: () => room,
  nameHTML,
  playerName,
  usualTeam,
  showModal: modal,
  escape,
  sendOnline: (action, payload) => net.action(action, payload),
  onPracticeChange: () => {
    identity.seatPlayers(game);
    render();
  },
});
if (ENDED.includes(game.phase)) countedHand = celebratedMatch = finalPlayKey();
render();
const query = new URLSearchParams(location.search),
  invite = query.get("room")?.toUpperCase(),
  watchCode = query.get("watch")?.toUpperCase(),
  watchKey = query.get("key");
const saved = new OnlineRoom(
  () => {},
  () => {},
).saved();
if (!HAS_ROOMS) {
  if (invite || watchCode) toast("Online tables are not available here.");
} else if (watchCode) {
  if (/^[A-Z2-9]{8}$/.test(watchCode) && /^[a-f0-9]{64}$/.test(watchKey || ""))
    newNetwork()
      .watch(watchCode, watchKey)
      .catch((e) => {
        net.stop();
        showError(e.message);
        modal("Spectator", `<p>${escape(e.message)}</p>`);
      });
  else modal("Spectator", "<p>Spectator link is invalid or expired.</p>");
} else if (saved && (!invite || saved.code === invite)) {
  returning = true;
  render();
  newNetwork()
    .resume()
    .finally(() => {
      returning = false;
      render();
    })
    .then((ok) => {
      if (!ok && invite) showOnline(invite);
    })
    .catch((e) => {
      connection(false, e.message);
      showError(e.message);
      if (invite) showOnline(invite);
    });
} else if (invite) showOnline(invite);
