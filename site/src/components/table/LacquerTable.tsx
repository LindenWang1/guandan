"use client";

import type { ReactNode } from "react";
import { useCopy } from "@/i18n/LocaleProvider";

export const FELTS = ["jade", "midnight", "plum"] as const;
export type Felt = (typeof FELTS)[number];

/** The same rendered table the full game is played on: a wide one for laptops and a tall one for phones. */
export function LacquerTable({ felt, children }: { felt: Felt; children: ReactNode }) {
  return (
    <div className="felt-ink relative mx-auto h-128 max-w-xl sm:h-152 lg:aspect-[2240/1040] lg:h-auto lg:max-w-none xl:-mx-12">
      <picture>
        <source media="(min-width: 64rem)" srcSet={`/table/wide-${felt}.webp`} width={2240} height={1040} />
        <img
          src={`/table/tall-${felt}.webp`}
          alt=""
          width={1120}
          height={1240}
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 select-none [mask-image:linear-gradient(90deg,transparent,black_2.5%,black_97.5%,transparent)] lg:w-full"
        />
      </picture>
      {children}
    </div>
  );
}

const SWATCHES: Record<Felt, string> = { jade: "bg-felt-jade", midnight: "bg-felt-midnight", plum: "bg-felt-plum" };

export function FeltPicker({ felt, onPick }: { felt: Felt; onPick: (felt: Felt) => void }) {
  const { hand } = useCopy();
  return (
    <div role="group" aria-label={hand.feltLabel} className="flex">
      {FELTS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={felt === option}
          aria-label={hand.felts[option]}
          title={hand.felts[option]}
          onClick={() => onPick(option)}
          className="group flex size-10 items-center justify-center rounded-full"
        >
          <span
            className={`size-6 rounded-full shadow-ring transition-[scale,box-shadow] duration-150 group-hover:scale-110 group-aria-pressed:shadow-[0_0_0_2px_var(--color-page),0_0_0_4px_var(--color-gold)] ${SWATCHES[option]}`}
          />
        </button>
      ))}
    </div>
  );
}
