"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { costOf, daysOf, MAX_TRIP_DAYS, MIN_TRIP_DAYS, parsePlan, planQuery, routeText } from "@/content/planner";
import { locales, type Locale } from "@/i18n/locale";
import { asLang, type Lang } from "@/i18n/routes";
import { allowAttempt, OWN_SIDE, requireDesk, requireUser } from "@/lib/auth";
import { readBooking } from "@/lib/booking-input";
import { newCode, PAYMENT_WINDOW_MS } from "@/lib/bookings";
import { batch, one, run } from "@/lib/db";
import { addDays } from "@/lib/format";
import { invalid, valuesOf, type FormState } from "@/lib/form";
import { getYenRate } from "@/lib/live";
import { ANSWER_LEAD_DAYS } from "@/lib/quotes";
import { OWN_ROUTE } from "@/lib/trips";

const stale = ({ t }: Locale): FormState => ({ message: t("Penawaran ini baru saja berubah. Periksa lagi sebelum melanjutkan.", "This quote has just changed. Check it again before you continue.") });

export async function requestQuote(lang: Lang, route: string, style: string, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)], { t } = say, plan = parsePlan(route, style), days = daysOf(plan);
  const user = await requireUser(`/rencana/penawaran?${planQuery(plan)}`, say.lang);
  if (days < MIN_TRIP_DAYS || days > MAX_TRIP_DAYS) return { message: t(`Susun rute antara ${MIN_TRIP_DAYS} dan ${MAX_TRIP_DAYS} hari dulu.`, `Plan a route of ${MIN_TRIP_DAYS} to ${MAX_TRIP_DAYS} days first.`), values: valuesOf(form) };
  const { input, wrong } = readBooking(say, form);
  if (wrong) return wrong;
  if (!(await allowAttempt(`penawaran:${user.id}`, 5))) return { message: t("Anda sudah mengirim beberapa permintaan. Coba lagi dalam 15 menit.", "You have already sent several requests. Try again in 15 minutes."), values: valuesOf(form) };

  const rate = await getYenRate(), code = newCode("RT");
  await run(
    `INSERT INTO quotes (code, user_id, route, style, lang, depart_on, return_on, guests, contact_name, phone, notes, estimate, status, reply, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu', '', ?)`,
    [
      code, user.id, routeText(plan), plan.style, say.lang, input.departOn, addDays(input.departOn, days - 1), input.guests, input.contactName, input.phone, input.notes,
      rate && Math.round((costOf(plan).total * input.guests * rate.rate) / 1000) * 1000, Date.now(),
    ],
  );
  revalidatePath("/", "layout");
  redirect(say.to(`/akun/penawaran/${code}`));
}

/** Menyetujui harga yang sedang dilihat pengunjung. Kalau admin baru saja mengubahnya, persetujuannya ditolak. */
export async function acceptQuote(lang: Lang, code: string, price: number): Promise<FormState> {
  const say = locales[asLang(lang)], user = await requireUser(`/akun/penawaran/${encodeURIComponent(code)}`, say.lang);
  const now = Date.now();
  // Pesanannya dibuat dan penawarannya ditutup sekaligus. Dua ketukan bersamaan tetap menghasilkan satu pesanan.
  await batch([
    {
      sql: `INSERT INTO bookings (code, user_id, package_slug, depart_on, return_on, guests, contact_name, phone, addons, notes, business, total, status, created_at, expires_at, quote_id)
            SELECT ?, user_id, ?, depart_on, return_on, guests, contact_name, phone, '[]', notes, 0, price, 'menunggu', ?, ?, id
            FROM quotes WHERE code = ? AND user_id = ? AND status = 'ditawarkan' AND valid_until > ? AND price = ?`,
      args: [newCode("NV"), OWN_ROUTE, now, now + PAYMENT_WINDOW_MS, code, user.id, now, price],
    },
    { sql: "UPDATE quotes SET status = 'disetujui' WHERE code = ? AND user_id = ? AND EXISTS (SELECT 1 FROM bookings WHERE quote_id = quotes.id)", args: [code, user.id] },
  ]);
  const booking = await one<{ code: string }>("SELECT b.code FROM bookings b JOIN quotes q ON q.id = b.quote_id WHERE q.code = ? AND q.user_id = ?", [code, user.id]);
  revalidatePath("/", "layout");
  if (!booking) return stale(say);
  redirect(say.to(`/akun/pesanan/${booking.code}`));
}

/** Menolak harganya, atau menarik permintaan yang belum dijawab. */
export async function dropQuote(lang: Lang, code: string) {
  const user = await requireUser(`/akun/penawaran/${encodeURIComponent(code)}`, asLang(lang));
  await run(
    `UPDATE quotes SET status = CASE status WHEN 'menunggu' THEN 'dibatalkan' ELSE 'ditolak' END
     WHERE code = ? AND user_id = ? AND status IN ('menunggu','ditawarkan')`,
    [code, user.id],
  );
  revalidatePath("/", "layout");
}

const offerSchema = ({ t, rupiah }: Locale) => z.object({
  price: z.coerce.number(t("Harga harus angka.", "The price must be a number.")).int(t("Harga harus bulat.", "The price must be a whole number."))
    .min(1_000_000, t(`Harga minimal ${rupiah(1_000_000)}.`, `The price must be at least ${rupiah(1_000_000)}.`)).max(5_000_000_000, t("Harga terlalu besar.", "The price is too high.")),
  days: z.enum(["3", "7", "14"], t("Pilih masa berlakunya.", "Choose how long the price is valid.")),
  reply: z.string().trim().min(10, t("Tulis apa yang termasuk, minimal 10 karakter.", "Say what is included, at least 10 characters.")).max(1000, t("Maksimal 1.000 karakter.", "Use 1,000 characters at most.")),
});

export async function sendOffer(lang: Lang, id: number, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)], { t } = say;
  const { demo } = await requireDesk(say.lang);
  const parsed = offerSchema(say).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form);
  const quote = await one<{ depart_on: string }>(`SELECT depart_on FROM quotes WHERE id = ? AND ${OWN_SIDE}`, [id, demo]);
  if (!quote) return stale(say);
  const now = Date.now(), latest = Date.parse(`${addDays(quote.depart_on, -ANSWER_LEAD_DAYS)}T00:00:00+07:00`);
  if (latest <= now) return { message: t(`Berangkatnya kurang dari ${ANSWER_LEAD_DAYS} hari lagi, jadi harganya tidak bisa dikirim.`, `Departure is less than ${ANSWER_LEAD_DAYS} days away, so a price can no longer be sent.`), values: valuesOf(form) };
  const { price, days, reply } = parsed.data;
  const sent = await run(
    `UPDATE quotes SET status = 'ditawarkan', price = ?, reply = ?, valid_until = ? WHERE id = ? AND status IN ('menunggu','ditawarkan') AND ${OWN_SIDE}`,
    [price, reply, Math.min(now + Number(days) * 864e5, latest), id, demo],
  );
  revalidatePath("/", "layout");
  return sent ? { ok: true, message: t("Harga terkirim", "Price sent") } : stale(say);
}

/** Rute yang tidak bisa dilayani. */
export async function closeQuote(lang: Lang, id: number) {
  const { demo } = await requireDesk(asLang(lang));
  await run(`UPDATE quotes SET status = 'ditutup' WHERE id = ? AND status IN ('menunggu','ditawarkan') AND ${OWN_SIDE}`, [id, demo]);
  revalidatePath("/", "layout");
}
