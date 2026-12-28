import { phraseUnits } from "@/lib/phrases";

/** Text that wraps only between phrases, so Chinese never splits a word across lines. */
export function PhraseText({ text, byWord = false }: { text: string; byWord?: boolean }) {
  return phraseUnits(text, { byWord }).map((unit, index) =>
    /^\s+$/.test(unit) ? (
      unit
    ) : (
      <span key={index} className="inline-block whitespace-nowrap">
        {unit}
      </span>
    ),
  );
}
