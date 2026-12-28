"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

const SUITS = ["♠", "♥", "♣", "♦"];
const SPAWN_DISTANCE = 46;
const MAX_FLAKES = 18;
const FOLLOW = { stiffness: 380, damping: 32, mass: 0.5 };
const LAMP = { stiffness: 90, damping: 22, mass: 0.8 };
const INTERACTIVE = "a[href], button, [role='button'], input, select, textarea, label";

let spawnCount = 0;

function makeFlake(x: number, y: number, travel: { dx: number; dy: number }) {
  spawnCount += 1;
  const suit = SUITS[spawnCount % SUITS.length];
  const flake = document.createElement("span");
  flake.className = `cursor-flake ${suit === "♥" || suit === "♦" ? "is-red" : ""}`;
  flake.textContent = suit;
  flake.style.left = `${x}px`;
  flake.style.top = `${y}px`;
  const spin = (spawnCount % 2 ? 1 : -1) * (40 + (spawnCount % 5) * 18);
  const drift = { x: -travel.dx * 0.35 + ((spawnCount % 7) - 3) * 6, y: -travel.dy * 0.35 + 34 };
  const soft = "cubic-bezier(0.2, 0, 0, 1)";
  flake.animate(
    [
      { transform: `translate(-50%, -50%) rotate(${spin * 0.1}deg) scale(0.4)`, opacity: 0, easing: soft },
      { transform: `translate(-50%, -50%) rotate(${spin * 0.25}deg) scale(1)`, opacity: 1, offset: 0.14, easing: "ease-in-out" },
      {
        transform: `translate(calc(-50% + ${drift.x * 0.55}px), calc(-50% + ${drift.y * 0.5}px)) rotate(${spin * 0.6}deg) rotateY(70deg) scale(0.9)`,
        opacity: 0.85,
        offset: 0.55,
        easing: "ease-in",
      },
      {
        transform: `translate(calc(-50% + ${drift.x}px), calc(-50% + ${drift.y}px)) rotate(${spin}deg) rotateY(150deg) scale(0.7)`,
        opacity: 0,
      },
    ],
    { duration: 1200, easing: "linear", fill: "forwards" },
  ).onfinish = () => flake.remove();
  return flake;
}

function useCursorEnabled() {
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)", false);
  const reduceMotion = useSettledReducedMotion();
  return finePointer && !reduceMotion;
}

function useTrail(enabled: boolean) {
  const layerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const [overControl, setOverControl] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let last = { x: 0, y: 0 };
    let travelled = 0;

    const onMove = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
      setVisible(true);
      const target = event.target instanceof Element ? event.target : null;
      const onControl = Boolean(target?.closest(INTERACTIVE));
      setOverControl(onControl);
      const step = { dx: event.clientX - last.x, dy: event.clientY - last.y };
      travelled += Math.hypot(step.dx, step.dy);
      last = { x: event.clientX, y: event.clientY };
      const layer = layerRef.current;
      if (onControl || !layer || travelled < SPAWN_DISTANCE) return;
      travelled = 0;
      if (layer.childElementCount >= MAX_FLAKES) layer.firstElementChild?.remove();
      layer.append(makeFlake(event.clientX, event.clientY, step));
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, x, y]);

  return { layerRef, x, y, overControl, visible };
}

/** A lamp, a card chip that tags along, and a few cards shaken loose as the pointer moves. */
export function CursorTrail() {
  const enabled = useCursorEnabled();
  const { layerRef, x, y, overControl, visible } = useTrail(enabled);
  const chipX = useSpring(x, FOLLOW);
  const chipY = useSpring(y, FOLLOW);
  const lampX = useSpring(x, LAMP);
  const lampY = useSpring(y, LAMP);

  if (!enabled) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      <motion.div
        className="cursor-lamp absolute top-0 left-0 size-[38rem] -translate-1/2 rounded-full"
        style={{ x: lampX, y: lampY }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ duration: 0.4 }}
      />
      <div ref={layerRef} className="absolute inset-0 [perspective:400px]" />
      <motion.div className="absolute top-0 left-0" style={{ x: chipX, y: chipY }}>
        <motion.span
          className="cursor-chip block"
          animate={{
            opacity: visible ? 1 : 0,
            scale: overControl ? 1.55 : 1,
            rotate: overControl ? 0 : -14,
            x: overControl ? 14 : 16,
            y: overControl ? 14 : 18,
          }}
          transition={{ type: "spring", duration: 0.3, bounce: 0 }}
          data-active={overControl || undefined}
        />
      </motion.div>
    </div>
  );
}
