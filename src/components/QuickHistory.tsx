// The quick view's short price history (owner, 2026-12-28: the price history sits above the price rows): the product page's own daily
// series (lib/price-history.ts), drawn for the range pressed (PriceHistory.tsx). A gap in the line is a day with nothing in stock.
import { money } from "@/lib/format";
import { changeText } from "./HistoryRanges";

export interface QuickDay {
  day: number;
  cents: number | null;
}

const W = 400;
const H = 64;

export function QuickHistory({ values, market }: { values: QuickDay[]; market: string }) {
  const priced = values.flatMap((v) => (v.cents == null ? [] : [v.cents]));
  if (priced.length < 2) return null;
  const lo = Math.min(...priced);
  const hi = Math.max(...priced);
  const first = values[0].day;
  const span = Math.max(1, values[values.length - 1].day - first);
  const x = (d: number) => ((d - first) / span) * W;
  const y = (c: number) => 4 + (1 - (c - lo) / Math.max(1, hi - lo)) * (H - 8);
  let d = "";
  let open = false;
  values.forEach((v, i) => {
    if (v.cents == null) {
      open = false;
      return;
    }
    d += `${open ? "L" : "M"}${x(v.day).toFixed(1)} ${y(v.cents).toFixed(1)} L${x(values[i + 1]?.day ?? v.day).toFixed(1)} ${y(v.cents).toFixed(1)} `;
    open = true;
  });
  return (
    <figure className="rounded-xl border border-line px-4 py-3" data-quick-history="">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted">
        <span className="text-sm font-semibold text-ink">Price history</span>
        <span className="tabular">
          {changeText(priced[0], priced[priced.length - 1], span)} · Low {money(lo, market)} · High {money(hi, market)}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-14 w-full" role="img" aria-label={`Cheapest in-stock price each day: from ${money(lo, market)} to ${money(hi, market)}`} preserveAspectRatio="none">
        <path d={d} fill="none" className="stroke-brand" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </figure>
  );
}
