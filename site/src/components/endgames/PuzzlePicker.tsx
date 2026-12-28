"use client";

import { useCopy } from "@/i18n/LocaleProvider";
import { type Endgame, ENDGAMES, TIERS } from "@/lib/endgames";
import { useSolved } from "@/lib/solved";
import { Seal } from "../Seal";

type TileProps = { endgame: Endgame; open: boolean; solved: boolean; today: boolean; onOpen: (id: number) => void };

/** A puzzle as a small card: face down until you solve it. */
function PuzzleTile({ endgame, open, solved, today, onOpen }: TileProps) {
  const { endgames } = useCopy();
  return (
    <li className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        aria-label={endgames.tileLabel(endgame.id, solved, today)}
        aria-current={open || undefined}
        onClick={() => onOpen(endgame.id)}
        className={`relative flex h-20 w-14 items-center justify-center rounded-card transition-[translate,box-shadow] duration-150 ease-out hover:-translate-y-1 ${
          solved ? "bg-card-face" : "card-back-lattice"
        } ${open ? "shadow-[0_0_0_3px_var(--color-page),0_0_0_5px_var(--color-gold)]" : "shadow-card"}`}
      >
        <span className={`numeric rounded-full bg-card-face px-2 py-1 text-small font-semibold text-card-ink ${solved ? "-translate-y-5" : ""}`}>{endgame.id}</span>
        {solved && <Seal characters="胜" size={28} className="absolute bottom-3 -rotate-6" />}
      </button>
      <span aria-hidden="true" className="min-h-5 text-caption text-gold">
        {today && endgames.todayShort}
      </span>
    </li>
  );
}

type PickerProps = { openId: number | null; todayId: number | null; onOpen: (id: number) => void };

export function PuzzlePicker({ openId, todayId, onOpen }: PickerProps) {
  const { endgames } = useCopy();
  const solved = useSolved();
  return (
    <section aria-labelledby="picker-heading" className="mt-16 sm:mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="picker-heading" className="text-heading font-semibold">
          {endgames.pickerTitle}
        </h2>
        <p className="text-body text-text-muted tabular-nums">{endgames.progress(solved.length, ENDGAMES.length)}</p>
      </div>
      <p className="prose-measure mt-3 text-body text-text-muted">{endgames.pickerIntro}</p>
      <div className="mt-10 flex flex-col gap-10">
        {TIERS.map((tier) => (
          <div key={tier} className="grid gap-x-10 gap-y-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <div>
              <h3 className="text-lead font-semibold">{endgames.tiers[tier].name}</h3>
              <p className="mt-1 text-small text-text-muted">{endgames.tiers[tier].note}</p>
            </div>
            <ol className="flex flex-wrap gap-x-3 gap-y-2">
              {ENDGAMES.filter((endgame) => endgame.tier === tier).map((endgame) => (
                <PuzzleTile
                  key={endgame.id}
                  endgame={endgame}
                  open={endgame.id === openId}
                  solved={solved.includes(endgame.id)}
                  today={endgame.id === todayId}
                  onOpen={onOpen}
                />
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
