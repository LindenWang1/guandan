import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { contentType } from "./assets.mjs";

// A reproducible offline practice demo built from the same UI and engine as the website.
const { outputFiles } = await build({
  entryPoints: ["dist/app.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  write: false,
});
let html = readFileSync("dist/index.html", "utf8");
// The page is one file, so its fonts and pictures are written into the styles.
const dataURI = (file) =>
  `url(data:${contentType(file)};base64,${readFileSync("dist/" + file, "base64")})`;
const inlineStyles = (file) =>
  readFileSync("dist/" + file, "utf8").replace(
    /url\("?((?:art|fonts)\/[\w./-]+)"?\)/g,
    (_, asset) => dataURI(asset),
  );
html = html.replace(
  /<link[^>]+href="([\w-]+\.css)"[^>]*>/g,
  (_, file) => "<style>" + inlineStyles(file) + "</style>",
);
html = html.replace(
  /<script type="module" src="boot.js"><\/script>/,
  () =>
    "<script>" +
    outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
    "</script>",
);
html = html.replace(
  'id="online-mode"',
  'disabled title="Online rooms require the local or hosted server." id="online-mode"',
);
html = html.replace(
  '<p id="practice-notice"',
  '<p class="practice-notice">Offline Demo · AI Practice / 离线演示 · 人机练习</p><p id="practice-notice"',
);
mkdirSync("demo", { recursive: true });
writeFileSync("demo/guandan-demo.html", html);
console.log("Built demo/guandan-demo.html");
