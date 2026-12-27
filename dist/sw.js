// Keeps the last copy of the game on the device, so practice opens without a
// connection. The network always comes first; online rooms are never stored.
const STORE = "guandan-v1";

const storable = (request) => {
  const url = new URL(request.url);
  return (
    request.method === "GET" &&
    url.origin === self.location.origin &&
    !url.pathname.startsWith("/api/")
  );
};
const PAGE = { mode: "navigate" };
// Invite links open the same page, so their codes stay out of the store.
const nameOf = (request) =>
  request.mode === "navigate" ? self.registration.scope : request.url;

// A full or blocked store must never cost the player a good answer.
async function remember(request, response) {
  try {
    const store = await caches.open(STORE);
    await store.put(nameOf(request), response);
  } catch {
    // The next visit tries again.
  }
}
const recall = (request) =>
  caches.match(nameOf(request)).catch(() => undefined);
// A page left open across an update may ask for a file that is gone.
const unusable = (response) =>
  !response || response.status === 404 || response.status >= 500;

async function answer(event) {
  const { request } = event;
  const response = await fetch(request).catch(() => null);
  if (response?.ok) event.waitUntil(remember(request, response.clone()));
  if (!unusable(response)) return response;
  return (await recall(request)) ?? response ?? Response.error();
}

// Built files carry a fingerprint: app-1A2B3C4D.js. Once a newer one is kept,
// the older one goes.
const family = (url) => url.match(/^(.+)-[A-Z0-9]{8}\.js$/)?.[1];
// The first Neural AI (up to version 4.2) has no newer file to replace it.
const isRetired = (url) => /\/neural-[^/]*\.js$/.test(url);
async function dropOutdated(store, files) {
  const current = new Set(
    files.map((file) => new URL(file, nameOf(PAGE)).href),
  );
  const renewed = new Set([...current].map(family).filter(Boolean));
  for (const { url } of await store.keys())
    if (!current.has(url) && (isRetired(url) || renewed.has(family(url))))
      await store.delete(url);
}
async function keep(files) {
  const store = await caches.open(STORE);
  await Promise.allSettled(files.map((file) => store.add(file)));
  await dropOutdated(store, files);
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  if (!storable(event.request)) return;
  event.respondWith(answer(event));
});
// The page loads before this worker does; it sends what it already fetched.
self.addEventListener("message", (event) => {
  event.waitUntil(keep(event.data?.keep ?? []));
});
