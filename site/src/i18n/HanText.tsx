"use client";

import { Fragment } from "react";
import { useCopy } from "./LocaleProvider";

const HAN_RUN = /([\u3400-\u9fff\uf900-\ufaff]+)/;

/** Marks Chinese characters inside English copy so screen readers and fonts treat them as Chinese. */
export function HanText({ text }: { text: string }) {
  const copy = useCopy();
  if (copy.locale !== "en") return text;
  return text.split(HAN_RUN).map((part, index) =>
    HAN_RUN.test(part) ? (
      <span key={index} lang="zh-Hans">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
