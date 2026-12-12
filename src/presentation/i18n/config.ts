import { en, type Dictionary } from "./dictionaries/en";
import { id } from "./dictionaries/id";

/** Server-safe i18n helpers (no "use client"), shared by layout and provider. */
export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "locale";

const DICTIONARIES: Record<Locale, Dictionary> = { en, id };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
