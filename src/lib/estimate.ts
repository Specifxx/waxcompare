// The estimate on the eBay row (owner, 2026-12-05: "for ALL estimated eBay prices (when there is no eBay price) make it just a little
// less than the current lowest price"; BrickCompare's rule, here since the 2026-12-29 rebuild). This site has no eBay calls of its own,
// so with no listing the row shows OUR number: 2.5% under the cheapest in-stock store in this region, rounded down to the cent. No store
// in stock: no estimate. It is always labelled "Estimate" and is never the best price, a sort, a deal, an alert, the feed or JSON-LD.
// NEVER on the Amazon row: the Associates Program Policies allow only Amazon's own API prices there.
export const BELOW_LOWEST = 0.975;

export interface Estimate {
  cents: number;
  /** how many in-stock store prices there are */
  n: number;
}

export function estimateBelowLowest(rows: readonly { cents: number; open: boolean }[]): Estimate | null {
  const live = rows.filter((r) => r.open && r.cents > 0).map((r) => r.cents);
  if (!live.length) return null;
  const lowest = Math.min(...live);
  const cents = Math.min(lowest - 1, Math.floor(lowest * BELOW_LOWEST));
  return cents > 0 ? { cents, n: live.length } : null;
}

export function estimateTitle(e: Estimate): string {
  return `Our estimate: 2.5% under the lowest of ${e.n} in-stock store price${e.n === 1 ? "" : "s"} today. Not eBay's price; check it on eBay before you buy.`;
}
