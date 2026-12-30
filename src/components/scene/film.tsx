"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { glideTo } from "@/motion/glide";
import type { RailCity } from "@/lib/packages";
import type { PlaceId } from "@/scene/places";
import { PauseButton } from "./pause-button";
import { ScenePhoto } from "./scene-photo";
import { useScene } from "./use-scene";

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

  /** Layar pindah ke perhentian yang dipilih, dan kereta yang mengerjakan perjalanannya. */
  const visit = (i: number) => {
    const el = film.current!;
    glideTo(scrollY + el.getBoundingClientRect().top + ((el.offsetHeight - innerHeight - SHEET) / count) * i);
  };

  return (
    <section ref={film} aria-label="Perjalanan melewati enam kota" className="film" data-hero data-steady data-live={live || undefined} data-riding={shown > 0 || undefined} style={{ "--count": count } as CSSProperties}>
      <div ref={(el) => { root.current = stage.current = el; }} className="film-stage scene">
        <ScenePhoto id={opening.id} still="kereta-danau" alt={shown === 0 ? opening.alt : ""} name={opening.name} on={shown === 0} show={!live} first />
        <div ref={box} aria-hidden className="scene-gl" />
        <div aria-hidden className="shade-top" />
        <div inert={shown !== 0} data-on={shown === 0 || undefined} className="film-open"><div className="wrap">{children}</div></div>

        <div inert={shown === 0} className="film-cabin">
          <div data-window className="film-window">
            {cities.map((c, i) => (
              <ScenePhoto key={c.slug} id={c.photo.id} alt={i + 1 === shown ? c.photo.alt : ""} name={c.name} on={i === city} show={!live && Math.abs(i - city) < 2} sizes="(max-width: 64rem) 130vw, 75vw" />
            ))}
          </div>

          <div className="sign">
            <p className="sign-row">
              <span className="sign-state"><span>Tiba di</span><span>Berikutnya</span></span>
              <b key={city} className="sign-name">{cities[city]!.name} <span lang="ja">{cities[city]!.kanji}</span></b>
            </p>
            <p aria-hidden className="sign-speed"><span ref={meter}>0</span><small>km/jam</small></p>
          </div>

          <div className="film-text">
            {cities.map((c, i) => (
              <article key={c.slug} aria-label={c.name} inert={i !== city} data-on={i === city || undefined}>
                <h2 className="sr-only">{c.name}</h2>
                <p className="font-display text-xl leading-snug text-balance lg:text-2xl">{c.tagline}</p>
                <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 lg:mt-5">
                  <Link href={`/destinasi/${c.slug}`} className="btn btn-light">Jelajahi {c.name}</Link>
                  {c.fare && <Link href={`/paket?kota=${c.slug}`} className="link-light min-h-11 content-center">Paket mulai {c.fare}</Link>}
                </p>
              </article>
            ))}
          </div>

          <nav aria-label="Perhentian" className="line-map" style={{ "--at": city } as CSSProperties}>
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

        <button type="button" onClick={() => visit(1)} inert={shown !== 0} className="film-start"><span>Naik keretanya</span><ArrowDown aria-hidden className="size-5" /></button>
        <PauseButton className="film-pause" />
      </div>
    </section>
  );
}
