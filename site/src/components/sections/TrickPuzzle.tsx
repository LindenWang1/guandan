"use client";

import { ArrowCounterClockwiseIcon, ArrowRightIcon, CheckCircleIcon, LightbulbIcon } from "@phosphor-icons/react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Copy } from "@/i18n/en";
import { useCopy } from "@/i18n/LocaleProvider";
import { type Card, isWild } from "@/lib/cards";
import { beats, classify } from "@/lib/combos";
import { fanPose, tossAngle } from "@/lib/fan";
import { PUZZLE_LEVEL, PUZZLES, type Puzzle } from "@/lib/puzzles";
import { CARD_MOVE, HandCard } from "../HandCard";
import { OverlappingCards } from "../OverlappingCards";
import { PlayingCard } from "../PlayingCard";
import { Button } from "../ui/Button";
import { FeltSurface } from "../ui/FeltSurface";
import { Section } from "../ui/Section";

type PuzzleWords = Copy["puzzle"]["hands"][number];
type Verdict = { tone: "idle" | "weak" | "ready"; message: string };

function judge(selected: Card[], table: Card[], copy: Copy["puzzle"]): Verdict {
  if (selected.length === 0) return { tone: "idle", message: copy.idle };
  const play = classify(selected, PUZZLE_LEVEL);
  if (!play) return { tone: "weak", message: copy.notCombo };
  const tableCombo = classify(table, PUZZLE_LEVEL);
  if (tableCombo && beats(play, tableCombo)) return { tone: "ready", message: copy.beats(play) };
  return { tone: "weak", message: copy.loses(play) };
}

/** Praising a saved wild card would be odd right after you spent one, so that play has its own lesson. */
function lessonFor(words: PuzzleWords, played: Card[]) {
  const spentWild = played.some((card) => isWild(card, PUZZLE_LEVEL));
  return spentWild && words.wildLesson ? words.wildLesson : words.lesson;
}

function TableCards({ cards, owner }: { cards: Card[]; owner: string }) {
  return (
    <div className="flex w-80 max-w-full flex-col items-center gap-3">
      <p className="text-small text-text-muted">{owner}</p>
      <OverlappingCards step="[--card-step:3rem] sm:[--card-step:3.5rem]">
        {cards.map((card, index) => (
          <motion.div
            key={card.id}
            layoutId={card.id}
            transition={CARD_MOVE}
            animate={{ rotate: tossAngle(index, cards.length) }}
            className="drop-shadow-[0_10px_12px_oklch(0_0_0/0.35)]"
          >
            <PlayingCard card={card} level={PUZZLE_LEVEL} />
          </motion.div>
        ))}
      </OverlappingCards>
    </div>
  );
}

function Lesson({ text, isLast, onNext }: { text: string; isLast: boolean; onNext: () => void }) {
  const { puzzle } = useCopy();
  const nextRef = useRef<HTMLButtonElement>(null);
  // The controls that held focus are gone once the hand is played, so focus moves here instead of the page top.
  useEffect(() => nextRef.current?.focus({ preventScroll: true }), []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -12, filter: "blur(4px)", transition: { duration: 0.15 } }}
      transition={{ duration: 0.3, ease: "easeOut", delay: 0.35 }}
      className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="prose-measure flex gap-3 text-body text-text">
        <CheckCircleIcon size={22} weight="fill" className="mt-0.5 shrink-0 text-accent-text" aria-hidden="true" />
        {text}
      </p>
      <Button ref={nextRef} variant="primary" onClick={onNext} className="self-start sm:self-auto">
        {isLast ? puzzle.again : puzzle.next}
        <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
      </Button>
    </motion.div>
  );
}

function usePuzzle(puzzle: Puzzle) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hinted, setHinted] = useState(false);
  const [solved, setSolved] = useState(false);
  const selected = puzzle.hand.filter((card) => selectedIds.includes(card.id));

  const toggle = (id: string) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  const reset = () => {
    setSelectedIds([]);
    setHinted(false);
    setSolved(false);
  };
  return { selected, selectedIds, hinted, solved, toggle, reset, showHint: () => setHinted(true), solve: () => setSolved(true) };
}

