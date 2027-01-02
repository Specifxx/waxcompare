import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buyButtonClass, checkButtonLabel, DEAL_LABEL } from "../src/lib/buy-button";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// Owner, 2 January 2027: "ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN ... EVEN IF THERE ISNT A PRICE
// - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX"".
// This site has no TCGplayer, so eBay and then Amazon open the rows.
test("two green buttons, every other store grey, and the no-price words", () => {
  for (const s of ["ebay", "amazon"]) assert.equal(buyButtonClass(s), "btn-deal");
  assert.equal(buyButtonClass("some-store"), "btn-store");
  assert.equal(DEAL_LABEL, "View deal");
  assert.deepEqual(["ebay", "amazon"].map(checkButtonLabel), ["Check on eBay", "Check on Amazon"]);
  const css = read("src/app/globals.css");
  assert.match(css, /\.btn-deal[^{]*\{[^}]*#15803d/);
  assert.match(css, /\.btn-store[^{]*\{/);
});

test("eBay's row, then Amazon's, open the table and the quick view, priced or not", () => {
  const strip = read("src/components/EbayStrip.tsx");
  const pins = strip.slice(strip.indexOf("const pinSlots"), strip.indexOf("const slots: Slot[]"));
  assert.ok(pins.indexOf("node: ebayRow") > 0 && pins.indexOf("node: ebayRow") < pins.indexOf("amazon.key"));
  assert.match(strip, /\{item \? DEAL_LABEL : checkButtonLabel\("ebay"\)\}/);
  const rows = read("src/components/OfferRows.tsx");
  assert.match(rows, /d\.search && !d\.live \? checkButtonLabel/);
  assert.doesNotMatch(rows, /btn-primary \$|"Check Amazon"|"Search"/);
  assert.match(read("src/components/OfferTable.tsx"), /amazonRow\(pin\.productName/);
});
