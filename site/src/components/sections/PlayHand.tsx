"use client";

import { ArrowRightIcon, CardsIcon, LightbulbIcon } from "@phosphor-icons/react";
import { LayoutGroup, motion } from "motion/react";
import { useRef, useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { outcomeOf, type SeatId, SEATS } from "@/lib/finish";
import { AI_LEVELS } from "@/lib/ladder";
import type { TableSession, TableView } from "@/lib/tableSession";
import { type Choice, tableAnnouncement, tableMessage } from "../table/tableMessage";
import { type Felt, FeltPicker, LacquerTable } from "../table/LacquerTable";
import { useTable } from "../table/TableProvider";
import { OtherSeat, SeatPlay } from "../table/TableSeat";
import { WinningSeal } from "../table/WinningSeal";
import { YourCards } from "../table/YourCards";
import { Button, LinkButton } from "../ui/Button";
import { Section } from "../ui/Section";
import { ToggleButton } from "../ui/ToggleButton";

const EASIEST_FIRST = [...AI_LEVELS].reverse();

function LevelPicker({ session, view }: { session: TableSession; view: TableView }) {
  const { ai, hand } = useCopy();
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-6">
      <div className="-ml-4 flex shrink-0 flex-wrap gap-1 lg:ml-0" role="group" aria-label={hand.levelLabel}>
        {EASIEST_FIRST.map((level) => (
          <ToggleButton key={level} selected={view.opponent === level} onClick={() => session.sitWith(level)}>
            {ai.levels[level].name}
          </ToggleButton>
        ))}
      </div>
      <p className="min-h-10 content-center text-small text-text-muted">{ai.levels[view.opponent].summary}</p>
    </div>
  );
}

/** Where each seat's name plate and played cards sit: round the tall table on phones, the wide one on laptops. */
const PLATE_PLACES: Record<Exclude<SeatId, "you">, string> = {
  partner: "top-[1%] left-1/2 -translate-x-1/2",
  left: "top-[30%] left-0 sm:left-[2%] lg:top-[34%]",
  right: "top-[30%] right-0 sm:right-[2%] lg:top-[34%]",
};
const PLAY_PLACES: Record<SeatId, string> = {
  partner: "top-[17%] left-1/2 -translate-x-1/2 lg:top-[19%]",
  left: "top-[54%] left-[14%] sm:left-[22%] lg:top-[34%] lg:left-[19%]",
  right: "top-[54%] right-[14%] sm:right-[22%] lg:top-[34%] lg:right-[19%]",
  you: "top-[67%] left-1/2 -translate-x-1/2 lg:top-[49%]",
};
const OTHER_SEATS = ["partner", "left", "right"] as const;

function Plates({ view }: { view: TableView }) {
  const { climb } = useCopy();
  return OTHER_SEATS.map((seat) => {
    const place = view.finished.indexOf(seat);
    return (
      <div key={seat} className={`absolute w-24 sm:w-36 ${PLATE_PLACES[seat]}`}>
        <OtherSeat seat={seat} count={view.cardCounts[seat]} place={place === -1 ? null : climb.places[place]} active={view.turn === seat} />
      </div>
    );
  });
}

function Plays({ view }: { view: TableView }) {
  return SEATS.map((seat) => (
    <div key={seat} className={`absolute ${PLAY_PLACES[seat]}`}>
      <SeatPlay seat={seat} action={view.actions[seat]} leading={view.leader === seat || view.leader === null} />
    </div>
  ));
}

type HandTableProps = { felt: Felt; view: TableView; selectedIds: string[]; onToggle: (id: string) => void };

function HandTable({ felt, view, selectedIds, onToggle }: HandTableProps) {
  const won = view.over && outcomeOf(view.finished).winners === "yours";
  return (
    <LayoutGroup id={`hand-${view.deal}`}>
      <LacquerTable felt={felt}>
        <Plates view={view} />
        <Plays view={view} />
        <WinningSeal shown={won} />
      </LacquerTable>
      <YourCards cards={view.hand} selectedIds={selectedIds} onToggle={onToggle} className="min-h-50" />
    </LayoutGroup>
  );
}

function NeuralOpinion({ view }: { view: TableView }) {
  const { hand } = useCopy();
  if (view.expertStandsIn) return hand.expertStandsIn;
  if (!view.opinion) return null;
  return view.opinion.agreed ? hand.neuralAgrees : hand.neuralDiffers(view.opinion.favorite);
}

