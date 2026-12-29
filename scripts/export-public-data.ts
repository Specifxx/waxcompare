// Writes every public table to data/public/ (src/lib/public-data/format.ts), the files the site reads (SportsCardCompare has no hosted database).
// Run by .github/workflows/sealed-import.yml after each import, which commits the result to main: that commit is the
// release that puts the new prices live (a data commit changes the repository, so Vercel builds it).
//
//   DATABASE_URL=… npx tsx scripts/export-public-data.ts [--out data/public]
//
// Reads each table once, whole, from the job's own throwaway Postgres (scripts/seed-from-public.ts). Refuses
// to write a snapshot that looks broken (no products, or under half of the last snapshot's products or offers), so a bad import
// or a half-empty database never reaches the site: the last good files stay.
process.env.WAXCOMPARE_SCRIPT = "1";

import fs from "node:fs";
import path from "node:path";
import { prisma } from "../src/lib/db";
import { buildPublicFiles, type Tables } from "../src/lib/public-data/export";
import { FILES } from "../src/lib/public-data/format";
import { execFileSync } from "node:child_process";
import { carryCulled, demandSlugs, focusCatalog, type CulledTarget, type FocusOffer, type FocusProduct } from "../src/lib/focus";
import { dayOf, HISTORY_FILE, isPriceHistory, updatePriceHistory, type PriceHistory } from "../src/lib/price-history";

const BATCH = 5000;

async function all<T>(read: (skip: number) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (let skip = 0; ; skip += BATCH) {
    const page = await read(skip);
    out.push(...page);
    if (page.length < BATCH) return out;
  }
}

const CULLED_FILE = "culled.json";

/** Search Console page demand from this repo's `demand` branch (RiftCompare's sister-demand job); none when it can't be read. */
function readDemand(): Set<string> {
  try {
    execFileSync("git", ["fetch", "--quiet", "--depth=1", "origin", "demand"], { stdio: "ignore", timeout: 60_000 });
    const raw = execFileSync("git", ["show", "FETCH_HEAD:gsc-pages.json"], { encoding: "utf8", timeout: 30_000 });
    const s = demandSlugs((JSON.parse(raw) as { pages?: Record<string, number[]> }).pages ?? {});
    console.log(`[export] ${s.size} product pages with search demand`);
    return s;
  } catch {
    console.log("[export] no demand branch: the focus rule alone decides");
    return new Set();
  }
}

/** The files in the checkout (the last export); empty on the first run. */
function lastRows(dir: string): { products: FocusProduct[]; offers: FocusOffer[]; culled: Record<string, CulledTarget> } {
  const read = <T,>(file: string, none: T): T => {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as T;
    } catch {
      return none;
    }
  };
  return { products: read<FocusProduct[]>(FILES.Product, []), offers: read<FocusOffer[]>(FILES.Offer, []), culled: read<Record<string, CulledTarget>>(CULLED_FILE, {}) };
}

