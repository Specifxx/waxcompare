// The compare landing pages (2026-12-02): the sealed head page, one per sport
// the site carries in depth, and one for hobby boxes, in every live region.
// Pure: no database read, so this runs under PUBLIC_DATA_MODE=db too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { COMPARE_HOBBY_SLUG, COMPARE_HEAD_SLUG, COMPARE_SPORTS, compareSportSlug, compareSlugsForRegion } from "../src/lib/compare-pages";
import { REGION_LIST, REGIONS } from "../src/lib/regions";
import { regionSitemap, staticSitemap } from "../src/lib/sitemap";
import { SITE_URL } from "../src/lib/site";
import { findBannedCopy } from "../src/lib/copy-rules";
import { seoCopy, shownTitle, type SeoTitle } from "../src/lib/seo-titles";
import { SPORT_BY_KEY } from "../src/lib/lines";

function titleRule(t: SeoTitle, label: string) {
  const shown = shownTitle(t);
  assert.ok(shown.length <= 60, `${label}: "${shown}" is ${shown.length}`);
  assert.doesNotMatch(shown, /\bMTG\b|\bMagic\b/, label);
  assert.equal(findBannedCopy(shown), null, label);
}

test("compare sports: only the sports the site carries in depth, each with its own slug", () => {
  assert.deepEqual([...COMPARE_SPORTS], ["football", "baseball", "basketball", "hockey", "soccer", "wrestling", "wnba", "racing", "ufc"]);
  for (const s of COMPARE_SPORTS) {
    assert.equal(compareSportSlug(s), `compare-${SPORT_BY_KEY.get(s)!.slug}-card-prices`);
    assert.ok(!["multi", "f1", "tennis", "golf"].includes(s), `${s} is too thin for its own compare page`);
  }
  assert.deepEqual(compareSlugsForRegion().slice(0, 2), [COMPARE_HEAD_SLUG, COMPARE_HOBBY_SLUG]);
});

test("compare pages exist: head, hobby-box and one per sport, all under [region]", () => {
  for (const slug of compareSlugsForRegion()) {
    assert.ok(existsSync(`src/app/[region]/${slug}/page.tsx`), slug);
    assert.match(readFileSync(`src/app/[region]/${slug}/page.tsx`, "utf8"), /CompareSportsLanding/);
  }
  assert.match(readFileSync("src/components/CompareSportsLanding.tsx", "utf8"), /faqJsonLd\(faqs\)/);
  assert.match(readFileSync("src/lib/seo.ts", "utf8"), /"FAQPage"/);
  assert.match(readFileSync("src/components/CompareSportsLanding.tsx", "utf8"), /"Popular now"/);
});

test("compare titles fit 60 and descriptions fit 160 in every region, led by the query", () => {
  for (const r of REGION_LIST) {
    titleRule(seoCopy.compareHeadTitle(r), `${r.region} head`);
    titleRule(seoCopy.compareHobbyTitle(r), `${r.region} hobby`);
    assert.ok(seoCopy.compareHeadDescription(r, 40, 1234).length <= 160, `${r.region} head description`);
    assert.ok(seoCopy.compareHobbyDescription(r, 40, 1234).length <= 160, `${r.region} hobby description`);
    for (const s of COMPARE_SPORTS) {
      const label = SPORT_BY_KEY.get(s)!.label;
      titleRule(seoCopy.compareSportTitle(r, label), `${r.region} ${s}`);
      assert.ok(seoCopy.compareSportDescription(r, label, 40, 123).length <= 160, `${r.region} ${s} description`);
    }
  }
  assert.equal(shownTitle(seoCopy.compareHeadTitle(REGIONS.us)), "Compare sports card prices in the US | SportsCardCompare");
  assert.equal(shownTitle(seoCopy.compareSportTitle(REGIONS.us, "Baseball")), "Compare baseball card prices in the US | SportsCardCompare");
});

test("static sitemap: the head and hobby-box compare pages in every live region", () => {
  const urls = new Set(staticSitemap({}).map((e) => e.url));
  for (const r of REGION_LIST) {
    assert.ok(urls.has(`${SITE_URL}/${r.region}/${COMPARE_HEAD_SLUG}`), r.region);
    assert.ok(urls.has(`${SITE_URL}/${r.region}/${COMPARE_HOBBY_SLUG}`), r.region);
  }
  assert.ok(readFileSync("src/components/Footer.tsx", "utf8").includes("/compare-sports-card-prices"));
});

test("region sitemap: sport compare pages only for the compare sports with enough comparable products", () => {
  const entries = regionSitemap(REGIONS.uk, {
    typeLabels: [],
    setCodes: [],
    productSlugs: [],
    lastmod: null,
    facets: { sports: ["baseball", "tennis", "f1", "soccer"], brands: [], combos: [] },
  });
  const urls = entries.map((e) => e.url);
  assert.ok(urls.includes(`${SITE_URL}/uk/compare-baseball-card-prices`), "baseball is a compare sport");
  assert.ok(urls.includes(`${SITE_URL}/uk/compare-soccer-card-prices`), "soccer is a compare sport");
  assert.ok(!urls.some((u) => u.includes("compare-tennis") || u.includes("compare-formula-1")), "thin sports get no compare page");
});
