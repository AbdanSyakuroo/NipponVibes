import "server-only";
import { z } from "zod";
import type { Locale } from "@/i18n/locale";
import { invalid, valuesOf, type FormState } from "./form";
import { addDays, todayInJakarta } from "./format";
import { MAX_GUESTS, MAX_LEAD_DAYS, MIN_LEAD_DAYS } from "./pricing";

const schema = ({ t }: Locale) => z.object({
  departOn: z.iso.date(t("Pilih tanggal berangkat.", "Choose a departure date.")),
  guests: z.coerce.number(t("Isi jumlah tamu.", "Enter the number of guests.")).int().min(1, t("Minimal 1 tamu.", "At least 1 guest.")).max(MAX_GUESTS, t(`Maksimal ${MAX_GUESTS} tamu per pesanan.`, `${MAX_GUESTS} guests per booking at most.`)),
  contactName: z.string().trim().min(2, t("Isi nama pemesan.", "Enter the name for this booking.")).max(80, t("Nama maksimal 80 huruf.", "Use 80 letters at most.")),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 -]{7,18}$/, t("Tulis nomor yang bisa dihubungi, misalnya 0812 3456 7890.", "Enter a number we can reach you on, for example +62 812 3456 7890.")),
  notes: z.string().trim().max(500, t("Catatan maksimal 500 karakter.", "Use 500 characters at most.")),
});

type Input = z.infer<ReturnType<typeof schema>>;

/** Tanggal, tamu, dan pemesan dari formulir pesanan maupun permintaan harga. */
export function readBooking(say: Locale, form: FormData): { input: Input; wrong?: never } | { input?: never; wrong: FormState } {
  const parsed = schema(say).safeParse({ notes: "", ...Object.fromEntries(form) });
  if (!parsed.success) return { wrong: invalid(parsed.error, form) };
  const today = todayInJakarta(), { departOn } = parsed.data;
  if (departOn < addDays(today, MIN_LEAD_DAYS) || departOn > addDays(today, MAX_LEAD_DAYS)) {
    return { wrong: { errors: { departOn: say.t(`Pilih tanggal antara ${MIN_LEAD_DAYS} hari dan 1 tahun dari sekarang.`, `Choose a date between ${MIN_LEAD_DAYS} days and 1 year from now.`) }, values: valuesOf(form) } };
  }
  return { input: parsed.data };
}
