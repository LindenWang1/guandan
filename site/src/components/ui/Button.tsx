import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap rounded-control border border-transparent select-none " +
  "transition-[background-color,color,box-shadow,scale] duration-150 ease-out enabled:active:scale-[0.96] [&:is(a)]:active:scale-[0.96] " +
  "disabled:cursor-not-allowed disabled:opacity-45 [-webkit-tap-highlight-color:transparent]";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-surface-raised text-text shadow-ring hover:bg-surface-hover",
  ghost: "text-text-muted hover:text-text hover:bg-surface-raised",
};

const SIZES: Record<Size, string> = {
  md: "min-h-10 px-4 text-small",
  lg: "min-h-12 px-6 text-body",
  icon: "size-10 shrink-0",
};

type StyleProps = { variant?: Variant; size?: Size; className?: string };

export function buttonClasses({ variant = "secondary", size = "md", className = "" }: StyleProps) {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

type ButtonProps = StyleProps & ComponentPropsWithRef<"button"> & { children: ReactNode };

export function Button({ variant, size, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...rest} />;
}

type LinkButtonProps = StyleProps & ComponentPropsWithoutRef<"a"> & { children: ReactNode };

export function LinkButton({ variant, size, className, ...rest }: LinkButtonProps) {
  return <a className={buttonClasses({ variant, size, className })} {...rest} />;
}
