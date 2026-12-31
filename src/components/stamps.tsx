"use client";

import { useSyncExternalStore } from "react";
import { cities, getCity, type DestinationSlug } from "@/content/cities";
import { Link, useLocale } from "@/i18n/client";
import { stampDate } from "@/lib/format";
import { sound } from "@/sound/sound";
import "@/app/styles/stamps.css";

// Stempel stasiun: di Jepang tiap stasiun punya cap sendiri yang bisa dikumpulkan. Koleksinya disimpan di perangkat pengunjung.

const KEY = "stempel";
type Collection = Partial<Record<DestinationSlug, string>>;
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  addEventListener("storage", notify);
  return () => { listeners.delete(notify); removeEventListener("storage", notify); };
};
/** Pengganti sementara kalau browser melarang situs menyimpan data. */
let unsaved = "{}";
const read = () => { try { return localStorage.getItem(KEY) ?? "{}"; } catch { return unsaved; } };
const parse = (text: string): Collection => { try { return (JSON.parse(text) as Collection | null) ?? {}; } catch { return {}; } };
const save = (all: Collection) => {
  unsaved = JSON.stringify(all);
  try { localStorage.setItem(KEY, unsaved); } catch { /* Tetap terkumpul selama halamannya terbuka. */ }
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
export function Stamp({ slug, date }: { slug: DestinationSlug; date?: string }) {
  const { t } = useLocale(), { name } = getCity(slug)!, id = `cap-${slug}`;
  return (
    <svg viewBox="0 0 160 160" aria-hidden className="size-full" fill="currentColor">
      <defs><path id={id} d="M80 80m-59 0a59 59 0 1 1 118 0" /><path id={`${id}-bawah`} d="M80 80m-69.5 0a69.5 69.5 0 1 0 139 0" /></defs>
      <circle cx="80" cy="80" r="76" fill="none" stroke="currentColor" strokeWidth="4" /><circle cx="80" cy="80" r="49" fill="none" stroke="currentColor" strokeWidth="2" />
      <g transform="translate(35 34) scale(0.9)">{marks[slug]}</g>
      <g className="font-display" fontSize="15.5" fontWeight="600" textAnchor="middle">
        <text><textPath href={`#${id}`} startOffset="50%">{t(`Stasiun ${name}`, `${name} Station`)}</textPath></text>
        <text fontSize="13.5"><textPath href={`#${id}-bawah`} startOffset="50%">{date ?? "NipponVibes"}</textPath></text>
      </g>
    </svg>
  );
}

const useStamps = () => parse(useSyncExternalStore(subscribe, read, () => "{}"));

/** Satu cap kecil yang menuju halaman kotanya. named: nama kotanya ditulis di bawah cap. */
function SmallStamp({ slug, date, named }: { slug: DestinationSlug; date?: string; named?: boolean }) {
  const { t } = useLocale(), { name, color } = getCity(slug)!;
  return (
    <Link href={`/destinasi/${slug}`} aria-label={`${name}, ${date ? t("sudah dicap", "stamped") : t("belum dicap", "not stamped yet")}`} data-got={date ? "" : undefined} className={named ? "stamp-link" : ""}>
      <span data-got={date ? "" : undefined} style={{ color }} className="stamp-small"><Stamp slug={slug} date={date} /></span>
      {named && <span aria-hidden className="stamp-name"><b>{name}</b>{date ? "" : t("Belum dicap", "No stamp yet")}</span>}
    </Link>
  );
}

/** Seluruh koleksi, di halaman akun: buku paspor yang terbuka, tiga kota di tiap halamannya. */
export function StampBook() {
  const { t } = useLocale();
  const got = useStamps(), count = Object.keys(got).length;
  return (
    <>
      <p role="status" className="mt-4 text-slate">{count === cities.length ? t("Lengkap! Keenam kota sudah Anda singgahi.", "Complete! You have visited all six cities.") : t(`${count} dari ${cities.length} terkumpul. Tiap halaman kota punya cap sendiri yang bisa ditekan.`, `${count} of ${cities.length} collected. Each city page has its own stamp to press.`)}</p>
      <ul className="stamp-book">{cities.map(({ slug }) => <li key={slug}><SmallStamp slug={slug} date={got[slug]} named /></li>)}</ul>
    </>
  );
}

/** Kartu stempel di halaman satu kota, beserta kota lain yang belum dicap. */
export function StampCard({ slug }: { slug: DestinationSlug }) {
  const got = useStamps(), count = Object.keys(got).length;
  const { t } = useLocale(), { name, color } = getCity(slug)!, date = got[slug];
  const press = () => {
    sound.stamp(0.18);
    save({ ...got, [slug]: stampDate(Date.now()) });
  };

  return (
    <section aria-labelledby="stempel" className="stamps">
      <button type="button" onClick={press} disabled={!!date} data-got={date ? "" : undefined} style={{ color }} className="stamp" aria-label={date ? t(`Stempel ${name}, diambil ${date}`, `${name} stamp, collected ${date}`) : t(`Ambil stempel ${name}`, `Collect the ${name} stamp`)}>
        <Stamp slug={slug} date={date} />
      </button>
      <div>
        <h2 id="stempel" className="text-xl">{t("Stempel stasiun", "Station stamps")}</h2>
        <p role="status" className="mt-1 text-slate">{!date ? t("Tekan capnya untuk memulai koleksi.", "Press the stamp to start your collection.") : count === cities.length ? t("Lengkap! Keenam kota sudah Anda singgahi.", "Complete! You have visited all six cities.") : t(`${count} dari ${cities.length} terkumpul. Singgah di kota lain untuk melengkapinya.`, `${count} of ${cities.length} collected. Visit the other cities to complete the set.`)}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {cities.filter((d) => d.slug !== slug).map((d) => <li key={d.slug} className="w-12"><SmallStamp slug={d.slug} date={got[d.slug]} /></li>)}
        </ul>
      </div>
    </section>
  );
}
