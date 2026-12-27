"use client";

import { useCopy } from "@/i18n/LocaleProvider";
import { MODEL_REPO_URL } from "@/lib/ladder";
import { NetworkStudy } from "../network/NetworkStudy";
import { Section } from "../ui/Section";
import { TextLink } from "../ui/TextLink";

export function NeuralNet() {
  const { neural } = useCopy();
  return (
    <Section id="neural" title={neural.title} intro={neural.intro}>
      <NetworkStudy />
      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8">
          {neural.facts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse justify-end gap-1">
              <dt className="text-small text-text-muted">{fact.label}</dt>
              <dd className="font-display text-heading font-semibold tabular-nums text-text">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="text-heading font-semibold">{neural.trainingTitle}</h3>
          <p className="mt-3 text-body text-text-muted">{neural.body}</p>
          <h3 className="mt-8 text-heading font-semibold">{neural.successorTitle}</h3>
          <p className="mt-3 text-body text-text-muted">{neural.successor}</p>
          <TextLink href={MODEL_REPO_URL} className="mt-6 inline-block py-1">
            {neural.link}
          </TextLink>
        </div>
      </div>
    </Section>
  );
}
