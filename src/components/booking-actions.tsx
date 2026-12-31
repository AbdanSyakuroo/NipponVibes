"use client";

import { useActionState } from "react";
import { Printer, Star } from "lucide-react";
import { cancelBooking, payBooking, writeReview } from "@/actions/bookings";
import { methods } from "@/content/payments";
import { useLocale } from "@/i18n/client";
import type { PhotoId } from "@/scene/places";
import { FormMessage, Submit } from "./form-parts";
import { Photo } from "./photo";
import "@/app/styles/ruled.css";
import "@/app/styles/mail.css";

export function PaymentForm({ code, total }: { code: string; total: string }) {
  const { lang, t } = useLocale();
  const [state, action] = useActionState(payBooking.bind(null, lang, code), {});
  return (
    <form action={action} className="grid gap-4">
      <FormMessage>{state.message}</FormMessage>
      <fieldset>
        <legend className="text-xl font-extrabold">{t("Cara bayar", "Payment method")}</legend>
        <div className="mt-3 divide-y divide-rule border-y border-rule">
          {methods.map(({ value, name }) => (
            <label key={value} className="flex min-h-14 cursor-pointer items-center gap-3 font-bold">
              <input type="radio" name="method" value={value} className="size-5 accent-red" />{name[lang]}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-sm text-slate">{t("Ini pembayaran simulasi. Tidak ada uang yang ditarik dan tidak ada data kartu yang diminta.", "This is a simulated payment. No money is taken and no card details are asked for.")}</p>
      <Submit pending={t("Memproses…", "Processing…")}>{t("Bayar", "Pay")} {total}</Submit>
    </form>
  );
}

export function CancelButton({ code, own }: { code: string; /** Rute sendiri tidak memegang kursi. */ own?: boolean }) {
  const { lang, t } = useLocale();
  return (
    <form action={cancelBooking.bind(null, lang, code)} onSubmit={(e) => { if (!confirm(own ? t("Batalkan pesanan ini?", "Cancel this booking?") : t("Batalkan pesanan ini? Kursi Anda akan dilepas.", "Cancel this booking? Your seats will be released."))) e.preventDefault(); }}>
      <Submit pending={t("Membatalkan…", "Cancelling…")} className="btn btn-plain w-full">{t("Batalkan pesanan", "Cancel booking")}</Submit>
    </form>
  );
}

export function PrintButton() {
  const { t } = useLocale();
  return <button type="button" onClick={() => print()} className="btn btn-plain no-print"><Printer aria-hidden className="size-5" />{t("Cetak atau simpan PDF", "Print or save as PDF")}</button>;
}

/** Ulasan ditulis langsung di kartu pos kosong, dengan foto dari perjalanannya. */
export function ReviewForm({ code, photo }: { code: string; photo?: PhotoId }) {
  const { lang, t, many } = useLocale();
  const [state, action] = useActionState(writeReview.bind(null, lang, code), {});
  const { rating, body } = state.errors ?? {};
  return (
    <form action={action} noValidate className="mail mail-write">
      {photo && <div aria-hidden className="mail-photo"><Photo id={photo} alt="" sizes="(min-width: 48rem) 50vw, 100vw" /></div>}
      <div className="mail-text">
        <FormMessage>{state.message}</FormMessage>
        <fieldset aria-describedby={rating && "rating-error"}>
          <legend className="font-bold">{t("Berapa bintang?", "How many stars?")}</legend>
          <div className="star-pick">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n}><input type="radio" name="rating" value={n} aria-label={many(n, "bintang", "star")} defaultChecked={state.values?.rating === String(n)} className="sr-only" /><Star aria-hidden /></label>
            ))}
          </div>
          {rating && <p id="rating-error" className="text-sm font-bold text-red">{rating}</p>}
        </fieldset>
        <label htmlFor="body" className="mt-4 mb-1 block font-bold">{t("Cerita Anda", "Your story")}</label>
        <textarea id="body" name="body" required minLength={10} defaultValue={state.values?.body} aria-invalid={!!body} aria-describedby={body ? "body-error" : "body-hint"} className="ruled" />
        {body && <p id="body-error" className="mt-1.5 text-sm font-bold text-red">{body}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p id="body-hint" className="text-sm text-slate">{t("Nama pemesan akan tampil di samping ulasan.", "The name on the booking appears next to your review.")}</p>
          <Submit pending={t("Mengirim…", "Sending…")}>{t("Kirim ulasan", "Send review")}</Submit>
        </div>
      </div>
    </form>
  );
}
