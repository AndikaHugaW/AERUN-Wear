import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, translator, type Locale } from ".";

export function getLocale(): Locale {
  return cookies().get(LOCALE_COOKIE)?.value === "en" ? "en" : "id";
}

/** Penerjemah untuk Server Component dan Server Action. Di Client Component pakai useT(). */
export const getT = () => translator(getLocale());

export const getDateFormatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(getLocale() === "en" ? "en-GB" : "id-ID", { ...options, timeZone: "Asia/Jakarta" });
