import type { Locale } from "./LocaleProvider";

const CHINESE_ROOT = "/zh";

/** The address of a page in one language: "/rules" is "/rules" in English and "/zh/rules" in Chinese. */
export function pathIn(locale: Locale, page: string) {
  if (locale === "en") return page;
  return page === "/" ? CHINESE_ROOT : `${CHINESE_ROOT}${page}`;
}

/** The page behind an address, whichever language it was opened in. */
export function pageOf(pathname: string) {
  if (pathname !== CHINESE_ROOT && !pathname.startsWith(`${CHINESE_ROOT}/`)) return pathname;
  return pathname.slice(CHINESE_ROOT.length) || "/";
}
