// The region home's one list of products (the 2026-12-29 rebuild; owner, 28 Dec: one "See what's moving before you buy" section, not
// the same boxes in several rows; 29 Dec: "I want people to know we are a price comparison website not a store"). So it is drawn as a
// comparison, not a shop shelf: each box with its cheapest price, the usual (median) store price and how many stores have it. Tabs are
// plain radio inputs: no script, and every board is in the server HTML. A board with fewer than MIN_ROWS rows is not shown.
import Link from "@/components/Link";
import type { ProductCardData } from "@/lib/data";
import { money } from "@/lib/format";
import { thumb } from "@/lib/images";
import type { RegionInfo } from "@/lib/regions";

export const MIN_ROWS = 3;

export interface Board {
  key: string;
  label: string;
  items: ProductCardData[];
  href: string;
  all: string;
}

/** "18% under" when the cheapest in-stock store is at least 3% under the median one. */
export function underMedian(p: Pick<ProductCardData, "lowestPriceCents" | "medianOpenCents">): number | null {
  if (!p.lowestPriceCents || !p.medianOpenCents || p.medianOpenCents <= p.lowestPriceCents) return null;
  const pct = Math.round((1 - p.lowestPriceCents / p.medianOpenCents) * 100);
  return pct >= 3 ? pct : null;
}

const COLS = "grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[1.5rem_3.5rem_minmax(0,1fr)_7rem_7rem_8rem] sm:gap-x-4";

export function HomeBoards({ boards: given, r }: { boards: Board[]; r: RegionInfo }) {
  const boards = given.filter((b) => b.items.length >= MIN_ROWS);
  if (!boards.length) return null;
  return (
    <section className="hb mt-10" aria-labelledby="moving-h" data-home-boards="">
      <h2 id="moving-h" className="page-h2">
        See what&rsquo;s moving before you buy
      </h2>
      <p className="mt-1 text-sm text-muted">
        The cheapest price today beside what {r.adjective} card shops usually ask, in {r.currency}.
      </p>
      {boards.map((b, i) => (
        <input key={b.key} type="radio" name="hb" id={`hb-${b.key}`} defaultChecked={i === 0} className="hb-in sr-only" />
      ))}
      <div className="hb-tabs scroller mt-4 gap-2">
        {boards.map((b) => (
          <label key={b.key} htmlFor={`hb-${b.key}`} className="chip min-h-11 shrink-0 cursor-pointer font-semibold">
            {b.label}
          </label>
        ))}
      </div>
      {boards.map((b) => (
        <div key={b.key} className="hb-board card mt-3 overflow-hidden">
          <div className={`${COLS} hidden border-b border-line bg-raised px-5 py-2.5 text-xs font-semibold text-muted sm:grid`} aria-hidden="true">
            <span />
            <span />
            <span>Box</span>
            <span className="text-right">Cheapest</span>
            <span className="text-right">Usual price</span>
            <span className="text-right">In stock at</span>
          </div>
          <ol className="divide-y divide-line">
            {b.items.map((p, n) => {
              const under = underMedian(p);
              const img = thumb(p.imageUrl, 120);
              return (
                <li key={p.slug}>
                  <Link href={`/${r.region}/p/${p.slug}`} prefetch={false} className={`${COLS} min-h-[4.75rem] px-4 py-2.5 transition-colors hover:bg-raised sm:px-5`}>
                    <span className="tabular hidden text-sm text-muted sm:block">{n + 1}</span>
                    <span className="plate flex h-14 w-14 items-center justify-center overflow-hidden">
                      {img && <img src={img} alt={p.name} width={56} height={56} loading="lazy" decoding="async" className="h-full w-full object-contain p-1" />}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-semibold leading-5 sm:text-base">{p.name}</span>
                      <span className="block text-xs text-muted sm:hidden">
                        {p.inStockStores} {p.inStockStores === 1 ? "store" : "stores"}
                        {under != null && p.medianOpenCents && <> · usually {money(p.medianOpenCents, r.market)}</>}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="tabular block font-display text-xl font-bold leading-6">{p.lowestPriceCents ? money(p.lowestPriceCents, r.market) : "–"}</span>
                      {under != null && <span className="block text-xs font-semibold text-open">{under}% under</span>}
                    </span>
                    <span className="tabular hidden text-right text-sm text-muted sm:block">{p.medianOpenCents ? money(p.medianOpenCents, r.market) : "–"}</span>
                    <span className="tabular hidden text-right text-sm sm:block">
                      {p.inStockStores} {p.inStockStores === 1 ? "store" : "stores"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link href={b.href} prefetch={false} className="flex min-h-12 items-center justify-center border-t border-line text-sm font-semibold hover:bg-raised">
            {b.all}
          </Link>
        </div>
      ))}
    </section>
  );
}
