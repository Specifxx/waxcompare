import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The Amazon row's button (the stores' soft button since 2026-12-02, mobile test report BUG-02; it was the large yellow
// .btn-amazon, DECISIONS.md 2026-11-18) and the quick view's "See full page" button.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the Amazon row's button matches the other rows, priced or not", () => {
  const css = read("src/app/globals.css");
  assert.match(css, /\.btn-amazon \{\s*@apply btn-deal;/, "green like eBay's, never amber (owner, 2027-01-02)");
  const rows = read("src/components/OfferRows.tsx");
  // the words and the colour come from lib/buy-button.ts (tests/three-rows.test.ts)
  assert.match(rows, /d\.open \? buyButtonClass\(d\.kind \?\? "store"\) : "btn-ghost"/);
  assert.match(rows, /d\.search && !d\.live \? checkButtonLabel\(/);
});

test("the quick view has a tall, labelled See full page button to the product page", () => {
  const qv = read("src/components/QuickView.tsx");
  assert.match(qv, /<Link href=\{head\.href\}[^>]*data-see-full-page[^>]*min-h-12/);
  assert.match(qv, /See full page: price history and details/);
});
