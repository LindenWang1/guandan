"use client";

import { Suspense } from "react";
import type { Locale } from "@/i18n/LocaleProvider";
import { LevelRail } from "./LevelRail";
import { PaperSheet } from "./PaperSheet";
import { SiteShell } from "./SiteShell";
import { AiLadder } from "./sections/AiLadder";
import { Climb } from "./sections/Climb";
import { Combinations } from "./sections/Combinations";
import { DeckStory } from "./sections/DeckStory";
import { EndgameTeaser } from "./sections/EndgameTeaser";
import { Faq } from "./sections/Faq";
import { FinalCall } from "./sections/FinalCall";
import { Hero } from "./sections/Hero";
import { NeuralNet } from "./sections/NeuralNet";
import { PlayHand } from "./sections/PlayHand";
import { PlayTogether } from "./sections/PlayTogether";
import { RealTable } from "./sections/RealTable";
import { TrickPuzzle } from "./sections/TrickPuzzle";
import { TableProvider } from "./table/TableProvider";
import { useHashLanding } from "./useHashLanding";
import { useSettledReducedMotion } from "./useSettledReducedMotion";

/** Each section sits in its own Suspense boundary so the page becomes interactive piece by piece instead of all at once. */
export function HomePage({ locale }: { locale: Locale }) {
  const reduceMotion = useSettledReducedMotion();
  useHashLanding();
  return (
    <SiteShell locale={locale}>
      <LevelRail />
      {reduceMotion ? <Hero /> : <DeckStory />}
      <Suspense>
        <TrickPuzzle />
      </Suspense>
      <TableProvider>
        <Suspense>
          <PlayHand />
        </Suspense>
        <Suspense>
          <PaperSheet>
            <Combinations />
          </PaperSheet>
        </Suspense>
        <Suspense>
          <Climb />
        </Suspense>
        <Suspense>
          <AiLadder />
        </Suspense>
        <Suspense>
          <NeuralNet />
        </Suspense>
      </TableProvider>
      <Suspense>
        <EndgameTeaser />
      </Suspense>
      <Suspense>
        <PaperSheet>
          <PlayTogether />
        </PaperSheet>
      </Suspense>
      <Suspense>
        <RealTable />
      </Suspense>
      <Suspense>
        <PaperSheet>
          <Faq />
        </PaperSheet>
      </Suspense>
      <Suspense>
        <FinalCall />
      </Suspense>
    </SiteShell>
  );
}
