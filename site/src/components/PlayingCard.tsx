"use client";

import { useCopy } from "@/i18n/LocaleProvider";
import { type Card, isJoker, isRed, isWild, rankLabel, suitGlyph } from "@/lib/cards";
import { useEasterEggs } from "./EasterEggs";

export type CardSize = "sm" | "stack" | "md" | "lg" | "stage" | "xl";

/** Cards marked cornerOnly are too small on phones for a second suit, so they keep just the corner one. */
const SIZES: Record<CardSize, { box: string; rank: string; pip: string; cornerOnly?: boolean }> = {
  sm: { box: "w-9 h-13 sm:w-12 sm:h-17", rank: "text-small", pip: "text-base sm:text-xl" },
  stack: { box: "w-8 h-12 sm:w-16 sm:h-23", rank: "text-small sm:text-body", pip: "text-base sm:text-3xl", cornerOnly: true },
  md: { box: "w-16 h-23 sm:w-18 sm:h-26", rank: "text-body", pip: "text-3xl" },
  stage: { box: "w-21 h-30", rank: "text-lead", pip: "text-4xl" },
  xl: { box: "w-28 h-42 sm:w-40 sm:h-58", rank: "text-heading", pip: "text-6xl sm:text-7xl" },
  lg: { box: "w-24 h-36 sm:w-28 sm:h-40", rank: "text-lead", pip: "text-5xl" },
};

type PlayingCardProps = {
  card: Card;
  level?: number;
  size?: CardSize;
  className?: string;
};

/** Faces with room to spell out the joker's name. */
const NAMED_SIZES: CardSize[] = ["lg", "stage", "xl"];

function JokerFace({ card, size }: { card: Card; size: CardSize }) {
  const { cards } = useCopy();
  return (
    <>
      <span className={`font-display font-bold ${SIZES[size].rank}`} aria-hidden="true">
        ★
      </span>
      <span className={`absolute inset-0 grid place-items-center font-han font-black ${SIZES[size].pip}`} aria-hidden="true">
        {card.rank === 17 ? "大" : "小"}
      </span>
      {NAMED_SIZES.includes(size) && (
        <span className="absolute right-1.5 bottom-1 text-caption font-medium" aria-hidden="true">
          {cards.joker}
        </span>
      )}
    </>
  );
}

function NumberFace({ card, size }: { card: Card; size: CardSize }) {
  return (
    <>
      <span className={`flex flex-col items-center leading-none font-display font-bold ${SIZES[size].rank}`} aria-hidden="true">
        {rankLabel(card.rank)}
        <span className="mt-0.5 text-[0.85em]">{suitGlyph(card.suit)}</span>
      </span>
      <span className={`absolute right-2 bottom-1.5 ${SIZES[size].pip} ${SIZES[size].cornerOnly ? "max-sm:hidden" : ""}`} aria-hidden="true">
        {suitGlyph(card.suit)}
      </span>
    </>
  );
}

const COMPACT_SIZES: CardSize[] = ["sm", "stack"];

function WildTag({ size }: { size: CardSize }) {
  const { cards } = useCopy();
  return (
    <span
      className="absolute bottom-1.5 left-1.5 rounded-sm bg-accent px-1 text-caption leading-tight font-semibold text-on-accent"
      aria-hidden="true"
    >
      {COMPACT_SIZES.includes(size) ? cards.wildShort : cards.wild}
    </span>
  );
}

/** Wild by the rules at this level, or dressed up as wild by the secret code. */
function useShowsWild(card: Card, level?: number) {
  const { everyCardWild } = useEasterEggs();
  if (isJoker(card)) return false;
  return everyCardWild || (level !== undefined && isWild(card, level));
}

/** A static card face. Interactive wrappers (buttons) supply their own accessible name. */
export function PlayingCard({ card, level, size = "md", className = "" }: PlayingCardProps) {
  const { cards } = useCopy();
  const wild = useShowsWild(card, level);
  const ink = isRed(card) ? "text-card-red" : "text-card-ink";
  return (
    <span
      role="img"
      aria-label={cards.name(card, level)}
      className={`relative inline-flex shrink-0 flex-col items-start rounded-card bg-card-face p-1.5 ${ink} ${SIZES[size].box} ${
        wild ? "shadow-wild" : "shadow-card"
      } ${className}`}
    >
      {isJoker(card) ? <JokerFace card={card} size={size} /> : <NumberFace card={card} size={size} />}
      {wild && <WildTag size={size} />}
    </span>
  );
}
