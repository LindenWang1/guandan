"use client";

import { ArrowDownIcon } from "@phosphor-icons/react";
import {
  animate,
  AnimatePresence,
  cancelFrame,
  frame,
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type ValueAnimationTransition,
} from "motion/react";
import { memo, type PointerEvent, type RefObject, useEffect, useRef, useState } from "react";
import { HanText } from "@/i18n/HanText";
import { useCopy } from "@/i18n/LocaleProvider";
import { hand } from "@/lib/cards";
import { CARD_COUNT, stageAt } from "@/lib/formations";
import { cardTransform, showsFront } from "@/lib/storyMotion";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { CardBack } from "../CardBack";
import { CardScramble } from "../CardScramble";
import { LacquerSwirl } from "../LacquerSwirl";
import { Magnetic } from "../Magnetic";
import { PlayingCard } from "../PlayingCard";
import { Seal } from "../Seal";
import { LinkButton } from "../ui/Button";
import { TextLink } from "../ui/TextLink";
import { PhraseText } from "../PhraseText";

const LEVEL = 2;
const FINAL_STAGE = 4;
const STAGE_WIDTH = 1000;
const STAGE_HEIGHT = 680;

/** Two decks' worth of variety in 40 cards: wilds, jokers, every suit. */
const STORY_CARDS = hand(
  "As Kh Qd Jc Ts 9h 8d 7c 6s 5h 4d 3c 2h BJ Ks Qh Jd Tc 9s 8h 7d 6c 5s 4h 3d 2c Ah SJ Kd Qc Js Th 9d 8c 7s 6h 5d 4c 3s 2h",
  "story",
);

/** Static markup, memoized so a new caption never redraws it. useDeckMotion moves the cards. */
const StoryCard = memo(function StoryCard({ index }: { index: number }) {
  const front = showsFront(index, 0);
  return (
    <div data-story-card="" style={{ transform: cardTransform(index, 0) }} className="absolute top-1/2 left-1/2 -mt-15 -ml-10.5 h-30 w-21">
      <span className="absolute inset-0" hidden={!front}>
        <PlayingCard card={STORY_CARDS[index]} level={LEVEL} size="stage" />
      </span>
      <span className="absolute inset-0 -scale-x-100" hidden={front}>
        <CardBack className="size-full" />
      </span>
    </div>
  );
});

/** Moves the whole deck from one listener, which costs far less at start-up than giving every card its own animation values. */
function useDeckMotion(deckRef: RefObject<HTMLElement | null>, progress: MotionValue<number>, kick: MotionValue<number>) {
  useEffect(() => {
    const cards = [...(deckRef.current?.querySelectorAll<HTMLElement>("[data-story-card]") ?? [])];
    const place = () => {
      const at = progress.get();
      cards.forEach((card, index) => {
        const [front, back] = card.children as unknown as HTMLElement[];
        card.style.transform = cardTransform(index, at, kick.get());
        front.hidden = !showsFront(index, at);
        back.hidden = !front.hidden;
      });
    };
    const schedule = () => frame.render(place);
    schedule();
    const stopProgress = progress.on("change", schedule);
    const stopKick = kick.on("change", schedule);
    return () => {
      stopProgress();
      stopKick();
      cancelFrame(place);
    };
  }, [deckRef, progress, kick]);
}

/** Cards trail the scroll slightly so wheel steps blend into one glide. */
const STORY_SPRING = { stiffness: 140, damping: 28, mass: 0.6, restDelta: 0.0001 };

const HEADER_HEIGHT = 64;
const STAGE_BREATHING_ROOM = 24;
/** The share of the screen kept for the caption below the stage. The class and the numbers must agree. */
const CAPTION_SHARE = { narrow: 0.4, wide: 0.34 };
const CAPTION_SHARE_CLASSES = "[--caption-share:40%] sm:[--caption-share:34%]";

function stageHeightAvailable() {
  const captionShare = window.innerWidth >= 640 ? CAPTION_SHARE.wide : CAPTION_SHARE.narrow;
  return window.innerHeight * (1 - captionShare) - HEADER_HEIGHT - STAGE_BREATHING_ROOM;
}

function useStageScale() {
  const [scale, setScale] = useState(0.6);
  useEffect(() => {
    const measure = () =>
      setScale(Math.min(1, (window.innerWidth - 24) / 960, stageHeightAvailable() / STAGE_HEIGHT));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return scale;
}

function usePointerTilt() {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-7, 7]), { stiffness: 80, damping: 20 });
  const tiltX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), { stiffness: 80, damping: 20 });
  const track = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5);
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5);
  };
  const reset = () => {
    pointerX.set(0);
    pointerY.set(0);
  };
  return { tiltX, tiltY, track, reset };
}

