"use client";
// The two loud ads of this site (owner, 2026-12-28: "For our non-TCG websites ... go much, much harder on all of the ads"): the top shelf
// under the header and the "Suggested for you" panel. The rules are lib/suggest-panel.ts, the same on every site that is not about trading
// card games; this file only brings the region's hottest boxes as tagged eBay searches (/api/takeover/<region>). eBay only. The panel is
// never for Premium members (owner, 2026-12-13), and nothing of it is drawn until the browser knows.
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { ebayLabel, ebayRetailer, REL_SPONSORED, type Placement } from "@/lib/affiliate";
import { isRegion, type Region } from "@/lib/regions";
import { retag, suggestOrder, type AdItem } from "@/lib/suggest-panel";
import { OutboundLink } from "./OutboundLink";
import { useSoftRegion } from "./RegionSuggest";
import { SuggestPanel, useSuggest, type RenderLink } from "./SuggestPanel";
import { TopShelf } from "./TopShelf";
import { usePremium } from "./premium/usePremium";

/** This site sends only buy clicks to analytics (lib/track.ts); a click in the panel is one, under its own placement. */
const NO_EVENT = () => {};

export const TOP_SHELF_ON: boolean = true;
export const SUGGEST_ON: boolean = true;

const loaded = new Map<Region, Promise<AdItem[]>>();
function load(region: Region): Promise<AdItem[]> {
  let p = loaded.get(region);
  if (!p) {
    p = fetch(`/api/takeover/${region}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { tiles?: AdItem[] } | null) => j?.tiles ?? [])
      .catch(() => []);
    loaded.set(region, p);
  }
  return p;
}

/** The page's own region, else the visitor's likely one (the landing page, /about, a 404). */
function useAdRegion(path: string): Region {
  const soft = useSoftRegion();
  const first = path.split("/")[1];
  return isRegion(first) ? first : soft;
}

/** The region's boxes, tagged for one placement: undefined while they load, null when there are none. */
function usePool(on: boolean, region: Region, tag: Placement): AdItem[] | null | undefined {
  const [got, setGot] = useState<{ region: Region; items: AdItem[] } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    void load(region).then((items) => live && setGot({ region, items }));
    return () => {
      live = false;
    };
  }, [on, region]);
  return useMemo(() => {
    if (!got || got.region !== region) return undefined;
    return got.items.length ? got.items.map((t) => ({ ...t, href: retag(t.href, "takeover", tag) })) : null;
  }, [got, region, tag]);
}

const link = (placement: Placement, region: Region): RenderLink =>
  function AdLink(t, _i, className, children) {
    return (
      <OutboundLink href={t.href} rel={REL_SPONSORED} retailer={ebayRetailer(region)} placement={placement} className={className}>
        {children}
      </OutboundLink>
    );
  };

export function TopAds() {
  const path = usePathname() || "/";
  const region = useAdRegion(path);
  const items = usePool(TOP_SHELF_ON, region, "top-ebay");
  if (!TOP_SHELF_ON) return null;
  return <TopShelf path={path} items={items} label={ebayLabel(region)} maxWidth={1440} renderLink={link("top-ebay", region)} />;
}

function Suggested() {
  const path = usePathname() || "/";
  const region = useAdRegion(path);
  const s = useSuggest(path);
  const items = usePool(SUGGEST_ON, region, "suggest-ebay");
  if (!s || !items) return null;
  return (
    <SuggestPanel
      key={path}
      site="wax"
      path={path}
      view={s.view}
      load={() => Promise.resolve(suggestOrder(items, s.seen, path))}
      renderLink={link("suggest-ebay", region)}
      onEvent={NO_EVENT}
    />
  );
}

export function SuggestedForYou() {
  const premium = usePremium();
  if (!SUGGEST_ON || premium.status === "loading" || premium.status === "member") return null;
  return <Suggested />;
}
