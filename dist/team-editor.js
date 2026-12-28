import {
  teamNameIdea,
  PLAYER_NAME_LENGTH,
  TEAM_NAME_LENGTH,
  TOKENS,
} from "./table-identity.js";
import { drawKeepingFocus } from "./draw.js";

export const tokenHTML = (id) =>
  `<i class="token-art" data-token="${id}" aria-hidden="true"></i>`;

export const OPEN_SEAT_HTML =
  '<i class="token-art open-seat" translate="no" aria-hidden="true">+</i>';

// The Teams & Seats dialog. In practice every name and token is yours to
// change; online you choose your own token and share your team's name.
export function createTeamEditor({
  identity,
  getRoom,
  nameHTML,
  playerName,
  usualTeam,
  showModal,
  escape,
  sendOnline,
  onPracticeChange,
}) {
  let seat = 0,
    openedFor = "",
    beforeReset = null;
  const tableNow = () => {
    const room = getRoom();
    return room ? `${room.code}:${room.seat}` : "practice";
  };
  const part = (name) => document.querySelector(`[data-team-editor="${name}"]`);
  const canEditSeat = (p) => !getRoom() || p === 0;
  const canEditTeam = (team) => !getRoom() || team === 0;

  function teamNameHTML(team) {
    const name = escape(identity.teamName(team)),
      usual = usualTeam(team);
    if (!canEditTeam(team))
      return '<h3 data-team-editor="their-name"></h3><p class="muted">They choose their own name.</p>';
    return `<label for="team-name-${team}">${team ? "Opponents’ Team Name" : "Your Team Name"}</label><input id="team-name-${team}" data-team-name="${team}" maxlength="${TEAM_NAME_LENGTH}" autocomplete="off" value="${name}" placeholder="${usual}"><button type="button" class="name-idea" data-name-idea="${team}">Suggest a Name</button>`;
  }
  function theirNameHTML() {
    const name = escape(identity.teamName(1));
    return name ? `<span translate="no">${name}</span>` : usualTeam(1);
  }
  const memberAt = (p) => getRoom()?.members[(getRoom().seat + p) % 4];
  const isOpenSeat = (p) => !!getRoom() && !memberAt(p);
  function seatHTML(p) {
    const icon = isOpenSeat(p)
      ? OPEN_SEAT_HTML
      : tokenHTML(identity.tokens()[p]);
    const inside = `${icon}<span>${nameHTML(p)}${p === 2 ? "<small>Partner</small>" : ""}</span>`;
    return canEditSeat(p)
      ? `<button type="button" class="seat-choice" data-edit-seat="${p}" aria-pressed="${p === seat}">${inside}</button>`
      : `<div class="seat-choice">${inside}</div>`;
  }
  const teamHTML = (team) =>
    `<section data-team="${team ? "b" : "a"}">${teamNameHTML(team)}<div class="seat-choices" data-team-editor="seats-${team}"></div></section>`;

  function tokenChoiceHTML(id) {
    const tokens = identity.tokens(),
      holder = tokens.indexOf(id),
      chosen = holder === seat;
    const taken = holder > 0 && !chosen && !!memberAt(holder)?.token;
    const title = taken
      ? `${TOKENS[id]} · Taken by ${escape(playerName(holder))}`
      : TOKENS[id];
    return `<button type="button" class="token-choice" data-choose-token="${id}" aria-pressed="${chosen}" aria-label="${title}" title="${title}" ${taken ? "disabled" : ""}>${tokenHTML(id)}</button>`;
  }
  const seatNameHTML = () =>
    getRoom() || seat === 0
      ? ""
      : `<label for="seat-name">Player Name</label><input id="seat-name" maxlength="${PLAYER_NAME_LENGTH}" autocomplete="off" value="${escape(identity.chosenPlayer(seat))}" placeholder="${identity.usualPlayer(seat)}">`;
  function tokensHTML() {
    const title = seat === 0 ? "Your Icon" : `Icon for ${playerName(seat)}`;
    return `<h3 id="token-title">${escape(title)}</h3><div class="token-choices" role="group" aria-labelledby="token-title">${Object.keys(TOKENS).map(tokenChoiceHTML).join("")}</div>`;
  }

  const redraw = (name, html) => {
    if (part(name)) drawKeepingFocus(part(name), html);
  };
  const resetHTML = () =>
    getRoom()
      ? ""
      : `<button type="button" id="reset-teams">${beforeReset ? "Bring Back My Names and Icons" : "Use Original Names and Icons"}</button>`;
  // A partner may rename the team while you look at it, never while you type.
  function showTeamName() {
    const input = document.getElementById("team-name-0");
    if (input !== document.activeElement && !unsent)
      input.value = identity.teamName(0);
  }
  function refresh() {
    if (!part("tokens")?.checkVisibility()) return;
    if (openedFor !== tableNow()) return open();
    showTeamName();
    redraw("their-name", theirNameHTML());
    redraw("reset", resetHTML());
    [0, 1].forEach((team) =>
      redraw(`seats-${team}`, seatHTML(team) + seatHTML(team + 2)),
    );
    redraw("tokens", tokensHTML());
  }
  function editSeatAt(p) {
    seat = p;
    part("name").innerHTML = seatNameHTML();
    refresh();
  }
  const say = (text) => (part("status").textContent = text);

  // One change is sent at a time, in the order they were made.
  let sending = Promise.resolve(),
    unsent = 0;
  function save(changePractice, action, payload) {
    if (!getRoom()) {
      beforeReset = null;
      changePractice();
      onPracticeChange();
      say("Saved on this device.");
      return;
    }
    unsent++;
    sending = sending
      .then(() => sendOnline(action, payload))
      .then(() => "Saved for everyone at the table.")
      .catch((error) => error.message)
      .then((text) => {
        unsent--;
        if (part("status")) say(text);
      });
  }
  function saveName({ id, value, dataset: { teamName } }) {
    if (id === "seat-name") save(() => identity.renamePlayer(seat, value));
    if (teamName)
      save(() => identity.renameTeam(Number(teamName), value), "team-name", {
        name: value,
      });
  }
  function suggestName(input) {
    const inUse = [0, 1].map(identity.teamName);
    input.value = teamNameIdea(document.documentElement.lang, inUse);
    saveName(input);
  }
  // The first press clears everything and the second brings it back.
  function toggleReset() {
    const undoing = beforeReset;
    beforeReset = undoing ? null : identity.reset();
    if (undoing) identity.restore(undoing);
    onPracticeChange();
    open();
    say(
      undoing
        ? "Your names and icons are back."
        : "The original names and icons are back.",
    );
    document.getElementById("reset-teams").focus();
  }
  function listen(editor) {
    // Practice follows your typing; a room hears the name once it is finished.
    editor.addEventListener(getRoom() ? "change" : "input", ({ target }) =>
      saveName(target),
    );
    editor.addEventListener("click", ({ target }) => {
      const button = target.closest("button");
      const { editSeat, chooseToken, nameIdea } = button?.dataset ?? {};
      if (button?.id === "reset-teams") toggleReset();
      if (nameIdea)
        suggestName(document.getElementById(`team-name-${nameIdea}`));
      if (editSeat) editSeatAt(Number(editSeat));
      if (chooseToken)
        save(() => identity.chooseToken(seat, chooseToken), "token", {
          token: chooseToken,
        });
    });
  }
  function open() {
    seat = 0;
    openedFor = tableNow();
    const online = !!getRoom();
    showModal(
      "Teams & Seats",
      `<div class="team-editor"><p>${online ? "Name your team and pick your icon. Everyone at the table sees them." : "Name the teams, then choose a seat to change who sits there."}</p><div class="team-columns">${teamHTML(0)}${teamHTML(1)}</div><section class="seat-details"><div data-team-editor="name"></div><div data-team-editor="tokens"></div></section><div class="team-editor-end"><p class="muted" role="status" data-team-editor="status"></p><div data-team-editor="reset"></div></div></div>`,
    );
    refresh();
    listen(document.querySelector(".team-editor"));
  }
  return {
    open() {
      beforeReset = null;
      open();
    },
    refresh,
    // Settles once every change made here has been answered.
    saved: () => sending,
  };
}
