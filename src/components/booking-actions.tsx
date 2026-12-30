"use client";

import { useActionState } from "react";
import { Printer } from "lucide-react";
import { cancelBooking, payBooking, writeReview } from "@/actions/bookings";
import { FormMessage, Submit, TextArea } from "./form-parts";

export function PaymentForm({ code, total }: { code: string; total: string }) {
  const [state, action] = useActionState(payBooking.bind(null, code), {});
  return (
    <form action={action} className="grid gap-4">
      <FormMessage>{state.message}</FormMessage>
      <fieldset>
        <legend className="text-xl font-extrabold">Cara bayar</legend>
        <div className="mt-3 divide-y divide-rule border-y border-rule">
          {["Transfer bank", "QRIS", "Kartu kredit"].map((m) => (
            <label key={m} className="flex min-h-14 cursor-pointer items-center gap-3 font-bold">
              <input type="radio" name="method" value={m} className="size-5 accent-red" />{m}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-sm text-slate">Ini pembayaran simulasi. Tidak ada uang yang ditarik dan tidak ada data kartu yang diminta.</p>
      <Submit pending="Memproses…">Bayar {total}</Submit>
    </form>
  );
}

export function CancelButton({ code }: { code: string }) {
  return (
    <form action={cancelBooking.bind(null, code)} onSubmit={(e) => { if (!confirm("Batalkan pesanan ini? Kursi Anda akan dilepas.")) e.preventDefault(); }}>
      <Submit pending="Membatalkan…" className="btn btn-plain w-full">Batalkan pesanan</Submit>
    </form>
  );
}

export function PrintButton() {
  return <button type="button" onClick={() => print()} className="btn btn-plain no-print"><Printer aria-hidden className="size-5" />Cetak atau simpan PDF</button>;
}

export function ReviewForm({ code }: { code: string }) {
  const [state, action] = useActionState(writeReview.bind(null, code), {});
  return (
    <form action={action} noValidate className="grid max-w-xl gap-5">
      <FormMessage>{state.message}</FormMessage>
      <fieldset>
        <legend className="font-bold">Bintang</legend>
        <div className="mt-1.5 flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-12 cursor-pointer place-items-center rounded-xl border-2 border-rule font-extrabold has-checked:border-red has-checked:bg-red has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-red">
              <input type="radio" name="rating" value={n} aria-label={`${n} bintang`} defaultChecked={state.values?.rating === String(n)} className="sr-only" />{n}
            </label>
          ))}
        </div>
        {state.errors?.rating && <p className="mt-1.5 text-sm font-bold text-red">{state.errors.rating}</p>}
      </fieldset>
      <TextArea label="Cerita Anda" name="body" defaultValue={state.values?.body} error={state.errors?.body} hint="Nama pemesan akan tampil di samping ulasan." />
      <div><Submit pending="Mengirim…">Kirim ulasan</Submit></div>
    </form>
  );
}
