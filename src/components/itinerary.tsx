"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { TrainFront } from "lucide-react";
import { getCity, namesOf, type DestinationSlug } from "@/content/cities";
import type { Day } from "@/content/packages";
import { useLocale } from "@/i18n/client";
import { addDays } from "@/lib/format";
import { RouteMap } from "./route-map";
import { Scenery } from "./scenery";
import "@/app/styles/stops.css";
import "@/app/styles/trip.css";

/** Rencana harian yang dibaca dari jendela kereta: pemandangannya, petanya, dan letak keretanya mengikuti hari yang sedang dibaca atau ditunjuk. */
export function Itinerary({ days, cities, start }: { days: Day[]; cities: DestinationSlug[]; /** Tanggal berangkat, kalau sudah dipesan. */ start?: string }) {
  const { t, dayDate } = useLocale();
  const list = useRef<HTMLOListElement>(null), view = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ day: 0, back: false });
  const [y, setY] = useState(0);
  const show = (day: number) => setAt((now) => (now.day === day ? now : { day, back: day < now.day }));

  useEffect(() => {
    const update = () => {
      // Jendela di atas daftar menutupi separuh layar, jadi garis bacanya lebih rendah daripada saat jendelanya di samping.
      const beside = view.current!.getBoundingClientRect().right <= list.current!.getBoundingClientRect().left;
      const line = innerHeight * (beside ? 0.5 : 0.62);
      show(Math.max(0, [...list.current!.children].findLastIndex((el) => el.getBoundingClientRect().top < line)));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);
  // Keretanya berhenti tepat di perhentian hari itu, berapa pun tinggi teksnya.
  useEffect(() => {
    const place = () => setY((list.current!.children[at.day] as HTMLElement).offsetTop);
    place();
    const watcher = new ResizeObserver(place);
    watcher.observe(list.current!);
    return () => watcher.disconnect();
  }, [at.day]);

  const day = days[at.day]!, many = cities.length > 1, city = day.city ?? cities[0]!;
  return (
    <div className="trip-room"><div className="trip">
      <div ref={view} data-single={!many || undefined} className="trip-view">
        <div className="pane trip-pane">
          <Scenery photo={day.photo} next={days[at.day + 1]?.photo} back={at.back} sizes="(min-width: 80rem) 36vw, (min-width: 48rem) 50vw, 100vw" />
          <p aria-hidden className="sign trip-sign"><span>{t(`Hari ${at.day + 1} dari ${days.length}`, `Day ${at.day + 1} of ${days.length}`)}</span><b key={city}>{getCity(city)!.name}</b></p>
        </div>
        {many && <RouteMap stops={cities} active={city} most={520} label={`${t("Peta rute", "Route map")}: ${namesOf(cities)}`} className="trip-map" />}
      </div>
      <div className="stops trip-days">
        <ol ref={list}>
          {days.map((d, i) => (
            <li key={d.title} data-on={i === at.day || undefined} data-past={i < at.day || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && show(i)} style={{ "--city": getCity(d.city ?? cities[0]!)!.color } as CSSProperties} className="stop day">
              <p className="day-count">{t("Hari", "Day")} {i + 1}{start && `: ${dayDate(addDays(start, i))}`}</p>
              <h3 className="day-title">{d.title}</h3>
              <p className="mt-1 max-w-[52ch] text-slate">{d.text}</p>
            </li>
          ))}
        </ol>
        <span aria-hidden className="stops-train" style={{ translate: `0 ${y}px` }}><TrainFront /></span>
      </div>
    </div></div>
  );
}
