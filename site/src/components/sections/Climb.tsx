"use client";

import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { isHandOver, type Outcome, outcomeOf, type SeatId, teamOf } from "@/lib/finish";
import { Button } from "../ui/Button";
import { FeltSurface } from "../ui/FeltSurface";
import { Section } from "../ui/Section";

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

const SEAT_PLACEMENT: Record<SeatId, string> = {
  partner: "col-start-2 row-start-1",
  left: "col-start-1 row-start-2",
  right: "col-start-3 row-start-2",
  you: "col-start-2 row-start-3",
};

const FADE = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6, transition: { duration: 0.12 } },
  transition: { duration: 0.25, ease: "easeOut" },
} as const;

/** The finishing order to show: once a hand ends with a third finisher, the fourth is known too. */
function shownOrder(order: SeatId[], outcome: Outcome | null) {
  if (!outcome || outcome.bothPay) return order;
  return [...order, outcome.last];
}

function SeatButton({ seat, place, onTap, disabled }: { seat: SeatId; place: string | null; onTap: () => void; disabled: boolean }) {
  const { climb } = useCopy();
  const team = teamOf(seat) === "yours" ? climb.yourTeam : climb.theirTeam;
  return (
    <button
      type="button"
      onClick={onTap}
      aria-disabled={disabled}
      aria-label={climb.seatLabel(seat, team, place)}
      className={`flex size-full min-h-20 flex-col items-center justify-center gap-1 rounded-control px-2 shadow-ring transition-colors duration-150 ${disabled ? "cursor-default" : "hover:bg-page/60"} ${
        place ? "bg-surface-raised" : "bg-page/35"
      }`}
    >
      <span className="text-small font-semibold text-text">{climb.seatName(seat)}</span>
      <span className="text-caption text-text-faint">{team}</span>
      <AnimatePresence initial={false}>
        {place && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="rounded-chip bg-accent px-2 py-0.5 text-caption font-semibold text-on-accent"
          >
            {place}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function LevelTrack({ levels }: { levels: number }) {
  return (
    <ol className="grid grid-cols-13 gap-1" aria-hidden="true">
      {RANKS.map((rank, index) => {
        const reached = index <= levels;
        return (
          <li key={rank} className="flex flex-col items-center gap-1.5">
            <motion.span
              className="h-2 w-full rounded-full"
              animate={{ backgroundColor: reached ? "var(--color-accent)" : "var(--color-line)" }}
              transition={{ duration: 0.25, ease: "easeOut", delay: reached ? index * 0.08 : 0 }}
            />
            <span className={`numeric text-caption ${index === levels ? "font-semibold text-text" : "text-text-faint"}`}>{rank}</span>
          </li>
        );
      })}
    </ol>
  );
}

const LEVELS_TO_WIN = [3, 2, 1] as const;

/** What each finish is worth, with the one you just played picked out. */
function FinishGuide({ outcome }: { outcome: Outcome | null }) {
  const { climb } = useCopy();
  return (
    <ul className="flex flex-col gap-1">
      {LEVELS_TO_WIN.map((levels) => {
        const reached = outcome?.levels === levels;
        return (
          <li
            key={levels}
            aria-current={reached || undefined}
            className={`flex items-baseline gap-4 rounded-control px-4 py-2.5 transition-[background-color,color,box-shadow] duration-200 ${
              reached ? "bg-surface-raised text-text shadow-ring" : "text-text-muted"
            }`}
          >
            <span className={`numeric text-lead font-semibold ${reached ? "text-accent-text" : "text-text"}`}>+{levels}</span>
            <span className="text-body">{climb.guide[levels]}</span>
          </li>
        );
      })}
    </ul>
  );
}

function ResultPanel({ outcome, canReset, onReset }: { outcome: Outcome | null; canReset: boolean; onReset: () => void }) {
  const { climb } = useCopy();
  const levels = outcome?.levels ?? 0;
  return (
    <div className="panel flex flex-col gap-6 p-6 sm:p-8">
      <div aria-live="polite" className="min-h-14 content-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={outcome ? `${outcome.first}-${outcome.levels}-${outcome.last}` : "waiting"} {...FADE}>
            {outcome ? (
              <p className="font-display text-heading font-semibold text-text">{climb.result(outcome.winners === "yours", outcome.levels)}</p>
            ) : (
              <p className="text-body text-text-muted">{climb.waiting}</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <FinishGuide outcome={outcome} />
      <div className="flex flex-col gap-3">
        <p className="text-small text-text-muted">{outcome ? climb.move(RANKS[0], RANKS[levels]) : climb.track}</p>
        <LevelTrack levels={levels} />
      </div>
      <div className="min-h-20">
        {outcome && (
          <motion.div {...FADE}>
            <p className="text-small text-text">{climb.tribute(outcome.bothPay, outcome.first, outcome.last)}</p>
            <p className="mt-1 text-caption text-text-faint">{climb.skipTribute(outcome.bothPay, outcome.last)}</p>
          </motion.div>
        )}
      </div>
      <Button variant="secondary" onClick={onReset} disabled={!canReset} className="mt-auto self-start">
        <ArrowCounterClockwiseIcon size={16} aria-hidden="true" />
        {climb.reset}
      </Button>
    </div>
  );
}

export function Climb() {
  const { climb } = useCopy();
  const [order, setOrder] = useState<SeatId[]>([]);
  const over = isHandOver(order);
  const outcome = over ? outcomeOf(order) : null;
  const shown = shownOrder(order, outcome);
  const placeOf = (seat: SeatId) => {
    const index = shown.indexOf(seat);
    return index === -1 ? null : climb.places[index];
  };
  const tap = (seat: SeatId) => setOrder((current) => (isHandOver(current) || current.includes(seat) ? current : [...current, seat]));

  return (
    <Section id="climb" title={climb.title} intro={climb.intro}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-panel-outer bg-surface p-2 shadow-panel">
          <FeltSurface role="group" aria-label={climb.tableLabel} className="grid aspect-square grid-cols-3 grid-rows-3 gap-2 rounded-panel p-3 sm:aspect-[4/3] lg:aspect-auto lg:h-full sm:gap-3 sm:p-5">
            {(Object.keys(SEAT_PLACEMENT) as SeatId[]).map((seat) => (
              <div key={seat} className={`relative ${SEAT_PLACEMENT[seat]}`}>
                <SeatButton seat={seat} place={placeOf(seat)} onTap={() => tap(seat)} disabled={over || order.includes(seat)} />
              </div>
            ))}
            <div className="relative col-start-2 row-start-2 flex items-center justify-center text-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p key={over ? "over" : order.length} {...FADE} className="text-caption text-text-muted sm:text-small">
                  {over ? climb.handOver : climb.prompts[order.length]}
                </motion.p>
              </AnimatePresence>
            </div>
          </FeltSurface>
        </div>
        <ResultPanel outcome={outcome} canReset={order.length > 0} onReset={() => setOrder([])} />
      </div>
    </Section>
  );
}
