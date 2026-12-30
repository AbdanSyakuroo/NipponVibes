import Form from "next/form";
import { CalendarDays, CalendarRange, MapPinned, Search } from "lucide-react";
import { destinations, type DestinationSlug } from "@/content/destinations";
import type { ListedPackage } from "@/lib/packages";
import { rupiah } from "@/lib/format";
import { Select, type Option } from "./select";

const plenty = (n: number) => `${n} paket`;

/** Isi dropdown, dengan harga dan jumlah paket yang sebenarnya. */
export function choicesOf(packages: Pick<ListedPackage, "cities" | "days" | "price">[]): { cities: Option[]; lengths: Option[] } {
  const fare = (slug: DestinationSlug) => { const all = packages.filter((p) => p.cities.includes(slug)).map((p) => p.price); return all.length ? rupiah(Math.min(...all)) : "Belum ada"; };
  return {
    cities: [
      { value: "", label: "Semua kota", side: plenty(packages.length), icon: <MapPinned /> },
      ...destinations.map((d) => ({ value: d.slug, label: d.name, kanji: d.kanji, note: "Harga mulai", side: fare(d.slug), photo: d.cover.id })),
    ],
    lengths: [
      { value: "", label: "Berapa pun", side: plenty(packages.length), icon: <CalendarRange /> },
      { value: "pendek", label: "4–5 hari", side: plenty(packages.filter((p) => p.days <= 5).length), icon: <CalendarDays /> },
      { value: "panjang", label: "6 hari ke atas", side: plenty(packages.filter((p) => p.days > 5).length), icon: <CalendarDays /> },
    ],
  };
}

/** Pencarian singkat di beranda, langsung ke daftar paket yang sudah tersaring. Di HP cukup memilih kota, supaya keretanya tidak tertutup. */
export function SearchPlate({ packages }: { packages: ListedPackage[] }) {
  const { cities, lengths } = choicesOf(packages);
  return (
    <Form action="/paket" role="search" aria-label="Cari paket" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 xs:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <Select label="Ke mana?" name="kota" options={cities} value="" />
      <Select label="Berapa lama?" name="lama" options={lengths} value="" className="max-xs:hidden" />
      <button aria-label="Cari paket" className="btn btn-main min-h-14 px-5"><Search aria-hidden className="size-5" />Cari</button>
    </Form>
  );
}
