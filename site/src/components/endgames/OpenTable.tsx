"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import type { Card } from "@/lib/cards";
import { ENDGAME_LEVEL } from "@/lib/endgameSolver";
import type { EndgameView } from "@/lib/endgameSession";
import { tossAngle } from "@/lib/fan";
import type { SeatId } from "@/lib/finish";
import { CARD_MOVE } from "../HandCard";
import { PlayingCard } from "../PlayingCard";
import { type Felt, LacquerTable } from "../table/LacquerTable";

type OtherSeatId = Exclude<SeatId, "you">;

const HAND_PLACES: Record<OtherSeatId, string> = {
  partner: "top-[9%] left-1/2 -translate-x-1/2 lg:top-[13%]",
  left: "top-[30%] left-[3%] sm:left-[8%] lg:top-[38%] lg:left-[7%]",
  right: "top-[30%] right-[3%] sm:right-[8%] lg:top-[38%] lg:right-[7%]",
};
const OTHERS: OtherSeatId[] = ["partner", "left", "right"];

/** Small cards tucked together so a rank and suit still shows on each. */
function CardStrip({ cards, tossed = false }: { cards: Card[]; tossed?: boolean }) {
  return (
    <div className="flex justify-center">
      {cards.map((card, index) => (
        <motion.div
          key={card.id}
          layoutId={card.id}
          animate={{ rotate: tossed ? tossAngle(index, cards.length) * 0.6 : 0 }}
          transition={CARD_MOVE}
          className="-ml-3.5 first:ml-0 sm:-ml-9"
        >
          <PlayingCard card={card} level={ENDGAME_LEVEL} size="stack" />
        </motion.div>
      ))}
    </div>
  );
}

function OpenHand({ seat, cards, active }: { seat: OtherSeatId; cards: Card[]; active: boolean }) {
  const { hand, endgames, cards: names } = useCopy();
  return (
    <div className={`absolute flex flex-col items-center gap-2 ${HAND_PLACES[seat]}`}>
      <p
        className={`rounded-control bg-page/85 px-3 py-1 text-center text-caption whitespace-nowrap text-text-muted transition-[box-shadow] duration-200 ${
          active ? "shadow-[0_0_0_2px_var(--color-gold)]" : "shadow-panel"
        }`}
      >
        <span className="font-semibold text-text">{hand.players[seat]}</span>
        <span className="max-sm:sr-only"> · {seat === "partner" ? hand.partner : hand.opponent}</span>
      </p>
      <p className="sr-only">{`${endgames.openHand(seat)}: ${cards.map((card) => names.name(card, ENDGAME_LEVEL)).join(", ")}`}</p>
      <div aria-hidden="true" className="min-h-12 sm:min-h-23">
        <CardStrip cards={cards} />
      </div>
    </div>
  );
}

function CenterTrick({ view }: { view: EndgameView }) {
  const { endgames } = useCopy();
  return (
    <div aria-hidden="true" className="absolute top-[53%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 lg:top-[45%]">
      <p className="text-small whitespace-nowrap text-text">{view.trick ? endgames.toBeat(view.trick.seat) : endgames.clear}</p>
      <AnimatePresence mode="popLayout" initial={false}>
        {view.trick && (
          <motion.div key={view.trick.cards[0].id} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <CardStrip cards={view.trick.cards} tossed />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The table with every hand face up and the play to beat in the middle. */
export function OpenTable({ view, felt, children }: { view: EndgameView; felt: Felt; children?: ReactNode }) {
  return (
    <LacquerTable felt={felt}>
      {OTHERS.map((seat) => (
        <OpenHand key={seat} seat={seat} cards={view.hands[seat]} active={view.status === "playing" && view.turn === seat} />
      ))}
      <CenterTrick view={view} />
      {children}
    </LacquerTable>
  );
}
