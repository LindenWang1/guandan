import type { Metadata, Viewport } from "next";
import { createElement } from "react";
import type { Copy } from "@/i18n/en";
import type { Locale } from "@/i18n/LocaleProvider";
import { pathIn } from "@/i18n/paths";

export const viewport: Viewport = {
  themeColor: "#120d0b",
};

/** The public address of the site, for absolute share links and the sitemap. Set NEXT_PUBLIC_SITE_URL when deploying. */
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? (vercelHost ? `https://${vercelHost}` : "http://localhost:3217"),
);

export const PAGES = ["/", "/endgames", "/rules"];

/** The address of one page in each language, for search engines. */
export const languagePaths = (page: string) => ({ en: pathIn("en", page), "zh-Hans": pathIn("zh", page), "x-default": pathIn("en", page) });

const OG_LOCALES: Record<string, string> = { en: "en_US", zh: "zh_CN" };

export function metadataFor(copy: Copy, page: string, { title, description } = copy.meta): Metadata {
  const path = pathIn(copy.locale as Locale, page);
  return {
    metadataBase: SITE_URL,
    title,
    description,
    alternates: { canonical: path, languages: languagePaths(page) },
    openGraph: { title, description, type: "website", url: path, siteName: copy.header.brand, locale: OG_LOCALES[copy.locale] },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Tells search engines what the site is, so the game and its questions can show up as rich results. */
export function StructuredData({ copy }: { copy: Copy }) {
  const url = new URL(pathIn(copy.locale as Locale, "/"), SITE_URL).href;
  const graph = [
    {
      "@type": "VideoGame",
      name: copy.header.brand,
      description: copy.meta.description,
      url: copy.playUrl,
      inLanguage: ["en", "zh-Hans"],
      gamePlatform: "Web browser",
      playMode: ["SinglePlayer", "MultiPlayer"],
      genre: "Card game",
      author: { "@type": "Person", name: "Linden Wang" },
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      url,
      mainEntity: copy.faq.items.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
  return createElement("script", { type: "application/ld+json", dangerouslySetInnerHTML: { __html: json } });
}

/** Without JavaScript the scroll reveals never run, so the content they hold is shown as it is. */
export function NoScriptReveal() {
  return createElement("noscript", {
    dangerouslySetInnerHTML: { __html: "<style>[data-reveal]{opacity:1!important;transform:none!important;filter:none!important}</style>" },
  });
}
