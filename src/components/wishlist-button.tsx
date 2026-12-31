"use client";

import { useOptimistic } from "react";
import { Heart } from "lucide-react";
import { toggleWishlist } from "@/actions/bookings";
import { useLocale } from "@/i18n/client";

type Props = { slug: string; name: string; saved: boolean; returnTo: string; wide?: boolean; dark?: boolean };

export function WishlistButton({ slug, name, saved, returnTo, wide = false, dark = false }: Props) {
  const { lang, t } = useLocale();
  const [shown, setShown] = useOptimistic(saved);
  return (
    <form
      action={async () => {
        setShown(!shown);
        await toggleWishlist(lang, slug, returnTo);
      }}
    >
      <button
        aria-pressed={shown}
        aria-label={wide ? undefined : `${t("Simpan", "Save")} ${name}`}
        className={wide ? "btn btn-plain w-full" : `grid size-11 place-items-center rounded-full transition-colors ${dark ? "text-white hover:bg-white/15" : "bg-white text-ink hover:text-red"}`}
      >
        <Heart key={String(shown)} aria-hidden className={`size-5 ${shown ? `heart-pop fill-current ${dark ? "" : "text-red"}` : ""}`} />
        {wide && (shown ? t("Tersimpan", "Saved") : t("Simpan paket", "Save package"))}
      </button>
    </form>
  );
}
