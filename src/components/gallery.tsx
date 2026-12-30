"use client";

import { useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import photos from "@/content/photos.json";
import type { Destination, Photo as PhotoData } from "@/content/destinations";
import { Photo } from "./photo";

const ratioOf = (p: PhotoData) => photos[p.id].width / photos[p.id].height;

/** Rol foto yang bisa ditarik ke samping, dengan satu video di ujungnya. Foto yang dibuka membesar dari tempatnya. */
export function Gallery({ items, name, video }: { items: PhotoData[]; name: string; video: Destination["video"] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const thumbs = useRef<(HTMLElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const drag = useRef({ from: 0, at: 0, moved: false, down: false });
  const photo = items[index]!;
  const move = (step: 1 | -1) => setIndex((i) => (i + step + items.length) % items.length);
  const slide = (step: 1 | -1) => strip.current!.scrollBy({ left: step * innerWidth * 0.6, behavior: "smooth" });

  /** Menukar foto kecil dan foto besar di bawah satu nama transisi, kalau browser mendukung. */
  const swap = (from: HTMLElement | null, to: () => HTMLElement | null, change: () => void) => {
    if (!document.startViewTransition || !from || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    from.style.viewTransitionName = "galeri";
    document.documentElement.dataset.galeri = "";
    const transition = document.startViewTransition(() => {
      from.style.viewTransitionName = "";
      change();
      const target = to();
      if (target) target.style.viewTransitionName = "galeri";
    });
    transition.finished.finally(() => {
      delete document.documentElement.dataset.galeri;
      const target = to();
      if (target) target.style.viewTransitionName = "";
    });
  };
  const open = (i: number) => {
    if (drag.current.moved) return;
    swap(thumbs.current[i]!, () => stage.current, () => {
      flushSync(() => setIndex(i));
      dialog.current?.showModal();
    });
  };
  const close = () => swap(stage.current, () => thumbs.current[index] ?? null, () => dialog.current?.close());

  const grab = (e: PointerEvent) => {
    drag.current = { from: e.clientX, at: strip.current!.scrollLeft, moved: false, down: e.pointerType === "mouse" && e.button === 0 };
  };
  const pull = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    if (e.buttons === 0) return void release();
    const by = e.clientX - d.from;
    if (Math.abs(by) > 6 && !d.moved) {
      d.moved = true;
      strip.current!.style.scrollSnapType = "none";
    }
    if (d.moved) strip.current!.scrollLeft = d.at - by;
  };
  const release = () => {
    drag.current.down = false;
    strip.current!.style.scrollSnapType = "";
  };

  return (
    <section>
      <div className="wrap mb-8 flex items-end justify-between gap-6">
        <h2 className="title-section">{name} dari dekat</h2>
        <div className="flex gap-2 max-sm:hidden">
          <button type="button" aria-label="Geser ke kiri" onClick={() => slide(-1)} className="round"><ChevronLeft aria-hidden /></button>
          <button type="button" aria-label="Geser ke kanan" onClick={() => slide(1)} className="round"><ChevronRight aria-hidden /></button>
        </div>
      </div>
      <ul ref={strip} onPointerDown={grab} onPointerMove={pull} onPointerUp={release} onPointerLeave={release} className="strip cursor-grab select-none active:cursor-grabbing">
        {items.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              ref={(el) => { thumbs.current[i] = el; }}
              aria-label={`Perbesar foto: ${p.alt}`}
              onClick={() => open(i)}
              style={{ aspectRatio: ratioOf(p) }}
              className="reel"
            >
              <Photo id={p.id} alt="" sizes="(min-width: 640px) 36rem, 86vw" draggable={false} />
            </button>
          </li>
        ))}
        <li>
          <div className="reel aspect-video">
            {/* YouTube baru dimuat setelah diklik, supaya halaman tetap ringan. */}
            {playing ? (
              <iframe
                className="size-full"
                src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`}
                title={video.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <button type="button" onClick={() => !drag.current.moved && setPlaying(true)} aria-label={`Putar video: ${video.title}`} className="absolute inset-0 grid place-items-center">
                <Photo id={video.poster} alt="" sizes="(min-width: 640px) 36rem, 86vw" draggable={false} />
                <span className="relative grid size-16 place-items-center rounded-full bg-white text-red shadow-lg"><Play aria-hidden className="ml-1 size-7 fill-current" /></span>
              </button>
            )}
          </div>
          <p className="mt-2 text-sm text-slate">{video.title}. Diputar dari YouTube.</p>
        </li>
      </ul>
      <dialog
        ref={dialog}
        aria-label="Galeri foto"
        onClick={(e) => e.target === e.currentTarget && close()}
        onCancel={(e) => { e.preventDefault(); close(); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}
        className="on-night m-0 h-dvh max-h-none w-screen max-w-none bg-transparent text-white"
      >
        <div className="flex h-full flex-col justify-center gap-3 p-3 sm:p-6">
          <div ref={stage} className="relative mx-auto max-h-full w-full min-h-0 shrink overflow-hidden rounded-2xl" style={{ aspectRatio: ratioOf(photo), maxWidth: `calc((100dvh - 8rem) * ${ratioOf(photo)})` }}>
            <Photo key={photo.id} id={photo.id} alt={photo.alt} sizes="100vw" className="appear object-cover" />
          </div>
          <div className="mx-auto flex w-full max-w-5xl items-center gap-2">
            <p aria-live="polite" className="grow px-2 font-bold">{photo.alt}</p>
            <button type="button" aria-label="Foto sebelumnya" onClick={() => move(-1)} className="round shrink-0"><ChevronLeft aria-hidden /></button>
            <button type="button" aria-label="Foto berikutnya" onClick={() => move(1)} className="round shrink-0"><ChevronRight aria-hidden /></button>
            <button type="button" aria-label="Tutup galeri" onClick={close} className="round shrink-0"><X aria-hidden /></button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
