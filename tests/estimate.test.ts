import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimateBelowLowest } from "../src/lib/estimate";

const row = (cents: number, open = true) => ({ cents, open });

test("the estimate is 2.5% under the cheapest in-stock store, rounded down to the cent, always below it", () => {
  assert.deepEqual(estimateBelowLowest([row(4999), row(5249), row(100, false)]), { cents: 4874, n: 2 });
  for (const p of [401, 5049, 99999]) assert.ok(estimateBelowLowest([row(p)])!.cents < p);
});

test("no in-stock store, no estimate", () => {
  assert.equal(estimateBelowLowest([]), null);
  assert.equal(estimateBelowLowest([row(4000, false)]), null);
  assert.equal(estimateBelowLowest([row(1)]), null);
});

test("it sits on the eBay row only, labelled, and never decides the best price", () => {
  const src = readFileSync("src/components/EbayStrip.tsx", "utf8");
  const rows = src.slice(src.indexOf("export function OfferRowsWithEbay"), src.indexOf("function EbayOfferRow"));
  assert.doesNotMatch(rows.slice(rows.indexOf("pickBestPrice({"), rows.indexOf("const hint")), /\best/, "not a best-price candidate");
  assert.match(rows, /marketplaceOf\(region\)\.currency === REGIONS\[region\]\.currency/, "never where eBay's currency is not the stores'");
  assert.doesNotMatch(rows.slice(rows.indexOf("(amazon ?"), rows.indexOf("const slots")), /est\b/);
  const row = src.slice(src.indexOf("function EbayOfferRow"));
  assert.match(row, /≈ \{money\(est\.cents/);
  assert.match(row, />Estimate</);
});
