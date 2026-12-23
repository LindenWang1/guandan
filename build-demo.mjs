import { build } from "esbuild";
import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { clientFiles, contentType, isBinary } from "./assets.mjs";

// AI practice without a server, built from the same interface and engine as the
// website: one file you can open anywhere, and a site that loads in parts.
const SITE = "demo/site/";
// Everything else in the list is script, and goes into the bundles.
const AS_THEY_ARE = /\.css$|\.webmanifest$|^sw\.js$/;
const options = {
  bundle: true,
  minify: true,
  platform: "browser",
  target: "es2022",
};
const page = readFileSync("dist/index.html", "utf8").replace(
  '<html lang="en">',
  '<html lang="en" data-rooms="off">',
);

function buildSite() {
  rmSync(SITE, { recursive: true, force: true });
  mkdirSync(SITE, { recursive: true });
  for (const file of clientFiles)
    if (isBinary(file) || AS_THEY_ARE.test(file))
      cpSync("dist/" + file, SITE + file);
  writeFileSync(SITE + "index.html", page);
  return build({
    ...options,
    entryPoints: ["dist/boot.js", "dist/review-worker.js"],
    format: "esm",
    splitting: true,
    chunkNames: "[name]-[hash]",
    outdir: SITE,
  });
}

const dataURI = (file) =>
  `url(data:${contentType(file)};base64,${readFileSync("dist/" + file, "base64")})`;
const inlineStyles = (file) =>
  readFileSync("dist/" + file, "utf8").replace(
    /url\("?((?:art|fonts)\/[\w./-]+)"?\)/g,
    (_, asset) => dataURI(asset),
  );
async function buildSingleFile() {
  const { outputFiles } = await build({
    ...options,
    entryPoints: ["dist/app.js"],
    format: "iife",
    // There is no second file to start a worker from; the review runs in the page.
    logOverride: { "empty-import-meta": "silent" },
    write: false,
  });
  const script = outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const html = page
    .replace(/<link rel="manifest"[^>]*>/, "")
    .replace(
      /<link[^>]+href="([\w-]+\.css)"[^>]*>/g,
      (_, file) => "<style>" + inlineStyles(file) + "</style>",
    )
    .replace(
      /<script type="module" src="boot.js"><\/script>/,
      () => "<script>" + script + "</script>",
    )
    .replace(
      '<p id="practice-notice"',
      '<p class="practice-notice">Offline Demo · AI Practice / 离线演示 · 人机练习</p><p id="practice-notice"',
    );
  writeFileSync("demo/guandan-demo.html", html);
}

await buildSite();
await buildSingleFile();
console.log("Built demo/site/ and demo/guandan-demo.html");
