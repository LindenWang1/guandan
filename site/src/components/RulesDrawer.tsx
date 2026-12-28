"use client";

import { BookOpenTextIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCopy } from "@/i18n/LocaleProvider";
import { SiteLink } from "./SiteLink";
import { buttonClasses, LinkButton } from "./ui/Button";

const MORPH = { type: "spring", duration: 0.45, bounce: 0 } as const;

function useDialogFocus(open: boolean, panelRef: React.RefObject<HTMLDivElement | null>, triggerRef: React.RefObject<HTMLButtonElement | null>) {
  const wasOpen = useRef(false);
  useEffect(() => {
    const main = document.getElementById("main");
    if (open) {
      wasOpen.current = true;
      main?.setAttribute("inert", "");
      document.documentElement.style.overflow = "hidden";
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      return;
    }
    main?.removeAttribute("inert");
    document.documentElement.style.overflow = "";
    if (wasOpen.current) triggerRef.current?.focus();
  }, [open, panelRef, triggerRef]);
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Opens the rules from anywhere with the ? key, the convention for help. */
function useHelpShortcut(openRules: () => void) {
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "?" || event.metaKey || event.ctrlKey || isTyping(event.target)) return;
      event.preventDefault();
      openRules();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openRules]);
}

function trapTab(event: KeyboardEvent<HTMLDivElement>) {
  const focusable = event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function RulesDrawer() {
  const { rules, playUrl } = useCopy();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(open, panelRef, triggerRef);
  useHelpShortcut(() => setOpen(true));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") setOpen(false);
    if (event.key === "Tab") trapTab(event);
  };

  return (
    <>
      <span className="relative block size-10 sm:h-10 sm:w-[8.25rem]">
        {!open && (
          <motion.button
            ref={triggerRef}
            layoutId="rules-surface"
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-keyshortcuts="Shift+Slash"
            aria-label={rules.trigger}
            transition={MORPH}
            style={{ borderRadius: 10 }}
            className="absolute inset-0 flex items-center justify-center gap-2 bg-surface-raised text-small font-medium text-text shadow-ring hover:bg-surface-hover"
          >
            <BookOpenTextIcon size={18} aria-hidden="true" />
            <span className="hidden sm:inline">{rules.trigger}</span>
          </motion.button>
        )}
      </span>
      <BodyPortal>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="rules-backdrop"
              aria-hidden="true"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="fixed inset-0 z-[70] bg-page/70 backdrop-blur-sm"
            />
            <motion.div
              key="rules-panel"
              ref={panelRef}
              layoutId="rules-surface"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rules-title"
              onKeyDown={onKeyDown}
              transition={MORPH}
              style={{ borderRadius: 20 }}
              className="fixed top-3 right-3 bottom-3 z-[80] flex w-[min(28rem,calc(100vw-1.5rem))] flex-col overflow-hidden bg-surface shadow-panel"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.18, duration: 0.2 } }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
                  <h2 id="rules-title" className="text-heading font-semibold">
                    {rules.title}
                  </h2>
                  <button
                    type="button"
                    data-autofocus
                    onClick={() => setOpen(false)}
                    aria-label={rules.close}
                    className="flex size-10 items-center justify-center rounded-full text-text-muted hover:bg-surface-raised hover:text-text"
                  >
                    <XIcon size={18} aria-hidden="true" />
                  </button>
                </div>
                <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
                  <p className="text-body text-text-muted">{rules.intro}</p>
                  <p className="mt-2 text-caption text-text-faint">
                    {rules.shortcutBefore} <kbd className="rounded-chip bg-surface-raised px-1.5 py-0.5 font-mono shadow-ring">?</kbd> {rules.shortcutAfter}
                  </p>
                  <ol className="mt-6 flex flex-col gap-6">
                    {rules.items.map((rule, index) => (
                      <li key={rule.title} className="flex gap-4">
                        <span className="numeric flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-raised text-caption text-text-muted">
                          {index + 1}
                        </span>
                        <div>
                          <h3 className="text-lead font-semibold">{rule.title}</h3>
                          <p className="mt-1 text-small text-text-muted">{rule.body}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="flex flex-wrap gap-2 px-6 py-4 shadow-[0_-1px_0_oklch(1_0_0/0.06)]">
                  <LinkButton href={playUrl} variant="primary">
                    {rules.practice}
                  </LinkButton>
                  <SiteLink to="/rules" className={buttonClasses({ variant: "secondary" })} onClick={() => setOpen(false)}>
                    {rules.full}
                  </SiteLink>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      </BodyPortal>
    </>
  );
}

/** The header blurs its backdrop, which would trap a fixed panel inside it, so the drawer renders at the body. */
function BodyPortal({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setTarget(document.body));
    return () => cancelAnimationFrame(frame);
  }, []);
  return target ? createPortal(children, target) : null;
}
