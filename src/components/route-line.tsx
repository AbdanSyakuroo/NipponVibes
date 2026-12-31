import type { CSSProperties } from "react";
import { getCity, type DestinationSlug } from "@/content/cities";
import { getLeg } from "@/content/rail";
import { getLocale } from "@/i18n/server";
import "@/app/styles/trip.css";

/** Perhentian satu paket: berapa hari di tiap kota, dan berapa lama keretanya ke kota berikutnya. */
export async function RouteLine({ cities, itinerary }: { cities: DestinationSlug[]; itinerary: { city?: DestinationSlug }[] }) {
  const { t, many, minutes } = await getLocale();
  return (
    <ol className="route-line">
      {cities.map((slug, i) => {
        const { name, color } = getCity(slug)!, next = cities[i + 1];
        return (
          <li key={slug} style={{ "--city": color } as CSSProperties}>
            <b>{name}</b><span>{many(itinerary.filter((d) => d.city === slug).length, "hari", "day")}</span>
            {next && <small><span className="sr-only">{t("Kereta ke", "Train to")} {getCity(next)!.name}: </span>{minutes(getLeg(slug, next).minutes)}</small>}
          </li>
        );
      })}
    </ol>
  );
}
