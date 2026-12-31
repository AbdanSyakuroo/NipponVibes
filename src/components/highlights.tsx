import { getLocale } from "@/i18n/server";
import type { Destination } from "@/content/destinations";
import { Photo } from "./photo";
import { RouteMap } from "./route-map";

/** Tiga tempat utama di satu kota. */
export async function Highlights({ city }: { city: Destination }) {
  const { t } = await getLocale();
  return (
    <ul className="spots">
      {city.highlights.map((h) => (
        <li key={h.name}>
          <div data-unveil className="spot-photo">
            {h.photo ? <div data-drift="5" className="absolute inset-0"><Photo id={h.photo.id} alt={h.photo.alt} sizes="(min-width: 768px) 55vw, 80vw" /></div> : <RouteMap stops={[city.slug]} most={1300} label={t(`Letak ${city.name} di peta`, `${city.name} on the map`)} className="size-full" />}
          </div>
          <h3 className="title-item mt-3.5 lg:mt-5">{h.name}</h3>
          <p className="mt-1 text-slate lg:mt-1.5">{h.text}</p>
        </li>
      ))}
    </ul>
  );
}
