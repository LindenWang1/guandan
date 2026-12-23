import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { clientFiles as files, contentType, isBinary } from "./assets.mjs";
// Changes only when the file does, so a browser can keep its copy.
const fingerprint = (file) =>
  createHash("sha256")
    .update(readFileSync("dist/" + file))
    .digest("hex")
    .slice(0, 16);
const assets = Object.fromEntries(
  files.map((file) => [
    "/" + file,
    {
      body: readFileSync("dist/" + file, isBinary(file) ? "base64" : "utf8"),
      type: contentType(file),
      base64: isBinary(file),
      etag: `"${fingerprint(file)}"`,
    },
  ]),
);
await build({
  entryPoints: ["server/worker.js"],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  outfile: "dist/server/index.js",
  plugins: [
    {
      name: "assets",
      setup(b) {
        b.onResolve({ filter: /assets\.generated\.js$/ }, () => ({
          path: "assets",
          namespace: "inline",
        }));
        b.onLoad({ filter: /.*/, namespace: "inline" }, () => ({
          contents: "export const assets=" + JSON.stringify(assets),
          loader: "js",
        }));
      },
    },
  ],
});
console.log("Built Guandan with online rooms.");
