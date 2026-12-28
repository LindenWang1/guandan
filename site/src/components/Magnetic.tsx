"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

const PULL = 0.22;
const SPRING = { stiffness: 220, damping: 18, mass: 0.5 };

/** Lets a call to action drift a few pixels toward a nearby mouse pointer, unless motion is reduced. */
export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const x = useSpring(useMotionValue(0), SPRING);
  const y = useSpring(useMotionValue(0), SPRING);

  const still = useSettledReducedMotion();

  const track = (event: PointerEvent<HTMLDivElement>) => {
    if (still || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (box.left + box.width / 2)) * PULL);
    y.set((event.clientY - (box.top + box.height / 2)) * PULL);
  };
  const release = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div className={`-m-5 inline-block p-5 ${className}`} onPointerMove={track} onPointerLeave={release}>
      <motion.div style={{ x, y }}>{children}</motion.div>
    </div>
  );
}
