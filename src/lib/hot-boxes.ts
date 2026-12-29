// The hottest boxes of a region, in one order for every place that shows them (the region home's list, the landing page, the ads):
// boxes and cases first in stock at a store, most clicked and most stocked first (lib/home-rank.ts). What is listed at all is lib/focus.ts.
import { marketProducts, type ProductCardData } from "./data";
import { rankCards } from "./home-demand";
import { isPreorderSet } from "./release";
import type { Market } from "./regions";

export async function hotBoxes(market: Market, take = 24): Promise<ProductCardData[]> {
  const all = (await marketProducts(market)).filter((p) => p.inStockStores > 0 && p.lowestPriceCents != null && !isPreorderSet(p.setCode));
  return rankCards(all.sort((a, b) => b.inStockStores - a.inStockStores)).slice(0, take);
}
