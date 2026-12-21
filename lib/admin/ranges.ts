import { DAY_MS, toWibDate } from "./dates";

// Rentang waktu dashboard & analytics. Murni (tanpa database).

export const RANGES = {
  "7d": { days: 7, bucketDays: 1, label: "Last 7 Days" },
  "30d": { days: 30, bucketDays: 1, label: "Last 30 Days" },
  "90d": { days: 90, bucketDays: 7, label: "Last 90 Days" },
  "1y": { days: 365, bucketDays: 30, label: "Last Year" },
} as const;

export type RangeKey = keyof typeof RANGES;

export const parseRange = (value: unknown): RangeKey =>
  typeof value === "string" && Object.hasOwn(RANGES, value) ? (value as RangeKey) : "7d";

/** Perubahan dalam persen, atau null jika periode sebelumnya kosong. */
export const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;

const labelFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

export interface SeriesPoint {
  date: string;
  value: number;
}

/** Menjumlahkan nilai harian per kelompok hari, termasuk hari tanpa data. */
export function bucketize(rows: { day: string; value: number }[], start: Date, range: RangeKey): SeriesPoint[] {
  const { days, bucketDays } = RANGES[range];
  const byDay = new Map(rows.map((r) => [r.day, Number(r.value)]));
  const points: SeriesPoint[] = [];
  for (let offset = 0; offset < days; offset++) {
    const date = new Date(start.getTime() + offset * DAY_MS);
    if (offset % bucketDays === 0) points.push({ date: labelFormatter.format(date), value: 0 });
    points[points.length - 1].value += byDay.get(toWibDate(date)) ?? 0;
  }
  return points;
}