function useFade(progress: MotionValue<number>, window: number[]) {
  return useTransform(progress, window, [0, 1, 1, 0]);
}

function TableLayer({ progress }: { progress: MotionValue<number> }) {
  const opacity = useFade(progress, [0.54, 0.62, 0.75, 0.83]);
  const { seats: names } = useCopy().story;
  const seats = [
    { label: names.you, className: "left-1/2 top-[calc(50%+318px)] -translate-x-1/2" },
    { label: names.partner, className: "left-1/2 top-[calc(50%-400px)] -translate-x-1/2 max-sm:top-[calc(50%-440px)]" },
    { label: names.opponent, className: "right-[calc(50%+470px)] top-1/2 -translate-y-1/2 max-sm:right-auto max-sm:left-[calc(50%-490px)] max-sm:top-[calc(50%-270px)]" },
    { label: names.opponent, className: "left-[calc(50%+470px)] top-1/2 -translate-y-1/2 max-sm:right-[calc(50%-490px)] max-sm:left-auto max-sm:top-[calc(50%-270px)]" },
  ];
  return (
    <motion.div style={{ opacity }} className="pointer-events-none absolute inset-0">
      <div className="felt absolute top-1/2 left-1/2 h-[600px] w-[980px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] shadow-[0_0_0_10px_var(--color-felt-rim),0_40px_80px_-20px_oklch(0_0_0/0.7)]">
        <div className="felt-weave absolute inset-0 rounded-[50%]" />
      </div>
      {seats.map((seat, index) => (
        <span key={`${seat.label}-${index}`} className={`absolute rounded-full bg-page/70 px-5 py-2 text-3xl font-medium text-text max-sm:text-5xl ${seat.className}`}>
          {seat.label}
        </span>
      ))}
    </motion.div>
  );
}

function EggSeal({ progress }: { progress: MotionValue<number> }) {
  const opacity = useFade(progress, [0.19, 0.23, 0.31, 0.36]);
  const scale = useTransform(progress, [0.19, 0.23], [1.5, 1]);
  return (
    <motion.div style={{ opacity, scale }} className="absolute top-1/2 left-1/2 -mt-[75px] -ml-[65px]">
      <Seal size={130} className="-rotate-6" />
    </motion.div>
  );
}

function Headline({ progress }: { progress: MotionValue<number> }) {
  const { story, locale } = useCopy();
  const opacity = useTransform(progress, [0, 0.07], [1, 0]);
  const y = useTransform(progress, [0, 0.07], [0, -60]);
  return (
    <motion.p
      style={{ opacity, y }}
      className={`absolute inset-x-0 top-[70px] text-center text-[230px] leading-none font-bold text-text ${
        locale === "zh" ? "font-han font-black" : "font-display"
      }`}
    >
      <CardScramble text={story.headline} />
    </motion.p>
  );
}

const RIFFLE: ValueAnimationTransition<number> = { duration: 0.85, times: [0, 0.3, 0.65, 1], ease: "easeInOut" };

function useRiffle(progress: MotionValue<number>) {
  const kick = useMotionValue(0);
  const riffle = () => {
    if (progress.get() > 0.03 || kick.isAnimating()) return;
    animate(kick, [0, 1, -0.45, 0], RIFFLE);
  };
  return { kick, riffle };
}

function Stage({ progress, scale, canShuffle }: { progress: MotionValue<number>; scale: number; canShuffle: boolean }) {
  const { tiltX, tiltY, track, reset } = usePointerTilt();
  const { kick, riffle } = useRiffle(progress);
  const deckRef = useRef<HTMLDivElement>(null);
  useDeckMotion(deckRef, progress, kick);
  const scrollTilt = useTransform(progress, [0, 0.52, 0.62, 0.75, 0.86, 1], [0, 0, 54, 54, 0, 0]);
  const rotateX = useTransform(() => scrollTilt.get() + tiltX.get());
  const lift = useTransform(progress, [0.52, 0.62, 0.75, 0.86], [0, 40, 40, 0]);

  return (
    <div
      aria-hidden="true"
      onPointerMove={track}
      onPointerLeave={reset}
      onClick={riffle}
      className={`absolute inset-x-0 top-16 bottom-(--caption-share) flex items-center justify-center ${canShuffle ? "cursor-pointer" : ""}`}
    >
      <div style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: `scale(${scale})` }} className="relative shrink-0 [perspective:1800px]">
        <Headline progress={progress} />
        <motion.div ref={deckRef} style={{ rotateX, rotateY: tiltY, y: lift }} className="absolute inset-0 [transform-style:preserve-3d]">
          <TableLayer progress={progress} />
          <EggSeal progress={progress} />
          {Array.from({ length: CARD_COUNT }, (_, index) => (
            <StoryCard key={STORY_CARDS[index].id} index={index} />
          ))}
        </motion.div>
      </div>
    </div>
  );
}

