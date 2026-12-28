"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { hand } from "@/lib/cards";
import { BOMB_SIZES, SHAPES } from "@/lib/shapes";
import { OverlappingCards } from "../OverlappingCards";
import { PlayingCard } from "../PlayingCard";
import { TiltCard } from "../TiltCard";
import { FeltSurface } from "../ui/FeltSurface";
import { Section } from "../ui/Section";

const LEVEL = 2;
/** Shapes this short get larger cards, so a single still fills the table. */
const FEW_CARDS = 3;
const cardStep = (count: number) => (count <= FEW_CARDS ? "[--card-step:5.5rem] sm:[--card-step:9rem]" : "[--card-step:4.5rem] sm:[--card-step:6rem]");

const KEY_STEPS: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowDown: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  ArrowUp: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
};

function useTabs(count: number) {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = step(active, count);
    setActive(next);
    tabRefs.current[next]?.focus();
  };
  return { active, setActive, tabRefs, onKeyDown };
}

function BombLadder() {
  const { shapes } = useCopy();
  return (
    <figure className="mt-16">
      <figcaption className="mb-6 max-w-2xl">
        <h3 className="text-heading font-semibold">{shapes.ladderTitle}</h3>
        <p className="mt-2 text-body text-text-muted">{shapes.ladderIntro}</p>
      </figcaption>
      <ol className="grid grid-cols-3 items-end gap-2 sm:grid-cols-9">
        {shapes.ladder.map((label, index) => (
          <motion.li
            key={label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.3, ease: "easeOut", delay: index * 0.06 }}
            className="flex flex-col justify-end"
          >
            <div
              className={`flex flex-col justify-end rounded-t-control p-3 ${index === BOMB_SIZES.length - 1 ? "bg-accent text-on-accent" : "bg-surface-raised text-text"}`}
              style={{ minHeight: `${4.5 + index * 1.1}rem` }}
            >
              <span className="numeric text-caption opacity-80">{shapes.cardCount(BOMB_SIZES[index])}</span>
              <span className="text-small font-medium">{label}</span>
            </div>
          </motion.li>
        ))}
      </ol>
    </figure>
  );
}

export function Combinations() {
  const { shapes } = useCopy();
  const { active, setActive, tabRefs, onKeyDown } = useTabs(SHAPES.length);
  const shape = SHAPES[active];
  const words = shapes.items[shape.id];
  const cards = hand(shape.cards, shape.id);

  return (
    <Section
      id="combinations"
      title={shapes.title}
      intro={shapes.intro}
    >
      <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div role="tablist" aria-label={shapes.tablist} aria-orientation="vertical" onKeyDown={onKeyDown} className="flex flex-wrap gap-1.5 lg:flex-col">
          {SHAPES.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={selected}
                aria-controls="shape-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(index)}
                className={`relative min-h-10 rounded-control px-4 text-start text-small transition-colors duration-150 ${
                  selected ? "text-text" : "text-text-muted hover:text-text"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="shape-indicator"
                    className="absolute inset-0 rounded-control bg-surface-raised shadow-ring"
                    transition={{ type: "spring", duration: 0.4, bounce: 0 }}
                  />
                )}
                <span className="relative">{shapes.items[item.id].name}</span>
              </button>
            );
          })}
        </div>

        <FeltSurface
          id="shape-panel"
          role="tabpanel"
          aria-labelledby={`tab-${shape.id}`}
          className="flex min-h-80 flex-col justify-between rounded-panel p-6 shadow-panel sm:p-10"
        >
          <div className="relative flex min-h-60 items-center justify-center">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={shape.id} className="w-full" exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                <OverlappingCards step={cardStep(cards.length)}>
                {cards.map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: 16, rotate: -4 }}
                    animate={{ opacity: 1, y: 0, rotate: (index - (cards.length - 1) / 2) * 3 }}
                    transition={{ type: "spring", duration: 0.35, bounce: 0, delay: index * 0.035 }}
                  >
                    <TiltCard>
                      <PlayingCard card={card} level={LEVEL} size={cards.length <= FEW_CARDS ? "xl" : "lg"} />
                    </TiltCard>
                  </motion.div>
                ))}
                </OverlappingCards>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="relative mt-8 max-w-xl">
            <h3 className="text-heading font-semibold">{words.name}</h3>
            <p className="mt-2 text-body text-text-muted">{words.description}</p>
          </div>
        </FeltSurface>
      </div>
      <BombLadder />
    </Section>
  );
}
