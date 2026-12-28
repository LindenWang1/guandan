"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { Section } from "../ui/Section";
import { HandSorter } from "./HandSorter";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-heading font-semibold">{title}</h3>
      <p className="mt-3 text-body text-text-muted">{children}</p>
    </div>
  );
}

/** The game as it looks today on a laptop, with the same hand on a phone resting against it. */
function TableShots() {
  const { table, locale } = useCopy();
  return (
    <div className="relative pb-24 sm:pb-16">
      <Image
        src={`/shots/table-${locale}.webp`}
        alt={table.shotAlt}
        width={2880}
        height={1800}
        sizes="(min-width: 1152px) 1152px, 100vw"
        className="h-auto w-full rounded-panel shadow-panel"
      />
      <Image
        src={`/shots/table-phone-${locale}.webp`}
        alt={table.phoneAlt}
        width={780}
        height={1688}
        sizes="(min-width: 1152px) 230px, 30vw"
        className="absolute right-3 bottom-0 h-auto w-[30%] max-w-56 rounded-panel shadow-[0_0_0_5px_var(--color-surface-hover),0_24px_48px_-12px_oklch(0_0_0/0.8)] sm:right-8 sm:w-1/5"
      />
    </div>
  );
}

export function RealTable() {
  const { table, locale } = useCopy();
  return (
    <Section id="table" title={table.title} intro={table.intro}>
      <TableShots />
      <div className="mt-16 grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Image
          src={`/shots/review-${locale}.webp`}
          alt={table.reviewAlt}
          width={1754}
          height={1406}
          sizes="(min-width: 1024px) 600px, 100vw"
          className="h-auto w-full rounded-panel shadow-panel"
        />
        <div className="flex flex-col gap-10">
          <Block title={table.reviewTitle}>{table.review}</Block>
          <Block title={table.dailyTitle}>{table.daily}</Block>
          <Block title={table.detailsTitle}>{table.details}</Block>
        </div>
      </div>
      <div className="mt-20">
        <div className="mb-8 max-w-2xl">
          <Block title={table.sorterTitle}>{table.sorterIntro}</Block>
        </div>
        <HandSorter />
      </div>
    </Section>
  );
}
