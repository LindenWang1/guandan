"use client";

import { useCopy } from "@/i18n/LocaleProvider";
import type { Card } from "@/lib/cards";
import { fanPose } from "@/lib/fan";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { HandCard } from "../HandCard";
import { OverlappingCards } from "../OverlappingCards";

const TABLE_LEVEL = 2;
/** A hand this small has room to fan out. */
const FANS_AT = 6;
/** The most cards a phone can show in one row and still leave each one easy to tap. */
const PHONE_ROW = 8;
const FLAT = { rotate: 0, y: 0 };

function handRows<Item>(cards: Item[], wide: boolean) {
  if (wide || cards.length <= PHONE_ROW) return [cards];
  const half = Math.floor(cards.length / 2);
  return [cards.slice(0, half), cards.slice(half)];
}

type YourCardsProps = { cards: Card[]; selectedIds: string[]; onToggle: (id: string) => void; className?: string };

/** The hand you hold, laid along the near edge of the table. */
export function YourCards({ cards, selectedIds, onToggle, className = "" }: YourCardsProps) {
  const { hand } = useCopy();
  const wide = useMediaQuery("(min-width: 640px)");
  return (
    <div role="group" aria-label={hand.yourHand} className={`relative -mt-20 flex flex-col justify-end gap-2 sm:-mt-24 sm:min-h-26 ${className}`}>
      {handRows(cards, wide).map((row, position) => (
        <OverlappingCards key={position} step="[--card-step:2.75rem] sm:[--card-step:3.5rem]">
          {row.map((card, index) => (
            <HandCard
              key={card.id}
              card={card}
              level={TABLE_LEVEL}
              pose={cards.length <= FANS_AT ? fanPose(index, cards.length) : FLAT}
              selected={selectedIds.includes(card.id)}
              onToggle={() => onToggle(card.id)}
            />
          ))}
        </OverlappingCards>
      ))}
    </div>
  );
}
