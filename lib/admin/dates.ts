// Semua tanggal di panel admin memakai WIB (UTC+7, tanpa daylight saving).

export const DAY_MS = 24 * 60 * 60 * 1000;

const ymdFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const dateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

/** YYYY-MM-DD menurut WIB, cocok untuk <input type="date">. */
export const toWibDate = (date: Date): string => ymdFormatter.format(date);

/** Awal hari WIB dari YYYY-MM-DD. */
export const wibDayStart = (ymd: string): Date => new Date(`${ymd}T00:00:00+07:00`);

/** Akhir hari WIB dari YYYY-MM-DD. */
export const wibDayEnd = (ymd: string): Date => new Date(wibDayStart(ymd).getTime() + DAY_MS - 1);

export const formatDate = (date: Date): string => dateFormatter.format(date);
export const formatDateTime = (date: Date): string => `${dateTimeFormatter.format(date)} WIB`;
