import type { ComponentPropsWithoutRef } from "react";

/** The one selected look for every pick-one control: a raised chip with a hairline ring. */
export function toggleClasses(selected: boolean, className = "") {
  const state = selected ? "bg-surface-raised text-text shadow-ring" : "text-text-muted hover:bg-surface-raised hover:text-text";
  return `min-h-10 rounded-control px-4 text-small transition-[background-color,color,box-shadow] duration-150 ${state} ${className}`;
}

type ToggleButtonProps = ComponentPropsWithoutRef<"button"> & { selected: boolean };

/** A button in a group where one choice is on at a time. */
export function ToggleButton({ selected, className = "", type = "button", ...rest }: ToggleButtonProps) {
  return <button type={type} aria-pressed={selected} className={toggleClasses(selected, className)} {...rest} />;
}
