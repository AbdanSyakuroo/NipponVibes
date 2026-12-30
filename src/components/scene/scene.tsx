"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Fall, PlaceId } from "@/scene/places";
import { ScenePhoto } from "./scene-photo";
import { useScene } from "./use-scene";

type Props = {
  /** name: nama yang berdiri di dalam foto. */
  photos: readonly { id: PlaceId; alt: string; name?: string }[];
  /** Foto yang sedang dikunjungi. Menggantinya membuat kamera berjalan ke sana. */
  index?: number;
  /** Hujan atau salju, kalau di kotanya sedang turun. */
  fall?: Fall | null;
  /** Kereta melintas di danau, seperti di beranda. Hanya untuk foto fuji-danau. */
  train?: boolean;
  /** Bagian bawah fotonya diredupkan supaya teks putih di atasnya terbaca. */
  dim?: boolean;
  /** Pemandangan pembuka di balik header: kamera maju saat digulir pergi. */
  hero?: boolean;
  /** Foto langsung terlihat saat halaman dibuka, jadi dimuat lebih dulu. */
  first?: boolean;
  /** Lebar foto di layar, kalau tidak selebar layar. */
  sizes?: string;
  /** 60 untuk foto pembuka yang rimbun detail, supaya cepat tampil di HP. */
  quality?: 60 | 75;
  className?: string;
  children?: ReactNode;
};

/** Foto yang bisa dimasuki. Tanpa WebGL atau dengan gerak minim, tetap foto biasa yang berganti dengan pudar. */
export function Scene({ photos, index = 0, fall, train = false, dim = false, hero = false, first = hero, sizes, quality, className = "", children }: Props) {
  const { root, box, scene, live, shown } = useScene({ ids: photos.map((p) => p.id), index, fall, film: train, dim, hero });
  const [view, setView] = useState({ now: shown, before: shown });
  if (view.now !== shown) setView({ now: shown, before: view.now });

  useEffect(() => {
    if (!hero || !live || train) return;
    const update = () => {
      const r = root.current!.getBoundingClientRect();
      if (scene.current) scene.current.progress = 0.5 + Math.max(0, Math.min(1, -r.top / r.height));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [hero, live, train, root, scene]);

  return (
    <div ref={root} data-hero={hero || undefined} data-live={live || undefined} className={`scene ${className}`}>
      {photos.map((p, i) => (
        <ScenePhoto key={p.id} {...p} dim={dim} hero={hero} on={i === shown} alt={i === shown ? p.alt : ""} show={!live && (i === shown || i === view.before)} first={first && i === index} sizes={sizes} quality={quality} still={train ? "kereta-danau" : undefined} />
      ))}
      <div ref={box} aria-hidden className="scene-gl" />
      {children}
    </div>
  );
}
