// The gutter ad cards for one region (lib/side-rails.ts): one static JSON per region and release, fetched by components/SideRails.tsx.
import { railsFor } from "@/lib/side-rails";
import { LIVE_REGIONS, isRegion } from "@/lib/regions";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return LIVE_REGIONS.map((region) => ({ region }));
}

export function GET(_req: Request, { params }: { params: { region: string } }) {
  if (!isRegion(params.region)) return new Response("Not found", { status: 404 });
  return new Response(JSON.stringify(railsFor(params.region)), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
