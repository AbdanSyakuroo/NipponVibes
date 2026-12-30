import { ViewTransition, type ReactNode } from "react";

/** Pembungkus isi tiap halaman: halaman baru muncul di atas halaman lama tanpa layar kosong di antaranya. */
export function PageTransition({ children }: { children: ReactNode }) {
  return <ViewTransition enter="page" exit="page" default="none">{children}</ViewTransition>;
}

/** Foto yang sama di dua halaman: membesar dari kartu menjadi foto utama. */
export function SharedPhoto({ name, children }: { name: string; children: ReactNode }) {
  return <ViewTransition name={name} share="morph" default="none">{children}</ViewTransition>;
}
