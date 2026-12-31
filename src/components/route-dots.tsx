import { Fragment, type CSSProperties } from "react";
import { getCity, type DestinationSlug } from "@/content/cities";
import { getLocale } from "@/i18n/server";
import "@/app/styles/cards.css";

/** Rute singkat di kartu dan daftar pesanan: titik warna tiap kota di satu rel. Lebih dari tiga kota cukup titiknya. */
export async function RouteDots({ cities, className = "" }: { cities: DestinationSlug[]; className?: string }) {
  const { many } = await getLocale(), long = cities.length > 3;
  return (
    <span data-many={long || undefined} className={`route-dots ${className}`}>
      {cities.map((c, i) => { const { name, color } = getCity(c)!; return <Fragment key={c}>{i > 0 && <>{" "}<i aria-hidden /></>}<span style={{ "--city": color } as CSSProperties}>{!long && name}</span></Fragment>; })}
      {long && <b>{many(cities.length, "kota", "city", "cities")}</b>}
    </span>
  );
}
