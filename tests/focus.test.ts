// lib/focus.ts: the popularity cull (owner, 2026-11-08) and lib/culled.ts, where a culled product's URL goes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { carryCulled, currentRelease, demandSlugs, focusCatalog, type FocusOffer, type FocusProduct } from "../src/lib/focus";
import { culledTarget } from "../src/lib/culled";

const NOW = new Date("2026-11-08T00:00:00Z");
const P = (id: string, productType: string, setCode: string): FocusProduct => ({ id, slug: `p-${id}`, productType, setCode });
const O = (productId: string, store: string, market: string, inStock = true): FocusOffer => ({ productId, store, market, inStock });

test("current releases: this year's and next, and a season that ends this year or later", () => {
  for (const c of ["2026|chrome|baseball", "2027|topps-flagship|soccer|premier-league", "2025-26|prizm|basketball", "2026-27|ud-series-1|hockey"]) assert.ok(currentRelease(c, NOW), c);
  for (const c of ["2025|chrome|baseball", "2024-25|prizm|basketball", "2019|bowman|baseball", null]) assert.ok(!currentRelease(c, NOW), String(c));
  // In January the year just gone still counts.
  assert.ok(currentRelease("2026|chrome|baseball", new Date("2027-01-20T00:00:00Z")));
});

const inStores = (id: string, market: string, n: number, inStock = true) => Array.from({ length: n }, (_, i) => O(id, `${market}${i}`, market, inStock));

test("listed: a current box in stock at five US or four Canadian stores, or search demand", () => {
  const products = [
    P("a", "Hobby Box", "2026|chrome|baseball"), // five US stores: kept
    P("b", "Hobby Box", "2026|chrome|baseball"), // four US stores: culled
    P("c", "Blaster Box", "2026-27|ud-series-1|hockey"), // four Canadian stores: kept
    P("d", "Pack", "2026|chrome|baseball"), // loose packs, however many stores: culled
    P("e", "Hobby Box", "2019|bowman|baseball"), // old, ten stores: culled, unless searched
    P("f", "Hobby Box", "2026|chrome|baseball"), // ten stores list it, all sold out: culled
    P("g", "Hobby Box", "2026|chrome|baseball"), // ten UK stores only: culled (the US and Canada decide)
    P("h", "Hobby Box", "2026|chrome|baseball"), // three US and three Canadian stores: neither is enough
  ];
  const offers = [...inStores("a", "US", 5), ...inStores("b", "US", 4), ...inStores("c", "CA", 4), ...inStores("d", "US", 9), ...inStores("e", "US", 10), ...inStores("f", "US", 10, false), ...inStores("g", "UK", 10), ...inStores("h", "US", 3), ...inStores("h", "CA", 3)];
  const { keep, culled } = focusCatalog(products, offers, new Set(), NOW);
  assert.deepEqual([...keep].sort(), ["a", "c"]);
  assert.deepEqual(Object.keys(culled).sort(), ["p-b", "p-d", "p-e", "p-f", "p-g", "p-h"]);
  assert.ok(focusCatalog(products, offers, new Set(["p-e"]), NOW).keep.has("e"), "a searched page stays");
});

test("a listed product stays with one store fewer, so its page does not come and go", () => {
  const products = [P("b", "Hobby Box", "2026|chrome|baseball"), P("k", "Hobby Box", "2026|chrome|baseball")];
  const offers = [...inStores("b", "US", 4), ...inStores("k", "US", 3)];
  assert.deepEqual([...focusCatalog(products, offers, new Set(), NOW, new Set(["p-b", "p-k"])).keep], ["b"]);
});

test("old URLs keep redirecting after no store lists the product any more", () => {
  const last = { "p-old": { s: "set-a", m: ["US"], t: "hobby-boxes" }, "p-back": { s: "", m: [], t: "tins" } };
  const now = { "p-x": { s: "set-a", m: ["CA"], t: "mega-boxes" } };
  const out = carryCulled(last, now, [P("gone", "Mega Box", "2026|nothing|here")], new Set(["p-back"]));
  assert.deepEqual(Object.keys(out).sort(), ["p-gone", "p-old", "p-x"], "a product listed again leaves the file");
  assert.deepEqual(out["p-old"], { s: "set-a", m: ["CA"], t: "hobby-boxes" }, "the markets follow what the release lists today");
  assert.deepEqual(out["p-gone"], { s: "", m: [], t: "mega-boxes" }, "a listed product that vanished is carried too");
});

test("a culled URL goes to its release page where the release still lists something, else its type page, else home", () => {
  const file = { "p-x": { s: "2025-topps-chrome-baseball", m: ["US"], t: "hobby-boxes" }, "p-y": { s: "", m: [], t: "" } };
  assert.equal(culledTarget("p-x", "us", "US", file), "/us/sets/2025-topps-chrome-baseball");
  assert.equal(culledTarget("p-x", "au", "AU", file), "/au/type/hobby-boxes");
  assert.equal(culledTarget("p-y", "uk", "UK", file), "/uk");
  assert.equal(culledTarget("never-culled", "us", "US", file), null);
});

test("demand: a click or 10+ impressions on a product page", () => {
  const s = demandSlugs({ "/us/p/a": [1, 0], "/au/p/b": [0, 12], "/us/p/c": [0, 3], "/us/sets/d": [5, 50] });
  assert.deepEqual([...s].sort(), ["a", "b"]);
});
