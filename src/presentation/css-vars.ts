import type { CSSProperties } from "react";

/** Typed helper for inline CSS custom properties, e.g. cssVars({ "--share": 0.4 }). */
export const cssVars = (vars: Record<`--${string}`, string | number>): CSSProperties => vars as CSSProperties;
