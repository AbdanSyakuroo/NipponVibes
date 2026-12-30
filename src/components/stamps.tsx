"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { destinations, getDestination, type DestinationSlug } from "@/content/destinations";

// Stempel stasiun: di Jepang tiap stasiun punya cap sendiri yang bisa dikumpulkan. Koleksinya disimpan di perangkat pengunjung.

const KEY = "stempel";
type Collection = Partial<Record<DestinationSlug, string>>;
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  addEventListener("storage", notify);
  return () => { listeners.delete(notify); removeEventListener("storage", notify); };
};
const read = () => localStorage.getItem(KEY) ?? "{}";
const parse = (text: string): Collection => { try { return JSON.parse(text) as Collection; } catch { return {}; } };
const save = (all: Collection) => {
  localStorage.setItem(KEY, JSON.stringify(all));
  listeners.forEach((notify) => notify());
};

const mirror = (d: string) => <><path d={d} /><path d={d} transform="matrix(-1 0 0 1 100 0)" /></>;

/** Lambang tiap kota: menara, persimpangan, torii, rusa, dan dua macam kastil. */
const marks: Record<DestinationSlug, React.ReactNode> = {
  urayasu: <><path d="M45.5 41 50 21l4.5 20v37h-9z" />{mirror("M31 53l4.5-15L40 53v25h-9z")}<path d="M39 61h22v17h-6v-6a5 5 0 0 0-10 0v6h-6z" /></>,
  tokyo: <><path d="M49 20h2v11h-2zM50 29c-1 21-8 37-17 50h8l9-17 9 17h8C58 66 51 50 50 29z" /><path d="M42.5 51h15v4h-15zM38 63h24v3.5H38z" /></>,
  shibuya: <>{[0, 90, 180, 270].map((r) => <path key={r} transform={`rotate(${r} 50 50)`} d="M37 21h4v13h-4zm7.3 0h4v13h-4zm7.3 0h4v13h-4zm7.3 0h4v13h-4z" />)}<path d="M40 43l3-3 17 17-3 3zm7-5l3-3 12 12-3 3zM35 50l3-3 12 12-3 3z" /></>,
  kyoto: <><path d="M20 32q30-6 60 0l-1 7.5q-29-5.5-58 0zM27 46h46v5H27zM47.5 39h5v8h-5z" />{mirror("M32 39l-3 40h6.5l2-40z")}</>,
  nara: <><path d="M50 81c-6 0-9-8-9-16 0-6-3-8-7-12 5-.5 9 .5 11 3h10c2-2.5 6-3.5 11-3-4 4-7 6-7 12 0 8-3 16-9 16z" /><g fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">{mirror("M45 54c-5-7-8-14-7-26M38.5 41l-8-6M41 47.5l-9-2")}</g></>,
  osaka: <><path d="M50 19 38 31h24zM34 32h32l6 8H28zM37 41h26v7H37zM30 49h40l7 9H23zM33 59h34v7H33zM28 68h44l6 12H22z" /></>,
};

/** Cap bundar dengan nama kota dan tanggal saat stempelnya diambil. */
function Stamp({ slug, date }: { slug: DestinationSlug; date?: string }) {
  const id = `cap-${slug}`;
  return (
    <svg viewBox="0 0 160 160" aria-hidden className="size-full" fill="currentColor">
      <defs><path id={id} d="M80 80m-59 0a59 59 0 1 1 118 0a59 59 0 1 1-118 0" /></defs>
      <circle cx="80" cy="80" r="76" fill="none" stroke="currentColor" strokeWidth="4" /><circle cx="80" cy="80" r="49" fill="none" stroke="currentColor" strokeWidth="2" />
      <g transform="translate(35 34) scale(0.9)">{marks[slug]}</g>
      <g className="font-display" fontSize="15.5" fontWeight="600" textAnchor="middle">
        <text><textPath href={`#${id}`} startOffset="25%">Stasiun {getDestination(slug)!.name}</textPath></text>
        <text fontSize="13.5" transform="rotate(180 80 80)"><textPath href={`#${id}`} startOffset="25%">{date ?? "NipponVibes"}</textPath></text>
      </g>
    </svg>
  );
}

const useStamps = () => parse(useSyncExternalStore(subscribe, read, () => "{}"));

/** Satu cap kecil yang menuju halaman kotanya. */
function SmallStamp({ slug, date }: { slug: DestinationSlug; date?: string }) {
  const { name, color } = getDestination(slug)!;
  return <Link href={`/destinasi/${slug}`} aria-label={`${name}, ${date ? "sudah dicap" : "belum dicap"}`} data-got={date ? "" : undefined} style={{ color }} className="stamp-small"><Stamp slug={slug} date={date} /></Link>;
}

/** Seluruh koleksi, di halaman akun. */
export function StampBook() {
  const got = useStamps(), count = Object.keys(got).length;
  return (
    <>
      <p role="status" className="mt-4 text-slate">{count === destinations.length ? "Lengkap! Keenam kota sudah Anda singgahi." : `${count} dari ${destinations.length} terkumpul. Tiap halaman kota punya cap sendiri yang bisa ditekan.`}</p>
      <ul className="stamp-book">{destinations.map(({ slug }) => <li key={slug}><SmallStamp slug={slug} date={got[slug]} /></li>)}</ul>
    </>
  );
}

/** Kartu stempel di halaman satu kota, beserta kota lain yang belum dicap. */
export function StampCard({ slug }: { slug: DestinationSlug }) {
  const got = useStamps(), count = Object.keys(got).length;
  const { name, color } = getDestination(slug)!, date = got[slug];
  const press = () => save({ ...got, [slug]: new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date()).replaceAll("/", ".") });

  return (
    <section aria-labelledby="stempel" className="stamps">
      <button type="button" onClick={press} disabled={!!date} data-got={date ? "" : undefined} style={{ color }} className="stamp" aria-label={date ? `Stempel ${name}, diambil ${date}` : `Ambil stempel ${name}`}>
        <Stamp slug={slug} date={date} />
      </button>
      <div>
        <h2 id="stempel" className="text-xl">Stempel stasiun</h2>
        <p role="status" className="mt-1 text-slate">{!date ? "Tekan capnya untuk memulai koleksi." : count === destinations.length ? "Lengkap! Keenam kota sudah Anda singgahi." : `${count} dari ${destinations.length} terkumpul. Singgah di kota lain untuk melengkapinya.`}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {destinations.filter((d) => d.slug !== slug).map((d) => <li key={d.slug} className="w-12"><SmallStamp slug={d.slug} date={got[d.slug]} /></li>)}
        </ul>
      </div>
    </section>
  );
}
