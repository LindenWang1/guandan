import {
  PLAYER_NAME_LENGTH,
  TEAM_NAME_LENGTH,
  TOKENS,
} from "./table-identity.js";

export const tokenHTML = (id) =>
  `<i class="token-art" data-token="${id}" aria-hidden="true"></i>`;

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
  let seat = 0;
  const part = (name) => document.querySelector(`[data-team-editor="${name}"]`);
  const canEditSeat = (p) => !getRoom() || p === 0;
  const canEditTeam = (team) => !getRoom() || team === 0;

  function teamNameHTML(team) {
    const name = escape(identity.teamName(team)),
      usual = usualTeam(team);
    if (!canEditTeam(team))
      return `<h3>${name ? `<span translate="no">${name}</span>` : usual}</h3><p class="muted">They choose their own name.</p>`;
    return `<label for="team-name-${team}">${team ? "Opponents’ Team Name" : "Your Team Name"}</label><input id="team-name-${team}" data-team-name="${team}" maxlength="${TEAM_NAME_LENGTH}" autocomplete="off" value="${name}" placeholder="${usual}">`;
  }
  function seatHTML(p) {
    const inside = `${tokenHTML(identity.tokens()[p])}<span>${nameHTML(p)}${p === 2 ? "<small>Partner</small>" : ""}</span>`;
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
    const taken =
      holder > 0 && !chosen && getRoom()?.members[holderSeat(holder)]?.token;
    return `<button type="button" class="token-choice" data-choose-token="${id}" aria-pressed="${chosen}" aria-label="${TOKENS[id]}" title="${TOKENS[id]}" ${taken ? "disabled" : ""}>${tokenHTML(id)}</button>`;
  }
  const holderSeat = (p) => (getRoom().seat + p) % 4;
  const seatNameHTML = () =>
    getRoom() || seat === 0
      ? ""
      : `<label for="seat-name">Player Name</label><input id="seat-name" maxlength="${PLAYER_NAME_LENGTH}" autocomplete="off" value="${escape(identity.chosenPlayer(seat))}" placeholder="${identity.usualPlayer(seat)}">`;
  function tokensHTML() {
    const title = seat === 0 ? "Your Icon" : `Icon for ${playerName(seat)}`;
    return `<h3 id="token-title">${escape(title)}</h3><div class="token-choices" role="group" aria-labelledby="token-title">${Object.keys(TOKENS).map(tokenChoiceHTML).join("")}</div>`;
  }

  // Redraws only what changed, so a press is never lost to a button being
  // replaced under it. The page's own HTML differs once it is translated.
  const drawn = new WeakMap();
  function redraw(name, html) {
    const container = part(name);
    if (drawn.get(container) === html) return;
    drawn.set(container, html);
    const { editSeat, chooseToken } = document.activeElement?.dataset ?? {};
    container.innerHTML = html;
    if (chooseToken)
      container.querySelector(`[data-choose-token="${chooseToken}"]`)?.focus();
    if (editSeat)
      container.querySelector(`[data-edit-seat="${editSeat}"]`)?.focus();
  }
  function refresh() {
    if (!part("tokens")) return;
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
  let sending = Promise.resolve();
  function save(changePractice, action, payload) {
    if (!getRoom()) {
      changePractice();
      onPracticeChange();
      say("Saved on this device.");
      return;
    }
    sending = sending
      .then(() => sendOnline(action, payload))
      .then(() => "Saved for everyone at the table.")
      .catch((error) => error.message)
      .then((text) => part("status") && say(text));
  }
  function saveName({ id, value, dataset: { teamName } }) {
    if (id === "seat-name") save(() => identity.renamePlayer(seat, value));
    if (teamName)
      save(() => identity.renameTeam(Number(teamName), value), "team-name", {
        name: value,
      });
  }
  function listen(editor) {
    // Practice follows your typing; a room hears the name once it is finished.
    editor.addEventListener(getRoom() ? "change" : "input", ({ target }) =>
      saveName(target),
    );
    editor.addEventListener("click", ({ target }) => {
      const { editSeat, chooseToken } = target.closest("button")?.dataset ?? {};
      if (editSeat) editSeatAt(Number(editSeat));
      if (chooseToken)
        save(() => identity.chooseToken(seat, chooseToken), "token", {
          token: chooseToken,
        });
    });
  }
  function open() {
    seat = 0;
    const online = !!getRoom();
    showModal(
      "Teams & Seats",
      `<div class="team-editor"><p>${online ? "Name your team and pick your icon. Everyone at the table sees them." : "Name the teams, then choose a seat to change who sits there."}</p><div class="team-columns">${teamHTML(0)}${teamHTML(1)}</div><section class="seat-details"><div data-team-editor="name"></div><div data-team-editor="tokens"></div></section><div class="team-editor-end"><p class="muted" role="status" data-team-editor="status"></p>${online ? "" : '<button type="button" id="reset-teams">Use Original Names and Icons</button>'}</div></div>`,
    );
    refresh();
    listen(document.querySelector(".team-editor"));
    const reset = document.getElementById("reset-teams");
    if (reset)
      reset.onclick = () => {
        identity.reset();
        onPracticeChange();
        open();
        say("The original names and icons are back.");
        document.getElementById("reset-teams").focus();
      };
  }
  return { open, refresh };
}
