"use client";

import { LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { type Card, byLevelOrder, bySuit, hand, levelPower } from "@/lib/cards";
import { FeltSurface } from "../ui/FeltSurface";
import { ToggleButton } from "../ui/ToggleButton";
import { OverlappingCards } from "../OverlappingCards";
import { PlayingCard } from "../PlayingCard";

const LEVEL = 2;
const DEALT = hand("Kd 6s 3h 6h Qc 2h 9s 6c Kh 5d 3d 6d 9h 3c As Ks", "sort");

type SortMode = "dealt" | "rank" | "suit" | "bombs" | "stack";

const MODES: SortMode[] = ["dealt", "rank", "suit", "bombs", "stack"];

function rankCounts(cards: Card[]) {
  const counts = new Map<number, number>();
  cards.forEach((card) => counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1));
  return counts;
}

function bombsFirst(cards: Card[]) {
  const counts = rankCounts(cards);
  const inBomb = (card: Card) => ((counts.get(card.rank) ?? 0) >= 4 ? 0 : 1);
  return [...cards].sort((a, b) => inBomb(a) - inBomb(b) || byLevelOrder(LEVEL)(a, b));
}

const SORTERS: Record<Exclude<SortMode, "stack">, (cards: Card[]) => Card[]> = {
  dealt: (cards) => cards,
  rank: (cards) => [...cards].sort(byLevelOrder(LEVEL)),
  suit: (cards) => [...cards].sort(bySuit(LEVEL)),
  bombs: bombsFirst,
};

function stacks(cards: Card[]) {
  const sorted = [...cards].sort(byLevelOrder(LEVEL));
  const columns = new Map<number, Card[]>();
  sorted.forEach((card) => columns.set(card.rank, [...(columns.get(card.rank) ?? []), card]));
  return [...columns.entries()].sort(([a], [b]) => levelPower(a, LEVEL) - levelPower(b, LEVEL)).map(([, column]) => column);
}

const MOVE = { type: "spring", duration: 0.5, bounce: 0 } as const;

const STEP = "[--card-step:3.75rem]";
const COLUMN_STEP = "[--card-step:2.5rem] sm:[--card-step:4.5rem]";

function SortedCard({ card, className = "" }: { card: Card; className?: string }) {
  return (
    <motion.div layout layoutId={card.id} transition={MOVE} className={className}>
      <PlayingCard card={card} level={LEVEL} size="stack" />
    </motion.div>
  );
}

function Row({ cards }: { cards: Card[] }) {
  return (
    <OverlappingCards step={STEP}>
      {cards.map((card) => (
        <SortedCard key={card.id} card={card} />
      ))}
    </OverlappingCards>
  );
}

function Stacks({ cards }: { cards: Card[] }) {
  return (
    <OverlappingCards step={COLUMN_STEP} className="items-end">
      {stacks(cards).map((column) => (
        <div key={column[0].rank} className="flex flex-col">
          {column.map((card) => (
            <SortedCard key={card.id} card={card} className="-mt-8 first:mt-0 sm:-mt-16" />
          ))}
        </div>
      ))}
    </OverlappingCards>
  );
}

export function HandSorter() {
  const { table } = useCopy();
  const [mode, setMode] = useState<SortMode>("dealt");
  return (
    <div className="panel overflow-hidden p-2">
      <FeltSurface className="flex min-h-72 items-end justify-center rounded-panel-inner px-3 pt-6 pb-8 sm:px-6">
        <div className="relative w-full" role="img" aria-label={table.sorterLabel(table.sortModes[mode])}>
          <LayoutGroup id="sorter">{mode === "stack" ? <Stacks cards={DEALT} /> : <Row cards={SORTERS[mode](DEALT)} />}</LayoutGroup>
        </div>
      </FeltSurface>
      <div className="flex flex-wrap gap-1.5 p-3" role="group" aria-label={table.sortLabel}>
        {MODES.map((item) => (
          <ToggleButton key={item} selected={mode === item} onClick={() => setMode(item)}>
            {table.sortModes[item]}
          </ToggleButton>
        ))}
      </div>
    </div>
  );
}
