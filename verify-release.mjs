import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import worker from "./dist/server/index.js";
import { clientFiles, contentType } from "./assets.mjs";

for (const name of clientFiles) {
  const response = await worker.fetch(
    new Request("https://table.example/" + name),
    {},
  );
  assert.equal(response.status, 200, name);
  assert(
    readFileSync("dist/" + name).equals(
      Buffer.from(await response.arrayBuffer()),
    ),
    name + " has stale build output",
  );
  assert.equal(response.headers.get("Content-Type"), contentType(name));
  const again = await worker.fetch(
    new Request("https://table.example/" + name, {
      headers: { "If-None-Match": "W/" + response.headers.get("ETag") },
    }),
    {},
  );
  assert.equal(again.status, 304, name + " is sent again when unchanged");
}
assert.equal(
  (await worker.fetch(new Request("https://table.example/private-file"), {}))
    .status,
  404,
);
assert.equal(
  (
    await worker.fetch(
      new Request("https://table.example/", { method: "POST" }),
      {},
    )
  ).status,
  405,
);
const head = await worker.fetch(
  new Request("https://table.example/", { method: "HEAD" }),
  {},
);
assert.equal(await head.text(), "");
const demo = readFileSync("demo/guandan-demo.html", "utf8");
assert(!demo.includes('src="boot.js"'));
assert(!/href="[\w-]+\.css"/.test(demo));
assert(!/url\((art|fonts)\//.test(demo), "demo still points at asset files");
assert(demo.includes("Offline Demo"));
const site = readFileSync("demo/site/index.html", "utf8");
for (const html of [demo, site])
  assert(html.includes('data-rooms="off"'), "demo offers online rooms");
for (const name of ["boot.js", "review-worker.js", "style.css", "table.css"])
  assert(existsSync("demo/site/" + name), "site is missing " + name);
assert(
  readdirSync("demo/site").some((name) => /^refined-weights-/.test(name)),
  "the site loads the Neural AI up front",
);
console.log(
  `Release verified: ${clientFiles.length} current assets, Worker routes, standalone demo.`,
);
