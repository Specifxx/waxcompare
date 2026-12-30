import { dailySeries, readPriceHistory } from "@/lib/price-history";
import { REGIONS, isRegion } from "@/lib/regions";

// GET /api/history/<region>/<slug>: a product's full daily price history in one region, asked for by a Premium member's browser when it
// opens 30D, 3M or All (components/HistoryRanges.tsx). The page and the quick view carry the last 7 days only. The shops' own prices,
// never eBay's or Amazon's. Kept by Vercel's CDN for a day, like /api/quick.
export const dynamic = "force-dynamic";

const CDN = "public, s-maxage=86400, stale-while-revalidate=86400";
const headers = { "Cache-Control": "public, max-age=3600", "CDN-Cache-Control": CDN, "Vercel-CDN-Cache-Control": CDN, "X-Robots-Tag": "noindex" };

export function GET(_req: Request, { params }: { params: { region: string; slug: string } }) {
  const h = isRegion(params.region) ? readPriceHistory() : null;
  const history = h && isRegion(params.region) ? dailySeries(h, REGIONS[params.region].market, params.slug, Infinity) : [];
  if (!history.length) return Response.json({ error: "not found" }, { status: 404, headers });
  return Response.json({ history }, { headers });
}
