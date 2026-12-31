import type { CSSProperties } from "react";
import { cities, type City } from "@/content/cities";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";

/** Papan nama stasiun seperti di peron Jepang: nama besar di tengah, perhentian sebelum dan sesudahnya di bawah pita warna. */
export async function StationSign({ city }: { city: City }) {
  const { t } = await getLocale();
  const at = cities.findIndex((c) => c.slug === city.slug), around = [cities[at - 1], cities[at + 1]] as const;
  return (
    <div className="station" style={{ "--city": city.color } as CSSProperties}>
      <p className="station-name"><span lang="ja">{city.kana}</span><b lang="ja">{city.kanji}</b><span>{city.name}</span></p>
      <p aria-hidden data-end={at === 0 ? "awal" : at === cities.length - 1 ? "akhir" : undefined} className="station-band"><span /></p>
      <nav aria-label={t("Perhentian terdekat", "Nearest stops")} className="station-next">
        {around.map((to, i) => to
          ? <Link key={to.slug} href={`/destinasi/${to.slug}`} aria-label={`${i ? t("Perhentian berikutnya", "Next stop") : t("Perhentian sebelumnya", "Previous stop")}: ${to.name}`}><span lang="ja">{to.kana}</span><b>{to.name}</b></Link>
          : <span key={i} />)}
      </nav>
    </div>
  );
}
