"use client";

import { CaretDownIcon, GithubLogoIcon, type Icon, RobotIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { type FocusEvent, type KeyboardEvent, useCallback, useRef, useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { DEPLOY_URL, REPO_URL } from "@/lib/ladder";
import { useDismiss } from "@/lib/useDismiss";
import { buttonClasses } from "./ui/Button";

type PlayOption = { id: "practice" | "room" | "source"; href?: string; icon: Icon };

const LEFT_HALF = "rounded-e-none pe-3";
const RIGHT_HALF = "rounded-s-none ms-px w-9 px-0";

const OPTIONS: PlayOption[] = [
  { id: "practice", icon: RobotIcon },
  { id: "room", href: DEPLOY_URL, icon: UsersThreeIcon },
  { id: "source", href: REPO_URL, icon: GithubLogoIcon },
];

const ENTER = { opacity: 1, scale: 1, y: 0, transition: { duration: 0.25, ease: [0.2, 0, 0, 1] } } as const;
const EXIT = { opacity: 0, scale: 0.97, y: -6, transition: { duration: 0.15, ease: "easeOut" } } as const;

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>("[role='menuitem']")];
  const current = items.indexOf(document.activeElement as HTMLElement);
  const steps: Record<string, number> = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 };
  if (!(event.key in steps)) return;
  event.preventDefault();
  items[(steps[event.key] + items.length) % items.length]?.focus();
}

export function PlayMenu() {
  const { playMenu, playUrl } = useCopy();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, rootRef, triggerRef);

  const closeWhenFocusLeaves = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
  };

  const openWithKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    setOpen(true);
  };

  return (
    <div ref={rootRef} onBlur={closeWhenFocusLeaves} className="relative flex">
      <a href={playUrl} className={buttonClasses({ variant: "primary", className: LEFT_HALF })}>
        {playMenu.trigger}
      </a>
      <button
        ref={triggerRef}
        type="button"
        aria-label={playMenu.label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="play-menu"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={openWithKeys}
        className={buttonClasses({ variant: "primary", className: RIGHT_HALF })}
      >
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ type: "spring", duration: 0.3, bounce: 0 }}>
          <CaretDownIcon size={14} weight="bold" aria-hidden="true" />
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id="play-menu"
            role="menu"
            aria-label={playMenu.label}
            onKeyDown={moveFocus}
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={ENTER}
            exit={EXIT}
            onAnimationStart={() => requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus())}
            className="absolute top-[calc(100%+0.5rem)] right-0 z-10 w-80 origin-top-right rounded-panel bg-surface-raised p-1.5 shadow-panel"
          >
            {OPTIONS.map((option) => (
              <a
                key={option.id}
                role="menuitem"
                href={option.href ?? playUrl}
                onClick={close}
                className="flex items-start gap-3 rounded-[0.875rem] px-3 py-2.5 text-left outline-offset-0 hover:bg-surface-hover focus-visible:bg-surface-hover"
              >
                <option.icon size={20} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                <span>
                  <span className="block text-small font-medium text-text">{playMenu[option.id].label}</span>
                  <span className="block text-caption text-text-faint">{playMenu[option.id].detail}</span>
                </span>
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
