"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { hand } from "@/lib/cards";
import { useCopy } from "@/i18n/LocaleProvider";
import { PlayingCard } from "./PlayingCard";
import { useToast } from "./Toast";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

const SECRET_CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const TAPS_FOR_BOMB = 4;
const TAP_WINDOW_MS = 1200;
const BURST_MS = 2600;

type Eggs = { everyCardWild: boolean; tapSeal: () => void };

const EggsContext = createContext<Eggs>({ everyCardWild: false, tapSeal: () => {} });

export const useEasterEggs = () => useContext(EggsContext);

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

function useSecretCode(onEntered: () => void) {
  const progress = useRef(0);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      progress.current = key === SECRET_CODE[progress.current] ? progress.current + 1 : Number(key === SECRET_CODE[0]);
      if (progress.current < SECRET_CODE.length) return;
      progress.current = 0;
      onEntered();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onEntered]);
}

function useTapCounter(onEnough: () => void) {
  const taps = useRef<number[]>([]);
  return useCallback(() => {
    const now = performance.now();
    taps.current = [...taps.current.filter((time) => now - time < TAP_WINDOW_MS), now];
    if (taps.current.length < TAPS_FOR_BOMB) return;
    taps.current = [];
    onEnough();
  }, [onEnough]);
}

function useConsoleHint(hint: string) {
  useEffect(() => {
    console.info(`%c${hint}`, "color:#e0603f;font-weight:600");
  }, [hint]);
}

export function EasterEggs({ children }: { children: ReactNode }) {
  const copy = useCopy();
  const showToast = useToast();
  const [everyCardWild, setEveryCardWild] = useState(false);
  const wildRef = useRef(false);
  const [burst, setBurst] = useState(0);

  const toggleWild = useCallback(() => {
    wildRef.current = !wildRef.current;
    setEveryCardWild(wildRef.current);
    showToast({ text: wildRef.current ? copy.eggs.allWild : copy.eggs.allNormal });
  }, [copy, showToast]);

  const fourJokers = useCallback(() => {
    setBurst(Date.now());
    showToast({ text: copy.eggs.fourJokers });
  }, [copy, showToast]);

  useSecretCode(toggleWild);
  useConsoleHint(copy.eggs.consoleHint);
  const tapSeal = useTapCounter(fourJokers);

  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(0), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [burst]);

  return (
    <EggsContext.Provider value={{ everyCardWild, tapSeal }}>
      {children}
      <AnimatePresence>{burst > 0 && <JokerBurst key={burst} />}</AnimatePresence>
    </EggsContext.Provider>
  );
}

const JOKERS = hand("SJ BJ SJ BJ", "egg");
const CORNERS = [
  { x: "-60vw", y: "-60vh" },
  { x: "60vw", y: "-60vh" },
  { x: "-60vw", y: "60vh" },
  { x: "60vw", y: "60vh" },
];

/** Four jokers slam into the middle of the screen, the one play nothing can beat. */
function JokerBurst() {
  const reduceMotion = useSettledReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[85] flex items-center justify-center"
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      {!reduceMotion && (
        <motion.span
          className="absolute size-64 rounded-full shadow-[0_0_0_6px_var(--color-accent),0_0_80px_20px_oklch(0.63_0.19_31/0.5)]"
          initial={{ scale: 0.2, opacity: 0 }}
          animate={{ scale: [0.2, 4], opacity: [0.9, 0] }}
          transition={{ delay: 0.42, duration: 0.8, ease: "easeOut" }}
        />
      )}
      <div className="relative flex">
        {JOKERS.map((card, index) => (
          <motion.div
            key={card.id}
            className="-ml-10 first:ml-0"
            initial={reduceMotion ? { opacity: 0 } : { ...CORNERS[index], rotate: index % 2 ? 180 : -180, opacity: 0, scale: 1.4 }}
            animate={{ x: 0, y: 0, rotate: (index - 1.5) * 9, opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: -80, opacity: 0, transition: { duration: 0.3, delay: index * 0.04 } }}
            transition={{ type: "spring", duration: 0.5, bounce: 0, delay: index * 0.06 }}
          >
            <PlayingCard card={card} size="lg" />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
