"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { addons, type AddonId } from "@/content/packages";
import { requireUser } from "@/lib/auth";
import { canReview, findBooking, HOLDS_SEAT, PAYMENT_WINDOW_MS } from "@/lib/bookings";
import { one, run } from "@/lib/db";
import { addDays, todayInJakarta } from "@/lib/format";
import { invalid, valuesOf, type FormState } from "@/lib/form";
import { findPackage } from "@/lib/packages";
import { calculatePrice, MAX_GUESTS, MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "@/lib/pricing";

const addonIds = addons.map((a) => a.id) as [AddonId, ...AddonId[]];

const bookingSchema = z.object({
  departOn: z.iso.date("Pilih tanggal berangkat."),
  guests: z.coerce.number("Isi jumlah tamu.").int().min(1, "Minimal 1 tamu.").max(MAX_GUESTS, `Maksimal ${MAX_GUESTS} tamu per pesanan.`),
  contactName: z.string().trim().min(2, "Isi nama pemesan.").max(80, "Nama maksimal 80 huruf."),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 -]{7,18}$/, "Tulis nomor yang bisa dihubungi, misalnya 0812 3456 7890."),
  notes: z.string().trim().max(500, "Catatan maksimal 500 karakter."),
});

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => "NV" + Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function createBooking(slug: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(`/pesan/${encodeURIComponent(slug)}`);
  const pkg = await findPackage(slug);
  if (!pkg) return { message: "Paket ini sudah tidak dijual." };

  const parsed = bookingSchema.safeParse({ notes: "", ...Object.fromEntries(form) });
  if (!parsed.success) return invalid(parsed.error, form);
  const input = parsed.data;

  const today = todayInJakarta();
  if (input.departOn < addDays(today, MIN_LEAD_DAYS) || input.departOn > addDays(today, MAX_LEAD_DAYS)) {
    return { errors: { departOn: `Pilih tanggal antara ${MIN_LEAD_DAYS} hari dan 1 tahun dari sekarang.` }, values: valuesOf(form) };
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
        departOn: left ? `Sisa ${left} kursi di tanggal ini. Kurangi tamu atau pilih tanggal lain.` : "Tanggal ini penuh. Pilih tanggal lain.",
      },
      values: valuesOf(form),
    };
  }
  redirect(`/akun/pesanan/${code}`);
}

const methods = ["Transfer bank", "QRIS", "Kartu kredit"] as const;

/** Simulasi pembayaran. Ganti isi fungsi ini dengan Midtrans/Xendit saat siap menerima uang sungguhan. */
export async function payBooking(code: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`);
  const method = z.enum(methods).safeParse(form.get("method"));
  if (!method.success) return { message: "Pilih cara pembayaran dulu." };
  const now = Date.now();
  const updated = await run(
    `UPDATE bookings SET status = 'dibayar', payment_method = ?, paid_at = ?
     WHERE code = ? AND user_id = ? AND status = 'menunggu' AND expires_at > ?`,
    [method.data, now, code, user.id, now],
  );
  revalidatePath(`/akun/pesanan/${code}`);
  return updated ? { ok: true } : { message: "Pesanan ini tidak bisa dibayar lagi. Muat ulang halaman untuk melihat statusnya." };
}

export async function cancelBooking(code: string) {
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`);
  await run("UPDATE bookings SET status = 'dibatalkan' WHERE code = ? AND user_id = ? AND status = 'menunggu'", [code, user.id]);
  revalidatePath(`/akun/pesanan/${code}`);
}

const reviewSchema = z.object({
  rating: z.coerce.number("Pilih jumlah bintang.").int().min(1, "Pilih jumlah bintang.").max(5),
  body: z.string().trim().min(10, "Ceritakan sedikit lebih panjang, minimal 10 karakter.").max(1000, "Maksimal 1.000 karakter."),
});

export async function writeReview(code: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(`/akun/pesanan/${encodeURIComponent(code)}`);
  const booking = await findBooking(code, user.id);
  if (!booking || !canReview(booking)) return { message: "Ulasan bisa ditulis setelah perjalanan selesai." };
  const parsed = reviewSchema.safeParse({ rating: form.get("rating") ?? 0, body: form.get("body") ?? "" });
  if (!parsed.success) return invalid(parsed.error, form);
  await run(
    "INSERT OR IGNORE INTO reviews (booking_id, package_slug, rating, body, created_at) VALUES (?, ?, ?, ?, ?)",
    [booking.id, booking.package_slug, parsed.data.rating, parsed.data.body, Date.now()],
  );
  revalidatePath(`/akun/pesanan/${code}`);
  return { ok: true };
}

export async function toggleWishlist(slug: string, returnTo: string) {
  const user = await requireUser(returnTo);
  if (!(await findPackage(slug))) return;
  const removed = await run("DELETE FROM wishlist WHERE user_id = ? AND package_slug = ?", [user.id, slug]);
  if (!removed) await run("INSERT OR IGNORE INTO wishlist (user_id, package_slug) VALUES (?, ?)", [user.id, slug]);
  revalidatePath("/", "layout");
}
