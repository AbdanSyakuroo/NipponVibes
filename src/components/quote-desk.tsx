"use client";

import { useActionState, useState } from "react";
import { closeQuote, sendOffer } from "@/actions/quotes";
import { useLocale } from "@/i18n/client";
import type { Lang } from "@/i18n/routes";
import { FormMessage, Submit } from "./form-parts";

/** Isi yang paling sering dipakai, dalam bahasa pengunjungnya. Admin tinggal menyesuaikan. */
const usual: Record<Lang, string> = {
  id: "Sudah termasuk: tiket pesawat pulang pergi dari Jakarta, hotel, dan kereta antar kota.\nBelum termasuk: visa Jepang, makan siang dan malam, serta pengeluaran pribadi.",
  en: "Included: return flights from Jakarta, hotels, and trains between the cities.\nNot included: a Japanese visa, lunches and dinners, and personal expenses.",
};

export function OfferForm({ id, guests, estimate, price, reply, visitor }: { id: number; guests: number; estimate: number | null; price: number | null; reply: string; visitor: Lang }) {
  const { lang, t, many, rupiah } = useLocale();
  const [state, action] = useActionState(sendOffer.bind(null, lang, id), {});
  const [total, setTotal] = useState(price ? String(price) : "");
  const errors = state.errors ?? {}, amount = Number(total), key = (name: string) => `${name}-${id}`;
  const wrong = (name: string) => errors[name] && <p id={`${key(name)}-error`} className="mt-1 text-sm font-bold text-red">{errors[name]}</p>;
  return (
    <form action={action} noValidate onReset={(e) => e.preventDefault()} className="grid gap-4">
      <FormMessage>{state.message && !state.ok ? state.message : undefined}</FormMessage>
      <div>
        <label htmlFor={key("price")} className="mb-1.5 block font-bold">{t(`Harga untuk ${guests} orang (Rp)`, `Price for ${many(guests, "", "person", "people")} (IDR)`)}</label>
        <input id={key("price")} name="price" type="number" inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value)} placeholder={estimate ? String(estimate) : undefined} aria-invalid={!!errors.price} aria-describedby={errors.price ? `${key("price")}-error` : undefined} className="field" />
        <p className="mt-1.5 min-h-5 text-sm text-slate">{amount >= 1 && <>{rupiah(amount)}{guests > 1 && `, ${rupiah(Math.round(amount / guests))} ${t("per orang", "per person")}`}</>}</p>
        {wrong("price")}
      </div>
      <fieldset>
        <legend className="mb-1.5 font-bold">{t("Berlaku selama", "Valid for")}</legend>
        <div className="grid grid-cols-3 gap-2">
          {["3", "7", "14"].map((n) => (
            <label key={n} className="grid min-h-12 cursor-pointer place-items-center rounded-xl font-bold shadow-[inset_0_0_0_1px_rgb(82_96_122/0.6)] transition-[background-color,color] has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-red">
              <input type="radio" name="days" value={n} defaultChecked={n === "7"} className="sr-only" />{many(Number(n), "hari", "day")}
            </label>
          ))}
        </div>
        {wrong("days")}
      </fieldset>
      <div>
        <label htmlFor={key("reply")} className="mb-1.5 block font-bold">{t("Yang termasuk dan catatan", "What is included, and notes")}</label>
        <textarea id={key("reply")} name="reply" rows={5} lang={visitor} defaultValue={reply || usual[visitor]} aria-invalid={!!errors.reply} aria-describedby={errors.reply ? `${key("reply")}-error` : `${key("reply")}-hint`} className="field" />
        <p id={`${key("reply")}-hint`} className="mt-1.5 text-sm text-slate">{visitor === "en" ? t("Pengunjungnya memakai bahasa Inggris.", "This visitor uses English.") : t("Pengunjungnya memakai bahasa Indonesia.", "This visitor uses Indonesian.")}</p>
        {wrong("reply")}
      </div>
      <Submit pending={t("Mengirim…", "Sending…")} className="btn btn-main">{price ? t("Kirim harga baru", "Send new price") : t("Kirim harga", "Send price")}</Submit>
      <p role="status" className="text-sm font-bold text-ticket-deep empty:hidden">{state.ok && state.message}</p>
    </form>
  );
}

export function CloseQuote({ id, code }: { id: number; code: string }) {
  const { lang, t } = useLocale();
  return (
    <form action={closeQuote.bind(null, lang, id)} className="mt-2.5 grid" onSubmit={(e) => { if (!confirm(t(`Tutup permintaan ${code}? Pengunjung akan melihat bahwa rutenya tidak bisa dilayani.`, `Close request ${code}? The visitor will see that this route is not available.`))) e.preventDefault(); }}>
      <Submit pending="…" className="btn btn-plain">{t("Tidak bisa dilayani", "Not available")}</Submit>
    </form>
  );
}
