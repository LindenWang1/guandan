"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

/**
 * The climb from 2 to Ace, tied to scroll position. Decorative: a reader at the
 * bottom of the page has "won at Ace", the same way a team wins the match.
 */
export function LevelRail() {
  const { scrollYProgress } = useScroll();
  const [level, setLevel] = useState(0);
  const reduceMotion = useSettledReducedMotion();

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    setLevel(Math.min(RANKS.length - 1, Math.floor(progress * RANKS.length)));
  });

  return (
    <div aria-hidden="true" className="theme-dark fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-control bg-page/70 p-1 shadow-panel backdrop-blur-md xl:flex">
      {RANKS.map((rank, index) => {
        const active = index === level;
        return (
          <span key={rank} className="relative flex size-7 items-center justify-center">
            {active && (
              <motion.span
                layoutId="rail-level"
                className="absolute inset-0 rounded-cell bg-accent"
                transition={reduceMotion ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0 }}
              />
            )}
            <span
              className={`numeric relative text-caption transition-colors duration-200 ${
                active ? "font-semibold text-on-accent" : index < level ? "text-text-muted" : "text-text-faint/50"
              }`}
            >
              {rank}
            </span>
          </span>
        );
      })}
    </div>
  );
}
