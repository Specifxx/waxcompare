import type { Metadata } from "next";
import CompareSportsLanding from "@/components/CompareSportsLanding";
import { COMPARE_HOBBY_SLUG } from "@/lib/compare-pages";
import { regionOverview } from "@/lib/data";
import { regionOrNotFound } from "@/lib/regions";
import { pageMeta, regionAlternates } from "@/lib/seo";
import { seoCopy, seoTitleText } from "@/lib/seo-titles";
import { storesInMarket } from "@/lib/stores";

// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR, like the region home.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const overview = await regionOverview(r.market);
  const title = seoCopy.compareHobbyTitle(r);
  const meta = pageMeta({
    title: seoTitleText(title),
    description: seoCopy.compareHobbyDescription(r, storesInMarket(r.market).length, overview.inStock),
    path: `/${r.region}/${COMPARE_HOBBY_SLUG}`,
    alternates: regionAlternates(r.region, `/${COMPARE_HOBBY_SLUG}`),
  });
  return { ...meta, title };
}

export default function CompareHobbyBoxPage({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  return <CompareSportsLanding r={r} kind="hobby" />;
}
