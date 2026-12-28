import { useId } from "react";

type SealProps = {
  characters?: string;
  size?: number;
  className?: string;
};

/** A cinnabar name seal with an uneven, stamped edge. Decorative; it carries no information by itself. */
export function Seal({ characters = "掼蛋", size = 96, className = "" }: SealProps) {
  const filterId = useId().replace(/:/g, "");
  const glyphs = [...characters];
  const vertical = glyphs.length === 2;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 text-accent ${className}`}
    >
      <defs>
        <filter id={`stamp-${filterId}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="7" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" result="warped" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="speckle" />
          <feColorMatrix in="speckle" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 3.9" result="holes" />
          <feComposite in="warped" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#stamp-${filterId})`}>
        <rect x="4" y="4" width="92" height="92" rx="7" fill="currentColor" />
        <rect x="11" y="11" width="78" height="78" rx="3" fill="none" stroke="var(--color-page)" strokeWidth="2.2" />
        {glyphs.map((glyph, index) => (
          <text
            key={`${glyph}-${index}`}
            x="50"
            y={vertical ? 45 + index * 34 : 68}
            textAnchor="middle"
            fontSize={vertical ? 34 : 56}
            fontWeight={900}
            fill="var(--color-page)"
            style={{ fontFamily: "var(--font-han)" }}
          >
            {glyph}
          </text>
        ))}
      </g>
    </svg>
  );
}
