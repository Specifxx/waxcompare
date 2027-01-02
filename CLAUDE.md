# BACK ON, ON TRIAL (owner, 2026-12-29; paused 2026-12-09)

Bill, 29 Dec 2026: "we can't just like ignore and just like pause websites just like that. They just haven't had the moment yet", then
picked "SportsCard first": rebuilt around the hottest US boxes, relaunched in January 2027 for four weeks. The read, four weeks after the
relaunch day: it stays only if it earned its own hosting (about A$4 in four weeks) AND at least 30% of buy clicks went to eBay and Amazon
(about 15% in the November launch). DECISIONS.md, 2026-12-29. The eBay import stays OFF (`ebay-import.yml` disabled): no keyset has spare
calls for it; eBay rows are tagged searches with our labelled estimate. To pause again: pause the Vercel project, disable the workflows,
and put the site back in the paused lists (TCGEmpire, Compare Empire /network, CamCompare, BrickCompare and FigureCompare /our-sites).

# Working in this repo

SportsCardCompare (sportscardcompare.com) is a **sealed-only sports card** price comparison site: hobby, jumbo and FOTL boxes, cases, blasters,
megas, hangers and packs, compared across independent card shops in each region, with eBay, Amazon and Topps links. A port of MTG
Compare's sealed engine (itself DexCompare's), started 2026-11-07 (owner approved the niche 2026-11-06). Read `README.md`, then
`DEPLOY.md`, then `DECISIONS.md` (entries before 2026-11-07 are MTG Compare's and DexCompare's; the engine's rules come from them).

## Data: on GitHub, no hosted database

- The importers (`scripts/import.ts`, `scripts/ebay-import.ts`, run by `.github/workflows/sealed-import.yml` and `ebay-import.yml`)
  run on a throwaway Postgres inside the runner, seeded from `data/public/` (`scripts/seed-from-public.ts`), then export every
  public table back to `data/public/` and commit it to `main` (`scripts/publish-public-data.sh`). The site reads only those files
  (`src/lib/public-data/`). There is no Neon project and no database secret; never add one without the owner.
- Both jobs share the concurrency group `waxcompare-data`: each exports the whole database, so two at once would overwrite rows.
- Never edit `data/public/` or `data/sets/releases.json` by hand: they belong to the workflows. Never write anything private there.

## Price alerts: RiftCompare's shared service (owner, 2026-11-02)

The product page's "Email me when the price drops" form (`src/components/PriceAlertForm.tsx`) posts to
`https://riftcompare.com/api/sister-alerts`; RiftCompare keeps the address, confirms it and emails. It reads this site's
static `/alert-feed.json` (`src/lib/alert-feed.ts`) once a day. This site never stores an address or holds a mail key.
Keep the feed's price `lowestPriceCents` (never eBay, never converted) and the route `force-static`.

## Deploys

**One production build per 12 hours, and production only (owner, 2026-11-02: Vercel spend capped at $5–6 a
day).** `scripts/vercel-ignore-build.sh` skips a `[deploy]` commit within 12 hours of the last production
deployment (it rides the next release); `[urgent]` in the subject shortens that to 8 hours (never less: 2026-11-19, a network ceiling of 57 builds a day), only when the owner says
so. `vercel.json` disables every branch except production (`"**": false`), so no preview is ever built.
Never dispatch a manual release just to ship a merge. DECISIONS.md, 2026-11-02.

Production builds only a commit whose SUBJECT carries `[deploy]` (`scripts/vercel-ignore-build.sh`,
`tests/vercel-ignore-build.test.ts`). **Daily releases for the trial
(2026-12-29):** `sealed-import.yml` reads the shops daily at 20:47 UTC and its data commit carries the marker: the one build a day. **Never put `[deploy]`
in a code commit's subject on your own initiative**; code rides the next data release. "Ship it" means land on `main`. Use
`release.yml` (or `[deploy]`) only when the owner says it is urgent, and say so. Previews build only with `[preview]` in the
subject, only when the owner asks.

## Rules that keep prices on the right product

- `src/lib/sealed-title.ts` `identify()` decides what a store title is, and refuses rather than guesses. A product needs year (or
  season), maker, line, sport and type; breaks, break spots, repacks, mystery boxes, resealed product, singles, slabs, lots,
  retailer-exclusive editions, accessories, other games and other languages are left out. Wrongly merging two products (a
  blaster's price on a hobby box's page) is worse than missing one. Every rule changed gets a real store title in
  `tests/sealed-title.test.ts`.
- A release gets a page only when 2+ stores sell it (`scripts/discover-sets.ts`). A release date is shown only when sourced; an
  undated release is never "out", "pre-order" or "next". The makers publish no MSRP and no pack count is claimed: never invent a
  price, an MSRP, a pack count, a print run or a release date.
- A region compares only stores that charge in its currency; prices are never converted for display.
- Stores live in `src/data/stores.json` (Shopify or WooCommerce). A 403, 429 or bot challenge stops that store; never work around it.
- Pages are `force-dynamic` and cached by Vercel's CDN through `next.config.js` headers, never ISR; no page reads a cookie, header
  or session (`tests/cache-ttl.test.ts`).

## Amazon's price on the product page (owner, 2026-11-05)

`scripts/amazon-asins.ts` (daily import) finds each product's ASIN on its region's own Amazon, kept only when
`identify()` reads the title as the same product; `scripts/fetch-amazon-prices.ts` (first in every build) fetches those
prices into the git-ignored `data/amazon-live/`; `lib/amazon-live.ts` gives the product page its pinned Amazon row's link and
24-hour price. Prices are never committed, never a sort, best price, deal, feed or quick view. Credentials
`AMAZON_CREATORS_AU_*` (GitHub + Vercel) serve every store; a store without API access is skipped. `tests/amazon-api.test.ts`.

## eBay

- Only `scripts/ebay-import.ts` (GitHub Actions) calls eBay's Browse API; the website never calls eBay and holds no eBay credential.
- SportsCardCompare shares Compare Empire's keyset (owner, 2026-11-08: its 5,000 a day split Compare Empire 2,900, this site 1,400,
  MotorCompare 600), capped at 1,400 calls a day
  (`EBAY_DAILY_CAP`). **0 calls today:** Compare Empire and OP Compare use that keyset's whole day (2026-12-09), so the import stays
  disabled. Never enable it, raise a cap or use another site's keys without the owner.
