"use client";

import { useMemo, useRef, useState } from "react";
import type { Move } from "@/engine/engine.js";
import { sorted } from "@/engine/engine.js";
import type { Copy } from "@/i18n/en";
import { useCopy } from "@/i18n/LocaleProvider";
import { type Card, isJoker, rankLabel } from "@/lib/cards";
import { toCard, toCombo } from "@/lib/engineCards";
import { type ScoredMove, scoreMoves, traceMove } from "@/lib/networkTrace";
import type { TableView } from "@/lib/tableSession";
import { PlayingCard } from "../PlayingCard";
import { useTable } from "../table/TableProvider";
import { Button } from "../ui/Button";
import { toggleClasses } from "../ui/ToggleButton";
import { useNearViewport } from "../useNearViewport";
import { NetworkFigure } from "./NetworkFigure";

const YOU = 0;
const SHORT_LIST = 6;
/** A list barely longer than the short one is shown whole, so "show all" always has something to add. */
const SHOWN_WHOLE = 8;
const MOST_LEVELS = 3;

const moveKey = (move: Move | null) => move?.key ?? "pass";
const moveName = (move: Move | null, { cards, neural }: Copy) => (move ? cards.combo(toCombo(move)) : neural.pass);

/** The cards themselves, since two plays can share a name: "Q Q Q 6 6". */
const moveRanks = (move: Move) =>
  move.cards.map(toCard).map((card) => (isJoker(card) ? "★" : rankLabel(card.rank))).join(" ");

function useStudy({ network, position }: TableView) {
  const [picked, setPicked] = useState<{ position: TableView["position"]; key: string } | null>(null);
  const moves = useMemo(() => (network ? scoreMoves(network, position, YOU) : []), [network, position]);
  const pickedKey = picked?.position === position ? picked.key : null;
  const chosen = moves.find(({ move }) => moveKey(move) === pickedKey) ?? moves[0] ?? null;
  const trace = useMemo(() => (network && chosen ? traceMove(network, position, YOU, chosen.move) : null), [network, position, chosen]);
  return { moves, chosen, trace, pick: (move: Move | null) => setPicked({ position, key: moveKey(move) }) };
}

function ScoreBar({ levels }: { levels: number }) {
  const share = Math.min(1, Math.abs(levels) / MOST_LEVELS) * 50;
  const side = levels >= 0 ? "left-1/2 bg-heat-5" : "right-1/2 bg-accent";
  return (
    <span className="relative h-1.5 w-full rounded-full bg-page" aria-hidden="true">
      <span className={`absolute inset-y-0 rounded-full ${side}`} style={{ width: `${share}%` }} />
      <span className="absolute -inset-y-0.5 left-1/2 w-px bg-text-faint" />
    </span>
  );
}

type MoveRowProps = { scored: ScoredMove; favorite: boolean; selected: boolean; onPick: () => void };

function MoveRow({ scored, favorite, selected, onPick }: MoveRowProps) {
  const copy = useCopy();
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPick}
      className={toggleClasses(selected, "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-2.5 text-start")}
    >
      <span>
        {moveName(scored.move, copy)}
        {favorite && <span className="ms-2 text-caption whitespace-nowrap text-accent-text">{copy.neural.pick}</span>}
      </span>
      <span className="numeric text-text">{copy.neural.score(scored.levels)}</span>
      {scored.move && (
        <span className="numeric col-span-2 -mt-1.5 text-caption text-text-faint" aria-hidden="true">
          {moveRanks(scored.move)}
        </span>
      )}
      <span className="col-span-2 flex">
        <ScoreBar levels={scored.levels} />
      </span>
    </button>
  );
}

const PARTNER = 2;

/** Why the network had only one move to look at. */
function onlyMoveNote([only]: ScoredMove[], leader: number | undefined, neural: Copy["neural"]) {
  if (only.move) return neural.onlyFinish;
  return leader === PARTNER ? neural.onlyPass : neural.nothingBeats;
}

type MoveListProps = { moves: ScoredMove[]; leader: number | undefined; chosen: ScoredMove; onPick: (move: Move | null) => void };

