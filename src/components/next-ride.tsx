import type { ReactNode } from "react";
import { Link } from "@/i18n/client";
import type { PlaceId } from "@/scene/places";
import { SharedPhoto } from "./motion/page-transition";
import { Scene } from "./scene/scene";
import "@/app/styles/next-ride.css";

type Props = {
  href: string;
  /** Pemandangan di jendela. name: nama yang berdiri di dalam fotonya. */
  photo: { id: PlaceId; alt: string; name?: string };
  /** Nama transisi yang sama dengan foto pembuka di halaman tujuan. */
  shared?: string;
  /** Kereta melintas di danau, untuk foto fuji-danau. */
  train?: boolean;
  /** Berdiri sendiri di tengah halaman dengan sudut membulat, bukan penutup selebar layar. */
  boxed?: boolean;
  /** Dua baris di papan LED. */
  state: string;
  title: ReactNode;
  text: string;
  detail?: string;
  action: string;
  /** Pilihan lain di bawah tombolnya. */
  children?: ReactNode;
};

/** Penutup halaman kota dan paket, dan perjalanan terdekat di halaman akun: dari dalam kabin, tujuannya sudah terlihat di jendela. */
export function NextRide({ href, photo, shared, train, boxed, state, title, text, detail, action, children }: Props) {
  const scene = <Scene train={train} photos={[photo]} sizes="(min-width: 64rem) 75vw, 100vw" className="size-full" />;
  return (
    <section aria-label={state} className={`next-ride on-night ${boxed ? "next-boxed" : ""}`}>
      <div className="next-window">
        {shared ? <SharedPhoto name={shared}>{scene}</SharedPhoto> : scene}
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0" />
      </div>
      <div className="next-text">
        <p className="sign next-sign"><span>{state}</span><b>{title}</b></p>
        <p className="mt-4 font-display text-xl leading-snug text-balance lg:mt-6 lg:text-2xl">{text}</p>
        {detail && <p className="mt-1 text-white/75 lg:mt-2">{detail}</p>}
        <Link href={href} className="btn btn-light mt-4 lg:mt-6">{action}</Link>
        {children}
      </div>
    </section>
  );
}
