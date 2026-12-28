"use client";

import { useEffect } from "react";

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/**
 * The browser jumps to a URL's #section before fonts load and the scroll story measures itself,
 * so the section drifts out of place. Once the layout settles, land on it again.
 */
export function useHashLanding() {
  useEffect(() => {
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    if (!target) return;
    let cancelled = false;
    const land = async () => {
      await document.fonts.ready;
      await nextFrame();
      if (!cancelled) target.scrollIntoView({ block: "start", behavior: "instant" });
    };
    land();
    return () => {
      cancelled = true;
    };
  }, []);
}
