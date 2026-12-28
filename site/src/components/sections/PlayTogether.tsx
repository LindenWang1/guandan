"use client";

import { PlusIcon, RobotIcon, UserIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import type { AiLevel } from "@/lib/ladder";
import { Section } from "../ui/Section";
import { FeltSurface } from "../ui/FeltSurface";
import { TEXT_LINK_CLASSES } from "../ui/TextLink";

const SEAT_LEVELS: AiLevel[] = ["beginner", "medium", "hard", "expert"];
const ROOM_CODE = "K7QM2XRP";

type Seat = { id: "partner" | "left" | "right"; team: "yours" | "theirs"; position: string };

const SEATS: Seat[] = [
  { id: "partner", team: "yours", position: "col-start-2 row-start-1" },
  { id: "left", team: "theirs", position: "col-start-1 row-start-2" },
  { id: "right", team: "theirs", position: "col-start-3 row-start-2" },
];

type Occupants = Record<string, AiLevel | null>;

function nextLevel(current: AiLevel | null): AiLevel {
  if (current === null) return SEAT_LEVELS[0];
  return SEAT_LEVELS[(SEAT_LEVELS.indexOf(current) + 1) % SEAT_LEVELS.length];
}

const SWAP = { type: "spring", duration: 0.3, bounce: 0 } as const;

function OpenSeat({ seat, onAdd }: { seat: Seat; onAdd: () => void }) {
  const { together } = useCopy();
  return (
    <button
      type="button"
      onClick={onAdd}
      className="flex size-full flex-col items-center justify-center gap-1 rounded-control bg-page/35 px-1 text-caption sm:text-small text-text-muted shadow-ring transition-colors duration-150 hover:bg-page/55 hover:text-text"
    >
      <PlusIcon size={18} aria-hidden="true" />
      {together.addAi(together.seats[seat.id])}
    </button>
  );
}

function FilledSeat({ seat, level, onChange, onRemove }: { seat: Seat; level: AiLevel; onChange: () => void; onRemove: () => void }) {
  const { together, ai } = useCopy();
  const levelName = ai.levels[level].name;
  const seatName = together.seats[seat.id];
  return (
    <div className="relative flex size-full flex-col items-center justify-center gap-1 rounded-control bg-surface-raised shadow-ring">
      <RobotIcon size={22} className="text-heat-5" aria-hidden="true" />
      <button
        type="button"
        onClick={onChange}
        className={`${TEXT_LINK_CLASSES} px-2 py-1 font-medium`}
        aria-label={together.changeLevel(levelName, seatName)}
      >
        {levelName}
      </button>
      <span className="text-caption text-text-faint">{seat.team === "yours" ? together.yourPartner : together.opponent}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={together.removeAi(seatName)}
        className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full text-text-faint hover:bg-surface-hover hover:text-text"
      >
        <XIcon size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

function RoomTable() {
  const { together } = useCopy();
  const [occupants, setOccupants] = useState<Occupants>({ partner: null, left: "hard", right: null });
  const set = (id: string, value: AiLevel | null) => setOccupants((current) => ({ ...current, [id]: value }));
  const filled = Object.values(occupants).filter(Boolean).length;

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-small text-text-muted">{together.roomCode}</p>
        <p className="numeric text-heading text-text" aria-label={together.roomCodeLabel(ROOM_CODE)}>
          {ROOM_CODE.slice(0, 4)}
          <span className="text-text-faint"> </span>
          {ROOM_CODE.slice(4)}
        </p>
      </div>
      <FeltSurface className="mt-5 grid grid-cols-3 auto-rows-[minmax(6.5rem,auto)] gap-2 rounded-panel p-3 sm:auto-rows-[minmax(7.5rem,auto)] sm:gap-3 sm:p-4">
        {SEATS.map((seat) => {
          const level = occupants[seat.id];
          return (
            <div key={seat.id} className={`relative ${seat.position}`}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={level ?? "open"}
                  className="size-full"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
                  transition={SWAP}
                >
                  {level ? (
                    <FilledSeat seat={seat} level={level} onChange={() => set(seat.id, nextLevel(level))} onRemove={() => set(seat.id, null)} />
                  ) : (
                    <OpenSeat seat={seat} onAdd={() => set(seat.id, nextLevel(null))} />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          );
        })}
        <div className="relative col-start-2 row-start-3 flex flex-col items-center justify-center gap-1 rounded-control bg-text px-1 text-center text-page">
          <UserIcon size={22} weight="bold" aria-hidden="true" />
          <span className="text-small font-semibold">{together.host}</span>
        </div>
        <div className="relative col-start-2 row-start-2 flex items-center justify-center text-center text-caption text-text-muted">
          {together.partnersOpposite}
        </div>
      </FeltSurface>
      <p role="status" className="mt-4 min-h-6 text-small text-text-muted">
        {filled === 3 ? together.full : together.open(3 - filled)}
      </p>
    </div>
  );
}

export function PlayTogether() {
  const { together, locale } = useCopy();
  return (
    <Section
      id="together"
      title={together.title}
      intro={together.intro}
    >
      <div className="grid items-start gap-12 lg:grid-cols-2">
        <div>
          <RoomTable />
          <p className="mt-3 text-caption text-text-faint">{together.tryIt}</p>
        </div>
        <div className="flex flex-col gap-10">
          <ul className="flex flex-col gap-5">
            {together.features.map((feature) => (
              <li key={feature} className="flex gap-3 text-body text-text-muted">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <Image
            src={`/shots/lobby-${locale}.webp`}
            alt={together.lobbyAlt}
            width={1834}
            height={1392}
            sizes="(min-width: 1024px) 560px, 100vw"
            className="h-auto w-full rounded-panel shadow-ring"
          />
        </div>
      </div>
    </Section>
  );
}
