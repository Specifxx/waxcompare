// The compare landing pages (2026-12-02): the sealed head page, one per sport
// and one for hobby boxes, in every live region. The sports are the ones the
// site actually carries in depth: at least 10 comparable products in the US
// (measured 2 Dec 2026 from data/public: football 270, baseball 253,
// basketball 167, hockey 145, soccer 126, wrestling 34, WNBA 31, racing 29,
// UFC 18). Multi-sport is a catch-all, not a sport anyone searches; Formula 1
// (6), tennis (7) and golf (4) are too thin for their own compare page.
import { SPORT_BY_KEY, type Sport } from "./lines";

export const COMPARE_HEAD_SLUG = "compare-sports-card-prices";
export const COMPARE_HOBBY_SLUG = "compare-sports-hobby-box-prices";

export const COMPARE_SPORTS: readonly Sport[] = [
  "football",
  "baseball",
  "basketball",
  "hockey",
  "soccer",
  "wrestling",
  "wnba",
  "racing",
  "ufc",
];

/** "/us/compare-baseball-card-prices" etc: the sport's own slug inside the compare slug. */
export const compareSportSlug = (sport: Sport): string => `compare-${SPORT_BY_KEY.get(sport)!.slug}-card-prices`;

/** The compare slugs a region carries, for sitemaps and sibling links. */
export const compareSlugsForRegion = (): string[] => [
  COMPARE_HEAD_SLUG,
  COMPARE_HOBBY_SLUG,
  ...COMPARE_SPORTS.map(compareSportSlug),
];
