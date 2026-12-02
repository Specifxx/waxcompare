// The best price of a price table, decided ONE way everywhere (the table's badge, the quick view's cheapest-price box, the
// best-price card and the phone buy bar): the cheapest row you can buy from, whichever kind of row it is — a store, TCGplayer,
// or the product's eBay listing. Pure, so the rule is tested without a browser.
//
// The two bugs this replaces (2026-12-02, Journey Together Booster Box: eBay $178.88 free shipping, Collector Store $179.99,
// $186.94 delivered — yet the header and the badge named the store):
//   • the table crowned eBay/TCGplayer only under "Price", never under "Price + shipping" (the default), on the grounds their
//     shipping was "not measured" — but eBay's shipping IS stated in its feed (free, or a stated postage), so its delivered
//     total is known; and
//   • the quick view's header and the best-price card's "Price + shipping" top never considered eBay at all.
//
// The comparison, by ranking ("Price" or "Price + shipping", lib/shipping-rank.ts):
//   • "Price": every candidate by its price.
//   • "Price + shipping": every candidate by its DELIVERED total where shipping is known — a store's cheapest measured
//     shipping, eBay's stated postage (free shipping is a known $0) — and by its price where shipping is unknown. TCGplayer's
//     shipping is calculated at checkout, so it is compared by its price: its delivered total can only be at least that, so a
//     TCGplayer price below the best delivered total wins, and one above it loses. A store without a measurement is likewise
//     compared by its price. Nothing is ever ranked as if unknown shipping were free.
// A tie stays with the store, then TCGplayer (the order the table already used: strictly cheaper wins).
//
// The safeguards are the caller's: eBay's candidate is passed only when the listing is bestable (lib/ebay-offer-row.ts
// useEbayPick: new, in the stores' currency, not under the 75%-of-median floor, correct pack count, above the 40% floor),
// TCGplayer's only when its row is open, priced (not a search) and comparable (in the region's currency), and the store's
// only when it is open. eBay and TCGplayer are never counted as stores ("Prices at N stores", the median, JSON-LD, meta,
// OG and the "from" prices stay the stores', as before).
import type { ShipMode } from "./shipping-rank";

/** Which kind of row holds the best price. */
export type BestTop = "store" | "tcg" | "ebay";

/** One candidate for the best price: its price, and its delivered total where shipping is known (null where unknown). */
export interface BestCandidate {
  /** The row's price, in cents. */
  cents: number;
  /** Price + shipping, in cents, where shipping is known; null when it is not (TCGplayer at checkout, a store without a measurement, an eBay listing that states no postage). */
  totalCents: number | null;
}

/** An eBay listing's postage in cents, in the listing's own currency: 0 when free, the stated postage when eBay states one in that currency, null when eBay states none (then its delivered total is unknown, never assumed free). */
export function ebayShipCents(ship: { free?: boolean; value?: string; currency?: string } | undefined | null, priceCurrency: string): number | null {
  if (!ship) return null;
  if (ship.free) return 0;
  if (ship.value && ship.currency === priceCurrency) {
    const n = Number(ship.value);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
  }
  return null;
}

/** An eBay listing's delivered total (price + known postage), or null when its postage is unknown. */
export function ebayDeliveredCents(cents: number, shipCents: number | null): number | null {
  return shipCents == null ? null : cents + shipCents;
}

/** The value a candidate is ranked on: its price under "Price", its delivered total under "Price + shipping" where that is known, else its price (shipping unknown is never treated as free). */
export function bestCompareValue(c: BestCandidate, mode: ShipMode): number {
  return mode === "total" ? (c.totalCents ?? c.cents) : c.cents;
}

/**
 * The best price of the whole table: the cheapest open store, unless TCGplayer or then the eBay listing is strictly cheaper
 * on the ranking's value (a tie stays with the store, then TCGplayer). Null when no candidate is open. Each candidate is
 * passed only when it is eligible (see the module comment): a null candidate is not in the running.
 */
export function pickBestPrice(args: { mode: ShipMode; store: BestCandidate | null; tcg: BestCandidate | null; ebay: BestCandidate | null }): BestTop | null {
  const { mode, store, tcg, ebay } = args;
  let top: BestTop | null = store ? "store" : null;
  let low = store ? bestCompareValue(store, mode) : Infinity;
  if (tcg && bestCompareValue(tcg, mode) < low) {
    top = "tcg";
    low = bestCompareValue(tcg, mode);
  }
  if (ebay && bestCompareValue(ebay, mode) < low) top = "ebay";
  return top;
}
