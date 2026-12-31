"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { addons, type AddonId } from "@/content/addons";
import { methods } from "@/content/payments";
import { locales, type Locale } from "@/i18n/locale";
import { asLang, type Lang } from "@/i18n/routes";
import { requireUser } from "@/lib/auth";
import { canReview, findBooking, HOLDS_SEAT, PAYMENT_WINDOW_MS } from "@/lib/bookings";
import { one, run } from "@/lib/db";
import { addDays, todayInJakarta } from "@/lib/format";
import { invalid, valuesOf, type FormState } from "@/lib/form";
import { findPackage } from "@/lib/packages";
import { calculatePrice, MAX_GUESTS, MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "@/lib/pricing";

const addonIds = addons.map((a) => a.id) as [AddonId, ...AddonId[]];

const bookingSchema = ({ t }: Locale) => z.object({
  departOn: z.iso.date(t("Pilih tanggal berangkat.", "Choose a departure date.")),
  guests: z.coerce.number(t("Isi jumlah tamu.", "Enter the number of guests.")).int().min(1, t("Minimal 1 tamu.", "At least 1 guest.")).max(MAX_GUESTS, t(`Maksimal ${MAX_GUESTS} tamu per pesanan.`, `${MAX_GUESTS} guests per booking at most.`)),
  contactName: z.string().trim().min(2, t("Isi nama pemesan.", "Enter the name for this booking.")).max(80, t("Nama maksimal 80 huruf.", "Use 80 letters at most.")),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 -]{7,18}$/, t("Tulis nomor yang bisa dihubungi, misalnya 0812 3456 7890.", "Enter a number we can reach you on, for example +62 812 3456 7890.")),
  notes: z.string().trim().max(500, t("Catatan maksimal 500 karakter.", "Use 500 characters at most.")),
});

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => "NV" + Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function createBooking(lang: Lang, slug: string, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)], { t } = say;
  const user = await requireUser(`/pesan/${encodeURIComponent(slug)}`, say.lang);
  const pkg = await findPackage(slug, say.lang);
  if (!pkg) return { message: t("Paket ini sudah tidak dijual.", "This package is no longer on sale.") };

  const parsed = bookingSchema(say).safeParse({ notes: "", ...Object.fromEntries(form) });
  if (!parsed.success) return invalid(parsed.error, form);
  const input = parsed.data;

  const today = todayInJakarta();
  if (input.departOn < addDays(today, MIN_LEAD_DAYS) || input.departOn > addDays(today, MAX_LEAD_DAYS)) {
    return { errors: { departOn: t(`Pilih tanggal antara ${MIN_LEAD_DAYS} hari dan 1 tahun dari sekarang.`, `Choose a date between ${MIN_LEAD_DAYS} days and 1 year from now.`) }, values: valuesOf(form) };
  }

  const chosen = z.array(z.enum(addonIds)).catch([]).parse(form.getAll("addons"));
  const uniqueAddons = [...new Set(chosen)];
  const { total } = calculatePrice(pkg.price, input.guests, pkg.days, uniqueAddons);
  const now = Date.now();
  const code = newCode();

  // Cek kursi dan simpan dalam satu perintah, supaya dua pemesan bersamaan tidak bisa melebihi kuota.
  const inserted = await run(
    `INSERT INTO bookings (code, user_id, package_slug, depart_on, return_on, guests, contact_name, phone,
       addons, notes, business, total, status, created_at, expires_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu', ?, ?
     WHERE (SELECT COALESCE(SUM(guests), 0) FROM bookings WHERE package_slug = ? AND depart_on = ? AND ${HOLDS_SEAT}) + ?
       <= (SELECT seats FROM packages WHERE slug = ? AND active = 1)`,
    [
      code, user.id, slug, input.departOn, addDays(input.departOn, pkg.days - 1), input.guests, input.contactName, input.phone,
      JSON.stringify(uniqueAddons), input.notes, form.get("business") ? 1 : 0, total, now, now + PAYMENT_WINDOW_MS,
      slug, input.departOn, now, input.guests, slug,
    ],
  );
  if (inserted === 0) {
    const taken = await one<{ n: number }>(
      `SELECT COALESCE(SUM(guests), 0) AS n FROM bookings WHERE package_slug = ? AND depart_on = ? AND ${HOLDS_SEAT}`,
      [slug, input.departOn, now],
    );
    const left = Math.max(0, pkg.seats - (taken?.n ?? 0));
    return {
      errors: {
        departOn: left
          ? t(`Sisa ${left} kursi di tanggal ini. Kurangi tamu atau pilih tanggal lain.`, `Only ${say.many(left, "kursi", "seat")} left on this date. Bring fewer guests or choose another date.`)
          : t("Tanggal ini penuh. Pilih tanggal lain.", "This date is full. Choose another one."),
      },
      values: valuesOf(form),
    };
  }
  redirect(say.to(`/akun/pesanan/${code}`));
}

