import { EN } from "./en";

export type Locale = "id" | "en";
export type Translate = (text: string, vars?: Record<string, string | number>) => string;

export const LOCALE_COOKIE = "aerun_lang";

/** Kunci terjemahan adalah teks Indonesianya; teks yang belum ada di kamus tampil apa adanya. */
export function translator(locale: Locale): Translate {
  return (text, vars = {}) =>
    ((locale === "en" && EN[text]) || text).replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match));
}
