// The gutter ad cards for one region (owner, 2026-12-06: eBay ad listings on the left and right, blended into the background).
// Wax has no Amazon API data, so both sides are eBay: the daily import's listings (data/public/ebay-listings.json, one search
// feed per eBay site), NEW listings only, priced in the region's own currency, with the photo. Four tiles, two a side. One static
// JSON per region (/api/rails/ebay/<region>, force-static): no page carries it and a visit never runs a function. Server-only.
import fs from "node:fs";
import path from "node:path";
import { affiliateSubId, epnTagUrl } from "./affiliate";
import { money } from "./format";
import { REGIONS, type Region } from "./regions";

export const RAIL_TILES = 4;

/** The eBay search feed each region's listings come from (scripts/ebay-import.ts). NZ and SG have none. */
const FEED: Partial<Record<Region, string>> = { us: "EBAY_US", ca: "EBAY_CA", eu: "EBAY_DE", au: "EBAY_AU", uk: "EBAY_GB" };

export interface RailTile {
  id: string;
  name: string;
  img: string;
  price: string;
  href: string;
}

export interface Rails {
  region: Region;
  tiles: RailTile[];
}

interface Listing {
  feed: string;
  rank: number;
  itemId: string;
  title: string;
  imageUrl: string | null;
  priceValue: string;
  currency: string;
  condition: string | null;
  url: string;
}

let listings: Listing[] | null = null;
function allListings(): Listing[] {
  if (!listings) {
    try {
      listings = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "public", "ebay-listings.json"), "utf8")) as Listing[];
    } catch {
      listings = [];
    }
  }
  return listings;
}

export function railsFor(region: Region): Rails {
  const feed = FEED[region];
  const currency = REGIONS[region]?.currency;
  const tiles: RailTile[] = [];
  if (!feed || !currency) return { region, tiles };
  const seen = new Set<string>();
  const rows = allListings()
    .filter((l) => l.feed.split("|")[0] === feed && l.currency === currency && l.imageUrl && /^new\b/i.test(l.condition ?? "") && Number(l.priceValue) > 0)
    .sort((a, b) => a.rank - b.rank);
  for (const l of rows) {
    if (seen.has(l.itemId)) continue;
    const href = epnTagUrl(l.url, region, affiliateSubId(region, "side-ebay"));
    if (!href) continue;
    seen.add(l.itemId);
    tiles.push({
      id: l.itemId,
      name: l.title.replace(/\s+/g, " ").trim().slice(0, 90),
      img: l.imageUrl as string,
      price: money(Math.round(Number(l.priceValue) * 100), region.toUpperCase()),
      href,
    });
    if (tiles.length === RAIL_TILES) break;
  }
  return { region, tiles };
}
