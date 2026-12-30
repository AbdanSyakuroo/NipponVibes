import type { Destination } from "@/content/destinations";
import { Photo } from "./photo";
import { RouteMap } from "./route-map";

/** Tiga tempat utama di satu kota. */
export function Highlights({ city }: { city: Destination }) {
  return (
    <ul className="spots">
      {city.highlights.map((h) => (
        <li key={h.name}>
          <div data-unveil className="spot-photo">
            {h.photo ? <div data-drift="5" className="absolute inset-0"><Photo id={h.photo.id} alt={h.photo.alt} sizes="(min-width: 768px) 55vw, 100vw" /></div> : <RouteMap stops={[city.slug]} most={1300} label={`Letak ${city.name} di peta`} className="size-full" />}
          </div>
          <h3 className="title-item mt-5">{h.name}</h3>
          <p className="mt-1.5 text-slate">{h.text}</p>
        </li>
      ))}
    </ul>
  );
}
