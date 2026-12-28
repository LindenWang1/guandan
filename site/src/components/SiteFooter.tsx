"use client";

import { useCopy } from "@/i18n/LocaleProvider";
import { REPO_URL } from "@/lib/ladder";
import { SiteLink } from "./SiteLink";
import { TEXT_LINK_CLASSES, TextLink } from "./ui/TextLink";

export function SiteFooter() {
  const { final, header } = useCopy();
  return (
    <footer className="px-5 py-10 sm:px-8 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <nav aria-label={header.footerLabel} className="flex flex-wrap gap-x-6 gap-y-2">
          {header.pages.map((page) => (
            <SiteLink key={page.to} to={page.to} className={TEXT_LINK_CLASSES}>
              {page.label}
            </SiteLink>
          ))}
          <TextLink href={REPO_URL}>{header.source}</TextLink>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-4 text-small text-text-faint">
          <p>{final.credit}</p>
          <p>{final.research}</p>
        </div>
      </div>
    </footer>
  );
}
