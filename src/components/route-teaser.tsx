"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Plus } from "lucide-react";
import { Link, useLocale } from "@/i18n/client";
import { cities, type DestinationSlug } from "@/content/cities";
import { getLeg } from "@/content/rail";
import { Roll } from "./motion/roll";
import { RouteMap } from "./route-map";
import { useWide } from "./use-wide";

/** Penyusun rute kecil di atas peta selebar layar: nyalakan kota, relnya tergambar dan keretanya berangkat. */
export function RouteTeaser({ title }: { title?: string }) {
  const { t, minutes } = useLocale();
  const [on, setOn] = useState<Set<DestinationSlug>>(new Set(["tokyo", "kyoto", "osaka"]));
  const root = useRef<HTMLElement>(null);
  const plates = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const wide = useWide();
  // Relnya baru digambar saat petanya terlihat, supaya gerakannya tidak terlewat.
  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => e!.isIntersecting && setSeen(true), { threshold: 0.35 });
    watcher.observe(root.current!);
    return () => watcher.disconnect();
  }, []);

  const stops = cities.filter((d) => on.has(d.slug)).map((d) => d.slug);
  const total = stops.slice(1).reduce((sum, to, i) => sum + getLeg(stops[i]!, to).minutes, 0);
  const toggle = (slug: DestinationSlug) =>
    setOn((now) => {
      const next = new Set(now);
      if (!next.delete(slug)) next.add(slug);
      return next;
    });

  return (
    <section ref={root} className="atlas">
      <RouteMap stops={seen ? stops : []} plates={plates} inset={wide ? { top: 60, bottom: 60, left: 50, right: 50 } : { top: 24, bottom: 58, left: 44, right: 44 }} className="atlas-map" />
      <div ref={plates} className="atlas-side">
        <div className="plate p-5 md:p-7 lg:p-9">
          <h2 className="title-section">{title ?? t("Susun rute sendiri", "Plan your own route")}</h2>
          <p className="mt-2 text-slate lg:mt-4">{t("Nyalakan kota yang ingin dikunjungi. Urutannya kami sesuaikan dengan jalur kereta.", "Switch on the cities you want to visit. We put them in order along the train line.")}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 lg:mt-6 lg:gap-2.5">
            {cities.map((d) => {
              const active = on.has(d.slug);
              return (
                <button key={d.slug} type="button" aria-pressed={active} onClick={() => toggle(d.slug)} style={{ "--city": d.color } as CSSProperties} className="city-chip">
                  {active ? <Check aria-hidden className="size-5" /> : <Plus aria-hidden className="size-5" />}{d.name}
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="mt-3.5 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-slate lg:mt-6 lg:block lg:min-h-18">
            {stops.length > 1 ? <>{t("Total di dalam kereta", "Total time on the train")}<Roll className="block font-display text-2xl leading-tight text-ink lg:text-3xl" value={minutes(total)} /></> : stops.length ? t("Tambah satu kota lagi untuk melihat waktu keretanya.", "Add one more city to see the time on the train.") : t("Belum ada kota yang dipilih.", "No city chosen yet.")}
          </p>
          <Link href={stops.length ? `/rencana?rute=${stops.map((s) => `${s}.2`).join(",")}` : "/rencana"} className="btn btn-main mt-3 w-full lg:mt-5">{t("Lanjut atur harinya", "Continue and set the days")}</Link>
        </div>
      </div>
    </section>
  );
}
