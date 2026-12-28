"use client";

import { createContext, type ReactNode, useContext } from "react";
import { type Copy, en } from "./en";
import { zh } from "./zh";

export type Locale = "en" | "zh";

const COPIES: Record<Locale, Copy> = { en, zh };

const CopyContext = createContext<Copy>(en);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <CopyContext.Provider value={COPIES[locale]}>{children}</CopyContext.Provider>;
}

export const useCopy = () => useContext(CopyContext);