const TONE_CLASSES: Record<Verdict["tone"], string> = {
  idle: "text-text-muted",
  weak: "text-text-muted",
  ready: "text-text font-medium",
};

export function TrickPuzzle() {
  const { puzzle: text } = useCopy();
  const [index, setIndex] = useState(0);
  const puzzle = PUZZLES[index];
  const words = text.hands[index];
  const state = usePuzzle(puzzle);
  const lesson = lessonFor(words, state.selected);
  const verdict = judge(state.selected, puzzle.table, text);
  const isLast = index === PUZZLES.length - 1;
  const hand = state.solved ? puzzle.hand.filter((card) => !state.selectedIds.includes(card.id)) : puzzle.hand;

  const progressRef = useRef<HTMLParagraphElement>(null);
  const next = () => {
    state.reset();
    setIndex((current) => (current + 1) % PUZZLES.length);
    progressRef.current?.focus({ preventScroll: true });
  };

  return (
    <Section
      id="try"
      title={text.title}
      intro={text.intro}
    >
      <div className="rounded-panel-outer bg-surface p-2 shadow-panel">
        <FeltSurface className="rounded-panel px-4 py-8 sm:px-10 sm:py-10">
          <div className="relative flex items-center justify-between gap-4">
            <p ref={progressRef} tabIndex={-1} className="text-small text-text-muted tabular-nums focus:outline-none">
              {text.progress(index + 1, PUZZLES.length)}
            </p>
            <ol className="flex gap-1.5" aria-hidden="true">
              {PUZZLES.map((item, position) => (
                <li
                  key={item.opponent + position}
                  className={`h-1.5 w-6 rounded-full transition-colors duration-300 ${position <= index ? "bg-accent" : "bg-line"}`}
                />
              ))}
            </ol>
          </div>

          <LayoutGroup id={`puzzle-${index}`}>
            <div className="relative mt-8 grid min-h-[30rem] grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] gap-8 sm:min-h-[27rem]">
              <p className="text-center text-lead text-text">{words.prompt}</p>

              <div className="flex flex-wrap items-center justify-center gap-10">
                <TableCards cards={puzzle.table} owner={text.played(puzzle.opponent)} />
                {state.solved && <TableCards cards={state.selected} owner={text.youPlayed} />}
              </div>

              <div className="pt-5" role="group" aria-label={text.yourHand}>
                <OverlappingCards step="[--card-step:2.75rem] sm:[--card-step:3.75rem]">
                  {hand.map((card, position) => (
                    <HandCard
                      key={card.id}
                      pose={fanPose(position, hand.length)}
                      card={card}
                      level={PUZZLE_LEVEL}
                      selected={!state.solved && state.selectedIds.includes(card.id)}
                      hinted={state.hinted && !state.solved && puzzle.solution.includes(card.id)}
                      onToggle={() => !state.solved && state.toggle(card.id)}
                    />
                  ))}
                </OverlappingCards>
              </div>
            </div>
          </LayoutGroup>
        </FeltSurface>

        <div className="min-h-28 px-4 py-5 sm:px-8">
          <p role="status" className="sr-only">
            {state.solved ? text.playedLesson(lesson) : verdict.message}
          </p>
          <AnimatePresence mode="wait" initial={false}>
            {state.solved ? (
              <Lesson key={`lesson-${index}`} text={lesson} isLast={isLast} onNext={next} />
            ) : (
              <motion.div
                key={`controls-${index}`}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p aria-hidden="true" className={`text-body ${TONE_CLASSES[verdict.tone]}`}>
                  {verdict.message}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" onClick={state.reset} disabled={state.selected.length === 0 && !state.hinted}>
                    <ArrowCounterClockwiseIcon size={16} aria-hidden="true" />
                    {text.clear}
                  </Button>
                  <Button variant="secondary" onClick={state.showHint} disabled={state.hinted}>
                    <LightbulbIcon size={16} aria-hidden="true" />
                    {text.hint}
                  </Button>
                  <Button variant="primary" onClick={state.solve} disabled={verdict.tone !== "ready"}>
                    {text.play}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Section>
  );
}
