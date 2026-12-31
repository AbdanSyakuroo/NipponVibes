import type { CSSProperties } from "react";
import photos from "@/content/photos.json";
import { placeOf, zoomOf, type PhotoId, type PlaceId } from "@/scene/places";
import { Photo } from "../photo";

type Props = {
  id: PlaceId;
  alt: string;
  name?: string;
  on: boolean;
  /** Fotonya dimuat dan digambar. Tidak perlu lagi setelah kanvas menutupinya. */
  show?: boolean;
  first?: boolean;
  sizes?: string;
  quality?: 55 | 75;
  /** Foto lain dengan potongan yang sama, untuk tampilan sebelum WebGL menyala. */
  still?: PhotoId;
  /** Peneduh untuk teks di bagian bawah, dan untuk header di atas. Letaknya di belakang nama. */
  dim?: boolean;
  hero?: boolean;
};

/** Foto selebar wadah beserta nama besarnya. Ini yang tampil sebelum, atau tanpa, WebGL. */
export function ScenePhoto({ id, alt, name, on, show = true, first = false, sizes = "(max-aspect-ratio: 1/1) 74vh, 100vw", quality, still, dim, hero }: Props) {
  const place = placeOf(id), spot = place.name, slit = place.slit ?? place.focus, band = place.band?.focus ?? slit;
  const style: Record<string, string | number> = {
    "--zoom": zoomOf(place), "--tz": zoomOf(place, true), "--ratio": photos[id].width / photos[id].height,
    "--fx": place.focus[0], "--fy": place.focus[1], "--tx": place.tall[0], "--ty": place.tall[1], "--lx": slit[0], "--ly": slit[1], "--bx": band[0], "--by": band[1],
  };
  if (spot) {
    [style["--x"], style["--y"], style["--s"]] = spot.wide;
    [style["--x2"], style["--y2"], style["--s2"]] = spot.tall;
    [style["--x3"], style["--y3"], style["--s3"]] = spot.slit ?? spot.wide;
    [style["--x4"], style["--y4"], style["--s4"]] = place.band?.name ?? spot.slit ?? spot.wide;
  }
  return (
    <div className="scene-photo" data-on={on || undefined} style={style as CSSProperties} {...(!show && alt ? { role: "img", "aria-label": alt } : {})}>
      {show && <Photo id={still ?? id} alt={alt} data-photo={still ? undefined : id} sizes={sizes} quality={quality} className="scene-img" {...(first ? { preload: true, fetchPriority: "high" as const } : {})} />}
      {hero && <span className="shade-top" />}
      {dim && <span className="shade-bottom" />}
      {name && spot && <span aria-hidden data-name={id} className="scene-name">{name}</span>}
    </div>
  );
}
