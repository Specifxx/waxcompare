import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { FacetView } from "@/components/facets/FacetView";
import { taggedProducts } from "@/lib/facet-data";
import { emptyFacetTarget, facetMetadata, resolveFacet } from "@/lib/facet-meta";
import { filterTagged } from "@/lib/facets";
import { lastCheckedAt } from "@/lib/data";

// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR, like the type pages.
export const dynamic = "force-dynamic";

type Params = { region: string; sport: string };

export const generateMetadata = ({ params }: { params: Params }): Promise<Metadata> => facetMetadata(params);

export default async function SportPage({ params }: { params: Params }) {
  const { r, sport } = resolveFacet(params);
  const [tagged, checked] = await Promise.all([taggedProducts(r.market), lastCheckedAt(r.market)]);
  if (!filterTagged(tagged, { sport }).length) permanentRedirect(emptyFacetTarget(r, tagged, undefined));
  return <FacetView r={r} tagged={tagged} sport={sport} checked={checked} />;
}
