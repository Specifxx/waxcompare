"use client";

// Ad cards in the gutters beside the page (owner, 2026-12-06). Wax has no Amazon data, so both sides are eBay: the first two tiles on
// the left, the next two on the right. They read /api/rails/ebay/<region> (lib/side-rails.ts), fixed in the viewport and shown only
// from 1600px, where there is a gutter, so the page never moves (CLS 0). Every link rel sponsored, a tiny "Ad" line, never in the
// phone dock, never counted as a store, browser only.
import { useEffect, useState } from "react";
import type { Rails, RailTile } from "@/lib/side-rails";
import type { Region } from "@/lib/regions";
import { useSoftRegion } from "./RegionSuggest";

const loaded = new Map<string, Promise<Rails | null>>();
function load(region: string): Promise<Rails | null> {
  let p = loaded.get(region);
  if (!p) {
    p = fetch(`/api/rails/ebay/${region}`)
      .then((r) => (r.ok ? (r.json() as Promise<Rails>) : null))
      .catch(() => null);
    loaded.set(region, p);
  }
  return p;
}

function useRails(region: Region): Rails | null {
  const [rails, setRails] = useState<Rails | null>(null);
  useEffect(() => {
    let live = true;
    load(region).then((r) => live && setRails(r));
    return () => {
      live = false;
    };
  }, [region]);
  return rails?.region === region ? rails : null;
}

function Rect({ tile }: { tile: RailTile }) {
  return (
    <a
      href={tile.href}
      rel="sponsored nofollow noopener"
      target="_blank"
      className="block rounded-lg border border-line/60 bg-card/70 p-2 text-ink/80 transition hover:border-line hover:text-ink"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tile.img} alt={tile.name} width={144} height={144} loading="lazy" decoding="async" className="mx-auto aspect-square w-full rounded object-contain" />
      <span className="mt-1.5 line-clamp-2 block text-[11px] leading-snug">{tile.name}</span>
      <span className="mt-0.5 block text-[11px] font-semibold tabular-nums">{tile.price}</span>
      <span className="mt-1 block text-[9px] uppercase tracking-wide text-soft">Ad · eBay</span>
    </a>
  );
}

function Column({ side, tiles }: { side: "left" | "right"; tiles: RailTile[] }) {
  if (tiles.length === 0) return null;
  return (
    <aside
      aria-label="Ad: eBay"
      className={`fixed top-32 z-10 hidden w-[152px] space-y-3 min-[1600px]:block ${side === "left" ? "left-3" : "right-3"}`}
    >
      {tiles.map((t) => (
        <Rect key={`${side}-${t.id}`} tile={t} />
      ))}
    </aside>
  );
}

export function SideEbayRails() {
  const region = useSoftRegion();
  const rails = useRails(region);
  if (!rails || rails.tiles.length < 2) return null;
  return (
    <>
      <Column side="left" tiles={rails.tiles.filter((_, i) => i % 2 === 0)} />
      <Column side="right" tiles={rails.tiles.filter((_, i) => i % 2 === 1)} />
    </>
  );
}
