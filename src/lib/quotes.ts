import "server-only";
import type { StyleId } from "@/content/planner";
import type { Lang } from "@/i18n/routes";
import { all, one } from "./db";
import { todayInJakarta } from "./format";

/**
 * Permintaan harga untuk rute yang disusun sendiri.
 * menunggu: harganya belum diisi admin. ditawarkan: menunggu jawaban pengunjung. ditutup: tidak bisa dilayani.
 */
export type QuoteStatus = "menunggu" | "ditawarkan" | "disetujui" | "ditolak" | "dibatalkan" | "ditutup";
export type ShownQuote = QuoteStatus | "kedaluwarsa";

export type Quote = {
  id: number;
  code: string;
  user_id: number;
  /** "tokyo.3,kyoto.2", sama seperti di alamat halaman Susun rute. */
  route: string;
  style: StyleId;
  /** Bahasa pengunjungnya, supaya balasan admin memakai bahasa yang sama. */
  lang: Lang;
  depart_on: string;
  return_on: string;
  guests: number;
  contact_name: string;
  phone: string;
  notes: string;
  /** Perkiraan biaya untuk semua tamu saat dikirim, tanpa pesawat. Kosong kalau kursnya sedang tidak tersedia. */
  estimate: number | null;
  status: QuoteStatus;
  /** Harga untuk semua tamu. */
  price: number | null;
  reply: string;
  valid_until: number | null;
  created_at: number;
};

/** Penawaran paling lambat dijawab sekian hari sebelum berangkat, supaya tiket dan hotelnya masih sempat dipesan. */
export const ANSWER_LEAD_DAYS = 7;

export const shownQuote = (q: Pick<Quote, "status" | "valid_until" | "depart_on">): ShownQuote =>
  (q.status === "ditawarkan" && q.valid_until! <= Date.now()) || (q.status === "menunggu" && q.depart_on <= todayInJakarta()) ? "kedaluwarsa" : q.status;

export const quotesOf = (userId: number) => all<Quote>("SELECT * FROM quotes WHERE user_id = ? ORDER BY created_at DESC", [userId]);

export const findQuote = (code: string, userId: number) => one<Quote>("SELECT * FROM quotes WHERE code = ? AND user_id = ?", [code, userId]);

/** Halaman untuk meminta harga lagi dengan rute yang sama. */
export const askAgain = ({ route, style }: { route: string; style: string }) => `/rencana/penawaran?rute=${route}&gaya=${style}`;
