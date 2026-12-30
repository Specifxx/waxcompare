"use client";
// The price history under the 1D to All buttons (HistoryRanges.tsx): the page's chart, or the quick view's small one (`compact`). The page
// carries the last 7 days; a Premium member's browser reads /api/history for the rest. The shops' own prices only.
import type { DayValue, WeekOfHistory } from "@/lib/price-days";
import { HistoryRanges } from "./HistoryRanges";
import { PriceHistoryChart } from "./PriceHistoryChart";
import { QuickHistory } from "./QuickHistory";

export function PriceHistory({ history, slug, region, market, compact = false }: { history: WeekOfHistory; slug: string; region: string; market: string; compact?: boolean }) {
  return (
    <HistoryRanges<{ history: DayValue[] }> recorded={history.recorded} since={history.since} src={`/api/history/${region}/${slug}`}>
      {(days, full) => {
        const values = (full?.history ?? history.week).slice(days === Infinity ? 0 : -(days + 1));
        if (values.filter((v) => v.cents != null).length < 2) return <p className="py-4 text-sm text-muted">No shop had it in stock on two of these days.</p>;
        return compact ? <QuickHistory values={values} market={market} /> : <PriceHistoryChart values={values} market={market} min={2} />;
      }}
    </HistoryRanges>
  );
}
