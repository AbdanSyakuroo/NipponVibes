"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Link2, Minus, Plus, TrainFront } from "lucide-react";
import { destinations, type DestinationSlug } from "@/content/destinations";
import { MAX_DAYS_PER_CITY, planQuery, stopsOf, styles, type Plan } from "@/content/planner";
import { formatMinutes, getLeg } from "@/content/rail";
import { rupiah, yen } from "@/lib/format";
import { Roll } from "./motion/roll";
import { RouteMap } from "./route-map";
import { useWide } from "./use-wide";

type Suggestion = { slug: string; name: string; days: number; price: number; cities: DestinationSlug[] };

export function Planner({ initial, rate, packages }: { initial: Plan; rate: { rate: number; date: string } | null; packages: Suggestion[] }) {
  const [plan, setPlan] = useState(initial);
  const [copied, setCopied] = useState(false);
  const wide = useWide();
  const plates = useRef<HTMLDivElement>(null);
  const stops = stopsOf(plan);
  const query = planQuery(plan);

  useEffect(() => {
    history.replaceState(null, "", stops.length ? `/rencana?${query}` : "/rencana");
  }, [query, stops.length]);

  const setDays = (slug: DestinationSlug, n: number) => {
    setCopied(false);
    setPlan((p) => ({ ...p, days: { ...p.days, [slug]: Math.min(MAX_DAYS_PER_CITY, Math.max(0, n)) } }));
  };

  const legs = stops.slice(1).map((s, i) => getLeg(stops[i]!.city.slug, s.city.slug));
  const totalDays = stops.reduce((n, s) => n + s.days, 0);
  const trainMinutes = legs.reduce((n, l) => n + l.minutes, 0);
  const trainYen = legs.reduce((n, l) => n + l.yen, 0);
  const dailyYen = totalDays * styles.find((s) => s.id === plan.style)!.yenPerDay;
  const totalYen = trainYen + dailyYen;
  const money = (value: number) => (rate ? rupiah(Math.round((value * rate.rate) / 1000) * 1000) : yen(value));

  // Paket yang kotanya paling mirip dengan rute ini (irisan dibagi gabungan).
  const picked = new Set(stops.map((s) => s.city.slug));
  const score = (p: Suggestion) => {
    const shared = p.cities.filter((c) => picked.has(c)).length;
    return shared / (picked.size + p.cities.length - shared);
  };
  const best = picked.size ? packages.toSorted((a, b) => score(b) - score(a))[0] : undefined;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
    } catch {
      prompt("Salin link ini:", location.href);
    }
  };

  return (
    <div className="planner">
      <div className="planner-map">
        <RouteMap first stops={stops.map((s) => s.city.slug)} inset={wide ? { left: 24, right: 24, top: 40, bottom: 40 } : { top: 30, bottom: 60, left: 48, right: 48 }} plates={plates} className="size-full" />
      </div>
      <div ref={plates} className="planner-sides">
        <div className="plate p-5 sm:p-7 xl:max-[90rem]:p-5">
          <h1 className="title-item">Susun rute</h1>
          <p className="mt-2 text-slate">Atur berapa hari di tiap kota. Urutannya mengikuti jalur kereta, jadi Anda tidak bolak-balik.</p>
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {destinations.map((d) => {
              const days = plan.days[d.slug] ?? 0;
              return (
                <li key={d.slug} className="flex items-center gap-2.5 py-2.5" style={{ "--city": d.color } as CSSProperties}>
                  <span aria-hidden className={`mr-1 size-4 shrink-0 rounded-full border-4 border-(--city) transition-colors duration-300 ${days ? "bg-(--city)" : "bg-white"}`} />
                  <div className="min-w-0 grow">
                    <p className="text-lg leading-tight font-extrabold">{d.name}</p>
                    <p className="text-sm text-slate xs:whitespace-nowrap">Ideal {d.stay}</p>
                  </div>
                  <button type="button" aria-label={`Kurangi hari di ${d.name}`} disabled={!days} onClick={() => setDays(d.slug, days - 1)} className="grid size-11 place-items-center rounded-xl bg-mist transition-colors enabled:hover:bg-rule"><Minus aria-hidden className="size-5" /></button>
                  <output aria-label={`Hari di ${d.name}`} className="w-7 text-center font-display text-2xl"><Roll value={String(days)} /></output>
                  <button type="button" aria-label={`Tambah hari di ${d.name}`} disabled={days >= MAX_DAYS_PER_CITY} onClick={() => setDays(d.slug, days + 1)} className="grid size-11 place-items-center rounded-xl bg-ink text-white transition-colors enabled:hover:bg-red"><Plus aria-hidden className="size-5" /></button>
                </li>
              );
            })}
          </ul>
          <fieldset className="mt-6">
            <legend className="font-extrabold">Gaya perjalanan</legend>
            <div className="mt-2.5 grid gap-2">
              {styles.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 shadow-[inset_0_0_0_2px_var(--color-rule)] transition-[background-color,color,box-shadow] duration-200 hover:shadow-[inset_0_0_0_2px_var(--color-ink)] has-checked:bg-ink has-checked:text-white has-checked:shadow-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-red">
                  <input type="radio" name="gaya" className="sr-only" checked={plan.style === s.id} onChange={() => { setCopied(false); setPlan({ ...plan, style: s.id }); }} />
                  <span className="grow"><b className="block">{s.name}</b><span className="block text-sm opacity-85">{s.note}</span></span>
                  <span className="text-right text-sm font-bold">{yen(s.yenPerDay)}<span className="block font-normal opacity-85">per hari</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <section aria-label="Rute Anda" className="plate p-5 sm:p-7 xl:max-[90rem]:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="title-item">Rute Anda</h2>
            {stops.length > 0 && <p className="text-lg font-bold">{totalDays} hari</p>}
          </div>
          {stops.length === 0 ? (
            <p className="mt-3">Tambahkan hari di minimal satu kota untuk melihat rute dan biayanya.</p>
          ) : (
            <>
              <ol className="mt-5">
                {stops.map((s, i) => {
                  const leg = legs[i];
                  return (
                    <li key={s.city.slug} className="appear relative pl-9">
                      {leg && <span aria-hidden className="absolute top-4 -bottom-4 left-[0.4rem] w-1 bg-red" />}
                      <span aria-hidden className="absolute top-2 left-0 size-4.5 rounded-full border-4 bg-white" style={{ borderColor: s.city.color }} />
                      <p className="flex items-center justify-between gap-3 text-lg"><b>{s.city.name}</b><span>{s.days} hari</span></p>
                      {leg && (
                        <p className="flex gap-2 pt-1 pb-5 text-sm text-slate">
                          <TrainFront aria-hidden className="mt-0.5 size-4 shrink-0" />
                          <span>{formatMinutes(leg.minutes)}, {yen(leg.yen)}<br />{leg.train}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
              <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-2 border-t border-rule pt-5 [&>dt]:pr-4">
                {legs.length > 0 && <><dt>Di dalam kereta</dt><dd className="text-right font-bold">{formatMinutes(trainMinutes)}</dd><dt>Tarif kereta</dt><dd className="text-right font-bold"><Roll value={money(trainYen)} /></dd></>}
                <dt>Hotel, makan, transportasi</dt><dd className="text-right font-bold"><Roll value={money(dailyYen)} /></dd>
              </dl>
              <p className="mt-4 border-t border-rule pt-4">Perkiraan per orang<b aria-live="polite" className="block price text-3xl"><Roll value={money(totalYen)} /></b></p>
              <p className="mt-1 text-sm text-slate">Belum termasuk pesawat dan visa.</p>
              <div className="mt-4 grid gap-3">
                <Link href={`/kontak?${query}`} className="btn btn-main">Minta penawaran</Link>
                <button type="button" onClick={share} className="btn btn-plain">
                  {copied ? <Check aria-hidden className="size-5" /> : <Link2 aria-hidden className="size-5" />}
                  <span aria-live="polite">{copied ? "Link tersalin" : "Salin link rute"}</span>
                </button>
              </div>
              <p className="mt-3 text-sm text-slate">{rate ? `Kurs ¥1 = Rp ${rate.rate.toFixed(0)} per ${rate.date.split("-").reverse().join("/")}.` : "Kurs rupiah sedang tidak tersedia, jadi biaya ditampilkan dalam yen."}</p>
              {best && (
                <p className="mt-5 border-t border-rule pt-4">
                  Paket yang paling mirip: <Link href={`/paket/${best.slug}`} className="link">{best.name}</Link>, {best.days} hari, {rupiah(best.price)} per orang termasuk pesawat.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
