"use client";

import { useActionState } from "react";
import { cancelBookingAsAdmin, finishBooking, toggleMessageRead, updatePackage } from "@/actions/admin";
import { useLocale } from "@/i18n/client";
import type { PhotoId } from "@/scene/places";
import { Submit } from "./form-parts";
import { Photo } from "./photo";

export function PackageEditor({ slug, name, photo, price, seats, active, locked }: { slug: string; name: string; photo: PhotoId; price: number; seats: number; active: boolean; locked: boolean }) {
  const { lang, t } = useLocale();
  const [state, action] = useActionState(updatePackage.bind(null, lang, slug), {});
  const error = state.errors?.price ?? state.errors?.seats;
  return (
    <form action={action} noValidate className="grid grid-cols-2 items-end gap-x-5 gap-y-4 rounded-2xl bg-white p-4 sm:p-5 xl:grid-cols-[2.4fr_1.2fr_0.7fr_auto_auto]">
      <div className="col-span-2 flex items-center gap-4 self-center xl:col-span-1">
        <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl bg-rule"><Photo id={photo} alt="" sizes="6rem" className="object-cover" /></div>
        <h2 className="text-lg font-bold">{name}</h2>
      </div>
      <label className="text-sm">{t("Harga per orang", "Price per person")}<input name="price" type="number" inputMode="numeric" disabled={locked} defaultValue={state.values?.price ?? price} aria-invalid={!!state.errors?.price} className="field mt-1 text-base" /></label>
      <label className="text-sm">{t("Kursi", "Seats")}<input name="seats" type="number" inputMode="numeric" disabled={locked} defaultValue={state.values?.seats ?? seats} aria-invalid={!!state.errors?.seats} className="field mt-1 text-base" /></label>
      <label className="flex min-h-13 items-center gap-2"><input name="active" type="checkbox" disabled={locked} defaultChecked={state.values ? !!state.values.active : active} className="size-5 accent-red" />{t("Dijual", "On sale")}</label>
      {!locked && <Submit pending={t("Menyimpan…", "Saving…")}>{t("Simpan", "Save")}</Submit>}
      <p role="status" className={`col-span-full text-sm font-bold empty:hidden ${error ? "text-red" : "text-ticket-deep"}`}>{error ?? state.message}</p>
    </form>
  );
}

export function BookingControls({ id, status, code }: { id: number; status: string; code: string }) {
  const { lang, t } = useLocale();
  return (
    <div className="flex flex-wrap gap-2">
      {status === "dibayar" && <form action={finishBooking.bind(null, lang, id)}><Submit pending="…" className="btn btn-small btn-main">{t("Tandai selesai", "Mark as completed")}</Submit></form>}
      {(status === "dibayar" || status === "menunggu") && (
        <form action={cancelBookingAsAdmin.bind(null, lang, id)} onSubmit={(e) => { if (!confirm(t(`Batalkan pesanan ${code}?`, `Cancel booking ${code}?`))) e.preventDefault(); }}>
          <Submit pending="…" className="btn btn-small btn-plain">{t("Batalkan", "Cancel")}</Submit>
        </form>
      )}
    </div>
  );
}

export function ReadToggle({ id, read }: { id: number; read: boolean }) {
  const { lang, t } = useLocale();
  return <form action={toggleMessageRead.bind(null, lang, id)}><Submit pending="…" className="btn btn-small btn-plain">{read ? t("Tandai belum dibaca", "Mark as unread") : t("Tandai sudah dibaca", "Mark as read")}</Submit></form>;
}
