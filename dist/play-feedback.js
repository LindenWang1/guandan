// One priority order for the sticky action area's state and explanation.

const waiting = (label, help) => ({ state: "waiting", label, help });
const STATES = [
  [
    ({ closed }) => closed,
    waiting("Match Ended", "Find a new table to play again."),
  ],
  [
    ({ connected }) => !connected,
    waiting("Reconnecting", "Your seat is saved. Reconnect to continue."),
  ],
  [({ busy }) => busy, waiting("Sending…", "Confirming Your Action…")],
  [
    ({ phase }) => phase === "ready",
    waiting("Ready to play", "Deal a hand to begin."),
  ],
  [
    ({ paused }) => paused,
    { state: "paused", label: "Paused", help: "Resume when you are ready." },
  ],
  [
    ({ tribute }) => tribute,
    {
      state: "turn",
      label: "Return Tribute",
      help: "Select one card to return.",
    },
  ],
  [
    ({ phase }) => phase !== "playing",
    waiting("Hand Complete", "Review the result above."),
  ],
  [
    ({ watching }) => watching,
    waiting("Watching Live", "All hands are private."),
  ],
  [
    ({ remaining }) => !remaining,
    waiting("You’re Out", "Cheer on your partner."),
  ],
  [
    ({ turn }) => turn === 0,
    { state: "turn", label: "Your Turn", help: "Select cards to play." },
  ],
];
const NOT_YOUR_TURN = waiting(
  "Waiting for Your Turn",
  "You can organize your hand while you wait.",
);

export const playFeedback = (table) =>
  STATES.find(([applies]) => applies(table))?.[1] ?? NOT_YOUR_TURN;
