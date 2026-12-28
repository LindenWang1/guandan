"use client";

import { ArrowRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { ENDGAMES } from "@/lib/endgames";
import { EndgameSession } from "@/lib/endgameSession";
import { ENDGAME_LEVEL } from "@/lib/endgameSolver";
import { fanPose } from "@/lib/fan";
import { OpenTable } from "../endgames/OpenTable";
import { PlayingCard } from "../PlayingCard";
import { SiteLink } from "../SiteLink";
import { buttonClasses } from "../ui/Button";
import { Section } from "../ui/Section";

const FEATURED = ENDGAMES.find((endgame) => endgame.tier === "stumpsExpert") ?? ENDGAMES[0];

/** A real endgame laid out to look at, with the way in to solving it. */
export function EndgameTeaser() {
  const { endgames } = useCopy();
  const [view] = useState(() => new EndgameSession(FEATURED).getView());
  const yours = view.hands.you;
  return (
    <Section id="endgames" title={endgames.teaserTitle} intro={endgames.teaserBody}>
      <OpenTable view={view} felt="plum" />
      <div aria-hidden="true" className="relative -mt-20 flex justify-center sm:-mt-24">
        {yours.map((card, index) => {
          const { rotate, y } = fanPose(index, yours.length);
          return (
            <div key={card.id} style={{ transform: `translateY(${y}px) rotate(${rotate}deg)` }} className="-ml-6 first:ml-0 sm:-ml-4">
              <PlayingCard card={card} level={ENDGAME_LEVEL} />
            </div>
          );
        })}
      </div>
      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <SiteLink to={`/endgames#puzzle-${FEATURED.id}`} className={buttonClasses({ variant: "primary", size: "lg" })}>
          {endgames.teaserLink}
          <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
        </SiteLink>
        <SiteLink to="/endgames" className={buttonClasses({ variant: "secondary", size: "lg" })}>
          {endgames.teaserAll}
        </SiteLink>
      </div>
    </Section>
  );
}
