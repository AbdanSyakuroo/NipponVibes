"use client";

import { useEffect, useRef, useState } from "react";
import { getDestination, type DestinationSlug } from "@/content/destinations";
import { RouteMap } from "./route-map";

type Day = { title: string; text: string; city?: DestinationSlug };

/** Rencana harian di samping peta. Peta berpindah ke kota dari hari yang sedang dibaca. */
export function Itinerary({ days, cities }: { days: Day[]; cities: DestinationSlug[] }) {
  const list = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const update = () => {
      const line = innerHeight * (innerWidth < 1280 ? 0.62 : 0.5);
      const at = [...list.current!.children].findLastIndex((el) => el.getBoundingClientRect().top < line);
      setCurrent(Math.max(0, at));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);
  const at = days[current]?.city ?? cities[0]!;

  return (
    <div className="grid gap-x-10 xl:grid-cols-2">
      <div className="z-10 max-xl:sticky max-xl:top-0 max-lg:-mx-5 sm:max-lg:-mx-8">
        <RouteMap stops={cities} active={cities.length > 1 ? at : undefined} most={620} label={`Peta rute: ${cities.map((c) => getDestination(c)!.name).join(", ")}`} className="h-[30svh] lg:rounded-2xl xl:sticky! xl:top-24 xl:h-[min(34rem,calc(100svh-8rem))]" />
      </div>
      <ol ref={list} className="xl:-mt-6">
        {days.map((day, i) => (
          <li key={day.title} data-on={i === current || undefined} className="day">
            <p className="day-count">Hari {i + 1}</p>
            <h3 className="text-xl transition-colors duration-300">{day.title}</h3>
            <p className="mt-1 max-w-[52ch] text-slate">{day.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
