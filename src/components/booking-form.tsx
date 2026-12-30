"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ChevronLeft, Minus, Plus } from "lucide-react";
import { createBooking } from "@/actions/bookings";
import { getDestination, type DestinationSlug } from "@/content/destinations";
import { addons, type AddonId } from "@/content/packages";
import { addDays, rupiah, shortDate } from "@/lib/format";
import { calculatePrice, groupDiscount, MAX_GUESTS } from "@/lib/pricing";
import { DatePicker } from "./date-picker";
import { FormMessage, Input, Submit, TextArea } from "./form-parts";
import { Roll } from "./motion/roll";
import { TicketFace } from "./ticket-face";

type Props = { slug: string; name: string; cities: DestinationSlug[]; price: number; days: number; minDate: string; maxDate: string; userName: string };

export function BookingForm({ slug, name, cities, price, days, minDate, maxDate, userName }: Props) {
  const [state, action] = useActionState(createBooking.bind(null, slug), {});
  const [contactName, setContactName] = useState(userName);
  const [guests, setGuests] = useState(2);
  const [departOn, setDepartOn] = useState("");
  const [chosen, setChosen] = useState<AddonId[]>([]);
  const [business, setBusiness] = useState(false);
  const sum = calculatePrice(price, guests, days, chosen);
  const errors = state.errors ?? {};
  const change = (n: number) => setGuests(Math.min(MAX_GUESTS, Math.max(1, n)));

  return (
    <form action={action} noValidate className="wrap pt-8 pb-16 lg:pt-10 lg:pb-24">
      <Link href={`/paket/${slug}`} className="go font-bold"><ChevronLeft aria-hidden className="-ml-1 size-5" />Detail paket</Link>
      <h1 className="title-page mt-2">Pesan {name}</h1>
      <p className="mt-3 text-lg text-slate">{cities.length > 3 ? `${cities.length} kota` : cities.map((c) => getDestination(c)!.name).join(", ")}, {days} hari, <b className="whitespace-nowrap text-ink">{rupiah(price)}</b> per orang</p>
      <div className="mt-9 grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-x-24">
      <div className="grid content-start gap-12">
        <FormMessage>{state.message}</FormMessage>
        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
          <legend className="title-item mb-5">Tanggal dan tamu</legend>
          <div className="sm:col-span-2"><DatePicker name="departOn" value={departOn} onChange={setDepartOn} min={minDate} max={maxDate} days={days} error={errors.departOn} /></div>
          <div className="min-w-0">
            <label htmlFor="guests" className="mb-1.5 block font-bold">Jumlah tamu</label>
            <div className="flex gap-2">
              <button type="button" aria-label="Kurangi tamu" disabled={guests <= 1} onClick={() => change(guests - 1)} className="btn btn-plain shrink-0 px-4"><Minus aria-hidden className="size-5" /></button>
              <input id="guests" name="guests" readOnly value={guests} className="field text-center font-bold" />
              <button type="button" aria-label="Tambah tamu" disabled={guests >= MAX_GUESTS} onClick={() => change(guests + 1)} className="btn btn-plain shrink-0 px-4"><Plus aria-hidden className="size-5" /></button>
            </div>
            <p className="mt-1.5 text-sm text-slate">Lebih dari {MAX_GUESTS} orang? Hubungi kami lewat halaman Kontak.</p>
            {errors.guests && <p className="mt-1.5 text-sm font-bold text-red">{errors.guests}</p>}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="title-item mb-5">Tambahan</legend>
          <div className="grid gap-2.5">
            {addons.map((a) => (
              <label key={a.id} className="tick-row">
                <input
                  type="checkbox" name="addons" value={a.id} checked={chosen.includes(a.id)} className="size-5 accent-red"
                  onChange={(e) => setChosen(e.target.checked ? [...chosen, a.id] : chosen.filter((id) => id !== a.id))}
                />
                <span className="grow font-bold">{a.name}</span>
                <span className="text-right text-sm">{rupiah(a.price)}<span className="block text-slate">per orang{a.perNight && " per malam"}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
          <legend className="title-item mb-5">Pemesan</legend>
          <Input label="Nama sesuai paspor" name="contactName" autoComplete="name" value={contactName} onChange={(e) => setContactName(e.target.value)} error={errors.contactName} />
          <Input label="Nomor HP" name="phone" type="tel" autoComplete="tel" defaultValue={state.values?.phone} error={errors.phone} />
          <div className="sm:col-span-2">
            <TextArea label="Catatan (opsional)" name="notes" rows={3} defaultValue={state.values?.notes} error={errors.notes} hint="Misalnya makanan halal, kursi roda, atau kamar yang berdekatan." />
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 sm:col-span-2">
            <input type="checkbox" name="business" checked={business} onChange={(e) => setBusiness(e.target.checked)} className="size-5 accent-red" />
            Ini perjalanan bisnis
          </label>
        </fieldset>

      </div>
        {/* Tiket dan totalnya ikut turun di samping, jadi akibat tiap pilihan langsung terlihat. */}
        <aside className="grid h-fit min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl bg-mist p-5 sm:p-6 lg:sticky lg:top-24">
        <TicketFace
          compact
          label="Pratinjau tiket"
          title={name}
          cities={cities}
          cells={[
            departOn ? { label: "Berangkat", value: shortDate(departOn) } : { label: "Berangkat", value: "Pilih tanggal", empty: true },
            departOn ? { label: "Pulang", value: shortDate(addDays(departOn, days - 1)) } : { label: "Pulang", value: "Mengikuti", empty: true },
            contactName.trim() ? { label: "Pemesan", value: contactName.trim() } : { label: "Pemesan", value: "Isi nama", empty: true },
            { label: "Tamu", value: `${guests} orang` },
          ]}
        />
        <div>
        <h2 className="sr-only">Rincian harga</h2>
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-2 [&>dt]:pr-4">
          <dt>{guests} orang × {rupiah(price).replace("\u00a0", " ")}</dt><dd className="text-right"><Roll value={rupiah(sum.base)} /></dd>
          {sum.discount > 0 && <><dt>Diskon rombongan {groupDiscount(guests) * 100}%</dt><dd className="text-right text-ticket-deep">−{rupiah(sum.discount)}</dd></>}
          {sum.extras > 0 && <><dt>Tambahan</dt><dd className="text-right">{rupiah(sum.extras)}</dd></>}
          <dt className="mt-2 border-t border-rule pt-4 font-bold max-sm:col-span-2">Total</dt>
          <dd aria-live="polite" className="price max-sm:col-span-2 sm:mt-2 sm:border-t sm:border-rule sm:pt-3.5 sm:text-right"><Roll value={rupiah(sum.total)} /></dd>
        </dl>
        <Submit pending="Menahan kursi…" className="btn btn-main mt-5 w-full">Pesan sekarang</Submit>
        <p className="mt-3 text-sm text-slate">Belum ada pembayaran di langkah ini. Kursi ditahan 24 jam.</p>
        </div>
        </aside>
      </div>
    </form>
  );
}
