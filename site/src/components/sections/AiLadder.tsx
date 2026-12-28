"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { AI_LEVELS, type AiLevel, type Matchup, MATCHUPS } from "@/lib/ladder";
import { Section } from "../ui/Section";
import { PhraseText } from "../PhraseText";
import { RollingNumber } from "../RollingNumber";

const ROWS = AI_LEVELS.slice(0, 4);
const COLUMNS = AI_LEVELS.slice(1);

const HEAT_STEPS = [
  { below: 60, className: "bg-heat-1 text-text" },
  { below: 70, className: "bg-heat-2 text-text" },
  { below: 80, className: "bg-heat-3 text-text" },
  { below: 90, className: "bg-heat-4 text-on-accent" },
  { below: 101, className: "bg-heat-5 text-on-accent" },
];

const heatClass = (winRate: number) => HEAT_STEPS.find((step) => winRate < step.below)?.className ?? "";
const findMatchup = (row: AiLevel, column: AiLevel) => MATCHUPS.find((m) => m.stronger === row && m.weaker === column);
const sameMatchup = (a: Matchup, b: Matchup) => a.stronger === b.stronger && a.weaker === b.weaker;

function useLevelName() {
  const { ai } = useCopy();
  return (id: AiLevel) => ai.levels[id].name;
}

function HeatCell({ matchup, selected, onSelect }: { matchup: Matchup; selected: boolean; onSelect: () => void }) {
  const { ai } = useCopy();
  const levelName = useLevelName();
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={ai.cellLabel(levelName(matchup.stronger), levelName(matchup.weaker), matchup.winRate)}
      onClick={onSelect}
      onPointerEnter={onSelect}
      onFocus={onSelect}
      className={`numeric relative flex aspect-[4/3] w-full items-center justify-center rounded-cell text-small font-medium transition-[box-shadow] duration-150 sm:text-body ${heatClass(
        matchup.winRate,
      )} ${selected ? "shadow-[0_0_0_2px_var(--color-page),0_0_0_4px_var(--color-text)]" : ""}`}
    >
      {matchup.winRate}%
    </button>
  );
}

function Heatmap({ selected, onSelect }: { selected: Matchup; onSelect: (matchup: Matchup) => void }) {
  const { ai } = useCopy();
  const levelName = useLevelName();
  return (
    <figure>
      <div className="grid grid-cols-[4.5rem_repeat(4,minmax(0,1fr))] gap-1 sm:grid-cols-[6rem_repeat(4,minmax(0,1fr))]">
        <span />
        {COLUMNS.map((column) => (
          <span key={column} className="pb-2 text-center text-caption text-text-faint">
            <PhraseText text={ai.versus(levelName(column))} byWord />
          </span>
        ))}
        {ROWS.map((row) => (
          <div key={row} className="contents">
            <span className="flex items-center text-small font-medium text-text-muted">{levelName(row)}</span>
            {COLUMNS.map((column) => {
              const matchup = findMatchup(row, column);
              if (!matchup) return <span key={column} aria-hidden="true" />;
              return (
                <HeatCell key={column} matchup={matchup} selected={sameMatchup(matchup, selected)} onSelect={() => onSelect(matchup)} />
              );
            })}
          </div>
        ))}
      </div>
      <figcaption className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-text-faint">
        <span>{ai.legend}</span>
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="numeric">50%</span>
          {HEAT_STEPS.map((step) => (
            <span key={step.below} className={`h-3 w-5 rounded-chip ${step.className}`} />
          ))}
          <span className="numeric">100%</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** How much of one dot is won, from 0 to 1, so 99.6% never looks like every hand. */
const shareOfDot = (winRate: number, index: number) => Math.min(1, Math.max(0, winRate - index));

function HandDots({ winRate }: { winRate: number }) {
  const { ai } = useCopy();
  return (
    <div>
      <div className="grid grid-cols-20 gap-1" role="img" aria-label={ai.dotsLabel(Math.round(winRate * 10))}>
        {Array.from({ length: 100 }, (_, index) => (
          <span key={index} className="aspect-square overflow-hidden rounded-full bg-line">
            <motion.span
              className="block size-full origin-left bg-heat-5"
              initial={false}
              animate={{ scaleX: shareOfDot(winRate, index) }}
              transition={{ duration: 0.2, ease: "easeOut", delay: index * 0.004 }}
            />
          </span>
        ))}
      </div>
      <p className="mt-3 text-caption text-text-faint">{ai.dotsNote}</p>
    </div>
  );
}

function MatchupDetail({ matchup }: { matchup: Matchup }) {
  const { ai } = useCopy();
  const levelName = useLevelName();
  return (
    <div className="panel flex flex-col gap-6 p-6 sm:p-8">
      <div>
        <p className="text-body text-text-muted">{ai.against(levelName(matchup.stronger), levelName(matchup.weaker))}</p>
        <p className="mt-1 font-display text-title font-semibold">
          <RollingNumber value={matchup.winRate} suffix="%" />
        </p>
        <p className="mt-2 text-body text-text-muted">
          {ai.detailBefore(levelName(matchup.stronger))}
          <span className="numeric text-text">
            <RollingNumber value={matchup.levelsPerHand} decimals={2} />
          </span>
          {ai.detailAfter}
        </p>
      </div>
      <HandDots winRate={matchup.winRate} />
    </div>
  );
}

export function AiLadder() {
  const { ai } = useCopy();
  const [selected, setSelected] = useState<Matchup>(MATCHUPS[0]);
  return (
    <Section
      id="ai"
      title={ai.title}
      intro={ai.intro}
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Heatmap selected={selected} onSelect={setSelected} />
        <MatchupDetail matchup={selected} />
      </div>
    </Section>
  );
}
