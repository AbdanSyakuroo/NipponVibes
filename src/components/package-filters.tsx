"use client";

import Form from "next/form";
import { ArrowDownNarrowWide, ArrowDownWideNarrow, Clock, Search, Star } from "lucide-react";
import { PlaceField, type Place } from "./place-field";
import { Select, type Option } from "./select";

export type Filters = { q: string; kota: string; lama: string; urut: string };

const orders: Option[] = [
  { value: "", label: "Pilihan kami", icon: <Star /> },
  { value: "murah", label: "Harga terendah", icon: <ArrowDownNarrowWide /> },
  { value: "mahal", label: "Harga tertinggi", icon: <ArrowDownWideNarrow /> },
  { value: "singkat", label: "Paling singkat", icon: <Clock /> },
];

export function PackageFilters({ value, cities, lengths, places }: { value: Filters; cities: Option[]; lengths: Option[]; places: Place[] }) {
  const send = (_: string, form: HTMLFormElement | null) => form?.requestSubmit();
  return (
    <Form action="/paket" role="search" aria-label="Saring paket" className="plate grid grid-cols-2 gap-1.5 p-2.5 text-ink lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
      <PlaceField value={value.q} places={places} className="col-span-2 lg:col-span-1" />
      <Select label="Kota" name="kota" options={cities} value={value.kota} onPick={send} />
      <Select label="Lama perjalanan" name="lama" options={lengths} value={value.lama} onPick={send} />
      <Select label="Urutkan" name="urut" options={orders} value={value.urut} onPick={send} />
      <button className="btn btn-main min-h-14"><Search aria-hidden className="size-5" />Cari</button>
    </Form>
  );
}
