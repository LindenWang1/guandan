import type { MetadataRoute } from "next";
import { pathIn } from "@/i18n/paths";
import { languagePaths, PAGES, SITE_URL } from "./site";

const absolute = (path: string) => new URL(path, SITE_URL).href;

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((page) => {
    const languages = Object.fromEntries(Object.entries(languagePaths(page)).map(([language, path]) => [language, absolute(path)]));
    return (["en", "zh"] as const).map((locale) => ({ url: absolute(pathIn(locale, page)), alternates: { languages } }));
  });
}