function CaptionPanel({ stage }: { stage: number }) {
  const { story, locale } = useCopy();
  const caption = story.captions[stage];
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-(--caption-share) items-start justify-center px-5">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={stage}
          initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -12, filter: "blur(4px)", transition: { duration: 0.15 } }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex max-w-3xl flex-col items-center text-center"
        >
          <p aria-hidden="true" className="font-display text-heading font-semibold text-text">
            {locale === "zh" ? <PhraseText text={caption.title} /> : <HanText text={caption.title} />}
          </p>
          <p aria-hidden="true" className="prose-measure mt-3 text-body max-[22rem]:[@media(max-height:44rem)]:hidden text-text-muted sm:text-lead">{caption.body}</p>
          <CaptionActions stage={stage} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function OpeningActions() {
  const { story, playUrl } = useCopy();
  return (
    <>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6 sm:gap-3">
        <LinkButton href={playUrl} variant="primary" className="sm:min-h-12 sm:px-6 sm:text-body">
          {story.cta}
        </LinkButton>
        <LinkButton href="#try" variant="secondary" className="sm:min-h-12 sm:px-6 sm:text-body">
          {story.tryPuzzle}
        </LinkButton>
      </div>
      <p aria-hidden="true" className="mt-4 flex items-center gap-2 text-small text-text-faint [@media(max-height:44rem)]:hidden">
        <ArrowDownIcon size={16} className="motion-safe:animate-bounce" />
        {story.keepScrolling}
      </p>
    </>
  );
}

function CaptionActions({ stage }: { stage: number }) {
  const { story } = useCopy();
  if (stage === 0) return <OpeningActions />;
  if (stage !== FINAL_STAGE) return null;
  return (
    <TextLink href="#try" className="mt-5">
      {story.tryFirst}
    </TextLink>
  );
}

/** The real button the final card frame is built around. Shares the stage's box so it sits dead centre. */
function FramedCta({ visible }: { visible: boolean }) {
  const { story, playUrl } = useCopy();
  const roomy = useMediaQuery("(min-width: 640px)");
  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 bottom-(--caption-share) flex items-center justify-center">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1, transition: { delay: 0.25, duration: 0.3, ease: "easeOut" } }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
            className="pointer-events-auto"
          >
            <Magnetic>
              <LinkButton href={playUrl} variant="primary" size={roomy ? "lg" : "md"} className="shadow-panel">
                {story.cta}
              </LinkButton>
            </Magnetic>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StoryProgress({ progress }: { progress: MotionValue<number> }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-16 h-0.5 bg-line/40">
      <motion.div style={{ scaleX: progress }} className="h-full origin-left bg-accent" />
    </div>
  );
}

export function DeckStory() {
  const { story } = useCopy();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress: rawProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const scrollYProgress = useSpring(rawProgress, STORY_SPRING);
  const swirlOpacity = useTransform(scrollYProgress, [0, 0.5, 0.62, 0.86, 1], [0.9, 0.9, 0.3, 0.3, 0.7]);
  const [stage, setStage] = useState(0);
  const scale = useStageScale();

  useMotionValueEvent(scrollYProgress, "change", (progress) => setStage(stageAt(progress)));
  useEffect(() => {
    const pending = requestAnimationFrame(() => setStage(stageAt(scrollYProgress.get())));
    return () => cancelAnimationFrame(pending);
  }, [scrollYProgress]);

  return (
    <section id="top" ref={sectionRef} aria-labelledby="hero-heading" className="relative h-[340vh] motion-reduce:h-dvh">
      <h1 id="hero-heading" className="sr-only">
        {story.heading}
      </h1>
      <div className="sr-only">
        {story.captions.map((caption, index) => (
          <p key={index}>
            {caption.title} {caption.body}
          </p>
        ))}
      </div>
      <div className={`lacquer sticky top-0 h-dvh overflow-hidden ${CAPTION_SHARE_CLASSES}`}>
        <LacquerSwirl opacity={swirlOpacity} />
        <div className="lacquer-sheen absolute inset-0" aria-hidden="true" />
        <StoryProgress progress={scrollYProgress} />
        <Stage progress={scrollYProgress} scale={scale} canShuffle={stage === 0} />
        <FramedCta visible={stage === FINAL_STAGE} />
        <CaptionPanel stage={stage} />
      </div>
    </section>
  );
}
