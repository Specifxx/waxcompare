// The parts of the daily price history (lib/price-history.ts) a browser may import: no file access here.
/** A chart (and any statement from the history) needs this many days of snapshots for the product. */
export const MIN_DAYS = 7;

export const isoOfDay = (day: number): string => new Date(day * 86_400_000).toISOString().slice(0, 10);

/** One day of a series: the value that held on `day`. */
export interface DayValue {
  day: number;
  cents: number | null;
  stores: number;
}

/** The last 7 days of a series, how many days the record holds and its first day. */
export interface WeekOfHistory {
  week: DayValue[];
  recorded: number;
  since: string;
}
