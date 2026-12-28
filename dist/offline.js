// Installs the worker that lets practice open without a connection.
// What the page has not needed yet: seats, props, other tables, Hand Review.
export const filesForLater = [
  "review-worker.js",
  "art/token-coin.webp",
  "art/token-river.webp",
  "art/token-jade.webp",
  "art/token-lotus.webp",
  "art/token-moon.webp",
  "art/token-plum.webp",
  "art/token-bamboo.webp",
  "art/token-koi.webp",
  "art/prop-egg.webp",
  "art/prop-egg-splat.webp",
  "art/prop-tomato.webp",
  "art/prop-tomato-splat.webp",
  "art/prop-flowers.webp",
  "art/prop-petal.webp",
  "art/prop-thumb.webp",
  "art/prop-teapot.webp",
  "art/prop-teacup.webp",
  "art/prop-pail.webp",
  "art/prop-splash.webp",
  "art/prop-drop.webp",
  "art/table-wide-jade.webp",
  "art/table-tall-jade.webp",
  "art/table-wide-midnight.webp",
  "art/table-tall-midnight.webp",
  "art/table-wide-plum.webp",
  "art/table-tall-plum.webp",
  "art/room-wall-wide.webp",
  "art/room-wall-tall.webp",
];
const filesToKeep = () => [
  "./",
  ...filesForLater,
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
