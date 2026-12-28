"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

const RISE = { hidden: { opacity: 0, y: 28 }, shown: { opacity: 1, y: 0 } };
const RISE_SOFT = { hidden: { ...RISE.hidden, filter: "blur(6px)" }, shown: { ...RISE.shown, filter: "blur(0px)" } };

type RevealProps = { children: ReactNode; delay?: number; className?: string; soft?: boolean };

/** Lets a block rise into place the first time it scrolls into view. Blur is kept for short text, where it stays cheap. */
export function Reveal({ children, delay = 0, className, soft = false }: RevealProps) {
  const variants = soft ? RISE_SOFT : RISE;
  return (
    <motion.div
      data-reveal=""
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.6, delay, ease: [0.2, 0, 0, 1] }}
    >
      {children}
    </motion.div>
  );
}
