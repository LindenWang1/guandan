"use client";

import { ArrowDownIcon } from "@phosphor-icons/react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useState, type PointerEvent } from "react";
import { HanText } from "@/i18n/HanText";
import { useCopy } from "@/i18n/LocaleProvider";
import { hand } from "@/lib/cards";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { PlayingCard } from "../PlayingCard";
import { Seal } from "../Seal";
import { LinkButton } from "../ui/Button";
import { useSettledReducedMotion } from "../useSettledReducedMotion";

const HERO_LEVEL = 2;
const HERO_HAND = hand("7d Ts Jh Qc 2h Kd As SJ BJ", "hero");
const MIDDLE = (HERO_HAND.length - 1) / 2;
const SETTLE = { type: "spring", duration: 0.45, bounce: 0 } as const;

type FanState = { spread: boolean; lifted: number | null; wide: boolean };

function fanPose(index: number, { spread, lifted, wide }: FanState) {
  const offset = index - MIDDLE;
  const step = wide ? 36 : 22;
  const lift = lifted === index ? -34 : 0;
  return {
    rotate: offset * (spread ? 7.5 : 5.5),
    x: offset * step * (spread ? 1.2 : 1),
    y: offset * offset * (spread ? 2.6 : 2) * (wide ? 1 : 0.7) + lift,
  };
}

function FanHand() {
  const { hero } = useCopy();
  const [spread, setSpread] = useState(false);
  const [lifted, setLifted] = useState<number | null>(null);
  const reduceMotion = useSettledReducedMotion();
  const wide = useMediaQuery("(min-width: 640px)");

  return (
    <div
      className="relative mx-auto h-44 w-full max-w-xl sm:h-72"
      onPointerEnter={() => setSpread(true)}
      onPointerLeave={() => {
        setSpread(false);
        setLifted(null);
      }}
      role="img"
      aria-label={hero.fanLabel}
    >
      {HERO_HAND.map((card, index) => (
        <motion.div
          key={card.id}
          aria-hidden="true"
          className="absolute bottom-0 left-1/2 -ml-8 origin-[50%_190%] sm:-ml-14"
          style={{ zIndex: index }}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 160, rotate: 0, x: 0 }}
          animate={{ opacity: 1, ...fanPose(index, { spread, lifted, wide }) }}
          transition={{ ...SETTLE, delay: lifted === null && !spread ? 0.35 + index * 0.05 : 0 }}
          onPointerEnter={() => setLifted(index)}
        >
          <PlayingCard card={card} level={HERO_LEVEL} size={wide ? "lg" : "md"} />
        </motion.div>
      ))}
    </div>
  );
}

function useParallax() {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 60, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 60, damping: 20 });
  const wordX = useTransform(smoothX, (value) => value * -18);
  const wordY = useTransform(smoothY, (value) => value * -10);
  const sealRotate = useTransform(smoothX, (value) => -8 + value * 6);

  const track = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5);
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5);
  };
  return { track, wordX, wordY, sealRotate };
}

export function Hero() {
  const { hero, story, locale, playUrl } = useCopy();
  const reduceMotion = useSettledReducedMotion();
  const { track, wordX, wordY, sealRotate } = useParallax();

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      onPointerMove={reduceMotion ? undefined : track}
      className="lacquer relative isolate min-h-dvh overflow-hidden px-5 pt-32 pb-20 sm:px-8 md:pt-40"
    >
      <div className="lacquer-sheen absolute inset-0 -z-10" aria-hidden="true" />
      <div className="mx-auto max-w-6xl">
        <div className="relative">
          <motion.h1
            id="hero-heading"
            style={{ x: wordX, y: wordY }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className={`relative z-0 text-center text-display font-bold text-text ${locale === "zh" ? "font-han font-black" : ""}`}
          >
            <span aria-hidden="true">{story.headline}</span>
            <span className="sr-only">{story.heading}</span>
          </motion.h1>
          <motion.div
            style={{ rotate: sealRotate }}
            className="absolute -top-10 right-[4%] z-20 hidden sm:block"
            initial={{ opacity: 0, scale: 1.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.9, duration: 0.25, ease: "easeOut" }}
          >
            <Seal size={104} />
          </motion.div>
          <div className="relative z-10 -mt-20 sm:-mt-36 md:-mt-52">
            <FanHand />
          </div>
        </div>

        <div className="mx-auto mt-14 flex max-w-2xl flex-col items-center text-center">
          <p className="text-lead text-text-muted">{hero.body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton href={playUrl} variant="primary" size="lg">
              {story.cta}
            </LinkButton>
            <LinkButton href="#try" variant="secondary" size="lg">
              {story.tryPuzzle}
              <ArrowDownIcon size={18} weight="bold" aria-hidden="true" />
            </LinkButton>
          </div>
          <p className="mt-6 text-small text-text-faint">
            <HanText text={hero.footnote} />
          </p>
        </div>
      </div>
    </section>
  );
}
