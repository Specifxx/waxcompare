/**
 * What SportsCardCompare lists: the HOTTEST boxes of the current releases (owner, 2026-12-29: "SportsCard first", "I rebuild it around
 * the hottest US boxes and relaunch in January"). DECISIONS.md, 2026-12-29. It replaces the wider popularity cull of 2026-11-08, which
 * kept anything two stores had in stock (1,395 products, most of them old or carried by a couple of shops).
 *
 * PURE, so the exporter (scripts/export-public-data.ts), which decides what reaches data/public/, and tests/focus.test.ts read the
 * same rule. Price history keeps every series, and the next import reads every store again, so a product that turns hot again
 * comes back by itself at the same URL, with its chart.
 *
 * Shops stock what sells, so "hot" is how many shops have it in stock today. A product is listed when either holds:
 *   - Search Console shows people finding its page (a click, or DEMAND_MIN_IMPRESSIONS in 56 days, any region);
 *   - it is a box, tin or case (never loose packs or albums) of a CURRENT release and HOT_MIN stores have it in stock: five in the US,
 *     or four in Canada, where half the first launch's buyers were and hockey sells. One already listed stays until it is a store
 *     short of that, so a page does not come and go with one shop's stock.
 * Everything else is culled. Its URL 301s to its release's page in a region where the release still has a listed product, else to its
 * type page (culled.json).
 */
import { SET_BY_CODE } from "./sets";
import { TYPE_BY_LABEL } from "./sealed-title";

export const DEMAND_MIN_IMPRESSIONS = 10;
/** Stores with it in stock that make a product hot, by market. Any other market lists what these two make hot. */
export const HOT_MIN: Readonly<Record<string, number>> = { US: 5, CA: 4 };
/** Never listed for being widely stocked: not a box. */
export const NOT_BOXES: ReadonlySet<string> = new Set(["Pack", "Hobby Pack", "Value Pack", "Album"]);
/** A release is current when its (last) year is no older than the year this many days ago. */
export const CURRENT_DAYS = 300;

export interface FocusProduct {
  id: string;
  slug: string;
  productType: string;
  setCode: string | null;
}
export interface FocusOffer {
  productId: string;
  store: string;
  market: string;
  inStock: boolean;
}
/** Where a culled product's URL goes: its release's slug and the markets where that release still lists something, and its type's slug. */
export interface CulledTarget {
  s: string;
  m: string[];
  t: string;
}

/** Product slugs with real search demand, from the `demand` branch's gsc-pages.json (paths like /au/p/<slug>). */
export function demandSlugs(pages: Record<string, number[]>): Set<string> {
  const out = new Set<string>();
  for (const [path, [clicks = 0, impressions = 0]] of Object.entries(pages)) {
    const m = /^\/[a-z]{2}\/p\/([^/]+)$/.exec(path);
    if (m && (clicks > 0 || impressions >= DEMAND_MIN_IMPRESSIONS)) out.add(decodeURIComponent(m[1]));
  }
  return out;
}

/** Is a release code ("2025|chrome|baseball", "2025-26|prizm|basketball") a current release? */
export function currentRelease(code: string | null, now = new Date()): boolean {
  const m = code ? /^(20\d\d)(?:-(\d\d))?\|/.exec(code) : null;
  if (!m) return false;
  const last = m[2] ? Number(m[1]) + 1 : Number(m[1]); // a season "2025-26" runs into 2026
  const cutoff = new Date(now.getTime() - CURRENT_DAYS * 86_400_000).getUTCFullYear();
  return last >= cutoff;
}

/**
 * The ids of the products to list, and every culled product's slug → where its URL goes. `listed`: the slugs the last export listed,
 * which stay with one store fewer.
 */
export function focusCatalog(products: readonly FocusProduct[], offers: readonly FocusOffer[], demand: ReadonlySet<string>, now = new Date(), listed: ReadonlySet<string> = new Set()) {
  const inStock = new Map<string, Map<string, Set<string>>>();
  for (const o of offers) {
    if (!o.inStock) continue;
    let m = inStock.get(o.productId);
    if (!m) inStock.set(o.productId, (m = new Map()));
    let s = m.get(o.market);
    if (!s) m.set(o.market, (s = new Set()));
    s.add(o.store);
  }
  const keep = new Set<string>();
  for (const p of products) {
    const by = inStock.get(p.id);
    const slack = listed.has(p.slug) ? 1 : 0;
    const hot = Object.entries(HOT_MIN).some(([market, min]) => (by?.get(market)?.size ?? 0) >= min - slack);
    const ok = demand.has(p.slug) || (hot && !NOT_BOXES.has(p.productType) && currentRelease(p.setCode, now));
    if (ok) keep.add(p.id);
  }
  // The markets where each release still lists a product (any offer of a kept product), for the culled pages' redirects.
  const kept = new Map(products.filter((p) => keep.has(p.id)).map((p) => [p.id, p.setCode]));
  const releaseMarkets = new Map<string, Set<string>>();
  for (const o of offers) {
    const code = kept.get(o.productId);
    if (!code) continue;
    let s = releaseMarkets.get(code);
    if (!s) releaseMarkets.set(code, (s = new Set()));
    s.add(o.market);
  }
  const culled: Record<string, CulledTarget> = {};
  for (const p of products) {
    if (keep.has(p.id)) continue;
    const release = p.setCode ? SET_BY_CODE.get(p.setCode) : undefined;
    culled[p.slug] = {
      s: release?.slug ?? "",
      m: release && p.setCode ? [...(releaseMarkets.get(p.setCode) ?? [])].sort() : [],
      t: TYPE_BY_LABEL.get(p.productType)?.slug ?? "",
    };
  }
  return { keep, culled };
}

/**
 * The culled file with the last one's entries carried over: a product no store lists any more has no row to cull, and its old URL must
 * still redirect (URL freeze). `gone`: products the last export listed that no store lists now. A product listed again leaves the file.
 */
export function carryCulled(last: Readonly<Record<string, CulledTarget>>, now: Readonly<Record<string, CulledTarget>>, gone: readonly FocusProduct[], listed: ReadonlySet<string>): Record<string, CulledTarget> {
  const marketsOf = new Map(Object.values(now).map((c) => [c.s, c.m]));
  const out: Record<string, CulledTarget> = { ...now };
  const add = (slug: string, s: string, t: string) => {
    if (!out[slug] && !listed.has(slug)) out[slug] = { s, m: (s && marketsOf.get(s)) || [], t };
  };
  for (const p of gone) add(p.slug, (p.setCode && SET_BY_CODE.get(p.setCode)?.slug) || "", TYPE_BY_LABEL.get(p.productType)?.slug ?? "");
  for (const [slug, c] of Object.entries(last)) add(slug, c.s, c.t);
  return out;
}
