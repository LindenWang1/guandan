/**
 * Fetches the Chinese fonts cut down to the characters this site shows, so visitors download a few
 * small files instead of over a hundred Google Fonts slices. Run it after changing Chinese copy:
 *   node scripts/subset-fonts.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SOURCE = "src";
const OUTPUT = "src/app/fonts";
const CHINESE_COPY = join("i18n", "zh.ts");
const CHINESE = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/g;
/** Google only serves woff2 to browsers it recognizes. */
const MODERN_BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

function sourceFiles() {
  return readdirSync(SOURCE, { recursive: true })
    .filter((path) => /\.tsx?$/.test(path) && !path.includes(".test."))
    .map((path) => ({ path, text: readFileSync(join(SOURCE, path), "utf8") }));
}

const charactersIn = (files) => [...new Set(files.flatMap(({ text }) => text.match(CHINESE) ?? []))].sort().join("");

async function fetchFace(family, characters, browser = MODERN_BROWSER) {
  const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(characters)}`;
  const css = await fetch(url, { headers: { "User-Agent": browser } }).then(requireOk).then((reply) => reply.text());
  const fontUrls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((match) => match[1]);
  if (fontUrls.length !== 1) throw new Error(`Expected one file for ${family}, got ${fontUrls.length}`);
  return Buffer.from(await fetch(fontUrls[0]).then(requireOk).then((reply) => reply.arrayBuffer()));
}

function requireOk(reply) {
  if (!reply.ok) throw new Error(`${reply.status} from ${new URL(reply.url).host}`);
  return reply;
}

const files = sourceFiles();
const outsideChineseCopy = charactersIn(files.filter(({ path }) => path !== CHINESE_COPY));
const everywhere = charactersIn(files);

/** The serif only draws seals, jokers and the big headline, so it never needs the running copy. */
const FACES = [
  { file: "noto-sans-sc-en", family: "Noto+Sans+SC:wght@100..900", characters: outsideChineseCopy },
  { file: "noto-sans-sc-zh", family: "Noto+Sans+SC:wght@100..900", characters: everywhere },
  { file: "noto-serif-sc", family: "Noto+Serif+SC:wght@900", characters: outsideChineseCopy },
];

for (const { file, family, characters } of FACES) {
  const font = await fetchFace(family, characters);
  writeFileSync(join(OUTPUT, `${file}.woff2`), font);
  console.log(`${file}.woff2: ${characters.length} characters, ${Math.round(font.length / 1024)} KB`);
}

/** Share images are drawn by a tool that only reads TrueType, which Google serves to browsers it doesn't know. */
const PLAIN_CLIENT = "font-subsetter";
const shareText = readFileSync(join(SOURCE, "i18n", "share.json"), "utf8");
const shareCharacters = [...new Set(shareText.replace(/\s/g, " "))].sort().join("");
const SHARE_FACES = [
  { file: "share-seal", family: "Noto+Serif+SC:wght@900" },
  { file: "share-display", family: "Bricolage+Grotesque:wght@700" },
  { file: "share-han", family: "Noto+Sans+SC:wght@500" },
];
for (const { file, family } of SHARE_FACES) {
  const font = await fetchFace(family, shareCharacters, PLAIN_CLIENT);
  writeFileSync(join(OUTPUT, `${file}.ttf`), font);
  console.log(`${file}.ttf: ${Math.round(font.length / 1024)} KB`);
}

writeFileSync(join(OUTPUT, "characters.json"), `${JSON.stringify({ en: outsideChineseCopy, zh: everywhere }, null, 2)}\n`);
