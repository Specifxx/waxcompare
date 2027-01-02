import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ProductGrid } from "@/components/ProductGrid";
import { SearchBox } from "@/components/SearchBox";
import { Empty, Section } from "@/components/Section";
import { allRegionOverviews, homeRails, regionOverview, type ProductCardData } from "@/lib/data";
import { dealsInMarket } from "@/lib/deals";
import { taggedProducts } from "@/lib/facet-data";
import { facetOf, isComparableCard, sportNavLabel } from "@/lib/facets";
import { money, plural } from "@/lib/format";
import { setCountsGrouped } from "@/lib/hub-data";
import { rankCards } from "@/lib/home-demand";
import { COMPARE_HOBBY_SLUG, COMPARE_HEAD_SLUG, COMPARE_SPORTS, compareSportSlug } from "@/lib/compare-pages";
import { SPORT_BY_KEY, type Sport } from "@/lib/lines";
import { LIVE_REGIONS, REGIONS, type RegionInfo } from "@/lib/regions";
import { faqJsonLd, itemListJsonLd, jsonLd } from "@/lib/seo";
import { SET_BY_CODE } from "@/lib/sets";
import { storesInMarket } from "@/lib/stores";
import { RegionLine } from "@/components/RegionLine";

// One compare landing page, shared by the sealed head page, the per-sport
// pages and the hobby-box page: the intro with real counts, Popular now (the
// homepage's demand ranking), deals under the median store, the highest-priced
// in stock, the sets, the other sports or markets, and the FAQ. Every figure
// comes from the site's own data; nothing is invented.
export default async function CompareSportsLanding({
  r,
  kind,
  sport,
}: {
  r: RegionInfo;
  kind: "head" | "sport" | "hobby";
  sport?: Sport;
}) {
  const label = sport ? SPORT_BY_KEY.get(sport)!.label : null;
  const heading =
    kind === "head"
      ? `Compare sports card prices in ${r.inName}`
      : kind === "hobby"
        ? `Compare sports hobby box prices in ${r.inName}`
        : `Compare ${label} card prices in ${r.inName}`;
  const path =
    kind === "head"
      ? `/${r.region}/${COMPARE_HEAD_SLUG}`
      : kind === "hobby"
        ? `/${r.region}/${COMPARE_HOBBY_SLUG}`
        : `/${r.region}/${compareSportSlug(sport!)}`;
  const noun =
    kind === "head" ? "sealed sports cards" : kind === "hobby" ? "sports hobby boxes" : `${label} cards`;

  const [overview, rails, allDeals, tagged, setCounts, allOv] = await Promise.all([
    regionOverview(r.market),
    homeRails(r.market),
    dealsInMarket(r.market, { take: 24 }),
    taggedProducts(r.market),
    setCountsGrouped(r.market),
    allRegionOverviews(),
  ]);
  const storeCount = storesInMarket(r.market).length;
  const inScope = (c: ProductCardData) =>
    (!sport || facetOf(c.setCode)?.sport === sport) && (kind !== "hobby" || c.productType === "Hobby Box");
  const pool = tagged.filter((t) => isComparableCard(t.card) && inScope(t.card));
  const poolCards = pool.map((t) => t.card);
  const popular =
    kind === "head"
      ? [...rails.boxes, ...rails.etbs].slice(0, 8)
      : kind === "hobby"
        ? rails.boxes.slice(0, 8)
        : rankCards(poolCards).slice(0, 8);
  const deals = allDeals.filter(inScope).slice(0, 8);
  const priciest = [...poolCards]
    .filter((c) => c.lowestPriceCents != null)
    .sort((a, b) => (b.lowestPriceCents ?? 0) - (a.lowestPriceCents ?? 0))
    .slice(0, 6);
  // By set: the sets this page covers, most products first, with the cheapest open price among them.
  const bySet = [...setCounts.entries()]
    .map(([code, counts]) => {
      const set = SET_BY_CODE.get(code);
      if (!set) return null;
      const mine = poolCards.filter((c) => c.setCode === code);
      if (kind !== "head" && mine.length === 0) return null;
      const cheapest = mine.reduce<number | null>((m, c) => (c.lowestPriceCents != null && (m == null || c.lowestPriceCents < m) ? c.lowestPriceCents : m), null);
      return { set, ...counts, cheapest };
    })
    .filter((x): x is NonNullable<typeof x> => x != null)
    .sort((a, b) => b.products - a.products)
    .slice(0, 12);
  // By sport (head page only): the sports this market actually carries, most products first.
  const bySport =
    kind === "head"
      ? COMPARE_SPORTS.map((s) => ({ sport: s, n: tagged.filter((t) => t.sport === s && isComparableCard(t.card)).length }))
          .filter((x) => x.n > 0)
          .sort((a, b) => b.n - a.n)
      : [];
  // By market: the same page in the other live regions, with each market's own counts.
  const otherMarkets = LIVE_REGIONS.filter((x) => x !== r.region).map((x) => ({ r: REGIONS[x], ov: allOv[REGIONS[x].market] }));
  const faqs = [
    {
      q: `Where is the cheapest place to buy ${kind === "head" ? "a sealed sports card box" : kind === "hobby" ? "a sports hobby box" : `a ${label} box`} in ${r.inName}?`,
      a: `It changes box by box. Search a release on SportsCardCompare to see every ${r.adjective} card shop's price for it, cheapest in-stock first, in ${r.currency}, with a direct link to buy.`,
    },
    {
      q: `How many ${noun} does SportsCardCompare track in ${r.inName}?`,
      a: `${overview.products.toLocaleString()} products across ${storeCount} ${r.adjective} card shops, with ${overview.inStock.toLocaleString()} in stock today. Prices are checked daily.`,
    },
    {
      q: "How often are sports card prices updated?",
      a: "Every day. Store listings refresh with the twice-daily sealed import, and eBay listings for sealed products are re-checked daily.",
    },
    {
      q: "Does SportsCardCompare list single cards?",
      a: "No. SportsCardCompare compares sealed product only: hobby boxes, jumbo and FOTL boxes, cases, blasters, megas, hangers and packs, where store prices differ the most.",
    },
  ];
  const siblings =
    kind === "head"
      ? [
          { href: `/${r.region}/${COMPARE_HOBBY_SLUG}`, label: "Compare sports hobby box prices" },
          ...COMPARE_SPORTS.map((s) => ({ href: `/${r.region}/${compareSportSlug(s)}`, label: `Compare ${SPORT_BY_KEY.get(s)!.label} card prices` })),
        ]
      : kind === "hobby"
        ? [
            { href: `/${r.region}/${COMPARE_HEAD_SLUG}`, label: "Compare sports card prices" },
            ...COMPARE_SPORTS.map((s) => ({ href: `/${r.region}/${compareSportSlug(s)}`, label: `Compare ${SPORT_BY_KEY.get(s)!.label} card prices` })),
          ]
        : [
            { href: `/${r.region}/${COMPARE_HEAD_SLUG}`, label: "Compare sports card prices" },
            { href: `/${r.region}/${COMPARE_HOBBY_SLUG}`, label: "Compare sports hobby box prices" },
            ...COMPARE_SPORTS.filter((s) => s !== sport).map((s) => ({ href: `/${r.region}/${compareSportSlug(s)}`, label: `Compare ${SPORT_BY_KEY.get(s)!.label} card prices` })),
          ];

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd(faqs)) }} />
      {popular.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(itemListJsonLd({ name: `${heading} — popular now`, path, items: popular.map((p) => ({ path: `/${r.region}/p/${p.slug}`, name: p.name })) })) }}
        />
      )}
      <section className="wx-hero">
        <div className="wx-hero-in pb-10 pt-6 sm:pb-12 sm:pt-8">
          <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: heading }]} />
          <p className="wx-kicker">
            {r.name} · prices in {r.currency}
          </p>
          <h1 className="wx-h1 mt-3 max-w-3xl">{heading}</h1>
          <RegionLine />
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            Today&rsquo;s sealed {noun} prices and stock from {plural(storeCount, `${r.adjective} card shop`)}, cheapest first:{" "}
            {overview.inStock.toLocaleString()} in stock across {overview.products.toLocaleString()} products.
          </p>
          <div className="mt-6 max-w-2xl">
            <SearchBox region={r.region} size="lg" />
          </div>
        </div>
      </section>

      {popular.length > 0 ? (
        <Section title="Popular now" kicker="Most likely to sell first, from the site's own views and buy clicks.">
          <ProductGrid products={popular} region={r.region} />
        </Section>
      ) : (
        <Empty>No {noun} in stock in {r.inName} right now.</Empty>
      )}

      {deals.length > 0 && (
        <Section title="Cheaper than most stores today" kicker="In-stock listings at least 10% under the median of 3+ stores.">
          <ProductGrid products={deals} region={r.region} />
        </Section>
      )}

      {priciest.length > 0 && (
        <Section title="Highest-priced in stock">
          <ProductGrid products={priciest} region={r.region} />
        </Section>
      )}

      {bySet.length > 0 && (
        <Section title="Compare by set" kicker="Every release this page covers, most products first.">
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-raised text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Set</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell">Products</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell">In stock</th>
                  <th className="px-3 py-2 text-right">From</th>
                </tr>
              </thead>
              <tbody>
                {bySet.map(({ set, products, inStock, cheapest }) => (
                  <tr key={set.code} className="border-t border-line transition-colors hover:bg-raised/60">
                    <td className="px-3 py-1">
                      <Link className="link inline-flex min-h-10 items-center" href={`/${r.region}/sets/${set.slug}`}>
                        {set.name}
                      </Link>
                    </td>
                    <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">{products}</td>
                    <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">{inStock}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">{cheapest != null ? money(cheapest, r.market) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {bySport.length > 0 && (
        <Section title="Compare by sport" kicker="Only the sports this market actually carries.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bySport.map(({ sport: s, n }) => (
              <Link key={s} href={`/${r.region}/${compareSportSlug(s)}`} className="card group p-5 transition-colors hover:border-ink/40">
                <p className="font-semibold group-hover:text-brand">{sportNavLabel(s)} card prices</p>
                <p className="mt-1 text-sm text-muted">
                  {n.toLocaleString()} comparable {plural(n, "product")} in {r.inName}.
                </p>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {otherMarkets.length > 0 && (
        <Section title="Compare by market" kicker="The same page in the other markets SportsCardCompare serves.">
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-raised text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Market</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell">Products</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell">In stock</th>
                  <th className="px-3 py-2 text-right">Compare</th>
                </tr>
              </thead>
              <tbody>
                {otherMarkets.map(({ r: other, ov }) => (
                  <tr key={other.region} className="border-t border-line transition-colors hover:bg-raised/60">
                    <td className="whitespace-nowrap px-3 py-2 font-semibold">{other.name}</td>
                    <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">{ov?.products.toLocaleString() ?? "—"}</td>
                    <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">{ov?.inStock.toLocaleString() ?? "—"}</td>
                    <td className="px-3 py-2 text-right">
                      <Link className="link font-semibold" href={`/${other.region}${path.slice(`/${r.region}`.length)}`}>
                        {other.name} prices →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section title="Frequently asked questions">
        {faqs.map((f) => (
          <details key={f.q} className="border-b border-line py-3">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-2 text-sm leading-6 text-muted">{f.a}</p>
          </details>
        ))}
      </Section>

      <nav aria-label="More compare pages" className="mt-8 flex flex-wrap gap-2">
        {siblings.map((s) => (
          <Link key={s.href} href={s.href} className="chip">
            {s.label} →
          </Link>
        ))}
      </nav>
    </div>
  );
}
