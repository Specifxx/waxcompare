import type { Metadata } from "next";
import CompareSportsLanding from "@/components/CompareSportsLanding";
import { cardOpen } from "@/lib/compact";
import { compareSportSlug } from "@/lib/compare-pages";
import { regionOverview } from "@/lib/data";
import { taggedProducts } from "@/lib/facet-data";
import { facetIndexable } from "@/lib/facet-rules";
import { filterTagged } from "@/lib/facets";
import { SPORT_BY_KEY, type Sport } from "@/lib/lines";
import { REGION_LIST, regionOrNotFound, type RegionInfo } from "@/lib/regions";
import { pageMeta, regionAlternates } from "@/lib/seo";
import { seoCopy, seoTitleText } from "@/lib/seo-titles";
import { storesInMarket } from "@/lib/stores";

// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR, like the sport pages.
export const dynamic = "force-dynamic";

const SPORT: Sport = "basketball";

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const [overview, tagged] = await Promise.all([regionOverview(r.market), taggedProducts(r.market)]);
  void overview;
  const mine = filterTagged(tagged, { sport: SPORT });
  const label = SPORT_BY_KEY.get(SPORT)!.label;
  const title = seoCopy.compareSportTitle(r, label);
  // hreflang only to the regions that carry this sport; noindex when the market has too few comparable products.
  const has = await Promise.all(REGION_LIST.map(async (x) => (filterTagged(await taggedProducts(x.market), { sport: SPORT }).length > 0 ? x : null)));
  const indexable = facetIndexable(mine);
  const inStock = mine.filter((t) => cardOpen(t.card)).length;
  const meta = pageMeta({
    title: seoTitleText(title),
    description: seoCopy.compareSportDescription(r, label, storesInMarket(r.market).length, inStock),
    path: `/${r.region}/${compareSportSlug(SPORT)}`,
    alternates: indexable ? regionAlternates(r.region, `/${compareSportSlug(SPORT)}`, has.filter((x): x is RegionInfo => !!x)) : undefined,
    noindex: !indexable,
  });
  return { ...meta, title };
}

export default function CompareBasketballPage({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  return <CompareSportsLanding r={r} kind="sport" sport={SPORT} />;
}
