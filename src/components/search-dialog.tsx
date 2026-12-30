"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { MapPinned, MessageSquareText, Search, TicketsPlane, TrainFront, X } from "lucide-react";
import type { DestinationSlug } from "@/content/destinations";
import { hasAll, Marked, plain, wordsOf } from "@/lib/match";
import type { PhotoId } from "@/scene/places";
import { Photo } from "./photo";
import { OptionFace, type Option } from "./select";

export type SearchIndex = {
  cities: { slug: DestinationSlug; name: string; kanji: string; note: string; photo: PhotoId; fare?: string }[];
  places: { name: string; note: string; photo: PhotoId; city: DestinationSlug; cityName: string }[];
  packages: { slug: string; name: string; note: string; route: string; cities: string; days: number; price: string; photo: PhotoId; plan: { title: string; text: string }[] }[];
};

type Hit = Omit<Option, "value"> & { href: string };
type Group = { title: string; hits: Hit[]; windows?: boolean };

const pages: (Hit & { words: string })[] = [
  { href: "/rencana", label: "Susun rute sendiri", note: "Atur hari di tiap kota dan lihat perkiraan biayanya", icon: <MapPinned />, words: "rencana biaya peta itinerary jadwal kereta" },
  { href: "/destinasi", label: "Pilih bulan berangkat", note: "Musim terbaik untuk tiap kota", icon: <TrainFront />, words: "sakura musim cuaca kota destinasi salju gugur maple" },
  { href: "/akun", label: "Perjalanan saya", note: "Tiket, pembayaran, dan paket tersimpan", icon: <TicketsPlane />, words: "akun pesanan bayar batal tiket simpan ulasan" },
  { href: "/kontak", label: "Tanya kami", note: "Kirim kartu pos, telepon, atau Instagram", icon: <MessageSquareText />, words: "kontak bantuan alamat jam layanan rombongan visa" },
];

/** Nama yang diawali kata pencarian tampil lebih dulu. */
const rank = (name: string, words: string[]) => (plain(name).startsWith(words[0]!) ? 0 : hasAll(name, words) ? 1 : 2);

function find(index: SearchIndex, query: string): Group[] {
  const words = wordsOf(query);
  const cityHit = (c: SearchIndex["cities"][number]): Hit => ({ href: `/destinasi/${c.slug}`, label: c.name, kanji: c.kanji, note: c.note, side: c.fare && `mulai ${c.fare}`, photo: c.photo });
  const tripHit = (p: SearchIndex["packages"][number]): Hit => {
    const day = words.length && !hasAll(`${p.name} ${p.cities}`, words) ? p.plan.findIndex((d) => hasAll(`${d.title} ${d.text}`, words)) : -1;
    return { href: `/paket/${p.slug}`, label: p.name, note: day >= 0 ? `Hari ${day + 1}: ${p.plan[day]!.title}` : `${p.route}, ${p.days} hari`, side: p.price, photo: p.photo };
  };
  if (!words.length) return [{ title: "Kota", hits: index.cities.map(cityHit), windows: true }, { title: "Halaman", hits: pages }];
  const cities = index.cities.filter((c) => hasAll(`${c.name} ${c.note}`, words) || c.kanji.includes(query.trim())).sort((a, b) => rank(a.name, words) - rank(b.name, words));
  const places = index.places.filter((p) => hasAll(`${p.name} ${p.note} ${p.cityName}`, words)).sort((a, b) => rank(a.name, words) - rank(b.name, words)).slice(0, 5);
  const trips = index.packages.filter((p) => hasAll([p.name, p.note, p.cities, ...p.plan.flatMap((d) => [d.title, d.text])].join(" "), words)).sort((a, b) => rank(a.name, words) - rank(b.name, words));
  return [
    { title: "Kota", hits: cities.map(cityHit) },
    { title: "Tempat", hits: places.map((p) => ({ href: `/destinasi/${p.city}#tempat`, label: p.name, note: p.note, side: p.cityName, photo: p.photo })) },
    { title: "Paket", hits: trips.slice(0, 5).map(tripHit) },
    { title: "Halaman", hits: pages.filter((p) => hasAll(`${p.label} ${p.note} ${p.words}`, words)) },
  ].filter((g) => g.hits.length);
}

/** Pencarian untuk seluruh web: kota, tempat wisata, paket sampai isi harinya, dan halaman. */
export function SearchDialog({ fetchIndex, onClose }: { fetchIndex: () => Promise<SearchIndex>; onClose: () => void }) {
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
    fetchIndex().then((i) => on && setIndex(i), () => on && setIndex("gagal"));
    return () => { on = false; page.overflow = page.scrollbarGutter = ""; };
  }, [fetchIndex]);

  const words = useMemo(() => wordsOf(query), [query]);
  const groups = useMemo(() => (index && index !== "gagal" ? find(index, query) : []), [index, query]);
  const flat = groups.flatMap((g) => g.hits), active = Math.min(at, flat.length - 1);
  useEffect(() => { list.current?.querySelector("[data-at]")?.scrollIntoView({ block: "nearest" }); }, [active]);

  const leave = () => box.current?.close();
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Enter" && flat[active]) { e.preventDefault(); leave(); return router.push(flat[active].href); }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !flat.length) return;
    e.preventDefault();
    setAt((active + step + flat.length) % flat.length);
  };

  let n = -1;
  return (
    <dialog ref={box} aria-label="Cari di NipponVibes" onClose={onClose} onClick={(e) => e.target === e.currentTarget && leave()} data-lenis-prevent className="search-dialog">
      <div className="search-inner">
        <div className="search-bar">
          <Search aria-hidden className="size-6 shrink-0 text-red" />
          <input
            autoFocus type="text" inputMode="search" enterKeyHint="go" autoComplete="off" spellCheck={false} role="combobox" aria-expanded={flat.length > 0} aria-controls={`${id}-d`} aria-autocomplete="list"
            aria-activedescendant={flat.length ? `${id}-${active}` : undefined} aria-label="Kota, tempat, atau paket" placeholder="Kota, tempat, atau paket"
            value={query} onChange={(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown={keys}
          />
          <button type="button" aria-label="Tutup pencarian" onClick={leave} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-mist"><X aria-hidden className="size-5" /></button>
        </div>
        <div ref={list} id={`${id}-d`} role="listbox" aria-label="Hasil pencarian" className="search-results">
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
        {index === "gagal" && <p className="search-empty">Pencarian belum bisa dimuat. Tutup lalu buka lagi, atau <Link href="/paket" onClick={leave} className="link">lihat semua paket</Link>.</p>}
        {index && index !== "gagal" && !flat.length && <p role="status" className="search-empty">Tidak ada yang cocok dengan “{query.trim()}”. Coba nama kota atau tempatnya, atau <Link href="/kontak" onClick={leave} className="link">tanyakan ke kami</Link>.</p>}
        <p aria-live="polite" className="sr-only">{words.length > 0 && flat.length > 0 && `${flat.length} hasil`}</p>
      </div>
    </dialog>
  );
}
