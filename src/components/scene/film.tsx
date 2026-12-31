"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { Link, useLocale } from "@/i18n/client";
import { glideTo } from "@/motion/glide";
import type { RailCity } from "@/lib/packages";
import type { PlaceId } from "@/scene/places";
import { SoundButton } from "../sound-button";
import { Step } from "../step";
import { useArrows } from "../use-arrows";
import { PauseButton } from "./pause-button";
import { ScenePhoto } from "./scene-photo";
import { useScene } from "./use-scene";
import "@/app/styles/line-map.css";
import "@/app/styles/film.css";

type Props = {
  opening: { id: PlaceId; alt: string; name: string };
  cities: RailCity[];
  /** Isi layar pertama: judul, harga, dan pencarian. */
  children: ReactNode;
};

/** Lembar isi halaman menutupi sekian piksel terakhir dari perjalanan ini (margin atas .after-film). */
const SHEET = 32;

/**
 * Pembuka beranda. Kereta melintas di danau, lalu menggulir layar membawa pengunjung naik:
 * keenam kota terlihat dari jendela kabin, dan perjalanan di antaranya melewati jembatan, hutan bambu, dan terowongan.
 */
export function Film({ opening, cities, children }: Props) {
  const { t } = useLocale();
  const film = useRef<HTMLElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const rides = cities.flatMap((c) => c.ride ?? []);
  const top = useRef(0);
  const { root, box, scene, live, shown } = useScene({
    ids: [opening.id, ...cities.map((c) => c.photo.id)],
    index, film: true, passes: rides.map((r) => r.pass),
    // Angka di papan ditulis langsung, tanpa menggambar ulang komponennya tiap kali.
    onSpeed: (share) => {
      if (meter.current) meter.current.textContent = String(Math.round(share * top.current));
      stage.current?.toggleAttribute("data-moving", share > 0.02);
    },
  });
  const count = cities.length, last = useRef(shown);
  const city = Math.max(0, shown - 1);

  useEffect(() => {
    top.current = rides[Math.max(0, Math.min(last.current, shown) - 1)]?.top ?? 0;
    last.current = shown;
  });

  useEffect(() => {
    const el = film.current!;
    const update = () => {
      const unit = (el.offsetHeight - innerHeight - SHEET) / count;
      const p = Math.min(count, Math.max(0, -el.getBoundingClientRect().top / unit));
      if (scene.current) scene.current.progress = p;
      setIndex(Math.round(p));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [scene, count, live]);

  // Tujuan yang baru ditekan. Selama layarnya masih meluncur, tekanan berikutnya dihitung dari sini, jadi menekan dua kali berarti dua kota.
  const [goal, setGoal] = useState<number | null>(null);
  const arrive = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(arrive.current), []);
  const heading = goal ?? index;

  /** Layar pindah ke perhentian yang dipilih, dan kereta yang mengerjakan perjalanannya. */
  const visit = (i: number) => {
    const el = film.current!;
    setGoal(i);
    clearTimeout(arrive.current);
    arrive.current = setTimeout(() => setGoal(null), 1300);
    glideTo(scrollY + el.getBoundingClientRect().top + ((el.offsetHeight - innerHeight - SHEET) / count) * i);
  };

  /** Satu perhentian maju atau mundur. Sesudah kota terakhir, layarnya turun ke papan keberangkatan. */
  const step = (by: 1 | -1) => {
    if (heading + by <= count) return visit(Math.max(0, heading + by));
    const el = film.current!;
    glideTo(scrollY + el.getBoundingClientRect().bottom - SHEET);
  };
  useArrows(film, step);

  // Di layar sentuh, kota berikutnya juga bisa didatangi dengan mengusap ke samping.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const press = (e: PointerEvent) => { touch.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY }; };
  const lift = (e: PointerEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from || !shown) return;
    const x = e.clientX - from.x, y = e.clientY - from.y;
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) visit(Math.min(count, Math.max(1, heading + (x < 0 ? 1 : -1))));
  };

  return (
    <section ref={film} aria-label={t("Perjalanan melewati enam kota", "A ride through six cities")} className="film" data-hero data-steady data-live={live || undefined} data-riding={shown > 0 || undefined} style={{ "--count": count } as CSSProperties}>
      <div ref={(el) => { root.current = stage.current = el; }} className="film-stage scene">
        <ScenePhoto id={opening.id} still="kereta-danau" alt={shown === 0 ? opening.alt : ""} name={opening.name} on={shown === 0} show={!live} first />
        <div ref={box} aria-hidden className="scene-gl" />
        <div aria-hidden className="shade-top" />
        <div inert={shown !== 0} data-on={shown === 0 || undefined} className="film-open">
          <div className="wrap">
            {children}
            <div className="film-ask">
              <SoundButton invite />
              <button type="button" onClick={() => visit(1)} className="film-start"><span>{t("Naik keretanya", "Board the train")}</span><ArrowDown aria-hidden className="size-5" /></button>
            </div>
          </div>
        </div>

        <div inert={shown === 0} onPointerDown={press} onPointerUp={lift} onPointerCancel={() => { touch.current = null; }} className="film-cabin">
          <div data-window className="film-window">
            {cities.map((c, i) => (
              <ScenePhoto key={c.slug} id={c.photo.id} alt={i + 1 === shown ? c.photo.alt : ""} name={c.name} on={i === city} show={!live && Math.abs(i - city) < 2} sizes="(max-width: 64rem) 130vw, 75vw" dim />
            ))}
          </div>

          <Step side="kiri" label={cities[heading - 2]?.name ?? t("Ke awal", "Back to start")} city={heading > 1} onClick={() => step(-1)} />
          <Step side="kanan" label={cities[heading]?.name ?? t("Lihat paket", "See packages")} city={heading < count} down={heading >= count} onClick={() => step(1)} />

          <div className="sign">
            <p className="sign-row">
              <span className="sign-state"><span>{t("Tiba di", "Now at")}</span><span>{t("Berikutnya", "Next")}</span></span>
              <b key={city} className="sign-name">{cities[city]!.name} <span lang="ja">{cities[city]!.kanji}</span></b>
            </p>
            <p aria-hidden className="sign-speed"><span ref={meter}>0</span><small>{t("km/jam", "km/h")}</small></p>
          </div>

          <div className="film-text">
            {cities.map((c, i) => (
              <article key={c.slug} aria-label={c.name} inert={i !== city} data-on={i === city || undefined}>
                <h2 className="sr-only">{c.name}</h2>
                <p className="font-display text-xl leading-snug text-balance lg:text-2xl">{c.tagline}</p>
                <p className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1 lg:mt-5">
                  <Link href={`/destinasi/${c.slug}`} className="btn btn-light">{t("Jelajahi", "Explore")} {c.name}</Link>
                  {c.fare && <Link href={`/paket?kota=${c.slug}`} className="link-light min-h-11 content-center not-lg:grid not-lg:leading-snug"><span className="not-lg:inline-block not-lg:text-sm not-lg:font-normal">{t("Paket mulai", "Packages from")}</span> {c.fare}</Link>}
                </p>
              </article>
            ))}
          </div>

          <nav aria-label={t("Perhentian", "Stops")} className="line-map" style={{ "--at": city } as CSSProperties}>
            <ol>
              {cities.map((c, i) => (
                <li key={c.slug}>
                  <button type="button" onClick={() => visit(i + 1)} aria-current={shown === i + 1 ? "true" : undefined} className="line-stop"><b>{c.name}</b></button>
                  {c.ride && <span className="line-ride">{c.ride.time}, {c.ride.train}</span>}
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <PauseButton className="film-pause" />
      </div>
    </section>
  );
}
