"use client";

import { Lost } from "@/components/lost";

export default function ErrorPage() {
  return (
    <Lost photo={{ id: "kereta", alt: "Penumpang duduk di gerbong kereta Jepang yang terang" }} title="Halaman gagal dimuat" text="Ada gangguan di server. Muat ulang halaman, dan kalau tetap gagal coba lagi beberapa menit lagi.">
      <button type="button" onClick={() => location.reload()} className="btn btn-main">Muat ulang</button>
    </Lost>
  );
}
