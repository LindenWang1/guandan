import { PhraseText } from "../PhraseText";

/** The title and opening line of a page other than the home page. */
export function PageHeading({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="max-w-4xl">
      <h1 className="text-title font-semibold text-text">
        <PhraseText text={title} />
      </h1>
      <p className="prose-measure mt-5 text-lead text-text-muted">{intro}</p>
    </header>
  );
}
