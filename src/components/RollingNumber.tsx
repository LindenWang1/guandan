"use client";

import { animate, useMotionValue, useTransform, motion } from "motion/react";
import { useEffect } from "react";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

/** Counts from the previous value to the new one, or jumps straight there when motion is reduced. Screen readers get the final value only. */
export function RollingNumber({ value, decimals = 1, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const shown = useMotionValue(value);
  const text = useTransform(shown, (current) => `${current.toFixed(decimals)}${suffix}`);

  const still = useSettledReducedMotion();

  useEffect(() => {
    if (still) {
      shown.set(value);
      return;
    }
    const controls = animate(shown, value, { duration: 0.6, ease: [0.2, 0, 0, 1] });
    return () => controls.stop();
  }, [shown, value, still]);

  return (
    <>
      <span className="sr-only">{`${value.toFixed(decimals)}${suffix}`}</span>
      <motion.span aria-hidden="true" className="tabular-nums">
        {text}
      </motion.span>
    </>
  );
}
