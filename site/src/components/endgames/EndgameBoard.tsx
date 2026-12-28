"use client";

import { ArrowCounterClockwiseIcon, ArrowRightIcon, LightbulbIcon, LinkSimpleIcon } from "@phosphor-icons/react";
import { LayoutGroup } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import type { Endgame } from "@/lib/endgames";
import { EndgameSession, type EndgameView } from "@/lib/endgameSession";
import { markSolved } from "@/lib/solved";
import type { Felt } from "../table/LacquerTable";
import { WinningSeal } from "../table/WinningSeal";
import { YourCards } from "../table/YourCards";
import { useToast } from "../Toast";
import { Button } from "../ui/Button";
import { type EndgameChoice, endgameAnnouncement, endgameMessage } from "./endgameMessage";
import { OpenTable } from "./OpenTable";

function useEndgame(endgame: Endgame) {
  const [session] = useState(() => new EndgameSession(endgame));
  const view = useSyncExternalStore(session.subscribe, session.getView, session.getView);
  useEffect(() => session.stop, [session]);
  useEffect(() => {
    if (view.status === "won") markSolved(endgame.id);
  }, [view.status, endgame.id]);
  return { session, view };
}

function useChosenCards(session: EndgameSession, view: EndgameView) {
  const [ids, setIds] = useState<string[]>([]);
  const [passWins, setPassWins] = useState(false);
  const held = ids.filter((id) => view.hands.you.some((card) => card.id === id));
  const choose = (next: string[], pass = false) => {
    setIds(next);
    setPassWins(pass);
  };
  const toggle = (id: string) => choose(held.includes(id) ? held.filter((value) => value !== id) : [...held, id]);
  const hint = () => {
    const cards = session.suggest();
    choose(cards, cards.length === 0);
  };
  const choice: EndgameChoice = { count: held.length, combo: held.length > 0 ? session.readPlay(held) : null, passWins };
  return { ids: held, choice, toggle, hint, clear: () => choose([]) };
}

function CopyLinkButton() {
  const { endgames } = useCopy();
  const showToast = useToast();
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast({ text: endgames.copied });
    } catch {
      showToast({ text: endgames.copyFailed });
    }
  };
  return (
    <Button variant="ghost" onClick={copyLink}>
      <LinkSimpleIcon size={16} aria-hidden="true" />
      {endgames.copyLink}
    </Button>
  );
}

type ActionsProps = {
  view: EndgameView;
  ready: boolean;
  onHint: () => void;
  onPass: () => void;
  onPlay: () => void;
  onTakeBack: () => void;
  onRestart: () => void;
  onNext: () => void;
};

function PlayingActions({ view, ready, onHint, onPass, onPlay }: ActionsProps) {
  const { hand } = useCopy();
  const yourTurn = view.turn === "you";
  return (
    <>
      <Button variant="ghost" onClick={onHint} disabled={!yourTurn}>
        <LightbulbIcon size={16} aria-hidden="true" />
        {hand.hint}
      </Button>
      <Button variant="secondary" onClick={onPass} disabled={!view.canPass}>
        {hand.pass}
      </Button>
      <Button variant="primary" onClick={onPlay} disabled={!ready}>
        {hand.play}
      </Button>
    </>
  );
}

function LostActions({ onTakeBack, onRestart }: ActionsProps) {
  const { endgames } = useCopy();
  return (
    <>
      <Button variant="secondary" onClick={onRestart}>
        {endgames.restart}
      </Button>
      <Button variant="primary" onClick={onTakeBack}>
        <ArrowCounterClockwiseIcon size={16} aria-hidden="true" />
        {endgames.takeBack}
      </Button>
    </>
  );
}

function WonActions({ onNext, onRestart }: ActionsProps) {
  const { endgames } = useCopy();
  return (
    <>
      <CopyLinkButton />
      <Button variant="secondary" onClick={onRestart}>
        {endgames.restart}
      </Button>
      <Button variant="primary" onClick={onNext}>
        {endgames.next}
        <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
      </Button>
    </>
  );
}

const ACTIONS = { playing: PlayingActions, lost: LostActions, won: WonActions };

/** One endgame you can play to the finish, against players who never slip. */
export function EndgameBoard({ endgame, felt, onNext }: { endgame: Endgame; felt: Felt; onNext: () => void }) {
  const copy = useCopy();
  const { session, view } = useEndgame(endgame);
  const chosen = useChosenCards(session, view);
  const messageRef = useRef<HTMLDivElement>(null);
  // Buttons switch off or disappear after each move, so focus waits on the message instead of getting lost.
  const act = (action: () => void) => {
    messageRef.current?.focus({ preventScroll: true });
    chosen.clear();
    action();
  };
  const Actions = ACTIONS[view.status];

  return (
    <div>
      <LayoutGroup id={`endgame-${endgame.id}`}>
        <OpenTable view={view} felt={felt}>
          <WinningSeal shown={view.status === "won"} />
        </OpenTable>
        <YourCards cards={view.hands.you} selectedIds={chosen.ids} onToggle={chosen.toggle} className="min-h-26" />
      </LayoutGroup>
      <div ref={messageRef} tabIndex={-1} className="mx-auto flex min-h-36 max-w-4xl flex-col gap-4 pt-6 focus:outline-none sm:min-h-24 sm:flex-row sm:items-start sm:justify-between">
        <p role="status" className="sr-only">
          {endgameAnnouncement(view, chosen.choice, copy)}
        </p>
        <p aria-hidden="true" className={`min-h-12 text-body ${chosen.choice.combo || view.status !== "playing" ? "font-medium text-text" : "text-text-muted"}`}>
          {endgameMessage(view, chosen.choice, copy)}
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Actions
            view={view}
            ready={chosen.choice.combo !== null}
            onHint={chosen.hint}
            onPass={() => act(session.pass)}
            onPlay={() => act(() => session.play(chosen.ids))}
            onTakeBack={() => act(session.takeBack)}
            onRestart={() => act(session.restart)}
            onNext={onNext}
          />
        </div>
      </div>
    </div>
  );
}
