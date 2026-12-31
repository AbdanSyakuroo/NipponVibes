"use client";

import { Lost } from "@/components/lost";
import { useLocale } from "@/i18n/client";

export default function ErrorPage() {
  const { t } = useLocale();
  return (
    <Lost photo={{ id: "kereta", alt: t("Penumpang duduk di gerbong kereta Jepang yang terang", "Passengers seated in a bright Japanese train carriage") }} title={t("Halaman gagal dimuat", "This page did not load")} text={t("Ada gangguan di server. Muat ulang halaman, dan kalau tetap gagal coba lagi beberapa menit lagi.", "Something went wrong on our server. Reload the page, and if it still fails try again in a few minutes.")}>
      <button type="button" onClick={() => location.reload()} className="btn btn-main">{t("Muat ulang", "Reload")}</button>
    </Lost>
  );
}
