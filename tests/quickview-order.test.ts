// The quick view's order (owner, 2026-12-28: the listings "should be at the very, very top"; then the price history, then the price rows).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const qv = readFileSync("src/components/QuickView.tsx", "utf8");

test("the box and its cheapest price, then eBay, the price history, the price rows, then share", () => {
  const at = ['className="qv-top', 'className="qv-ebay', "<PriceHistory", 'className="qv-rows"', "<ShareButton"].map((x) => qv.indexOf(x));
  assert.ok(at.every((n, i) => n > 0 && (i === 0 || n > at[i - 1])), at.join());
});

test("the eBay block is a tagged search labelled Ad and claims no price", () => {
  const b = qv.slice(qv.indexOf("ebaySearchUrl(got"), qv.indexOf("<PriceHistory"));
  assert.match(b, /className="ad-pill">Ad</);
  assert.match(b, /rel=\{REL_SPONSORED\}/);
  assert.doesNotMatch(b, /money\(|\.price/);
});
