// Confetti over the table when your team wins the match.
const COLOURS = ["#f5d99b", "#7ad8bf", "#efac9e", "#fff3cc"];
const PIECES = 60;
const CLEAR_AFTER_MS = 4200;

const mayCelebrate = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches && !document.hidden;

export function confettiOver(container) {
  if (!mayCelebrate()) return;
  const layer = document.createElement("div");
  layer.className = "confetti-layer";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < PIECES; i++) {
    const piece = document.createElement("i");
    const spin = (i % 2 ? 1 : -1) * (180 + i * 17);
    piece.style.cssText = `--x:${(i * 37) % 100}%;--drift:${((i * 43) % 160) - 80}px;--delay:${((i * 29) % PIECES) / PIECES}s;--spin:${spin}deg;--confetti:${COLOURS[i % COLOURS.length]}`;
    layer.append(piece);
  }
  container.append(layer);
  setTimeout(() => layer.remove(), CLEAR_AFTER_MS);
}
