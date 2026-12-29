import { ebaySearchUrl } from "@/lib/affiliate";
import { hotBoxes } from "@/lib/hot-boxes";
import { thumb } from "@/lib/images";
import { REGIONS, isRegion } from "@/lib/regions";

// GET /api/takeover/<region>: the products of the top shelf and the "Suggested for you" panel (components/MoreAds.tsx, owner 2026-12-28):
// the region's hottest boxes with a photo, each a tagged eBay Buy It Now search for that box. No price: this site has no eBay prices of
// its own. eBay only, never Amazon in a pop-up. The same answer for everyone, kept by Vercel's CDN; /api/ is disallowed in robots.txt.
export const dynamic = "force-dynamic";

const CDN = "public, s-maxage=21600, stale-while-revalidate=86400";
const headers = { "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=3600", "CDN-Cache-Control": CDN, "Vercel-CDN-Cache-Control": CDN };

export async function GET(_req: Request, { params }: { params: { region: string } }) {
  if (!isRegion(params.region)) return Response.json({ error: "unknown region" }, { status: 404, headers });
  const region = params.region;
  const tiles = (await hotBoxes(REGIONS[region].market, 60))
    .filter((p) => p.imageUrl)
    .slice(0, 24)
    .map((p) => ({ key: p.slug, href: ebaySearchUrl(p.name, region, "takeover"), image: thumb(p.imageUrl, 200)!, name: p.name }));
  return Response.json({ tiles }, { headers });
}
