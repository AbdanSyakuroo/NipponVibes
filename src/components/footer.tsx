import { Fragment } from "react";
import { ChevronDown } from "lucide-react";
import { cities } from "@/content/cities";
import { credits, sounds } from "@/content/credits";
import { site } from "@/content/site";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import type { Pair } from "@/i18n/locale";
import { FootLine } from "./foot-line";
import { FootNight } from "./foot-night";
import { LangSwitch } from "./lang-switch";
import { Wordmark } from "./logo";

const Phone = () => <a href={`tel:${site.phone.replaceAll(" ", "")}`} className="go">{site.phone}</a>;

export async function Footer() {
  const { lang, t } = await getLocale();
  const say = (text: string | Pair) => (typeof text === "string" ? text : text[lang]);
  const trips = [
    { href: "/paket", label: t("Semua paket", "All packages") },
    { href: "/rencana", label: t("Susun rute sendiri", "Plan your own route") },
    { href: "/akun", label: t("Perjalanan saya", "My trips") },
    { href: "/kontak", label: t("Kontak", "Contact") },
  ].map((l) => <li key={l.href}><Link href={l.href} className="go">{l.label}</Link></li>);
  const by = t("oleh", "by");
  const hours = site.hours.map((h) => ({ days: h.days[lang], time: `${h.from[lang]}–${h.until[lang]}` }));

  return (
    <footer className="foot no-print on-night bg-night text-white">
      <FootNight />
      <nav aria-label={t("Kota", "Cities")} className="wrap">
        <FootLine stops={cities} />
      </nav>
      {/* Di HP isinya dilipat, supaya kaki halaman tidak memakan satu layar. */}
      <div className="wrap pt-3 md:hidden">
        <p className="flex flex-wrap items-center justify-between gap-x-4 whitespace-nowrap"><span className="text-2xl leading-none"><Wordmark /></span><Phone /></p>
        <div className="folds mt-2">
          <details name="kaki"><summary>{t("Perjalanan", "Trips")}<ChevronDown aria-hidden /></summary><ul className="grid grid-cols-2 gap-x-6 pb-3">{trips}</ul></details>
          <details name="kaki">
            <summary>{t("Jam layanan", "Opening hours, Jakarta time")}<ChevronDown aria-hidden /></summary>
            <dl className="grid gap-1.5 pb-4">{hours.map((h) => <div key={h.days} className="flex justify-between gap-6"><dt className="text-white/75">{h.days}</dt><dd className="tabular-nums">{h.time}</dd></div>)}</dl>
          </details>
        </div>
      </div>
      <div className="wrap grid grid-cols-[1.5fr_1.4fr_auto] gap-x-8 gap-y-8 py-10 max-md:hidden lg:pt-20 lg:pb-14 lg:grid-cols-[1.8fr_1fr_auto]">
        <div>
          <p className="text-3xl leading-none"><Wordmark /></p>
          <p className="mt-3 max-w-[34ch] text-white/75">{t("Tim kecil yang suka Jepang, siap menyusunkan perjalanan Anda ke sana.", "A small team that loves Japan, ready to plan your trip there.")}</p>
          <p className="mt-2"><Phone /></p>
        </div>
        <nav aria-label={t("Perjalanan", "Trips")}>
          <h2 className="text-base">{t("Perjalanan", "Trips")}</h2>
          <ul className="mt-1">{trips}</ul>
        </nav>
        <div>
          <h2 className="text-base">{t("Jam layanan", "Opening hours")}</h2>
          <dl className="mt-3 grid gap-2.5 text-sm">
            {hours.map((h) => <div key={h.days}><dt className="text-white/75">{h.days}</dt><dd>{h.time}{t("", " Jakarta time")}</dd></div>)}
          </dl>
        </div>
      </div>
      <div className="wrap flex items-start justify-between gap-x-10 text-sm text-white/75 max-md:flex-col-reverse max-md:items-stretch max-md:pb-4 md:flex-wrap md:pb-6">
        <p className="foot-end"><span>© {new Date().getFullYear()} Muhammad Abdan Syakuro</span><LangSwitch className="go" full /></p>
        <details name="kaki" className="foot-credits max-w-[80ch]">
          <summary className="go">{t("Sumber foto, suara, dan peta", "Photo, sound and map credits")}<ChevronDown aria-hidden className="md:hidden" /></summary>
          <ul className="grid gap-1 pb-2">
            {credits.map((c) => (
              <li key={c.url}><a href={c.url} rel="noreferrer">{say(c.title)}</a> {by} {c.author}{c.license && <>, <a href={c.license.url} rel="noreferrer">{c.license.name}</a></>}{c.note && `. ${c.note[lang]}`}</li>
            ))}
            <li>
              {t("Suara dari Freesound, semuanya", "Sounds from Freesound, all")} <a href={sounds.license.url} rel="noreferrer">{sounds.license.name}</a>: {sounds.from.map(({ author, list }, i) => (
                <Fragment key={author}>{i > 0 && "; "}{list.map((s, j) => <Fragment key={s.url}>{j > 0 && ", "}<a href={s.url} rel="noreferrer">{s.what[lang]}</a></Fragment>)} {by} <span className="whitespace-nowrap">{author}</span></Fragment>
              ))}. {t("Melodi stasiunnya disusun untuk web ini", "The station melodies were composed for this site")}
            </li>
          </ul>
        </details>
      </div>
    </footer>
  );
}
