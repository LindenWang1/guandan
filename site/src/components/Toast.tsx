"use client";

import { XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { Button } from "./ui/Button";

type ToastAction = { label: string; onSelect: () => void };
type ToastMessage = { id: number; text: string; lang?: string; action?: ToastAction; onDismiss?: () => void };
type ShowToast = (message: Omit<ToastMessage, "id">) => void;

const ToastContext = createContext<ShowToast>(() => {});

export const useToast = () => useContext(ToastContext);

const HIDE_AFTER_MS = 5000;
const HIDE_ACTION_AFTER_MS = 12000;

/** Hides the toast after a while, counting as a dismissal. The clock stops while someone is hovering or focused on it. */
function useAutoHide(toast: ToastMessage | null, paused: boolean, hide: () => void) {
  useEffect(() => {
    if (!toast || paused) return;
    const timer = window.setTimeout(
      () => {
        toast.onDismiss?.();
        hide();
      },
      toast.action ? HIDE_ACTION_AFTER_MS : HIDE_AFTER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [toast, paused, hide]);
}

/** One message at a time, announced politely. Messages with an action stay a little longer. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [paused, setPaused] = useState(false);
  const show = useCallback<ShowToast>((message) => setToast({ ...message, id: Date.now() }), []);
  const hide = useCallback(() => {
    setToast(null);
    setPaused(false);
  }, []);
  useAutoHide(toast, paused, hide);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex justify-center px-4">
        <AnimatePresence mode="popLayout">
          {toast && <ToastCard key={toast.id} toast={toast} onClose={hide} onPause={setPaused} />}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

type ToastCardProps = { toast: ToastMessage; onClose: () => void; onPause: (paused: boolean) => void };

function ToastCard({ toast, onClose, onPause }: ToastCardProps) {
  const copy = useCopy();
  const dismiss = () => {
    toast.onDismiss?.();
    onClose();
  };
  const accept = () => {
    toast.action?.onSelect();
    onClose();
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", duration: 0.35, bounce: 0 } }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.15, ease: "easeOut" } }}
      onPointerEnter={() => onPause(true)}
      onPointerLeave={() => onPause(false)}
      onFocus={() => onPause(true)}
      onBlur={() => onPause(false)}
      className="theme-dark pointer-events-auto flex max-w-md items-center gap-3 rounded-panel bg-surface-raised py-2 pr-2 pl-4 text-small text-text shadow-panel"
    >
      <p lang={toast.lang} className="flex-1">
        {toast.text}
      </p>
      {toast.action && (
        <Button variant="primary" onClick={accept} lang={toast.lang}>
          {toast.action.label}
        </Button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label={copy.toast.dismiss}
        className="flex size-10 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-hover hover:text-text"
      >
        <XIcon size={16} aria-hidden="true" />
      </button>
    </motion.div>
  );
}
