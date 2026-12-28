"use client";

import { createContext, type ReactNode, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { type SavedHand, TableSession } from "@/lib/tableSession";

const SessionContext = createContext<TableSession | null>(null);
const STORAGE_KEY = "guandan-site-hand";

/** A hand saved by an older version of the page may no longer replay, in which case a fresh one is dealt. */
function resumeSavedHand(session: TableSession) {
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved) session.resume(JSON.parse(saved) as SavedHand);
  } catch {
    session.restart();
  }
}

function saveHand(session: TableSession) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session.save()));
  } catch {
    // Private browsing can refuse storage; the hand simply won't survive leaving the page.
  }
}

/** Shares one live table between the hand you play and the network that studies it, and keeps it across a language switch. */
export function TableProvider({ children }: { children: ReactNode }) {
  const [session] = useState(() => new TableSession());
  useEffect(() => {
    resumeSavedHand(session);
    const unsubscribe = session.subscribe(() => saveHand(session));
    return () => {
      unsubscribe();
      session.stop();
    };
  }, [session]);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useTable() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useTable needs a TableProvider above it.");
  const view = useSyncExternalStore(session.subscribe, session.getView, session.getFirstView);
  return { session, view };
}
