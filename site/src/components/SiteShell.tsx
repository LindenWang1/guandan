"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { type Locale, LocaleProvider } from "@/i18n/LocaleProvider";
import { CursorTrail } from "./CursorTrail";
import { EasterEggs } from "./EasterEggs";
import { LanguageSuggestion } from "./LanguageSuggestion";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SmoothScroll } from "./SmoothScroll";
import { ToastProvider } from "./Toast";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

/** Everything around a page's own content: language, toasts, smooth scrolling, the header and the footer. */
export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const reduceMotion = useSettledReducedMotion();
  return (
    <LocaleProvider locale={locale}>
      <ToastProvider>
        <EasterEggs>
          <MotionConfig reducedMotion="user">
            <SmoothScroll enabled={!reduceMotion}>
              <SiteHeader />
              <main id="main" className="overflow-x-clip">{children}</main>
              <SiteFooter />
              <CursorTrail />
              <LanguageSuggestion />
            </SmoothScroll>
          </MotionConfig>
        </EasterEggs>
      </ToastProvider>
    </LocaleProvider>
  );
}
