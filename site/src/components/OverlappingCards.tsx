import { Children, type ReactNode } from "react";

type OverlappingCardsProps = {
  children: ReactNode;
  /** A class setting --card-step: how much of each card shows when there is room to spare. */
  step: string;
  className?: string;
};

/** A row of cards that tucks them closer together as space runs out, so none are ever cut off. */
export function OverlappingCards({ children, step, className = "" }: OverlappingCardsProps) {
  return (
    <div className={`card-row ${step} ${className}`}>
      {Children.map(children, (card) => (
        <div>{card}</div>
      ))}
    </div>
  );
}
