import type { Locale } from "./i18n/locale-provider";

const tag = (locale: Locale) => (locale === "id" ? "id-ID" : "en-US");

export const pct = (value: number, locale: Locale, digits = 1) =>
  new Intl.NumberFormat(tag(locale), { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

export const num = (value: number, locale: Locale, digits = 0) =>
  new Intl.NumberFormat(tag(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

export const compact = (value: number, locale: Locale) =>
  new Intl.NumberFormat(tag(locale), { notation: "compact", maximumFractionDigits: 1 }).format(value);

/** mean ± std, both as percentages. */
export const pctPm = (mean: number, std: number, locale: Locale) => `${pct(mean, locale, 2)} ± ${num(std * 100, locale, 2)}`;

/** Fills {name} placeholders in a translated string. */
export const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ""));
