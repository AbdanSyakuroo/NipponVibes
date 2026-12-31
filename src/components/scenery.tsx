"use client";

import { useState, type CSSProperties } from "react";
import type { Photo as PhotoData } from "@/content/alts";
import { Photo } from "./photo";

/** Pemandangan di jendela kereta: foto baru masuk dari depan, yang lama tertinggal di belakang. Foto berikutnya diambil lebih dulu supaya tidak terlambat. */
export function Scenery({ photo, next, back = false, sizes }: { photo: PhotoData; next?: PhotoData; /** Keretanya berjalan mundur. */ back?: boolean; sizes: string }) {
  const [view, setView] = useState<{ now: PhotoData; before?: PhotoData }>({ now: photo });
  if (view.now.id !== photo.id) setView({ now: photo, before: view.now });
  const all = [...new Map([view.before, next, view.now].flatMap((p) => (p ? [[p.id, p]] : []))).values()];
  return (
    <span className="scenery" style={{ "--way": back ? -1 : 1 } as CSSProperties}>
      {all.map((p) => (
        <span key={p.id} data-state={p.id === view.now.id ? (view.before ? "tiba" : undefined) : p.id === view.before?.id ? "lewat" : "siap"}>
          <Photo id={p.id} alt={p.id === view.now.id ? p.alt : ""} sizes={sizes} />
        </span>
      ))}
    </span>
  );
}
