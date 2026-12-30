import Link from "next/link";
import type { CSSProperties } from "react";
import { destinations, type Destination } from "@/content/destinations";

/** Papan nama stasiun seperti di peron Jepang: nama besar di tengah, perhentian sebelum dan sesudahnya di bawah pita warna. */
export function StationSign({ city }: { city: Destination }) {
  const at = destinations.indexOf(city), around = [destinations[at - 1], destinations[at + 1]] as const;
  return (
    <div className="station" style={{ "--city": city.color } as CSSProperties}>
      <p className="station-name"><span lang="ja">{city.kana}</span><b lang="ja">{city.kanji}</b><span>{city.name}</span></p>
      <p aria-hidden data-end={at === 0 ? "awal" : at === destinations.length - 1 ? "akhir" : undefined} className="station-band"><span /></p>
      <nav aria-label="Perhentian terdekat" className="station-next">
        {around.map((to, i) => to
          ? <Link key={to.slug} href={`/destinasi/${to.slug}`} aria-label={`Perhentian ${i ? "berikutnya" : "sebelumnya"}: ${to.name}`}><span lang="ja">{to.kana}</span><b>{to.name}</b></Link>
          : <span key={i} />)}
      </nav>
    </div>
  );
}
