"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { requestQuote } from "@/actions/quotes";
import type { DestinationSlug } from "@/content/cities";
import { useLocale } from "@/i18n/client";
import { addDays } from "@/lib/format";
import type { PhotoId } from "@/scene/places";
import { DatePicker } from "./date-picker";
import { FormMessage, Input, Submit, TextArea } from "./form-parts";
import { GuestCount } from "./guest-count";
import { Roll } from "./motion/roll";
import { Photo } from "./photo";
import { TicketFace } from "./ticket-face";
import "@/app/styles/booking.css";

type Props = { route: string; style: string; styleName: string; label: string; cities: DestinationSlug[]; cover: PhotoId; days: number; /** Perkiraan per orang dalam rupiah. */ estimate: number | null; minDate: string; maxDate: string; userName: string };

/** Permintaan harga. Tiketnya sudah terbentuk di samping, tinggal harganya yang belum ada. */
export function QuoteForm({ route, style, styleName, label, cities, cover, days, estimate, minDate, maxDate, userName }: Props) {
  const { lang, t, many, rupiah, shortDate } = useLocale();
  const [state, action] = useActionState(requestQuote.bind(null, lang, route, style), {});
  const [departOn, setDepartOn] = useState(""), [guests, setGuests] = useState(2), [name, setName] = useState(userName), [phone, setPhone] = useState("");
  // Penolakan tanggal hilang begitu tanggalnya diganti.
  const [settled, setSettled] = useState<typeof state>();
  const errors = state.errors ?? {};
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector("[data-wrong], [aria-invalid='true'], [role='alert'] > p")?.scrollIntoView({ block: "center" }); }, [state]);
  return (
    <form ref={form} action={action} noValidate onReset={(e) => e.preventDefault()} className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-x-20">
      <div className="grid min-w-0 content-start gap-8 lg:gap-11">
        <FormMessage>{state.message}</FormMessage>
        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2 md:not-lg:grid-cols-[1.6fr_1fr] md:not-lg:gap-7">
          <legend className="title-item mb-3 lg:mb-5">{t("Tanggal dan tamu", "Date and guests")}</legend>
          <div className="sm:col-span-2 md:not-lg:col-span-1"><DatePicker name="departOn" value={departOn} onChange={(iso) => { setDepartOn(iso); setSettled(state); }} min={minDate} max={maxDate} days={days} error={settled === state ? undefined : errors.departOn} /></div>
          <GuestCount value={guests} onChange={setGuests} error={errors.guests} />
        </fieldset>
        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
          <legend className="title-item mb-3 lg:mb-5">{t("Pemesan", "Your details")}</legend>
          <Input label={t("Nama sesuai paspor", "Name as in your passport")} name="contactName" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.contactName} />
          <Input label={t("Nomor HP", "Mobile number")} name="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
          <div className="sm:col-span-2">
            <TextArea label={t("Catatan (opsional)", "Notes (optional)")} name="notes" rows={4} defaultValue={state.values?.notes} error={errors.notes} hint={t("Misalnya tempat yang wajib didatangi, makanan halal, atau tanggal yang masih bisa digeser.", "For example places you must see, halal food, or whether your date is flexible.")} />
          </div>
        </fieldset>
      </div>
      <aside className="book-side">
        <div className="book-seat">
          <div aria-hidden className="pane"><Photo id={cover} alt="" sizes="(min-width: 64rem) 28rem, 100vw" /></div>
          <TicketFace
            compact label={t("Pratinjau tiket", "Ticket preview")} title={label} cities={cities}
            cells={[
              departOn ? { label: t("Berangkat", "Departs"), value: shortDate(departOn) } : { label: t("Berangkat", "Departs"), value: t("Pilih tanggal", "Choose a date"), empty: true },
              departOn ? { label: t("Pulang", "Returns"), value: shortDate(addDays(departOn, days - 1)) } : { label: t("Pulang", "Returns"), value: t("Mengikuti", "To follow"), empty: true },
              { label: t("Lama", "Length"), value: many(days, "hari", "day") },
              { label: t("Gaya", "Style"), value: styleName },
            ]}
          />
        </div>
        <div className="p-5 sm:p-6">
          {estimate !== null && (
            <>
              <p>{t(`Perkiraan untuk ${guests} orang`, `Estimate for ${many(guests, "", "person", "people").trim()}`)}<b aria-live="polite" className="price mt-0.5 block text-2xl"><Roll value={rupiah(estimate * guests)} /></b></p>
              <p className="mt-1 mb-5 text-sm text-slate">{t("Belum termasuk pesawat dan visa. Harga pastinya ada di penawaran.", "Flights and visa not included. The quote has the final price.")}</p>
            </>
          )}
          <Submit pending={t("Mengirim…", "Sending…")} className="btn btn-main w-full">{t("Kirim permintaan", "Send request")}</Submit>
          <p className="mt-3 text-sm text-slate">{t("Gratis, dan Anda bebas menolak harganya.", "It is free, and you can always decline the price.")}</p>
        </div>
      </aside>
    </form>
  );
}
