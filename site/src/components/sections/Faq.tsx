"use client";

import { PlusIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useId, useState } from "react";
import { useCopy } from "@/i18n/LocaleProvider";
import { Section } from "../ui/Section";

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <li>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-16 w-full items-center justify-between gap-6 py-4 text-start font-display text-lead font-semibold text-text"
        >
          {question}
          <motion.span
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-text-muted"
          >
            <PlusIcon size={16} weight="bold" aria-hidden="true" />
          </motion.span>
        </button>
      </h3>
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <p className="prose-measure pb-6 text-body text-text-muted">{answer}</p>
        </div>
      </div>
    </li>
  );
}

export function Faq() {
  const { faq } = useCopy();
  return (
    <Section id="faq" title={faq.title}>
      <ul className="divide-y divide-line border-y border-line">
        {faq.items.map((item) => (
          <Question key={item.question} question={item.question} answer={item.answer} />
        ))}
      </ul>
    </Section>
  );
}
