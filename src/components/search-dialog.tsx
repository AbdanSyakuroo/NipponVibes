"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { MapPinned, MessageSquareText, Search, TicketsPlane, TrainFront, X } from "lucide-react";
import type { DestinationSlug } from "@/content/cities";
import { Link, useLocale } from "@/i18n/client";
import type { Locale } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import { hasAll, Marked, plain, wordsOf } from "@/lib/match";
import type { PhotoId } from "@/scene/places";
import { Photo } from "./photo";
import { OptionFace, type Option } from "./select";
import "@/app/styles/search.css";

export type SearchIndex = {
  cities: { slug: DestinationSlug; name: string; kanji: string; note: string; photo: PhotoId; fare?: string }[];
  places: { name: string; note: string; photo: PhotoId; city: DestinationSlug; cityName: string }[];
  packages: { slug: string; name: string; note: string; route: string; cities: string; days: number; price: string; photo: PhotoId; plan: { title: string; text: string }[] }[];
};

type Hit = Omit<Option, "value"> & { href: string };
type Group = { title: string; hits: Hit[]; windows?: boolean };

/** Halaman yang ikut dicari. words: kata lain yang mungkin diketik pengunjung. */
const pagesIn = ({ t }: Locale): (Hit & { words: string })[] => [
  { href: "/rencana", label: t("Susun rute sendiri", "Plan your own route"), note: t("Atur hari di tiap kota dan lihat perkiraan biayanya", "Set the days in each city and see the estimated cost"), icon: <MapPinned />, words: t("rencana biaya peta itinerary jadwal kereta", "planner budget price map itinerary schedule train") },
  { href: "/destinasi", label: t("Pilih bulan berangkat", "Choose a departure month"), note: t("Musim terbaik untuk tiap kota", "The best season for each city"), icon: <TrainFront />, words: t("sakura musim cuaca kota destinasi salju gugur maple", "sakura cherry blossom weather destinations snow autumn maple when") },
  { href: "/akun", label: t("Perjalanan saya", "My trips"), note: t("Tiket, pembayaran, dan paket tersimpan", "Tickets, payments and saved packages"), icon: <TicketsPlane />, words: t("akun pesanan bayar batal tiket simpan ulasan", "account booking pay cancel favourites reviews") },
  { href: "/kontak", label: t("Tanya kami", "Ask us"), note: t("Kirim kartu pos, telepon, atau Instagram", "Send a postcard, call, or use Instagram"), icon: <MessageSquareText />, words: t("kontak bantuan alamat jam layanan rombongan visa", "contact help support address opening hours group visa") },
];

/** Nama yang diawali kata pencarian tampil lebih dulu. */
const rank = (name: string, words: string[]) => (plain(name).startsWith(words[0]!) ? 0 : hasAll(name, words) ? 1 : 2);

function find(index: SearchIndex, query: string, say: Locale): Group[] {
  const { t, many } = say, words = wordsOf(query), pages = pagesIn(say);
  const cityHit = (c: SearchIndex["cities"][number]): Hit => ({ href: `/destinasi/${c.slug}`, label: c.name, kanji: c.kanji, note: c.note, side: c.fare && `${t("mulai", "from")} ${c.fare}`, photo: c.photo });
  const tripHit = (p: SearchIndex["packages"][number]): Hit => {
    const day = words.length && !hasAll(`${p.name} ${p.cities}`, words) ? p.plan.findIndex((d) => hasAll(`${d.title} ${d.text}`, words)) : -1;
    return { href: `/paket/${p.slug}`, label: p.name, note: day >= 0 ? `${t("Hari", "Day")} ${day + 1}: ${p.plan[day]!.title}` : `${p.route}, ${many(p.days, "hari", "day")}`, side: p.price, photo: p.photo };
  };
  if (!words.length) return [{ title: t("Kota", "Cities"), hits: index.cities.map(cityHit), windows: true }, { title: t("Halaman", "Pages"), hits: pages }];
  const cities = index.cities.filter((c) => hasAll(`${c.name} ${c.note}`, words) || c.kanji.includes(query.trim())).sort((a, b) => rank(a.name, words) - rank(b.name, words));
  const places = index.places.filter((p) => hasAll(`${p.name} ${p.note} ${p.cityName}`, words)).sort((a, b) => rank(a.name, words) - rank(b.name, words)).slice(0, 5);
  const trips = index.packages.filter((p) => hasAll([p.name, p.note, p.cities, ...p.plan.flatMap((d) => [d.title, d.text])].join(" "), words)).sort((a, b) => rank(a.name, words) - rank(b.name, words));
  return [
    { title: t("Kota", "Cities"), hits: cities.map(cityHit) },
    { title: t("Tempat", "Places"), hits: places.map((p) => ({ href: `/destinasi/${p.city}#tempat`, label: p.name, note: p.note, side: p.cityName, photo: p.photo })) },
    { title: t("Paket", "Packages"), hits: trips.slice(0, 5).map(tripHit) },
    { title: t("Halaman", "Pages"), hits: pages.filter((p) => hasAll(`${p.label} ${p.note} ${p.words}`, words)) },
  ].filter((g) => g.hits.length);
}

