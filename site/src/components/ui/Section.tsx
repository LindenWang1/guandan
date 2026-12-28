import type { ReactNode } from "react";
import { PhraseText } from "../PhraseText";
import { Reveal } from "../Reveal";

type SectionProps = {
  id: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Section({ id, title, intro, children, className = "" }: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className={`relative px-5 py-20 sm:px-8 md:-scroll-mt-10 md:py-28 ${className}`}>
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 max-w-4xl md:mb-14">
          <h2 id={headingId} className="text-title font-semibold text-text">
            {typeof title === "string" ? <PhraseText text={title} /> : title}
          </h2>
          {intro && (
            <Reveal delay={0.25} soft>
              <p className="prose-measure mt-5 text-lead text-text-muted">{intro}</p>
            </Reveal>
          )}
        </header>
        <Reveal delay={0.1}>{children}</Reveal>
      </div>
    </section>
  );
}
