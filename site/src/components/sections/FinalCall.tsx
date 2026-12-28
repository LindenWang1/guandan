"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { DEPLOY_URL } from "@/lib/ladder";
import { Magnetic } from "../Magnetic";
import { PhraseText } from "../PhraseText";
import { LinkButton } from "../ui/Button";
import { useSettledReducedMotion } from "../useSettledReducedMotion";

/** The egg from the opening scene, now cracked, with the deck bursting out. It settles into place as you arrive. */
function BurstingEgg() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.18, 1]);
  const still = useSettledReducedMotion();
  return (
    <div ref={ref} className="scene-fade relative aspect-square overflow-hidden sm:aspect-[16/9]">
      <motion.div style={still ? undefined : { scale }} className="absolute inset-0 origin-[50%_70%]">
        <Image src="/art/egg.webp" alt="" fill sizes="(min-width: 640px) 100vw, 180vw" className="object-cover object-center" />
      </motion.div>
    </div>
  );
}

export function FinalCall() {
  const { final, playUrl } = useCopy();
  return (
    <section aria-labelledby="final-heading" className="relative overflow-hidden pb-28 md:pb-40">
      <div className="mx-auto max-w-[110rem]">
        <BurstingEgg />
      </div>
      <div className="relative mx-auto -mt-6 flex max-w-3xl flex-col items-center px-5 text-center sm:-mt-12 sm:px-8">
        <h2 id="final-heading" className="text-title font-semibold">
          <PhraseText text={final.title} />
        </h2>
        <p className="prose-measure mt-5 text-lead text-text-muted">{final.body}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Magnetic>
            <LinkButton href={playUrl} variant="primary" size="lg">
              {final.play}
            </LinkButton>
          </Magnetic>
          <LinkButton href={DEPLOY_URL} variant="secondary" size="lg">
            {final.server}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
