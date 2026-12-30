import Link from "next/link";
import { credits } from "@/content/credits";
import { destinations } from "@/content/destinations";
import { site } from "@/content/site";
import { FootLine } from "./foot-line";
import { Wordmark } from "./logo";

const trips = [
  { href: "/paket", label: "Semua paket" },
  { href: "/rencana", label: "Susun rute sendiri" },
  { href: "/akun", label: "Perjalanan saya" },
  { href: "/kontak", label: "Kontak" },
];

export function Footer() {
  return (
    <footer className="no-print on-night bg-night text-white">
      <nav aria-label="Kota" className="wrap pt-14 lg:pt-20">
        <FootLine stops={destinations.map(({ slug, name, kanji, color }) => ({ slug, name, kanji, color }))} />
      </nav>
      <div className="wrap grid grid-cols-2 gap-x-8 gap-y-8 py-14 lg:py-16 lg:grid-cols-[1.8fr_1fr_auto]">
        <div className="col-span-2 lg:col-span-1">
          <p className="text-3xl leading-none"><Wordmark /></p>
          <p className="mt-3 max-w-[34ch] text-white/75">Tim kecil yang suka Jepang, siap menyusunkan perjalanan Anda ke sana.</p>
          <p className="mt-2"><a href={`tel:${site.phone.replaceAll(" ", "")}`} className="go">{site.phone}</a></p>
        </div>
        <nav aria-label="Perjalanan">
          <h2 className="text-base">Perjalanan</h2>
          <ul className="mt-1">{trips.map((t) => <li key={t.href}><Link href={t.href} className="go">{t.label}</Link></li>)}</ul>
        </nav>
        <div>
          <h2 className="text-base">Jam layanan</h2>
          <dl className="mt-3 grid gap-2.5 text-sm">
            {site.hours.map(([day, time]) => <div key={day}><dt className="text-white/75">{day}</dt><dd>{time}</dd></div>)}
          </dl>
        </div>
      </div>
      <div className="wrap flex flex-wrap items-start justify-between gap-x-10 pb-6 text-sm text-white/75">
        <p className="flex min-h-11 items-center">© {new Date().getFullYear()} Muhammad Abdan Syakuro</p>
        <details className="max-w-[80ch]">
          <summary className="go">Sumber foto dan peta</summary>
          <ul className="grid gap-1 pb-2">
            {credits.map((c) => (
              <li key={c.url}><a href={c.url} rel="noreferrer" className="underline underline-offset-4 hover:text-white">{c.title}</a> oleh {c.author}{c.license && <>, <a href={c.license.url} rel="noreferrer" className="underline underline-offset-4 hover:text-white">{c.license.name}</a></>}{c.note && `. ${c.note}`}</li>
            ))}
          </ul>
        </details>
      </div>
    </footer>
  );
}
