import { handleRooms } from "./rooms.js";
import { assets } from "./assets.generated.js";
const bodyOf = (asset) =>
  asset.base64
    ? Uint8Array.from(atob(asset.body), (c) => c.charCodeAt(0))
    : asset.body;
// A proxy that compresses a file marks its tag as weak: W/"…".
const hasCurrentCopy = (request, asset) =>
  (request.headers.get("If-None-Match") || "")
    .split(/\s*,\s*/)
    .some((tag) => tag.replace(/^W\//, "") === asset.etag);
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/")) return handleRooms(request, env);
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("Method not allowed", { status: 405 });
    const asset = assets[path === "/" ? "/index.html" : path];
    if (!asset) return new Response("Not found", { status: 404 });
    const unchanged = hasCurrentCopy(request, asset);
    const empty = unchanged || request.method === "HEAD";
    return new Response(empty ? null : bodyOf(asset), {
      status: unchanged ? 304 : 200,
      headers: {
        ETag: asset.etag,
        "Content-Type": asset.type,
        "Cache-Control": asset.base64 ? "public, max-age=604800" : "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "same-origin",
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
      },
    });
  },
};
