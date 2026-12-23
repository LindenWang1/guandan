// Installs the worker that lets practice open without a connection.
// Pictures the page has not needed yet: the seats, and the other table shape.
export const picturesForLater = [
  "art/token-coin.webp",
  "art/token-river.webp",
  "art/token-jade.webp",
  "art/token-lotus.webp",
  "art/table-wide-jade.webp",
  "art/table-tall-jade.webp",
  "art/room-wall-wide.webp",
  "art/room-wall-tall.webp",
];
const filesToKeep = () => [
  "./",
  ...picturesForLater,
  ...performance
    .getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter(
      (name) => name.startsWith(location.origin) && !name.includes("/api/"),
    ),
];
export async function keepOffline() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("sw.js");
    const { active } = await navigator.serviceWorker.ready;
    active.postMessage({ keep: filesToKeep() });
  } catch {
    // The game plays the same without it.
  }
}