/** Pencarian untuk seluruh web: kota, tempat wisata, paket sampai isi harinya, dan halaman. */
export function SearchDialog({ fetchIndex, onClose }: { fetchIndex: (lang: Lang) => Promise<SearchIndex>; onClose: () => void }) {
  const say = useLocale(), { lang, t, to, many } = say;
  const id = useId(), router = useRouter();
  const box = useRef<HTMLDialogElement>(null), list = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<SearchIndex | "gagal" | null>(null);
  const [query, setQuery] = useState(""), [at, setAt] = useState(0);

  useEffect(() => {
    const page = document.documentElement.style;
    box.current!.showModal();
    // Tempat bilah gulir tetap disediakan, supaya halaman di belakangnya tidak bergeser.
    if (innerWidth > document.documentElement.clientWidth) page.scrollbarGutter = "stable";
    page.overflow = "hidden";
    let on = true;
    fetchIndex(lang).then((i) => on && setIndex(i), () => on && setIndex("gagal"));
    return () => { on = false; page.overflow = page.scrollbarGutter = ""; };
  }, [fetchIndex, lang]);

  const words = useMemo(() => wordsOf(query), [query]);
  const groups = useMemo(() => (index && index !== "gagal" ? find(index, query, say) : []), [index, query, say]);
  const flat = groups.flatMap((g) => g.hits), active = Math.min(at, flat.length - 1);
  useEffect(() => { list.current?.querySelector("[data-at]")?.scrollIntoView({ block: "nearest" }); }, [active]);

  const leave = () => box.current?.close();
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Enter" && flat[active]) { e.preventDefault(); leave(); return router.push(to(flat[active].href)); }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !flat.length) return;
    e.preventDefault();
    setAt((active + step + flat.length) % flat.length);
  };

  let n = -1;
  return (
    <dialog ref={box} aria-label={t("Cari di NipponVibes", "Search NipponVibes")} onClose={onClose} onClick={(e) => e.target === e.currentTarget && leave()} data-lenis-prevent className="search-dialog">
      <div className="search-inner">
        <div className="search-bar">
          <Search aria-hidden className="size-6 shrink-0 text-red" />
          <input
            autoFocus type="text" inputMode="search" enterKeyHint="go" autoComplete="off" spellCheck={false} role="combobox" aria-expanded={flat.length > 0} aria-controls={`${id}-d`} aria-autocomplete="list"
            aria-activedescendant={flat.length ? `${id}-${active}` : undefined} aria-label={t("Kota, tempat, atau paket", "City, place or package")} placeholder={t("Kota, tempat, atau paket", "City, place or package")}
            value={query} onChange={(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown={keys}
          />
          <button type="button" aria-label={t("Tutup pencarian", "Close search")} onClick={leave} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-mist"><X aria-hidden className="size-5" /></button>
        </div>
        <div ref={list} id={`${id}-d`} role="listbox" aria-label={t("Hasil pencarian", "Search results")} className="search-results">
          {groups.map((g) => (
            <div key={g.title} role="group" aria-label={g.title} className="search-group">
              <p aria-hidden className="search-title">{g.title}</p>
              <div className={g.windows ? "search-windows" : undefined}>
                {g.hits.map((h) => {
                  const i = ++n;
                  return (
                    <Link key={h.href + h.label} id={`${id}-${i}`} role="option" tabIndex={-1} aria-selected={i === active} data-at={i === active || undefined} href={h.href} onClick={leave} onPointerMove={() => i !== active && setAt(i)} className={g.windows ? "search-window" : "option"}>
                      {g.windows
                        ? <><span className="pane"><Photo id={h.photo!} alt="" sizes="220px" /></span><span className="option-name"><b>{h.label}</b> <span lang="ja">{h.kanji}</span></span></>
                        : <OptionFace {...h} label={<Marked text={h.label} words={words} />} />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {index === "gagal" && <p className="search-empty">{t("Pencarian belum bisa dimuat. Tutup lalu buka lagi, atau", "Search could not load. Close it and open it again, or")} <Link href="/paket" onClick={leave} className="link">{t("lihat semua paket", "see all packages")}</Link>.</p>}
        {index && index !== "gagal" && !flat.length && <p role="status" className="search-empty">{t("Tidak ada yang cocok dengan", "Nothing matches")} “{query.trim()}”. {t("Coba nama kota atau tempatnya, atau", "Try the name of a city or place, or")} <Link href="/kontak" onClick={leave} className="link">{t("tanyakan ke kami", "ask us")}</Link>.</p>}
        <p aria-live="polite" className="sr-only">{words.length > 0 && flat.length > 0 && many(flat.length, "hasil", "result")}</p>
      </div>
    </dialog>
  );
}