- With no listing, the eBay row shows OUR estimate (`src/lib/estimate.ts`: 2.5% under the cheapest in-stock store), labelled Estimate.
  Never on Amazon's row, never a sort, best price, deal, alert or feed.
- eBay rows are labelled ads, pinned above the stores, never counted as a store and never re-ranked into store rows.
  Owner, 2026-12-05: paid rows blend in as ordinary price rows at the top; only the Best price tag and a small Ad tag remain; no tinted or larger pinned rows. Ad strips are labelled "Ad", not "Sponsored".

## Only the hottest boxes (2026-12-29)

`src/lib/focus.ts`: a box, tin or case of a current release that five US shops (or four Canadian ones) have in stock, or real search
demand; about 220 products. Never widen it to raise the count. A culled or emptied page redirects, never 404s, and no menu, chip or
guide links to one (`tests/focus.test.ts`).

## Home, ads and the quick view (2026-12-29)

- Home: the hero with its search, then ONE comparison table, "See what's moving before you buy" (`components/home/HomeBoards.tsx`: hottest,
  deals, pre-orders, blasters). It reads as a price comparison, not a shop: no product rails, no second ad strip, no site rating.
- **Louder ads (owner, 2026-12-28: "For our non-TCG websites, I think we need to go hard on the ads"):** `TopShelf` (one eBay row under
  the header) and `SuggestPanel` ("Suggested for you"), wired in `components/MoreAds.tsx`; `src/lib/suggest-panel.ts` is the same file on
  every non-card site. The panel never opens itself on a phone's first page, has no timer, is eBay only, never for Premium. `tests/more-ads.test.ts`.
- Quick view order: photo, name and cheapest price; the eBay search; price history; price rows. `tests/quickview-order.test.ts`.
- Product page (owner, 2026-12-30): the quick view's order. Left photo and name, the alert; right the eBay search, price history, the price rows. No best-price box, no jump
  links. `tests/item-page-order.test.ts`.

## Brand and legal copy

