"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link, useLocale } from "@/i18n/client";
import type { PlaceId } from "@/scene/places";
import { SharedPhoto } from "./motion/page-transition";
import { Photo } from "./photo";
import "@/app/styles/board.css";

export type Departure = { slug: string; name: string; summary: string; via: string; days: number; price: string; seats: number; cover: PlaceId };

/** Semua paket di satu papan LED seperti di stasiun. Baris yang ditunjuk mengganti pemandangan di jendela sebelahnya. Di HP papan yang panjang cukup lima baris, sisanya di halaman paket. */
export function DepartureBoard({ departures }: { departures: Departure[] }) {
  const { t, many } = useLocale();
  const [view, setView] = useState({ now: 0, before: -1 });
  const show = (i: number) => setView((v) => (v.now === i ? v : { now: i, before: v.now }));
  const open = departures[view.now]!;

  return (
    <div className="board-set">
      <div data-few={departures.length < 5 || undefined} data-long={departures.length > 6 || undefined} className="board">
        <p className="board-head"><span aria-hidden className="board-labels"><span>{t("Paket", "Package")}</span><span>{t("Lewat", "Via")}</span><span>{t("Lama", "Length")}</span><span>{t("Mulai dari", "From")}</span></span></p>
        <ol>
          {departures.map((d, i) => (
            <li key={d.slug}>
              <Link href={`/paket/${d.slug}`} data-led data-on={i === view.now || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && show(i)} onFocus={() => show(i)} className="board-row">
                <span className="board-thumb"><Photo id={d.cover} alt="" sizes="5rem" /></span>
                <b className="board-name">{d.name}</b>
                <span className="board-via">{d.via}</span>
                <span className="board-days">{many(d.days, "hari", "day")}</span>
                <span className="board-price">{d.price}</span>
              </Link>
            </li>
          ))}
        </ol>
        {departures.length > 6 && <Link href="/paket" className="board-more">{t(`Lihat semua ${departures.length} paket`, `See all ${departures.length} packages`)}<ChevronRight aria-hidden className="size-5" /></Link>}
      </div>
      <div className="board-view">
        <SharedPhoto name={`paket-${open.slug}`}>
          <div className="pane board-pane">
            {[view.before, view.now].map((i) => i >= 0 && (
              <span key={departures[i]!.slug} data-gone={i !== view.now || undefined} className={view.before >= 0 ? "board-photo" : "absolute inset-0"}><Photo id={departures[i]!.cover} alt="" sizes="(min-width: 1024px) 28vw, 1px" /></span>
            ))}
          </div>
        </SharedPhoto>
        {/* Semua keterangan bertumpuk, supaya tingginya tetap. Kalau berubah, baris papannya bergeser dari bawah kursor dan terpilih bolak-balik. */}
        <div className="mt-6 grid">
          {departures.map((d, i) => (
            <div key={d.slug} className={`[grid-area:1/1] ${i === view.now ? "" : "invisible"}`}>
              <p className="text-lg">{d.summary}</p>
              <p className="mt-1 text-slate">{t(`Tersedia ${d.seats} kursi`, `${d.seats} seats available`)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
