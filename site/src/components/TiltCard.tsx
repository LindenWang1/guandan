"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

const SPRING = { stiffness: 260, damping: 22, mass: 0.6 };
const MAX_TILT = 14;

/** Leans a card toward the pointer and slides a soft glare across its face, unless motion is reduced. */
export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const hovering = useMotionValue(0);
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-MAX_TILT, MAX_TILT]), SPRING);
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [MAX_TILT, -MAX_TILT]), SPRING);
  const lift = useSpring(useTransform(hovering, [0, 1], [0, -10]), SPRING);
  const glareOpacity = useSpring(hovering, SPRING);
  const glareX = useTransform(pointerX, (value) => `${value * 100}%`);
  const glareY = useTransform(pointerY, (value) => `${value * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, oklch(1 0 0 / 0.55), transparent 55%)`;

  const still = useSettledReducedMotion();

  const track = (event: PointerEvent<HTMLDivElement>) => {
    if (still || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.left) / box.width);
    pointerY.set((event.clientY - box.top) / box.height);
    hovering.set(1);
  };
  const reset = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
    hovering.set(0);
  };

  return (
    <div className={`[perspective:700px] ${className}`} onPointerMove={track} onPointerLeave={reset}>
      <motion.div className="relative" style={{ rotateX, rotateY, y: lift }}>
        {children}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-card mix-blend-soft-light"
          style={{ backgroundImage: glare, opacity: glareOpacity }}
        />
      </motion.div>
    </div>
  );
}