- The brand, logo and share images never use Topps, Panini, Upper Deck, league or team names or logos. Product names are used only
  to describe what stores sell. `TRADEMARK_DISCLAIMER` (`src/lib/site.ts`) stays in the footer, `/about` and `/terms`.
- Product photos are the stores' own, hotlinked.
- Topps' own US shop is an ordinary store row; `TOPPS_IMPACT_LINK` (`src/lib/affiliate.ts`) tags it once Impact approves.

## URL freeze, and no surprise navigation (owner, 2026-11-17; Grok growth report, items 5 and 9)

- **Public URLs are frozen.** No mass path change (renaming a path pattern, moving a folder of pages, a new slug scheme) ships
  without a redirect map that 301s every old URL to its new one, and a test that pins it. An old URL never 404s.
- **Hosts never change.** An agent never flips a site's host or domain. The one change in force is DexCompare's move to
  dexcompare.io (owner); every other host stays as it is.
- **No pop-unders, no `window.open` on load, no cross-host redirects, no interstitials, no ad-network pop scripts.** The only
  automatic navigation is a same-host market choice, and a click never opens anything but what it names.
- **Two sides, one footer link.** The trading-card and wargame sites (tcgprices, Rift, OP, MTG, Dex, Gundam, Lorcana, YGO, Cyberpunk,
  Bandai, Wargame) are one side of the network; Scent, KaeYoung, Motor, Cam, Figure, Sports cards and Compare Empire are the other.
  A site never lists, tiles, searches or links a site on the other side (`sameSide` in `lib/family-network.ts`, the same file in every
  repo). A page carries at most ONE link to another site of ours, in the footer, to `/our-sites` (brand names, one URL each).
  A contextual link from a guide to another game is allowed when it is natural; a block repeated on every page is not.

## Price history is a Premium feature (owner, 2026-12-30)

Everyone sees 1D and 7D, 7D first; 30D, 3M and All are locked and a press opens a quiet Premium line in place, never by itself
(`lib/history-access.ts`, `components/HistoryRanges.tsx`). Never send more than the free week in a page or the quick view's data. A paid
range draws the shops' own prices only, never eBay's or Amazon's. `tests/history-access.test.ts`.

## No best-price spotlight (owner, 2026-12-30)

"We should not have like an area ... spotlighting the best price, like buy from, like cheapest at this site ... It should be like a non-biased price row where
you have all the price rows, and we still just have eBay and TCG Play at the very top." No box, sticky bar, button, tile, sentence, title or link picture
names ONE store as the cheapest or the place to buy. Say "From $X · N stores" and link to the rows. Only the rows name stores, with their small tag; a list
of deals on several products may name each row's store. `tests/no-price-spotlight.test.ts`.

## Two rows first, one button (owner, 2027-01-02)

"CAN WE MAKE THE BUTTON THE SAME - View Deal ... ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN"; "EVEN IF THERE ISNT A
PRICE - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX"". No TCGplayer on this
site, so every price table and quick view opens with eBay, then Amazon, always (where that programme pays us in the region). A price: "View deal". None: a tagged link
with "Check on eBay / Amazon" and never an invented number. Those two buttons are green, every other store's is grey (`lib/buy-button.ts`). Amazon only ever shows its API's price.
Replaces every older line on button words and colours and on hiding an unpriced row. `tests/three-rows.test.ts`.

## Visitor counting waits for a person (owner, 2027-01-02)

Vercel bills every page view and event, and a bot flood cost US$25 in a day. `components/HumanAnalytics.tsx` (the same file on every site) sends nothing until the
visitor's first tap, key, scroll or mouse move. Never mount `<Analytics>` itself. `tests/human-analytics.test.ts`.
**Buy clicks only (owner, 2027-01-02: "only the buy-click events"):** `KEEP_EVENTS` in `lib/human-visit.ts` is all Vercel receives, no page views; any other
`track()` is dropped in the browser, and there is no server-side `track()`. Adding one to the list costs money: the owner's call.

## Checks

```
npx prisma generate
npm run typecheck
npm run lint
npm test
```

Tests that render real pages skip until the first import writes `data/public/` (`tests/helpers/has-data.ts`).
Record non-obvious decisions in `DECISIONS.md` (newest at the bottom).
