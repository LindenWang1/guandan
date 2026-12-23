import { keepOffline } from "./offline.js";

// Report failed module loads rather than leaving an apparently playable, inert table.

// The buttons are on screen before the game's modules finish loading. Remember
// a button tapped in that moment and press it again once the game is ready,
// so an early tap on Settings or Deal is not silently lost.
let earlyTap = null;
const rememberTap = (event) => {
  const button = event.target.closest?.("button[id]");
  if (button && button.id !== "reload-app") earlyTap = button.id;
};
document.addEventListener("click", rememberTap, true);

import("./app.js")
  .then(() => {
    keepOffline();
    document.removeEventListener("click", rememberTap, true);
    const button = earlyTap && document.getElementById(earlyTap);
    if (button && !button.disabled && !button.hidden) button.click();
  })
  .catch(() => {
    document.removeEventListener("click", rememberTap, true);
    const message = document.getElementById("startup-error");
    message.hidden = false;
    document.getElementById("reload-app").onclick = () => location.reload();
  });
