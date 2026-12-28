"use client";

import { usePathname, useRouter } from "next/navigation";
import { TranslateIcon } from "@phosphor-icons/react";
import type { MouseEvent } from "react";
import { type Locale, useCopy } from "@/i18n/LocaleProvider";
import { pageOf, pathIn } from "@/i18n/paths";
import { buttonClasses } from "./ui/Button";

/** The section nearest the top of the screen, or the open puzzle, so switching language keeps your place. */
function currentPlace() {
  const sections = [...document.querySelectorAll<HTMLElement>("main section[id]")];
  const passed = sections.filter((section) => section.getBoundingClientRect().top <= window.innerHeight * 0.4);
  const id = passed.at(-1)?.id;
  return id && id !== "top" ? `#${id}` : window.location.hash;
}

export function LanguageSwitch({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  const { switchLanguage } = useCopy();
  const router = useRouter();
  const href = pathIn(switchLanguage.locale as Locale, pageOf(usePathname()));
  const keepPlace = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    router.push(`${href}${currentPlace()}`);
  };
  return (
    <a
      href={href}
      hrefLang={switchLanguage.lang}
      lang={switchLanguage.lang}
      onClick={keepPlace}
      className={buttonClasses({ variant: wide ? "secondary" : "ghost", className: `${wide ? "w-full" : "px-3"} ${className}` })}
    >
      <TranslateIcon size={18} aria-hidden="true" />
      {switchLanguage.label}
    </a>
  );
}
