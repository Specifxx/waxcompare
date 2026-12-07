// The gutter ad cards (owner, 2026-12-06): fixed beside the page from 1600px, eBay on both sides (Wax has no Amazon data), NEW
// listings priced in the region's own currency, every link sponsored, a tiny "Ad" line, the click tag reads "side-ebay".
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(p, "utf8");

test("side rails: fixed in the gutters from 1600px, eBay only, sponsored", () => {
  const src = read("src/components/SideEbayRails.tsx");
  assert.match(src, /^"use client";/);
  assert.match(src, /min-\[1600px\]:block/);
  assert.match(src, /fixed top-32/);
  assert.match(src, /rel="sponsored nofollow noopener"/);
  assert.match(src, /Ad · eBay/);
  const code = src.replace(/^\/\/.*$/gm, "");
  assert.doesNotMatch(code, /Sponsored/, "no Sponsored label");
  assert.doesNotMatch(code, /amazon/i, "no Amazon");
  const lib = read("src/lib/side-rails.ts");
  assert.match(lib, /side-ebay/);
  assert.match(lib, /\/\^new\\b\//, "new listings only");
  assert.match(lib, /l\.currency === currency/, "priced in the region's own currency");
  assert.match(read("src/app/layout.tsx"), /<SideEbayRails \/>/);
});