function MoveList({ moves, leader, chosen, onPick }: MoveListProps) {
  const { neural } = useCopy();
  const [showAll, setShowAll] = useState(false);
  const shown = showAll || moves.length <= SHOWN_WHOLE ? moves : moves.slice(0, SHORT_LIST);
  return (
    <div>
      <ul className={`-mx-1 flex flex-col gap-1 p-1 ${showAll ? "max-h-112 overflow-y-auto overscroll-contain" : ""}`}>
        {shown.map((scored, index) => (
          <li key={moveKey(scored.move)}>
            <MoveRow scored={scored} favorite={index === 0} selected={scored === chosen} onPick={() => onPick(scored.move)} />
          </li>
        ))}
      </ul>
      {moves.length > shown.length && (
        <Button variant="ghost" onClick={() => setShowAll(true)} className="mt-2">
          {neural.moreMoves(moves.length)}
        </Button>
      )}
      {moves.length === 1 && <p className="mt-3 text-small text-text-muted">{onlyMoveNote(moves, leader, neural)}</p>}
    </div>
  );
}

function CardRow({ label, cards }: { label: string; cards: Card[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small text-text-muted">{label}</p>
      <div className="flex">
        {cards.map((card) => (
          <PlayingCard key={card.id} card={card} level={2} size="sm" className="-ml-4 first:ml-0 sm:-ml-5" />
        ))}
      </div>
    </div>
  );
}

function StudiedCards({ position }: { position: TableView["position"] }) {
  const { neural } = useCopy();
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-5">
      <CardRow label={neural.yourHand} cards={sorted(position.hands[YOU], position.level).map(toCard)} />
      {position.trick && <CardRow label={neural.toBeat} cards={position.trick.move.cards.map(toCard)} />}
    </div>
  );
}

/** The engine remembers a failed download, so only a fresh page can fetch the network again. */
function NetworkStatus({ failed }: { failed: boolean }) {
  const { neural } = useCopy();
  if (!failed) return <p className="text-body text-text-muted">{neural.loading}</p>;
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-body text-text-muted">{neural.failed}</p>
      <Button onClick={() => window.location.reload()}>{neural.reload}</Button>
    </div>
  );
}

function Verdict({ chosen }: { chosen: ScoredMove }) {
  const copy = useCopy();
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <span className="text-lead text-text">{moveName(chosen.move, copy)}</span>
      <span className="text-small text-text-muted">
        <span className="numeric text-heading font-semibold text-text">{copy.neural.score(chosen.levels)}</span>
        <span className="ms-2">{copy.neural.levels}</span>
      </span>
    </p>
  );
}

/** The first network reading your latest turn at the table: its score for every move, and how it got there. */
export function NetworkStudy() {
  const copy = useCopy();
  const { neural } = copy;
  const { session, view } = useTable();
  const { moves, chosen, trace, pick } = useStudy(view);
  const frameRef = useRef<HTMLDivElement>(null);
  useNearViewport(frameRef, session.loadNetwork);
  const label = chosen ? neural.diagramLabel(moveName(chosen.move, copy), chosen.levels) : view.networkFailed ? neural.failed : neural.loading;

  return (
    <div ref={frameRef} className="panel p-5 sm:p-8">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <h3 className="text-heading font-semibold">{neural.movesTitle}</h3>
          <p className="mt-3 text-small text-text-muted">{neural.movesNote}</p>
        </div>
        <StudiedCards position={view.position} />
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-14">
        <figure className="min-w-0">
          <div className="min-h-12">{chosen && <Verdict chosen={chosen} />}</div>
          <NetworkFigure trace={trace} label={label} />
          <figcaption className="mt-4 text-small text-text-muted">{neural.legend}</figcaption>
        </figure>
        <div className="min-h-96">
          {chosen ? (
            <MoveList key={view.position.playedCards.length} moves={moves} leader={view.position.trick?.player} chosen={chosen} onPick={pick} />
          ) : (
            <NetworkStatus failed={view.networkFailed} />
          )}
        </div>
      </div>
    </div>
  );
}
