"use client";

import { PrinterIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { type Locale, useCopy } from "@/i18n/LocaleProvider";
import { hand } from "@/lib/cards";
import { BOMB_SIZES, SHAPES } from "@/lib/shapes";
import { PlayingCard } from "../PlayingCard";
import { SiteLink } from "../SiteLink";
import { SiteShell } from "../SiteShell";
import { Button, buttonClasses } from "../ui/Button";
import { PageHeading } from "../ui/PageHeading";
import { TEXT_LINK_CLASSES } from "../ui/TextLink";

const LEVEL = 2;
const PARTNER_FINISHES = [3, 2, 1] as const;

function Chapter({ id, title, intro, children }: { id: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-line pt-8">
      <h2 id={id} className="scroll-mt-24 text-heading font-semibold">
        {title}
      </h2>
      {intro && <p className="prose-measure mt-3 text-body text-text-muted">{intro}</p>}
      {children && <div className="mt-6">{children}</div>}
    </section>
  );
}

function RuleList({ rules }: { rules: { title: string; body: string }[] }) {
  return (
    <ol className="flex flex-col gap-6">
      {rules.map((rule) => (
        <li key={rule.title} className="break-inside-avoid">
          <h3 className="text-lead font-semibold">{rule.title}</h3>
          <p className="prose-measure mt-1 text-body text-text-muted">{rule.body}</p>
        </li>
      ))}
    </ol>
  );
}

function Shapes() {
  const { shapes, cards: names } = useCopy();
  return (
    <ul className="divide-y divide-line">
      {SHAPES.map(({ id, cards }) => {
        const example = hand(cards, `rules-${id}`);
        return (
          <li key={id} className="grid break-inside-avoid items-center gap-x-8 gap-y-3 py-4 first:pt-0 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h3 className="text-lead font-semibold">{shapes.items[id].name}</h3>
              <p className="prose-measure mt-1 text-body text-text-muted">{shapes.items[id].description}</p>
            </div>
            <div role="img" aria-label={example.map((card) => names.name(card, LEVEL)).join(", ")} className="flex gap-1">
              {example.map((card) => (
                <PlayingCard key={card.id} card={card} level={LEVEL} size="sm" />
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Bombs() {
  const { shapes } = useCopy();
  return (
    <ol className="grid list-inside list-decimal gap-x-8 gap-y-2 text-body marker:text-text-faint sm:grid-cols-2">
      {shapes.ladder.map((label, index) => (
        <li key={label}>
          <span className="font-medium">{label}</span> <span className="text-text-muted">({shapes.cardCount(BOMB_SIZES[index])})</span>
        </li>
      ))}
    </ol>
  );
}

function Scoring() {
  const { climb, rulesPage } = useCopy();
  return (
    <table className="w-full max-w-xl text-start text-body">
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className="py-3 pe-6 text-start font-semibold">
            {rulesPage.scoringColumns.result}
          </th>
          <th scope="col" className="py-3 text-end font-semibold">
            {rulesPage.scoringColumns.levels}
          </th>
        </tr>
      </thead>
      <tbody>
        {PARTNER_FINISHES.map((levels) => (
          <tr key={levels} className="border-b border-line">
            <td className="py-3 pe-6 text-text-muted">{climb.guide[levels]}</td>
            <td className="py-3 text-end tabular-nums">+{levels}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Rules() {
  const { rules, rulesPage: text, endgames, header } = useCopy();
  const chapters = [
    { id: "basics", title: text.basics, body: <RuleList rules={rules.items} /> },
    { id: "ranks", title: text.ranks, intro: text.ranksBody(String(LEVEL)) },
    { id: "shapes", title: text.shapes, intro: text.shapesIntro, body: <Shapes /> },
    { id: "bombs", title: text.bombs, intro: text.bombsIntro, body: <Bombs /> },
    { id: "scoring", title: text.scoring, body: <Scoring /> },
    { id: "details", title: text.details, body: <RuleList rules={text.detailItems} /> },
  ];
  return (
    <div className="theme-paper px-5 pt-32 pb-24 sm:px-8 md:pt-40 print:p-0">
      <div className="mx-auto max-w-6xl">
        <PageHeading title={text.title} intro={text.intro} />
        <Button variant="primary" size="lg" className="mt-8 print:hidden" onClick={() => window.print()}>
          <PrinterIcon size={18} aria-hidden="true" />
          {text.print}
        </Button>
        <div className="mt-14 grid gap-x-14 gap-y-10 lg:grid-cols-[14rem_minmax(0,1fr)] print:block">
          <nav aria-labelledby="contents-heading" className="lg:sticky lg:top-24 lg:self-start print:hidden">
            <h2 id="contents-heading" className="text-small font-semibold">
              {text.contents}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {chapters.map((chapter) => (
                <li key={chapter.id}>
                  <a href={`#${chapter.id}`} className={TEXT_LINK_CLASSES}>
                    {chapter.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex min-w-0 flex-col gap-12">
            {chapters.map((chapter) => (
              <Chapter key={chapter.id} id={chapter.id} title={chapter.title} intro={chapter.intro}>
                {chapter.body}
              </Chapter>
            ))}
            <div className="border-t border-line pt-8 print:hidden">
              <h2 className="text-heading font-semibold">{text.practice}</h2>
              <div className="mt-5 flex flex-wrap gap-3">
                <SiteLink to="#hand" className={buttonClasses({ variant: "primary", size: "lg" })}>
                  {header.playHand}
                </SiteLink>
                <SiteLink to="/endgames" className={buttonClasses({ variant: "secondary", size: "lg" })}>
                  {endgames.title}
                </SiteLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RulesPage({ locale }: { locale: Locale }) {
  return (
    <SiteShell locale={locale}>
      <Rules />
    </SiteShell>
  );
}
