import Form from "next/form";
import { CalendarDays, CalendarRange, MapPinned, Search } from "lucide-react";
import type { DestinationSlug } from "@/content/cities";
import { destinations } from "@/content/destinations";
import { getLocale } from "@/i18n/server";
import type { Locale } from "@/i18n/locale";
import type { ListedPackage } from "@/lib/packages";
import { Select, type Option } from "./select";

/** Isi dropdown, dengan harga dan jumlah paket yang sebenarnya. */
export function choicesOf(packages: Pick<ListedPackage, "cities" | "days" | "price">[], { lang, t, many, rupiah }: Locale): { cities: Option[]; lengths: Option[] } {
  const plenty = (n: number) => many(n, "paket", "package");
  const fare = (slug: DestinationSlug) => { const all = packages.filter((p) => p.cities.includes(slug)).map((p) => p.price); return all.length ? rupiah(Math.min(...all)) : t("Belum ada", "None yet"); };
  return {
    cities: [
      { value: "", label: t("Semua kota", "All cities"), side: plenty(packages.length), icon: <MapPinned /> },
      ...destinations[lang].map((d) => ({ value: d.slug, label: d.name, kanji: d.kanji, note: t("Harga mulai", "Prices from"), side: fare(d.slug), photo: d.cover.id })),
    ],
    lengths: [
      { value: "", label: t("Berapa pun", "Any length"), side: plenty(packages.length), icon: <CalendarRange /> },
      { value: "pendek", label: t("4–5 hari", "4–5 days"), side: plenty(packages.filter((p) => p.days <= 5).length), icon: <CalendarDays /> },
      { value: "panjang", label: t("6 hari ke atas", "6 days or more"), side: plenty(packages.filter((p) => p.days > 5).length), icon: <CalendarDays /> },
    ],
  };
}

/** Pencarian singkat di beranda, langsung ke daftar paket yang sudah tersaring. Di HP cukup memilih kota, supaya keretanya tidak tertutup. */
export async function SearchPlate({ packages }: { packages: ListedPackage[] }) {
  const say = await getLocale(), { t, to } = say, { cities, lengths } = choicesOf(packages, say);
  return (
    <Form action={to("/paket")} role="search" aria-label={t("Cari paket", "Find a package")} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 min-[30rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <Select label={t("Ke mana?", "Where to?")} name="kota" options={cities} value="" />
      <Select label={t("Berapa lama?", "How long?")} name="lama" options={lengths} value="" className="max-[30rem]:hidden" />
      <button aria-label={t("Cari paket", "Find a package")} className="btn btn-main min-h-14 px-5"><Search aria-hidden className="size-5" /><span className="max-[22.5rem]:hidden">{t("Cari", "Search")}</span></button>
    </Form>
  );
}
