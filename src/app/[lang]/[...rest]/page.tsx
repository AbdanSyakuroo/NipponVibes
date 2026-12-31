import { notFound } from "next/navigation";

/** Semua alamat yang tidak dikenal, supaya halaman 404-nya mengikuti bahasa alamatnya. */
export default function Unknown() {
  notFound();
}
