"use client";

import Form from "next/form";
import { useRef, useState } from "react";
import { ArrowDownNarrowWide, ArrowDownWideNarrow, Check, Clock, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { Link, useLocale } from "@/i18n/client";
import type { Locale } from "@/i18n/locale";
import { fits } from "@/lib/match";
import { Photo } from "./photo";
import { PlaceField, type Place } from "./place-field";
import { Select, type Option } from "./select";
import { Sheet } from "./sheet";
import "@/app/styles/filters.css";

export type Filters = { q: string; kota: string; lama: string; urut: string };

const ordersIn = ({ t }: Locale): Option[] => [
  { value: "", label: t("Pilihan kami", "Our picks"), icon: <Star /> },
  { value: "murah", label: t("Harga terendah", "Lowest price"), icon: <ArrowDownNarrowWide /> },
  { value: "mahal", label: t("Harga tertinggi", "Highest price"), icon: <ArrowDownWideNarrow /> },
  { value: "singkat", label: t("Paling singkat", "Shortest trip"), icon: <Clock /> },
];

type Props = {
  value: Filters; cities: Option[]; lengths: Option[]; places: Place[];
  /** Paket yang cocok dengan kata pencariannya, untuk menghitung hasil sebelum saringannya dipakai. */
  pool: { cities: readonly string[]; days: number }[];
};

export function PackageFilters({ value, cities, lengths, places, pool }: Props) {
  const say = useLocale(), { t, to } = say, orders = ordersIn(say);
  const send = (_: string, form: HTMLFormElement | null) => form?.requestSubmit();
  const [open, setOpen] = useState(false), [turn, setTurn] = useState(0);
  const used = [value.kota, value.lama, value.urut].filter(Boolean).length;
  return (
    <>
      <Form action={to("/paket")} role="search" aria-label={t("Saring paket", "Filter packages")} className="filters plate max-md:rounded-none max-md:shadow-none">
        <PlaceField value={value.q} places={places} className="filters-word" />
        <Select label={t("Kota", "City")} name="kota" options={cities} value={value.kota} onPick={send} className="max-md:hidden" />
        <Select label={t("Lama perjalanan", "Trip length")} name="lama" options={lengths} value={value.lama} onPick={send} className="max-md:hidden" />
        <Select label={t("Urutkan", "Sort by")} name="urut" options={orders} value={value.urut} onPick={send} className="max-md:hidden" />
        <button className="btn btn-main min-h-14 max-md:hidden"><Search aria-hidden className="size-5" />{t("Cari", "Search")}</button>
        <button type="button" aria-haspopup="dialog" onClick={() => { setTurn(turn + 1); setOpen(true); }} className="btn btn-plain px-4 md:hidden">
          <SlidersHorizontal aria-hidden className="size-5 max-[22.5rem]:hidden" />{t("Saring", "Filter")}{used > 0 && <span className="filters-used">{used}<span className="sr-only"> {t("dipakai", "in use")}</span></span>}
        </button>
      </Form>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("Saring paket", "Filter packages")}>
        <FilterForm key={turn} value={value} cities={cities} lengths={lengths} pool={pool} onSend={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

/** Isi laci saringan di HP. Tombolnya menyebut berapa paket yang akan tampil. */
function FilterForm({ value, cities, lengths, pool, onSend }: Pick<Props, "value" | "cities" | "lengths" | "pool"> & { onSend: () => void }) {
  const say = useLocale(), { t, to, field, many } = say, orders = ordersIn(say);
  const form = useRef<HTMLFormElement>(null);
  const [kota, setKota] = useState(value.kota), [lama, setLama] = useState(value.lama), [urut, setUrut] = useState(value.urut);
  const count = pool.filter((p) => fits(p, kota, lama)).length;
  const reset = () => { setKota(""); setLama(""); setUrut(""); };
  return (
    <Form ref={form} action={to("/paket")} scroll={false} onSubmit={onSend} className="contents">
      {value.q && <input type="hidden" name="q" value={value.q} />}
      <div className="drawer-body">
        <fieldset>
          <legend className="drawer-title">{t("Kota", "City")}</legend>
          <div className="pick-windows">
            {cities.filter((c) => c.photo).map((c) => (
              <label key={c.value} className="pick-window">
                {/* Menekan kota yang sudah dipilih melepasnya lagi. */}
                <input type="checkbox" {...field("kota", c.value)} checked={kota === c.value} onChange={(e) => setKota(e.target.checked ? c.value : "")} className="sr-only" />
                <span className="pane"><Photo id={c.photo!} alt="" sizes="33vw" /><Check aria-hidden className="pick-tick" /></span>
                <b>{c.label}</b>
              </label>
            ))}
          </div>
        </fieldset>
        <Choices title={t("Lama perjalanan", "Trip length")} name="lama" options={lengths} value={lama} onPick={setLama} />
        <Choices title={t("Urutkan", "Sort by")} name="urut" options={orders} value={urut} onPick={setUrut} />
      </div>
      <div className="drawer-foot">
        <button type="button" onClick={reset} disabled={!kota && !lama && !urut} className="btn btn-plain px-5">{t("Hapus", "Clear")}</button>
        <button disabled={!count} className="btn btn-main flex-1">{count ? `${t("Lihat", "See")} ${many(count, "paket", "package")}` : t("Tidak ada yang cocok", "No matches")}</button>
      </div>
    </Form>
  );
}

function Choices({ title, name, options, value, onPick }: { title: string; name: string; options: Option[]; value: string; onPick: (value: string) => void }) {
  const { field } = useLocale();
  return (
    <fieldset>
      <legend className="drawer-title">{title}</legend>
      <div className="picks">
        {options.map((o) => (
          <label key={o.value} className="pick">
            <input type="radio" {...field(name, o.value)} checked={value === o.value} onChange={() => onPick(o.value)} className="sr-only" />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Saringan yang sedang dipakai, masing-masing bisa dilepas. Hanya di HP, karena di layar lebar pilihannya terlihat di papan atas. */
export function ActiveFilters({ value, cities, lengths }: { value: Filters; cities: Option[]; lengths: Option[] }) {
  const say = useLocale(), { t } = say;
  const without = (key: keyof Filters) => {
    const rest = new URLSearchParams(Object.entries(value).filter(([k, v]) => v && k !== key)).toString();
    return rest ? `/paket?${rest}` : "/paket";
  };
  const on = ([["kota", cities], ["lama", lengths], ["urut", ordersIn(say)]] as const).flatMap(([key, options]) => {
    const o = options.find((o) => o.value && o.value === value[key]);
    return o ? [{ key, label: o.label }] : [];
  });
  return on.map((f) => <Link key={f.key} href={without(f.key)} scroll={false} aria-label={`${t("Lepas saringan", "Remove filter")} ${f.label}`} className="filters-on md:hidden">{f.label}<X aria-hidden className="size-4" /></Link>);
}
