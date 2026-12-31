"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronLeft, Minus, Plus, TrainFront } from "lucide-react";
import { createBooking } from "@/actions/bookings";
import { addons, type AddonId } from "@/content/addons";
import { namesOf, type DestinationSlug } from "@/content/cities";
import { Link, useLocale } from "@/i18n/client";
import { addDays } from "@/lib/format";
import { calculatePrice, groupDiscount, MAX_GUESTS } from "@/lib/pricing";
import type { PhotoId } from "@/scene/places";
import { DatePicker } from "./date-picker";
import { FormMessage, Input, Submit, TextArea } from "./form-parts";
import { Roll } from "./motion/roll";
import { Photo } from "./photo";
import { TicketFace } from "./ticket-face";
import "@/app/styles/stops.css";
import "@/app/styles/booking.css";

type Props = { slug: string; name: string; cover: PhotoId; cities: DestinationSlug[]; price: number; days: number; minDate: string; maxDate: string; userName: string };

/** Formulir pemesanan sebagai satu jalur: tiap bagian adalah perhentian, dan keretanya berada di bagian yang sedang diisi. */
export function BookingForm({ slug, name, cover, cities, price, days, minDate, maxDate, userName }: Props) {
  const { lang, t, many, rupiah, shortDate } = useLocale();
  const stops = [t("Tanggal", "Date"), t("Tambahan", "Extras"), t("Pemesan", "Details"), t("Bayar", "Pay")];
  const [state, action] = useActionState(createBooking.bind(null, lang, slug), {});
  const [contactName, setContactName] = useState(userName);
  const [guests, setGuests] = useState(2);
  const [departOn, setDepartOn] = useState("");
  const [chosen, setChosen] = useState<AddonId[]>([]);
  const [business, setBusiness] = useState(false);
  const [phone, setPhone] = useState("");
  const sum = calculatePrice(price, guests, days, chosen);
  const errors = state.errors ?? {};
  // Penolakan tanggal hilang begitu tanggalnya diganti, atau tamunya diubah kalau soal sisa kursi.
  const [settled, setSettled] = useState<typeof state>();
  // Kalau ada yang ditolak, layar pindah ke isian pertama yang perlu diperbaiki.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector("[data-wrong], [aria-invalid='true'], [role='alert'] > p")?.scrollIntoView({ block: "center" }); }, [state]);
  // Letak keretanya: bagian yang disentuh terakhir, lalu maju sendiri begitu bagian itu terisi.
  const [touched, setTouched] = useState(0);
  const named = contactName.trim() !== "" && phone.trim() !== "";
  const at = departOn && named ? 3 : touched === 0 && departOn ? 1 : touched;
  const done = [!!departOn, at > 1 || chosen.length > 0, named, false];
  const rail = useRef<HTMLDivElement>(null), [y, setY] = useState(0);
  useEffect(() => {
    const place = () => setY((rail.current!.querySelectorAll<HTMLElement>(":scope > .stop")[at]!).offsetTop);
    place();
    const watcher = new ResizeObserver(place);
    watcher.observe(rail.current!);
    return () => watcher.disconnect();
  }, [at]);
  /** Satu bagian formulir beserta titik perhentiannya. */
  const stop = (i: number) => ({ "data-past": i < at || undefined, onFocus: () => setTouched(Math.min(i, 2)), onPointerDown: () => setTouched(Math.min(i, 2)), className: "stop" });
  const dot = (i: number) => <span aria-hidden data-done={done[i] || undefined} className="stop-dot"><Check strokeWidth={3.5} /></span>;
  const change = (n: number) => { setGuests(Math.min(MAX_GUESTS, Math.max(1, n))); if (departOn) setSettled(state); };

  // React mengosongkan formulir setiap kali selesai dikirim. Tanpa onReset, centang tambahan hilang dari kiriman berikutnya padahal totalnya masih menghitungnya.
  return (
    <form ref={form} action={action} noValidate onReset={(e) => e.preventDefault()}>
      <div className="wrap pt-5 pb-8 md:pt-6 lg:pt-10 lg:pb-24">
      <Link href={`/paket/${slug}`} className="go font-bold max-md:hidden"><ChevronLeft aria-hidden className="-ml-1 size-5" />{t("Detail paket", "Package details")}</Link>
      <h1 className="title-page md:mt-2">{t("Pesan", "Book")} <span className="inline-block">{name}</span></h1>
      <p className="mt-2 text-slate lg:mt-3 lg:text-lg">{cities.length > 3 ? many(cities.length, "kota", "city", "cities") : namesOf(cities)}, {many(days, "hari", "day")}, <b className="whitespace-nowrap text-ink">{rupiah(price)}</b> {t("per orang", "per person")}</p>
      <ol aria-hidden className="way" style={{ "--at": at } as CSSProperties}>
        {stops.map((s, i) => <li key={s} data-past={i < at || undefined} data-on={i === at || undefined}>{dot(i)}{s}</li>)}
      </ol>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 lg:mt-10 lg:gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-x-20">
      <div className="min-w-0">
        <FormMessage>{state.message}</FormMessage>
        <div ref={rail} className="stops book-stops">
        <div {...stop(0)}>{dot(0)}
        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2 md:not-lg:grid-cols-[1.6fr_1fr] md:not-lg:gap-7">
          <legend className="title-item mb-3 lg:mb-5">{t("Tanggal dan tamu", "Date and guests")}</legend>
          <div className="sm:col-span-2 md:not-lg:col-span-1"><DatePicker name="departOn" value={departOn} onChange={(iso) => { setDepartOn(iso); setSettled(state); }} min={minDate} max={maxDate} days={days} error={settled === state ? undefined : errors.departOn} /></div>
          <div className="min-w-0">
            <label htmlFor="guests" className="mb-1.5 block font-bold">{t("Jumlah tamu", "Number of guests")}</label>
            <div className="flex gap-2">
              <button type="button" aria-label={t("Kurangi tamu", "Remove a guest")} disabled={guests <= 1} onClick={() => change(guests - 1)} className="btn btn-plain shrink-0 px-4"><Minus aria-hidden className="size-5" /></button>
              <input id="guests" name="guests" readOnly value={guests} className="field text-center font-bold" />
              <button type="button" aria-label={t("Tambah tamu", "Add a guest")} disabled={guests >= MAX_GUESTS} onClick={() => change(guests + 1)} className="btn btn-plain shrink-0 px-4"><Plus aria-hidden className="size-5" /></button>
            </div>
            <p className="mt-1.5 text-sm text-slate">{t(`Lebih dari ${MAX_GUESTS} orang? Hubungi kami lewat halaman Kontak.`, `More than ${MAX_GUESTS} people? Write to us on the Contact page.`)}</p>
            {errors.guests && <p className="mt-1.5 text-sm font-bold text-red">{errors.guests}</p>}
          </div>
        </fieldset>
        </div>

        <div {...stop(1)}>{dot(1)}
        <fieldset className="min-w-0">
          <legend className="title-item mb-3 lg:mb-5">{t("Tambahan", "Extras")}</legend>
          <div className="grid gap-2.5">
            {addons.map((a) => (
              <label key={a.id} className="tick-row">
                <input
                  type="checkbox" name="addons" value={a.id} checked={chosen.includes(a.id)} className="size-5 accent-red"
                  onChange={(e) => setChosen(e.target.checked ? [...chosen, a.id] : chosen.filter((id) => id !== a.id))}
                />
                <span className="grow sm:flex sm:items-center sm:justify-between sm:gap-3.5">
                  <span className="block font-bold">{a.name[lang]}</span>
                  <span className="block text-sm sm:text-right">{rupiah(a.price)}<span className="text-slate sm:block"> {t("per orang", "per person")}{a.perNight && t(" per malam", " per night")}</span></span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        </div>

        <div {...stop(2)}>{dot(2)}
        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
          <legend className="title-item mb-3 lg:mb-5">{t("Pemesan", "Your details")}</legend>
          <Input label={t("Nama sesuai paspor", "Name as in your passport")} name="contactName" autoComplete="name" value={contactName} onChange={(e) => setContactName(e.target.value)} error={errors.contactName} />
          <Input label={t("Nomor HP", "Mobile number")} name="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
          <div className="sm:col-span-2">
            <TextArea label={t("Catatan (opsional)", "Notes (optional)")} name="notes" rows={3} defaultValue={state.values?.notes} error={errors.notes} hint={t("Misalnya makanan halal, kursi roda, atau kamar yang berdekatan.", "For example halal food, a wheelchair, or rooms next to each other.")} />
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 sm:col-span-2">
            <input type="checkbox" name="business" checked={business} onChange={(e) => setBusiness(e.target.checked)} className="size-5 accent-red" />
            {t("Ini perjalanan bisnis", "This is a business trip")}
          </label>
        </fieldset>
        </div>

        <div className="stop" data-past={undefined}>{dot(3)}
          <p className="title-item">{t("Bayar", "Pay")}</p>
          <p className="mt-1.5 max-w-[52ch] text-slate">{t("Di halaman berikutnya, lewat transfer bank, QRIS, atau kartu kredit.", "On the next page, by bank transfer, QRIS or credit card.")}</p>
        </div>
        <span aria-hidden className="stops-train" style={{ translate: `0 ${y}px` }}><TrainFront /></span>
        </div>
      </div>
        {/* Tiket dan totalnya ikut turun di samping, jadi akibat tiap pilihan langsung terlihat. Tiketnya tergeletak di meja kursi, dengan tujuannya di jendela. */}
        <aside className="book-side">
        <div className="book-seat">
        <div aria-hidden className="pane"><Photo id={cover} alt="" sizes="(min-width: 64rem) 28rem, 100vw" /></div>
        <TicketFace
          compact
          label={t("Pratinjau tiket", "Ticket preview")}
          title={name}
          cities={cities}
          cells={[
            departOn ? { label: t("Berangkat", "Departs"), value: shortDate(departOn) } : { label: t("Berangkat", "Departs"), value: t("Pilih tanggal", "Choose a date"), empty: true },
            departOn ? { label: t("Pulang", "Returns"), value: shortDate(addDays(departOn, days - 1)) } : { label: t("Pulang", "Returns"), value: t("Mengikuti", "To follow"), empty: true },
            contactName.trim() ? { label: t("Pemesan", "Booked by"), value: contactName.trim() } : { label: t("Pemesan", "Booked by"), value: t("Isi nama", "Enter a name"), empty: true },
            { label: t("Tamu", "Guests"), value: many(guests, "orang", "person", "people") },
          ]}
        />
        </div>
        <div className="p-5 sm:p-6">
        <h2 className="sr-only">{t("Rincian harga", "Price details")}</h2>
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-2 [&>dt]:pr-4">
          <dt>{many(guests, "orang", "person", "people")} <span className="inline-block">× {rupiah(price).replace("\u00a0", " ")}</span></dt><dd className="text-right"><Roll value={rupiah(sum.base)} /></dd>
          {sum.discount > 0 && <><dt>{t("Diskon rombongan", "Group discount")} {groupDiscount(guests) * 100}%</dt><dd className="text-right text-ticket-deep">−{rupiah(sum.discount)}</dd></>}
          {sum.extras > 0 && <><dt>{t("Tambahan", "Extras")}</dt><dd className="text-right">{rupiah(sum.extras)}</dd></>}
          <dt className="mt-2 border-t border-rule pt-4 font-bold max-sm:col-span-2">Total</dt>
          <dd aria-live="polite" className="price max-sm:col-span-2 sm:mt-2 sm:border-t sm:border-rule sm:pt-3.5 sm:text-right"><Roll value={rupiah(sum.total)} /></dd>
        </dl>
        <Submit pending={t("Menahan kursi…", "Holding seats…")} className="btn btn-main mt-5 w-full not-lg:hidden">{t("Pesan sekarang", "Book now")}</Submit>
        <p className="mt-3 text-sm text-slate">{t("Belum ada pembayaran di langkah ini. Kursi ditahan 24 jam.", "You do not pay at this step. We hold your seats for 24 hours.")}</p>
        </div>
        </aside>
      </div>
      </div>
      {/* Di HP dan tablet totalnya ikut di bilah bawah, jadi akibat tiap pilihan tetap terlihat. */}
      <div className="page-bar lg:hidden">
        <p className="mr-auto leading-tight"><span className="block text-sm text-slate">{t(`Total ${guests} orang`, `Total for ${guests}`)}</span><b className="price"><Roll value={rupiah(sum.total)} /></b></p>
        <Submit pending={t("Menahan kursi…", "Holding seats…")} className="btn btn-main"><span>{t("Pesan", "Book")}<span className="max-[24rem]:hidden">{t(" sekarang", " now")}</span></span></Submit>
      </div>
    </form>
  );
}
