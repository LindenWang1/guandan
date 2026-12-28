import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

// Satori, which draws these images, doesn't read oklch, so these are the site's tokens converted to hex.
const COLORS = {
  page: "#0d0706",
  accent: "#e54f39",
  text: "#f3ecde",
  muted: "#d2c5b2",
  gold: "#e7c270",
};

export const shareImageSize = { width: 1200, height: 630 };

/** Cached so every share image is drawn once, at build time. */
async function readAsset(path: string) {
  "use cache";
  cacheLife("max");
  return readFile(join(process.cwd(), "src/app", path), "base64");
}

/** The faces hold only the characters in share.json. Run scripts/subset-fonts.mjs after changing it. */
const FACES = [
  { name: "Seal", file: "share-seal.ttf", weight: 900 },
  { name: "Display", file: "share-display.ttf", weight: 700 },
  { name: "Han", file: "share-han.ttf", weight: 500 },
] as const;

const loadFonts = () =>
  Promise.all(FACES.map(async ({ name, file, weight }) => ({ name, weight, data: Buffer.from(await readAsset(`fonts/${file}`), "base64") })));

const HAN = /\p{Script=Han}/u;

/** The tagline comes as lines, so Chinese never breaks inside a word. */
type ShareImageCopy = { headline: string; tagline: string[]; footnote: string };

export async function shareImage({ headline, tagline: lines, footnote }: ShareImageCopy) {
  const headlineIsHan = HAN.test(headline);
  const [artwork, fonts] = await Promise.all([readAsset("share-art.jpg"), loadFonts()]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: COLORS.page, color: COLORS.text, fontFamily: "Display, Han" }}>
        {/* next/image can't run inside a generated picture. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/jpeg;base64,${artwork}`} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, paddingLeft: 72 }}>
          <div style={{ width: 84, height: 84, display: "flex", alignItems: "center", justifyContent: "center", background: COLORS.accent, borderRadius: 8 }}>
            <div
              style={{
                width: 70,
                height: 70,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: `inset 0 0 0 3px ${COLORS.page}`,
                borderRadius: 3,
                fontFamily: "Seal",
                fontSize: 46,
                color: COLORS.page,
              }}
            >
              掼
            </div>
          </div>
          <div style={{ fontSize: 116, lineHeight: 0.95, fontFamily: headlineIsHan ? "Seal" : "Display" }}>{headline}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 36, lineHeight: 1.3, color: COLORS.muted }}>
            {lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
          <div style={{ fontSize: 25, color: COLORS.gold }}>{footnote}</div>
        </div>
      </div>
    ),
    { ...shareImageSize, fonts },
  );
}
