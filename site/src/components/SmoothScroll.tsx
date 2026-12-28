"use client";

import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";

const LENIS_OPTIONS = {
  lerp: 0.085,
  wheelMultiplier: 0.9,
  anchors: true,
  allowNestedScroll: true,
  autoToggle: true,
} as const;

/** Eases wheel scrolling page-wide. Touch keeps native momentum, which already feels right. */
export function SmoothScroll({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  if (!enabled) return children;
  return (
    <ReactLenis root options={LENIS_OPTIONS}>
      {children}
    </ReactLenis>
  );
}