async function main() {
  const outArg = process.argv.indexOf("--out");
  const dir = path.resolve(outArg > 0 ? process.argv[outArg + 1] : path.join(process.cwd(), "data", "public"));
  const tables: Tables = {
    Product: await all((skip) => prisma.product.findMany({ orderBy: { id: "asc" }, skip, take: BATCH })),
    Offer: await all((skip) => prisma.offer.findMany({ orderBy: { id: "asc" }, skip, take: BATCH })),
    ProductStat: await all((skip) => prisma.productStat.findMany({ orderBy: [{ productId: "asc" }, { market: "asc" }], skip, take: BATCH })),
    StoreStat: await all((skip) => prisma.storeStat.findMany({ orderBy: { store: "asc" }, skip, take: BATCH })),
    EbayListing: await all((skip) => prisma.ebayListing.findMany({ where: { fetchedAt: { gte: new Date(Date.now() - 72 * 3600_000) } }, orderBy: [{ feed: "asc" }, { rank: "asc" }], skip, take: BATCH })).catch((e) => {
      console.warn(`[export] EbayListing unreadable (${(e as Error).message.slice(0, 120)}); exported empty.`);
      return [];
    }),
  } as unknown as Tables;

  // Sanity: never replace good files with a broken snapshot.
  const n = { products: tables.Product.length, offers: tables.Offer.length };
  if (!n.products || !n.offers) throw new Error(`refusing to export: ${n.products} products, ${n.offers} offers`);

  // The popularity cull (lib/focus.ts, owner 2026-11-08): only listed products, their offers and stats reach the site. The next
  // import reads every store again and the price history keeps every series, so a product that qualifies again comes back.
  const demand = readDemand();
  const last = lastRows(dir);
  const { keep, culled: culledNow } = focusCatalog(tables.Product as unknown as FocusProduct[], tables.Offer as unknown as FocusOffer[], demand, new Date(), new Set(last.products.map((p) => p.slug)));
  const listed = { ...tables } as Tables;
  listed.Product = tables.Product.filter((r) => keep.has(String((r as unknown as { id: string }).id)));
  const listedSlugs = new Set((listed.Product as unknown as FocusProduct[]).map((p) => p.slug));
  const culled = carryCulled(last.culled, culledNow, last.products, listedSlugs);
  listed.Offer = tables.Offer.filter((r) => keep.has(String((r as unknown as { productId: string }).productId)));
  listed.ProductStat = tables.ProductStat.filter((r) => keep.has(String((r as unknown as { productId: string }).productId)));
  // A store's counts are of what the site lists: the raw ones (943 for a shop with 40 listed products here) gave its page empty pages.
  const perStore = new Map<string, { listed: number; inStock: number }>();
  for (const o of listed.Offer as unknown as FocusOffer[]) {
    const c = perStore.get(o.store) ?? { listed: 0, inStock: 0 };
    c.listed++;
    if (o.inStock) c.inStock++;
    perStore.set(o.store, c);
  }
  listed.StoreStat = tables.StoreStat.map((s) => ({ ...(s as object), ...(perStore.get(String((s as unknown as { store: string }).store)) ?? { listed: 0, inStock: 0 }) })) as unknown as Tables["StoreStat"];
  // Never replace good files with a snapshot under half the last one. Both sides are counted under TODAY's rule: the last files are
  // put through the same focus first, so tightening the rule (2026-12-29: 1,395 products to about 200) is not read as a broken import,
  // and a broken import still is.
  const before = focusCatalog(last.products, last.offers, demand, new Date(), new Set(last.products.map((p) => p.slug))).keep;
  const was = { Product: before.size, Offer: last.offers.filter((o) => before.has(o.productId)).length };
  for (const model of ["Product", "Offer"] as const) {
    const now = listed[model].length;
    if (!now || now < was[model] / 2) throw new Error(`refusing to export: ${model} fell from ${was[model]} to ${now} rows`);
  }
  console.log(`[export] focus: ${listed.Product.length} of ${tables.Product.length} products listed, ${Object.keys(culled).length} culled`);

  const files = buildPublicFiles(listed, { generatedAt: new Date(), source: process.env.DB_SOURCE_NAME || "DATABASE_URL" });
  fs.mkdirSync(dir, { recursive: true });
  // Culled product slug → its release / type page (lib/culled.ts): the product page 301s there.
  files.set(CULLED_FILE, `${JSON.stringify(Object.fromEntries(Object.entries(culled).sort(([a], [b]) => (a < b ? -1 : 1))))}\n`);
  let bytes = 0;
  for (const [name, body] of files) {
    fs.writeFileSync(path.join(dir, name), body);
    bytes += body.length;
  }
  // The daily price history (lib/price-history.ts): today's cheapest in-stock price and in-stock store count per product per market,
  // folded into the file already in the checkout (the last import's), so the history rides with the snapshot it came from.
  const historyPath = path.join(dir, HISTORY_FILE);
  let prevHistory: PriceHistory | null = null;
  try {
    const j = JSON.parse(fs.readFileSync(historyPath, "utf8")) as unknown;
    prevHistory = isPriceHistory(j) ? j : null;
  } catch {
    /* first run: scripts/backfill-price-history.ts seeds it from git */
  }
  const slugOf = new Map((tables.Product as unknown as { id: string; slug: string }[]).map((p) => [p.id, p.slug]));
  const todayRows = (tables.ProductStat as unknown as { productId: string; market: string; lowestPriceCents: number | null; inStockStores: number; marketplaceOpen: boolean }[])
    .map((s) => ({ market: s.market, slug: slugOf.get(s.productId) ?? "", cents: s.inStockStores > 0 || s.marketplaceOpen ? s.lowestPriceCents : null, stores: s.inStockStores }))
    .filter((r) => r.slug);
  const history = JSON.stringify(updatePriceHistory(prevHistory, todayRows, dayOf(new Date())));
  fs.writeFileSync(historyPath, history);
  bytes += history.length;
  // The eBay importer's daily call counter (EbayCallDay, Pacific days) rides along in data/state/ebay-calls.json, the last 14 days,
  // so the next job's fresh database (scripts/seed-from-public.ts) still knows today's spend and the 2,500-a-day cap holds across runs.
  const callDays = await prisma.ebayCallDay.findMany({ orderBy: { day: "desc" }, take: 14 }).catch(() => []);
  const callsFile = path.join(process.cwd(), "data", "state", "ebay-calls.json");
  fs.mkdirSync(path.dirname(callsFile), { recursive: true });
  fs.writeFileSync(callsFile, `${JSON.stringify(callDays.map((d) => ({ day: d.day, total: d.total })).sort((x, y) => x.day.localeCompare(y.day)))}\n`);
  console.log(`[export] wrote ${files.size} files (${(bytes / 1e6).toFixed(1)} MB) to ${path.relative(process.cwd(), dir)}:`, Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])));
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error("[export] failed:", e);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
