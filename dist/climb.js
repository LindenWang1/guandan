import { rankName } from "./engine.js";

// The climb both teams are on, from level 2 to Ace: thirteen steps with a
// token for each team that walks from its old level to its new one.
const LEVELS = Array.from({ length: 13 }, (_, i) => i + 2);

export function climbHTML(levels) {
  const top = Math.max(...levels);
  const steps = LEVELS.map(
    (level) =>
      `<li${level <= top ? ' class="reached"' : ""}>${rankName(level)}</li>`,
  ).join("");
  const token = (team) =>
    `<i class="climb-token" data-team="${team ? "b" : "a"}"></i>`;
  return `<div class="climb" aria-hidden="true" translate="no">${token(0)}<ol>${steps}</ol>${token(1)}</div>`;
}

const WALK_MS = 900;
const step = (level) => `${(level - LEVELS[0] + 0.5) / LEVELS.length}`;
// Puts the tokens on their steps; with levels from before, they walk there.
export function placeClimbers(climb, levels, before = null) {
  climb.querySelectorAll(".climb-token").forEach((token, team) => {
    token.style.setProperty("--at", step(levels[team]));
    if (!before || before[team] === levels[team]) return;
    const width = climb.clientWidth;
    const back = (step(before[team]) - step(levels[team])) * width;
    token.animate(
      [
        { translate: `${back}px 0`, scale: 1 },
        { translate: `${back / 2}px 0`, scale: 1.25 },
        { translate: "0 0", scale: 1 },
      ],
      {
        duration: WALK_MS,
        delay: 350,
        easing: "ease-in-out",
        fill: "backwards",
      },
    );
  });
}
