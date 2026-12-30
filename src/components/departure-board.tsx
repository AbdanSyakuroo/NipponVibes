"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlaceId } from "@/scene/places";
import { SharedPhoto } from "./motion/page-transition";
import { Photo } from "./photo";

export type Departure = { slug: string; name: string; summary: string; via: string; days: number; price: string; seats: number; cover: PlaceId };

/** Semua paket di satu papan LED seperti di stasiun. Baris yang ditunjuk mengganti pemandangan di jendela sebelahnya. */
export function DepartureBoard({ departures }: { departures: Departure[] }) {
  const [view, setView] = useState({ now: 0, before: -1 });
  const show = (i: number) => setView((v) => (v.now === i ? v : { now: i, before: v.now }));
  const open = departures[view.now]!;

  return (
    <div className="board-set">
      <div data-few={departures.length < 5 || undefined} className="board">
        <p className="board-head"><span aria-hidden className="board-labels"><span>Paket</span><span>Lewat</span><span>Lama</span><span>Mulai dari</span></span></p>
        <ol>
          {departures.map((d, i) => (
            <li key={d.slug}>
              <Link href={`/paket/${d.slug}`} data-led data-on={i === view.now || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && show(i)} onFocus={() => show(i)} className="board-row">
                <span className="board-thumb"><Photo id={d.cover} alt="" sizes="5rem" /></span>
                <b className="board-name">{d.name}</b>
                <span className="board-via">{d.via}</span>
                <span className="board-days">{d.days} hari</span>
                <span className="board-price">{d.price}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <div className="board-view">
        <SharedPhoto name={`paket-${open.slug}`}>
          <div className="pane board-pane">
            {[view.before, view.now].map((i) => i >= 0 && (
              <span key={departures[i]!.slug} data-gone={i !== view.now || undefined} className={view.before >= 0 ? "board-photo" : "absolute inset-0"}><Photo id={departures[i]!.cover} alt="" sizes="(min-width: 1024px) 28vw, 1px" /></span>
            ))}
          </div>
        </SharedPhoto>
        <p className="mt-6 text-lg">{open.summary}</p>
        <p className="mt-1 text-slate">Tersedia {open.seats} kursi</p>
      </div>
    </div>
  );
}
