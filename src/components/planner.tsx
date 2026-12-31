"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronDown, Link2, Minus, Plus, TrainFront } from "lucide-react";
import { cities, type DestinationSlug } from "@/content/cities";
import { costOf, daysOf, MAX_DAYS_PER_CITY, MAX_TRIP_DAYS, MIN_TRIP_DAYS, parsePlan, planQuery, stopsOf, styles, type Plan } from "@/content/planner";
import { getLeg, trainOf } from "@/content/rail";
import { Link, useLocale } from "@/i18n/client";
import { readParams } from "@/i18n/routes";
import { Roll } from "./motion/roll";
import { RouteMap } from "./route-map";
import { useWide } from "./use-wide";
import "@/app/styles/planner.css";

type Suggestion = { slug: string; name: string; days: number; price: number; cities: DestinationSlug[] };

export function Planner({ initial, rate, packages, stays }: { initial: Plan; rate: { rate: number; date: string } | null; packages: Suggestion[]; /** Lama tinggal yang disarankan di tiap kota. */ stays: Record<DestinationSlug, string> }) {
  const { lang, t, to, many, minutes, rupiah, yen, shortDate } = useLocale();
  const [plan, setPlan] = useState(initial);
  const [copied, setCopied] = useState(false);
  const wide = useWide();
  const plates = useRef<HTMLDivElement>(null);
  const stops = stopsOf(plan);
  const query = planQuery(plan);

  // Kembali dari halaman lain: alamatnya menyimpan rute yang terakhir disusun, sedangkan "initial" masih rute saat halaman pertama dibuka.
  useLayoutEffect(() => {
    const kept = readParams(Object.fromEntries(new URLSearchParams(location.search)), lang);
    if (kept.rute !== undefined) setPlan(parsePlan(kept.rute, kept.gaya));
  }, [lang]);
  useEffect(() => {
    history.replaceState(null, "", to(stops.length ? `/rencana?${query}` : "/rencana"));
  }, [query, stops.length, to]);

  // Di HP ringkasannya baru mengambang setelah halaman digulir atau rutenya diubah, supaya daftar kotanya tidak tertutup di layar pertama.
  const [afloat, setAfloat] = useState(false);
  useEffect(() => {
    const rise = () => { if (scrollY > 24) setAfloat(true); };
    rise();
    addEventListener("scroll", rise, { passive: true });
    return () => removeEventListener("scroll", rise);
  }, []);

  const setDays = (slug: DestinationSlug, n: number) => {
    setCopied(false);
    setAfloat(true);
    setPlan((p) => ({ ...p, days: { ...p.days, [slug]: Math.min(MAX_DAYS_PER_CITY, Math.max(0, n)) } }));
  };

  const legs = stops.slice(1).map((s, i) => getLeg(stops[i]!.city.slug, s.city.slug));
  const totalDays = daysOf(plan), cost = costOf(plan);
  const trainMinutes = legs.reduce((n, l) => n + l.minutes, 0);
  const money = (value: number) => (rate ? rupiah(Math.round((value * rate.rate) / 1000) * 1000) : yen(value));

  // Paket yang kotanya paling mirip dengan rute ini (irisan dibagi gabungan).
  const picked = new Set(stops.map((s) => s.city.slug));
  const score = (p: Suggestion) => {
    const shared = p.cities.filter((c) => picked.has(c)).length;
    return shared / (picked.size + p.cities.length - shared);
  };
  const best = picked.size ? packages.toSorted((a, b) => score(b) - score(a))[0] : undefined;

  const share = async () => {
    const link = location.origin + to(`/rencana?${query}`);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      prompt(t("Salin link ini:", "Copy this link:"), link);
    }
  };

  return (
    <div className="planner">
      <div className="planner-map">
        <RouteMap first stops={stops.map((s) => s.city.slug)} inset={wide ? { left: 24, right: 24, top: 40, bottom: 40 } : { top: 20, bottom: 52, left: 44, right: 44 }} plates={plates} className="size-full" />
      </div>
      <div ref={plates} className="planner-sides">
        <div className="plate p-5 lg:p-7 xl:max-[90rem]:p-5">
          <h1 className="title-item max-md:text-2xl">{t("Susun rute", "Plan a route")}</h1>
          <p className="mt-1.5 text-slate lg:mt-2">{t("Atur berapa hari di tiap kota. Urutannya mengikuti jalur kereta, jadi Anda tidak bolak-balik.", "Set how many days you want in each city. They follow the train line, so you never double back.")}</p>
          <ul className="mt-4 divide-y divide-rule border-y border-rule lg:mt-5">
            {cities.map((d) => {
              const days = plan.days[d.slug] ?? 0;
              return (
                <li key={d.slug} className="flex items-center gap-2.5 py-2 lg:py-2.5" style={{ "--city": d.color } as CSSProperties}>
                  <span aria-hidden className={`mr-1 size-4 shrink-0 rounded-full border-4 border-(--city) transition-colors duration-300 ${days ? "bg-(--city)" : "bg-white"}`} />
                  <div className="min-w-0 grow">
                    <p className="text-lg leading-tight font-extrabold">{d.name}</p>
                    <p className="text-sm text-slate xs:whitespace-nowrap">{t("Ideal", "Ideally")} {stays[d.slug]}</p>
                  </div>
                  <button type="button" aria-label={`${t("Kurangi hari di", "Remove a day in")} ${d.name}`} disabled={!days} onClick={() => setDays(d.slug, days - 1)} className="grid size-11 place-items-center rounded-xl bg-mist transition-colors enabled:hover:bg-rule"><Minus aria-hidden className="size-5" /></button>
                  <output aria-label={`${t("Hari di", "Days in")} ${d.name}`} className="w-7 text-center font-display text-2xl"><Roll value={String(days)} /></output>
                  <button type="button" aria-label={`${t("Tambah hari di", "Add a day in")} ${d.name}`} disabled={days >= MAX_DAYS_PER_CITY} onClick={() => setDays(d.slug, days + 1)} className="grid size-11 place-items-center rounded-xl bg-ink text-white transition-colors enabled:hover:bg-red"><Plus aria-hidden className="size-5" /></button>
                </li>
              );
            })}
          </ul>
          <fieldset className="mt-5 lg:mt-6">
            <legend className="font-extrabold">{t("Gaya perjalanan", "Travel style")}</legend>
            <div className="mt-2.5 grid gap-2">
              {styles.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 shadow-[inset_0_0_0_2px_var(--color-rule)] transition-[background-color,color,box-shadow] duration-200 hover:shadow-[inset_0_0_0_2px_var(--color-ink)] has-checked:bg-ink has-checked:text-white has-checked:shadow-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-red">
                  <input type="radio" name="gaya" className="sr-only" checked={plan.style === s.id} onChange={() => { setCopied(false); setPlan({ ...plan, style: s.id }); }} />
                  <span className="grow"><b className="block">{s.name[lang]}</b><span className="block text-sm opacity-85">{s.note[lang]}</span></span>
                  <span className="text-right text-sm font-bold">{yen(s.yenPerDay)}<span className="block font-normal opacity-85">{t("per hari", "per day")}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          {stops.length > 0 && (
            <a href={to("#rincian")} data-afloat={afloat || undefined} className="plan-sum">
              <span className="grow"><b className="block text-lg leading-tight">{many(totalDays, "hari", "day")}</b><span className="text-sm whitespace-nowrap">{t("Perkiraan biaya", "Estimated cost")}</span></span>
              <b className="price text-xl"><Roll value={money(cost.total)} /></b><ChevronDown aria-hidden className="size-5 shrink-0" />
            </a>
          )}
        </div>

        <section id={t("rincian", "details")} aria-label={t("Rute Anda", "Your route")} className="plate p-5 lg:p-7 xl:max-[90rem]:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="title-item">{t("Rute Anda", "Your route")}</h2>
            {stops.length > 0 && <p className="text-lg font-bold">{many(totalDays, "hari", "day")}</p>}
          </div>
          {stops.length === 0 ? (
            <p className="mt-3">{t("Tambahkan hari di minimal satu kota untuk melihat rute dan biayanya.", "Add days in at least one city to see your route and what it costs.")}</p>
          ) : (
            <>
              <ol className="mt-5">
                {stops.map((s, i) => {
                  const leg = legs[i];
                  return (
                    <li key={s.city.slug} className="appear relative pl-9">
                      {leg && <span aria-hidden className="absolute top-4 -bottom-4 left-[0.4rem] w-1 bg-red" />}
                      <span aria-hidden className="absolute top-2 left-0 size-4.5 rounded-full border-4 bg-white" style={{ borderColor: s.city.color }} />
                      <p className="flex items-center justify-between gap-3 text-lg"><b>{s.city.name}</b><span>{many(s.days, "hari", "day")}</span></p>
                      {leg && (
                        <p className="flex gap-2 pt-1 pb-5 text-sm text-slate">
                          <TrainFront aria-hidden className="mt-0.5 size-4 shrink-0" />
                          <span>{minutes(leg.minutes)}, {yen(leg.yen)}<br />{trainOf(leg, lang)}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
              <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-2 border-t border-rule pt-5 [&>dt]:pr-4">
                {legs.length > 0 && <><dt>{t("Di dalam kereta", "On the train")}</dt><dd className="text-right font-bold">{minutes(trainMinutes)}</dd><dt>{t("Tarif kereta", "Train fares")}</dt><dd className="text-right font-bold"><Roll value={money(cost.train)} /></dd></>}
                <dt>{t("Hotel, makan, transportasi", "Hotels, meals, transport")}</dt><dd className="text-right font-bold"><Roll value={money(cost.daily)} /></dd>
              </dl>
              <p className="mt-4 border-t border-rule pt-4">{t("Perkiraan per orang", "Estimate per person")}<b aria-live="polite" className="block price text-3xl"><Roll value={money(cost.total)} /></b></p>
              <p className="mt-1 text-sm text-slate">{t("Belum termasuk pesawat dan visa.", "Flights and visa not included.")}</p>
              <div className="mt-4 grid gap-3">
                {totalDays >= MIN_TRIP_DAYS && totalDays <= MAX_TRIP_DAYS
                  ? <Link href={`/rencana/penawaran?${query}`} className="btn btn-main">{t("Minta penawaran", "Ask for a quote")}</Link>
                  : <p className="rounded-xl bg-mist px-4 py-3 font-bold">{totalDays < MIN_TRIP_DAYS ? t(`Penawaran bisa diminta mulai ${MIN_TRIP_DAYS} hari.`, `You can ask for a quote from ${MIN_TRIP_DAYS} days.`) : t(`Penawaran bisa diminta sampai ${MAX_TRIP_DAYS} hari.`, `You can ask for a quote for up to ${MAX_TRIP_DAYS} days.`)}</p>}
                <button type="button" onClick={share} className="btn btn-plain">
                  {copied ? <Check aria-hidden className="size-5" /> : <Link2 aria-hidden className="size-5" />}
                  <span aria-live="polite">{copied ? t("Link tersalin", "Link copied") : t("Salin link rute", "Copy route link")}</span>
                </button>
              </div>
              <p className="mt-3 text-sm text-slate">{t("Harga pastinya kami kirim ke akun Anda, sudah dengan pesawat.", "We send the final price to your account, flights included.")} {rate ? t(`Kurs ¥1 = Rp ${rate.rate.toFixed(0)} per ${rate.date.split("-").reverse().join("/")}.`, `Exchange rate: ¥1 = IDR ${rate.rate.toFixed(0)} on ${shortDate(rate.date)}.`) : t("Kurs rupiah sedang tidak tersedia, jadi biaya ditampilkan dalam yen.", "The rupiah rate is not available right now, so costs are shown in yen.")}</p>
              {best && (
                <p className="mt-5 border-t border-rule pt-4">
                  {t("Paket yang paling mirip:", "The closest package:")} <Link href={`/paket/${best.slug}`} className="link">{best.name}</Link>, {many(best.days, "hari", "day")}, {rupiah(best.price)} {t("per orang termasuk pesawat.", "per person including flights.")}
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
