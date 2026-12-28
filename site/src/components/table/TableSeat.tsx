"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCopy } from "@/i18n/LocaleProvider";
import type { SeatId } from "@/lib/finish";
import { tossAngle } from "@/lib/fan";
import type { SeatAction } from "@/lib/tableSession";
import { CARD_MOVE } from "../HandCard";
import { PlayingCard } from "../PlayingCard";

const TABLE_LEVEL = 2;

/** Where a seat's cards travel in from, so you can see who threw them. */
const THROWN_FROM: Record<SeatId, { x: number; y: number }> = {
  you: { x: 0, y: 90 },
  right: { x: 90, y: -30 },
  partner: { x: 0, y: -80 },
  left: { x: -90, y: -30 },
};

const LARGE_PLAY = 6;

function ThrownCards({ seat, action }: { seat: SeatId; action: Exclude<SeatAction, "pass" | null> }) {
  const overlap = action.cards.length > LARGE_PLAY ? "-ml-6 sm:-ml-11" : "-ml-5 sm:-ml-9";
  return (
    <div className="flex justify-center">
      {action.cards.map((card, index) => {
        const rotate = tossAngle(index, action.cards.length) * 0.6;
        const arrival =
          seat === "you" ? { layoutId: card.id } : { initial: { ...THROWN_FROM[seat], rotate: rotate * 4, opacity: 0 } };
        return (
          <motion.div
            key={card.id}
            {...arrival}
            animate={{ x: 0, y: 0, rotate, opacity: 1 }}
            transition={{ ...CARD_MOVE, delay: seat === "you" ? 0 : index * 0.03 }}
            className={`first:ml-0 ${overlap}`}
          >
            <PlayingCard card={card} level={TABLE_LEVEL} size="stack" />
          </motion.div>
        );
      })}
    </div>
  );
}

export function SeatPlay({ seat, action, leading }: { seat: SeatId; action: SeatAction; leading: boolean }) {
  const { hand } = useCopy();
  return (
    <div className={`flex h-14 items-center justify-center transition-opacity duration-300 sm:h-26 ${leading ? "" : "opacity-60"}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        {action === "pass" && (
          <motion.p
            key="pass"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            className="text-small text-text"
          >
            {hand.pass}
          </motion.p>
        )}
        {action && action !== "pass" && (
          <motion.div key={action.id} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <ThrownCards seat={seat} action={action} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HeldBacks({ count }: { count: number }) {
  return (
    <span className="flex h-7 justify-center" aria-hidden="true">
      <AnimatePresence initial={false}>
        {Array.from({ length: count }, (_, index) => (
          <motion.span
            key={index}
            exit={{ opacity: 0, y: 10, transition: { duration: 0.2 } }}
            className="card-back-lattice -ml-4 h-7 w-5 sm:-ml-3.5 rounded-chip ring-1 ring-card-face first:ml-0"
          />
        ))}
      </AnimatePresence>
    </span>
  );
}

type OtherSeatProps = { seat: SeatId; count: number; place: string | null; active: boolean };

/** One of the three AI players: a name, the backs of the cards they still hold, and a glow on their turn. */
export function OtherSeat({ seat, count, place, active }: OtherSeatProps) {
  const { hand } = useCopy();
  return (
    <div
      role="group"
      aria-label={hand.seatLabel(seat, count)}
      className={`flex w-full flex-col items-center gap-1 rounded-control bg-page/85 px-1 py-2 transition-[box-shadow] duration-200 sm:px-3 ${
        active ? "shadow-[0_0_0_2px_var(--color-gold),0_0_32px_oklch(0.83_0.11_86/0.35)]" : "shadow-panel"
      }`}
    >
      <span className="flex min-w-0 flex-col items-center">
        <span className="text-small font-semibold text-text">{hand.players[seat]}</span>
        <span className="text-center text-caption text-text-muted">{seat === "partner" ? hand.partner : hand.opponent}</span>
      </span>
      <span className="flex flex-col items-center gap-1">
        {place ? (
          <span className="flex h-7 items-center">
            <span className="rounded-chip bg-accent px-2 py-0.5 text-caption font-semibold text-on-accent">{place}</span>
          </span>
        ) : (
          <HeldBacks count={count} />
        )}
        <span className="text-caption whitespace-nowrap tabular-nums text-text">{count > 0 && hand.cardsLeft(count)}</span>
      </span>
    </div>
  );
}
