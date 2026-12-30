import type { CSSProperties } from "react";
import { getDestination, type DestinationSlug } from "@/content/destinations";
import { formatMinutes, getLeg } from "@/content/rail";

/** Perhentian satu paket: berapa hari di tiap kota, dan berapa lama keretanya ke kota berikutnya. */
export function RouteLine({ cities, itinerary }: { cities: DestinationSlug[]; itinerary: { city?: DestinationSlug }[] }) {
  return (
    <ol className="route-line">
      {cities.map((slug, i) => {
        const { name, color } = getDestination(slug)!, next = cities[i + 1];
        return (
          <li key={slug} style={{ "--city": color } as CSSProperties}>
            <b>{name}</b><span>{itinerary.filter((d) => d.city === slug).length} hari</span>
            {next && <small><span className="sr-only">Kereta ke {getDestination(next)!.name}: </span>{formatMinutes(getLeg(slug, next).minutes)}</small>}
          </li>
        );
      })}
    </ol>
  );
}