/** Simulasi pembayaran. Ganti isi fungsi ini dengan Midtrans/Xendit saat siap menerima uang sungguhan. */
export async function payBooking(lang: Lang, code: string, _: FormState, form: FormData): Promise<FormState> {
  const { t, lang: safe } = locales[asLang(lang)];
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`, safe);
  const method = methods.find((m) => m.value === form.get("method"));
  if (!method) return { message: t("Pilih cara pembayaran dulu.", "Choose a payment method first.") };
  const now = Date.now();
  const updated = await run(
    `UPDATE bookings SET status = 'dibayar', payment_method = ?, paid_at = ?
     WHERE code = ? AND user_id = ? AND status = 'menunggu' AND expires_at > ?`,
    [method.value, now, code, user.id, now],
  );
  revalidatePath("/", "layout");
  return updated ? { ok: true } : { message: t("Pesanan ini tidak bisa dibayar lagi. Muat ulang halaman untuk melihat statusnya.", "This booking can no longer be paid. Reload the page to see its status.") };
}

export async function cancelBooking(lang: Lang, code: string) {
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`, asLang(lang));
  await run("UPDATE bookings SET status = 'dibatalkan' WHERE code = ? AND user_id = ? AND status = 'menunggu'", [code, user.id]);
  revalidatePath("/", "layout");
}

const reviewSchema = ({ t }: Locale, stars = t("Pilih jumlah bintang.", "Choose how many stars.")) => z.object({
  rating: z.coerce.number(stars).int().min(1, stars).max(5),
  body: z.string().trim().min(10, t("Ceritakan sedikit lebih panjang, minimal 10 karakter.", "Tell us a little more, at least 10 characters.")).max(1000, t("Maksimal 1.000 karakter.", "Use 1,000 characters at most.")),
});

export async function writeReview(lang: Lang, code: string, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)];
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`, say.lang);
  const booking = await findBooking(code, user.id);
  if (!booking || !canReview(booking)) return { message: say.t("Ulasan bisa ditulis setelah perjalanan selesai.", "You can write a review once the trip is over.") };
  const parsed = reviewSchema(say).safeParse({ rating: form.get("rating") ?? 0, body: form.get("body") ?? "" });
  if (!parsed.success) return invalid(parsed.error, form);
  await run(
    "INSERT OR IGNORE INTO reviews (booking_id, package_slug, rating, body, created_at) VALUES (?, ?, ?, ?, ?)",
    [booking.id, booking.package_slug, parsed.data.rating, parsed.data.body, Date.now()],
  );
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleWishlist(lang: Lang, slug: string, returnTo: string) {
  const user = await requireUser(returnTo, asLang(lang));
  if (!(await findPackage(slug, "id"))) return;
  const removed = await run("DELETE FROM wishlist WHERE user_id = ? AND package_slug = ?", [user.id, slug]);
  if (!removed) await run("INSERT OR IGNORE INTO wishlist (user_id, package_slug) VALUES (?, ?)", [user.id, slug]);
  revalidatePath("/", "layout");
}