function HandResult({ view, onNext }: { view: TableView; onNext: () => void }) {
  const { hand, climb, playUrl } = useCopy();
  const outcome = outcomeOf(view.finished);
  const { matched, asked } = view.agreements;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut", delay: 0.2 }}
      className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <p className="font-display text-heading font-semibold text-text">{climb.result(outcome.winners === "yours", outcome.levels)}</p>
        <p className="mt-1 text-body text-text-muted">{climb.reasons[outcome.levels]}</p>
        {asked > 0 && <p className="mt-1 text-small text-text-muted">{hand.agreement(matched, asked)}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <LinkButton variant="secondary" href={playUrl}>
          {hand.fullGame}
          <ArrowRightIcon size={16} aria-hidden="true" />
        </LinkButton>
        <Button variant="primary" onClick={onNext}>
          <CardsIcon size={16} aria-hidden="true" />
          {hand.next}
        </Button>
      </div>
    </motion.div>
  );
}

type ControlsProps = { view: TableView; ready: boolean; onHint: () => void; onPass: () => void; onPlay: () => void };

function HandControls({ view, ready, onHint, onPass, onPlay }: ControlsProps) {
  const { hand } = useCopy();
  const yourTurn = view.turn === "you";
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="ghost" onClick={onHint} disabled={!yourTurn}>
        <LightbulbIcon size={16} aria-hidden="true" />
        {hand.hint}
      </Button>
      <Button variant="secondary" onClick={onPass} disabled={!yourTurn || !view.leader}>
        {hand.pass}
      </Button>
      <Button variant="primary" onClick={onPlay} disabled={!yourTurn || !ready}>
        {hand.play}
      </Button>
    </div>
  );
}

function useChosenCards(session: TableSession, view: TableView) {
  const [ids, setIds] = useState<string[]>([]);
  const [expertPasses, setExpertPasses] = useState(false);
  const held = ids.filter((id) => view.hand.some((card) => card.id === id));
  const combo = held.length > 0 && view.turn === "you" ? session.readPlay(held) : null;

  const choose = (next: string[], passes = false) => {
    setIds(next);
    setExpertPasses(passes);
    void session.loadNeural();
  };
  const toggle = (id: string) => choose(held.includes(id) ? held.filter((value) => value !== id) : [...held, id]);
  const hint = () => {
    const suggestion = session.suggest();
    choose(suggestion, suggestion.length === 0);
  };
  const choice: Choice = { count: held.length, combo, expertPasses };
  return { ids: held, choice, toggle, hint, clear: () => choose([]) };
}

export function PlayHand() {
  const copy = useCopy();
  const { hand } = copy;
  const { session, view } = useTable();
  const chosen = useChosenCards(session, view);
  const [felt, setFelt] = useState<Felt>("jade");
  const messageRef = useRef<HTMLDivElement>(null);

  // The buttons switch off while the others play, so focus waits on the message instead of getting lost.
  const act = (action: () => void) => {
    messageRef.current?.focus({ preventScroll: true });
    action();
    chosen.clear();
  };
  const message = view.over ? "" : tableMessage(view, chosen.choice, hand);

  return (
    <Section id="hand" title={hand.title} intro={hand.intro}>
      <div>
        <div className="mb-6 flex items-start justify-between gap-4 lg:mb-2 lg:items-center">
          <LevelPicker session={session} view={view} />
          <FeltPicker felt={felt} onPick={setFelt} />
        </div>
        <HandTable felt={felt} view={view} selectedIds={chosen.ids} onToggle={chosen.toggle} />
        <div className="mx-auto min-h-44 max-w-4xl pt-6 sm:min-h-32">
          <div ref={messageRef} tabIndex={-1} className="focus:outline-none">
            <p role="status" className="sr-only">
              {tableAnnouncement(view, chosen.choice, copy)}
            </p>
            {view.over ? (
              <HandResult view={view} onNext={() => act(session.dealNext)} />
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-h-22 flex-col gap-1 sm:min-h-14">
                  <p aria-hidden="true" className={`text-body ${chosen.choice.combo ? "font-medium text-text" : "text-text-muted"}`}>
                    {message}
                  </p>
                  <p aria-live="polite" className="text-small text-text-faint">
                    <NeuralOpinion view={view} />
                  </p>
                </div>
                <HandControls
                  view={view}
                  ready={chosen.choice.combo !== null}
                  onHint={chosen.hint}
                  onPass={() => act(session.pass)}
                  onPlay={() => act(() => session.play(chosen.ids))}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
