"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { type ReactNode, useRef } from "react";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

/** A cream sheet that rises over the lacquer as it scrolls in, squaring its corners when it lands. */
export function PaperSheet({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useSettledReducedMotion();
  const { scrollYProgress: arriving } = useScroll({ target: ref, offset: ["start end", "start 15%"] });
  const { scrollYProgress: leaving } = useScroll({ target: ref, offset: ["end 85%", "end start"] });
  const scale = useTransform(() => 0.93 + 0.07 * arriving.get() - 0.05 * leaving.get());
  const topRadius = useTransform(arriving, [0, 1], [48, 0]);
  const bottomRadius = useTransform(leaving, [0, 0.4], [0, 48]);
  const motionStyle = reduceMotion
    ? undefined
    : {
        scale,
        borderTopLeftRadius: topRadius,
        borderTopRightRadius: topRadius,
        borderBottomLeftRadius: bottomRadius,
        borderBottomRightRadius: bottomRadius,
      };

  return (
    <motion.div ref={ref} style={motionStyle} className="theme-paper relative overflow-clip">
      {children}
    </motion.div>
  );
}
