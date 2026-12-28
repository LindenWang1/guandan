import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });

/** The Chinese fonts hold only the characters on the page: scripts/subset-fonts.mjs. */
const notoSerifSC = localFont({ src: "./fonts/noto-serif-sc.woff2", variable: "--font-noto-serif-sc", weight: "900", adjustFontFallback: false });
const notoSansSCForEnglish = localFont({
  src: "./fonts/noto-sans-sc-en.woff2",
  variable: "--font-noto-sans-sc",
  weight: "100 900",
  preload: false,
  adjustFontFallback: false,
});
const notoSansSCForChinese = localFont({
  src: "./fonts/noto-sans-sc-zh.woff2",
  variable: "--font-noto-sans-sc",
  weight: "100 900",
  adjustFontFallback: false,
});

const classNames = (fonts: { variable: string }[]) => fonts.map((font) => font.variable).join(" ");
const shared = [bricolage, geist, geistMono, notoSerifSC];

export const fontVariables = {
  en: classNames([...shared, notoSansSCForEnglish]),
  zh: classNames([...shared, notoSansSCForChinese]),
};
