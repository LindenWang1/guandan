import type { ComponentPropsWithoutRef } from "react";

export const TEXT_LINK_CLASSES =
  "rounded-control py-0.5 text-small text-text underline decoration-line underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-text";

/** An inline link in running copy: underlined, with the underline brightening on hover. */
export function TextLink({ className = "", ...rest }: ComponentPropsWithoutRef<"a">) {
  return <a className={`${TEXT_LINK_CLASSES} ${className}`} {...rest} />;
}
