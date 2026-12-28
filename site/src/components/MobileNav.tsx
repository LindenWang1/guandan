"use client";

import { ArrowUpRightIcon, ListIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { REPO_URL } from "@/lib/ladder";
import { useDismiss } from "@/lib/useDismiss";
import { LanguageSwitch } from "./LanguageSwitch";
import { SiteLink } from "./SiteLink";
import { buttonClasses } from "./ui/Button";

const SHEET = {
  hidden: { opacity: 0, clipPath: "inset(0 0 100% 0 round 0 0 20px 20px)" },
  shown: {
    opacity: 1,
    clipPath: "inset(0 0 0% 0 round 0 0 20px 20px)",
    transition: { duration: 0.35, ease: [0.2, 0, 0, 1], staggerChildren: 0.04, delayChildren: 0.08 },
  },
  gone: { opacity: 0, transition: { duration: 0.15 } },
} as const;

const ITEM = {
  hidden: { opacity: 0, y: -8, filter: "blur(4px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.3, ease: "easeOut" } },
} as const;

/** The section links, folded behind one button on narrow screens. */
export function MobileNav() {
  const { header } = useCopy();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, rootRef, triggerRef);

  return (
    <div ref={rootRef} className="xl:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? header.closeMenu : header.openMenu}
        onClick={() => setOpen((value) => !value)}
        className={buttonClasses({ variant: "ghost", size: "icon" })}
      >
        {open ? <XIcon size={20} aria-hidden="true" /> : <ListIcon size={20} aria-hidden="true" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label={header.sectionsLabel}
            variants={SHEET}
            initial="hidden"
            animate="shown"
            exit="gone"
            className="absolute inset-x-0 top-16 bg-surface px-5 pt-2 pb-6 shadow-panel"
          >
            <ul className="flex flex-col">
              {header.nav.map((item) => (
                <motion.li key={item.to} variants={ITEM}>
                  <SiteLink to={item.to} onClick={close} className="flex min-h-14 items-center font-display text-heading font-semibold text-text">
                    {item.label}
                  </SiteLink>
                </motion.li>
              ))}
              <motion.li variants={ITEM}>
                <a href={REPO_URL} className={buttonClasses({ variant: "secondary", className: "mt-3 w-full" })}>
                  {header.source}
                  <ArrowUpRightIcon size={16} aria-hidden="true" />
                </a>
              </motion.li>
              <motion.li variants={ITEM} className="md:hidden">
                <LanguageSwitch wide className="mt-2" />
              </motion.li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
