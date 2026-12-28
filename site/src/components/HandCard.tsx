"use client";

import { motion } from "motion/react";
import { useCopy } from "@/i18n/LocaleProvider";
import type { Card } from "@/lib/cards";
import { PlayingCard } from "./PlayingCard";

export const CARD_MOVE = { type: "spring", duration: 0.45, bounce: 0 } as const;

function handCardRing(selected: boolean, hinted: boolean) {
  if (selected) return "ring-2 ring-accent";
  return hinted ? "ring-2 ring-gold" : "";
}

type HandCardProps = {
  card: Card;
  level: number;
  selected: boolean;
  hinted?: boolean;
  onToggle: () => void;
  pose: { rotate: number; y: number };
};

/** A card you can pick up from your own hand. It rises when chosen. */
export function HandCard({ card, level, selected, hinted = false, onToggle, pose }: HandCardProps) {
  const { cards } = useCopy();
  return (
    <motion.button
      layoutId={card.id}
      type="button"
      aria-pressed={selected}
      aria-label={cards.name(card, level)}
      onClick={onToggle}
      animate={{ y: selected ? pose.y - 22 : pose.y, rotate: selected ? pose.rotate * 0.4 : pose.rotate }}
      whileHover={selected ? undefined : { y: pose.y - 8 }}
      transition={CARD_MOVE}
      className={`relative rounded-card [-webkit-tap-highlight-color:transparent] ${handCardRing(selected, hinted)}`}
    >
      <PlayingCard card={card} level={level} />
    </motion.button>
  );
}
