import type { ComponentPropsWithoutRef } from "react";

/** The green card-table felt with its woven texture, used wherever cards are laid out. */
export function FeltSurface({ className = "", children, ...rest }: ComponentPropsWithoutRef<"div">) {
  return (
    <div className={`felt relative overflow-hidden ${className}`} {...rest}>
      <div className="felt-weave pointer-events-none absolute inset-0" aria-hidden="true" />
      {children}
    </div>
  );
}
