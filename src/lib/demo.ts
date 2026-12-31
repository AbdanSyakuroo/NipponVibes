import "server-only";
import { randomBytes } from "node:crypto";
import { calculatePrice } from "@/lib/pricing";
import { locales } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import { newCode } from "./bookings";
import { batch, one } from "./db";
import { addDays, todayInJakarta } from "./format";
import { listPackages } from "./packages";

/**
 * Mode demo: siapa pun bisa mencoba web ini sebagai pengunjung dan admin tanpa mendaftar.
 * Tiap demo mendapat dua akun sekali pakai dengan isi kolom users.demo yang sama. Admin demo hanya melihat dan mengubah data dari pasangannya sendiri.
 */
export type DemoRole = "user" | "admin";
export const DEMO_SECONDS = 24 * 60 * 60;

/** Menghapus demo yang sudah lewat sehari beserta semua isinya. */
export async function clearOldDemos() {
  const old = Date.now() - DEMO_SECONDS * 1000, theirs = "(SELECT id FROM users WHERE demo IS NOT NULL AND created_at < ?)";
  if (!(await one(`SELECT 1 FROM users WHERE id IN ${theirs}`, [old]))) return;
  await batch([
    { sql: `DELETE FROM messages WHERE demo IN (SELECT demo FROM users WHERE id IN ${theirs})`, args: [old] },
    { sql: `DELETE FROM reviews WHERE booking_id IN (SELECT id FROM bookings WHERE user_id IN ${theirs})`, args: [old] },
    ...["bookings", "quotes", "wishlist", "sessions"].map((table) => ({ sql: `DELETE FROM ${table} WHERE user_id IN ${theirs}`, args: [old] })),
    { sql: "DELETE FROM users WHERE demo IS NOT NULL AND created_at < ?", args: [old] },
  ]);
}

/** Membuat pasangan akun demo dengan sedikit isi, supaya kedua sisinya tidak kosong. Mengembalikan akun yang diminta. */
export async function createDemo(role: DemoRole, lang: Lang) {
  const { t } = locales[lang], id = randomBytes(6).toString("hex"), now = Date.now(), today = todayInJakarta(), day = 864e5;
  // example.com memang disediakan untuk contoh, jadi alamat ini tidak pernah milik siapa pun.
  const tag = id.slice(0, 6), visitor = `tamu.${tag}@example.com`, admin = `admin.${tag}@example.com`, me = "(SELECT id FROM users WHERE email = ?)";
  const guest = t("Tamu Demo", "Demo Guest"), phone = "0800 0000 0000";
  const pack = (await listPackages(lang)).find((p) => p.cities.length > 1), depart = addDays(today, 45);
  // Kata sandinya kosong, jadi kedua akun ini tidak bisa dimasuki lewat formulir.
  const account = (name: string, email: string, as: DemoRole) => ({ sql: "INSERT INTO users (name, email, password_hash, role, created_at, demo) VALUES (?, ?, '', ?, ?, ?)", args: [name, email, as, now, id] });
  await batch([
    account(guest, visitor, "user"),
    account("Admin Demo", admin, "admin"),
    ...(pack ? [{
      sql: `INSERT INTO bookings (code, user_id, package_slug, depart_on, return_on, guests, contact_name, phone, addons, notes, business, total, status, payment_method, created_at, expires_at, paid_at)
            VALUES (?, ${me}, ?, ?, ?, 2, ?, ?, '[]', '', 0, ?, 'dibayar', 'QRIS', ?, ?, ?)`,
      args: [newCode("NV"), visitor, pack.slug, depart, addDays(depart, pack.days - 1), guest, phone, calculatePrice(pack.price, 2, pack.days, []).total, now - 2 * day, now - day, now - 2 * day],
    }] : []),
    // Yang mulai sebagai admin langsung punya satu permintaan untuk diberi harga. Yang mulai sebagai pengunjung akan mengirim miliknya sendiri.
    ...(role === "admin" ? [{
      sql: `INSERT INTO quotes (code, user_id, route, style, lang, depart_on, return_on, guests, contact_name, phone, notes, estimate, status, reply, created_at)
            VALUES (?, ${me}, 'tokyo.3,kyoto.3,osaka.2', 'nyaman', ?, ?, ?, 2, ?, ?, ?, NULL, 'menunggu', '', ?)`,
      args: [newCode("RT"), visitor, lang, addDays(today, 90), addDays(today, 97), guest, phone, t("Ingin satu malam di ryokan.", "We would love one night in a ryokan."), now - 36e5],
    }] : []),
    {
      sql: "INSERT INTO messages (name, email, subject, body, created_at, demo) VALUES (?, ?, ?, ?, ?, ?)",
      args: [guest, visitor, t("Soal paket", "About a package"), t("Apakah hotelnya dekat dengan stasiun?", "Is the hotel close to a station?"), now - 2 * 36e5, id],
    },
  ]);
  return (await one<{ id: number }>("SELECT id FROM users WHERE email = ?", [role === "admin" ? admin : visitor]))!.id;
}
