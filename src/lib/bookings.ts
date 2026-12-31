import "server-only";
import { randomInt } from "node:crypto";
import { all, one } from "./db";
import { todayInJakarta } from "./format";

export type BookingStatus = "menunggu" | "dibayar" | "selesai" | "dibatalkan";
export type ShownStatus = BookingStatus | "kedaluwarsa";

export type Booking = {
  id: number;
  code: string;
  user_id: number;
  package_slug: string;
  depart_on: string;
  return_on: string;
  guests: number;
  contact_name: string;
  phone: string;
  addons: string;
  notes: string;
  business: number;
  total: number;
  status: BookingStatus;
  payment_method: string | null;
  created_at: number;
  expires_at: number;
  paid_at: number | null;
  /** Isian di bawah ini hanya ada pada pesanan yang berasal dari penawaran. */
  quote_id: number | null;
  route: string | null;
  style: string | null;
  reply: string | null;
};

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Kode yang mudah dibaca lewat telepon. NV untuk pesanan, RT untuk permintaan harga. */
export const newCode = (prefix: "NV" | "RT") => prefix + Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** Pesanan beserta rute penawarannya, kalau ada. */
export const BOOKINGS = "(SELECT b.*, q.route, q.style, q.reply FROM bookings b LEFT JOIN quotes q ON q.id = b.quote_id)";

export const PAYMENT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Syarat SQL untuk pesanan yang masih memegang kursi. Butuh satu argumen: waktu sekarang. */
export const HOLDS_SEAT = "(status IN ('dibayar','selesai') OR (status = 'menunggu' AND expires_at > ?))";

export const shownStatus = (b: Pick<Booking, "status" | "expires_at">): ShownStatus =>
  b.status === "menunggu" && b.expires_at <= Date.now() ? "kedaluwarsa" : b.status;

export const canReview = (b: Booking) =>
  b.status === "selesai" || (b.status === "dibayar" && b.return_on < todayInJakarta());

export const bookingsOf = (userId: number) =>
  all<Booking>(`SELECT * FROM ${BOOKINGS} WHERE user_id = ? ORDER BY created_at DESC`, [userId]);

export const findBooking = (code: string, userId: number) =>
  one<Booking>(`SELECT * FROM ${BOOKINGS} WHERE code = ? AND user_id = ?`, [code, userId]);
