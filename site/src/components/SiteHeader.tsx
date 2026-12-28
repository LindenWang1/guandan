"use client";

import { GithubLogoIcon } from "@phosphor-icons/react";
import { useCopy } from "@/i18n/LocaleProvider";
import { REPO_URL } from "@/lib/ladder";
import { useEasterEggs } from "./EasterEggs";
import { LanguageSwitch } from "./LanguageSwitch";
import { MobileNav } from "./MobileNav";
import { PlayMenu } from "./PlayMenu";
import { RulesDrawer } from "./RulesDrawer";
import { Seal } from "./Seal";
import { SiteLink } from "./SiteLink";
import { LinkButton } from "./ui/Button";

export function SiteHeader() {
  const { header } = useCopy();
  const { tapSeal } = useEasterEggs();
  return (
    <header className="theme-dark print:hidden fixed inset-x-0 top-0 z-50 bg-page/80 backdrop-blur-md">
      <a
        href="#main"
        className="absolute top-2 left-2 -translate-y-20 rounded-control bg-card-face px-4 py-2 text-small font-medium text-card-ink focus-visible:translate-y-0"
      >
        {header.skip}
      </a>
      <div className="px-3 sm:px-8">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 sm:gap-6">
        <SiteLink to="#top" onClick={tapSeal} className="flex shrink-0 items-center gap-2.5 rounded-control font-display text-lead font-semibold">
          <Seal characters="掼" size={30} />
          <span className="max-[23rem]:sr-only">{header.brand}</span>
        </SiteLink>
        <nav aria-label={header.sectionsLabel} className="ml-auto hidden xl:block">
          <ul className="flex items-center gap-1">
            {header.nav.map((item) => (
              <li key={item.to}>
                <SiteLink
                  to={item.to}
                  className="rounded-control px-3 py-2 text-small whitespace-nowrap text-text-muted transition-colors duration-150 hover:text-text"
                >
                  {item.label}
                </SiteLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2 xl:ml-0">
          <LanguageSwitch className="max-md:hidden" />
          <RulesDrawer />
          <LinkButton href={REPO_URL} variant="ghost" size="icon" aria-label={header.source} className="max-xl:hidden">
            <GithubLogoIcon size={20} weight="regular" className="shrink-0" aria-hidden="true" />
          </LinkButton>
          <MobileNav />
          <PlayMenu />
        </div>
      </div>
      </div>
    </header>
  );
}
