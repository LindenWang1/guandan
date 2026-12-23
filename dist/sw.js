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
// Invite links open the same page, so their codes stay out of the store.
const nameOf = (request) =>
  request.mode === "navigate" ? self.registration.scope : request.url;

async function fresh(request) {
  const response = await fetch(request);
  if (response.ok) {
    const store = await caches.open(STORE);
    await store.put(nameOf(request), response.clone());
  }
  return response;
}
const kept = async (request) =>
  (await caches.match(nameOf(request))) ?? Response.error();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  if (!storable(event.request)) return;
  event.respondWith(fresh(event.request).catch(() => kept(event.request)));
});
// The page loads before this worker does; it sends what it already fetched.
self.addEventListener("message", (event) => {
  const files = event.data?.keep ?? [];
  event.waitUntil(
    caches
      .open(STORE)
      .then((store) =>
        Promise.allSettled(files.map((file) => store.add(file))),
      ),
  );
});
