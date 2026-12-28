"use client";

import { useRef, useState } from "react";
import { type Locale, useCopy } from "@/i18n/LocaleProvider";
import { ENDGAMES } from "@/lib/endgames";
import { openPuzzle, useOpenPuzzle, useTodaysPuzzle } from "@/lib/openPuzzle";
import { SiteShell } from "../SiteShell";
import { type Felt, FeltPicker, LacquerTable } from "../table/LacquerTable";
import { PageHeading } from "../ui/PageHeading";
import { EndgameBoard } from "./EndgameBoard";
import { PuzzlePicker } from "./PuzzlePicker";

function Endgames() {
  const { endgames } = useCopy();
  const openId = useOpenPuzzle();
  const todayId = useTodaysPuzzle();
  const [felt, setFelt] = useState<Felt>("midnight");
  const boardRef = useRef<HTMLHeadingElement>(null);
  const endgame = ENDGAMES.find(({ id }) => id === openId);

  const open = (id: number) => {
    openPuzzle(id);
    boardRef.current?.focus({ preventScroll: true });
    boardRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="lacquer px-5 pt-32 pb-24 sm:px-8 md:pt-40">
      <div className="mx-auto max-w-6xl">
        <PageHeading title={endgames.title} intro={endgames.intro} />
        <div className="mt-12 flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-5">
            <h2 ref={boardRef} tabIndex={-1} className="scroll-mt-24 text-heading font-semibold focus:outline-none">
              {openId !== null && openId === todayId ? endgames.today : openId && endgames.puzzle(openId)}
            </h2>
            <p className="text-small text-text-muted">{endgames.levelNote}</p>
          </div>
          <FeltPicker felt={felt} onPick={setFelt} />
        </div>
        <div className="mt-6">
          {endgame ? (
            <EndgameBoard key={endgame.id} endgame={endgame} felt={felt} onNext={() => open((endgame.id % ENDGAMES.length) + 1)} />
          ) : (
            <LacquerTable felt={felt}>{null}</LacquerTable>
          )}
        </div>
        <PuzzlePicker openId={openId} todayId={todayId} onOpen={open} />
      </div>
    </div>
  );
}

export function EndgamesPage({ locale }: { locale: Locale }) {
  return (
    <SiteShell locale={locale}>
      <Endgames />
    </SiteShell>
  );
}
