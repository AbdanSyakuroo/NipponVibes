"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Plus } from "lucide-react";
import { destinations, type DestinationSlug } from "@/content/destinations";
import { formatMinutes, getLeg } from "@/content/rail";
import { Roll } from "./motion/roll";
import { RouteMap } from "./route-map";

/** Penyusun rute kecil di atas peta selebar layar: nyalakan kota, relnya tergambar dan keretanya berangkat. */
export function RouteTeaser({ title = "Susun rute sendiri" }: { title?: string }) {
  const [on, setOn] = useState<Set<DestinationSlug>>(new Set(["tokyo", "kyoto", "osaka"]));
  const root = useRef<HTMLElement>(null);
  const plates = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  // Relnya baru digambar saat petanya terlihat, supaya gerakannya tidak terlewat.
  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => e!.isIntersecting && setSeen(true), { threshold: 0.35 });
    watcher.observe(root.current!);
    return () => watcher.disconnect();
  }, []);

  const stops = destinations.filter((d) => on.has(d.slug)).map((d) => d.slug);
  const minutes = stops.slice(1).reduce((sum, to, i) => sum + getLeg(stops[i]!, to).minutes, 0);
  const toggle = (slug: DestinationSlug) =>
    setOn((now) => {
      const next = new Set(now);
      if (!next.delete(slug)) next.add(slug);
      return next;
    });

  return (
    <section ref={root} className="atlas">
      <RouteMap stops={seen ? stops : []} plates={plates} inset={{ top: 60, bottom: 60, left: 40, right: 60 }} className="atlas-map" />
      <div ref={plates} className="atlas-side">
        <div className="plate p-6 sm:p-9">
          <h2 className="title-section">{title}</h2>
          <p className="mt-4 text-slate">Nyalakan kota yang ingin dikunjungi. Urutannya kami sesuaikan dengan jalur kereta.</p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {destinations.map((d) => {
              const active = on.has(d.slug);
              return (
                <button key={d.slug} type="button" aria-pressed={active} onClick={() => toggle(d.slug)} style={{ "--city": d.color } as CSSProperties} className="city-chip">
                  {active ? <Check aria-hidden className="size-5" /> : <Plus aria-hidden className="size-5" />}{d.name}
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="mt-6 min-h-18 text-slate">
            {stops.length > 1 ? <>Total di dalam kereta<Roll className="block font-display text-3xl leading-tight text-ink" value={formatMinutes(minutes)} /></> : stops.length ? "Tambah satu kota lagi untuk melihat waktu keretanya." : "Belum ada kota yang dipilih."}
          </p>
          <Link href={stops.length ? `/rencana?rute=${stops.map((s) => `${s}.2`).join(",")}` : "/rencana"} className="btn btn-main mt-5 w-full">Lanjut atur harinya</Link>
        </div>
      </div>
    </section>
  );
}
