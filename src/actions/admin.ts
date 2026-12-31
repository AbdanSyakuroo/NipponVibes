"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales, type Locale } from "@/i18n/locale";
import { asLang, type Lang } from "@/i18n/routes";
import { OWN_SIDE, requireAdmin, requireDesk } from "@/lib/auth";
import { run } from "@/lib/db";
import { invalid, type FormState } from "@/lib/form";

const packageSchema = ({ t, rupiah }: Locale) => z.object({
  price: z.coerce.number(t("Harga harus angka.", "The price must be a number.")).int(t("Harga harus bulat.", "The price must be a whole number."))
    .min(100_000, t(`Harga minimal ${rupiah(100_000)}.`, `The price must be at least ${rupiah(100_000)}.`)).max(1_000_000_000, t("Harga terlalu besar.", "The price is too high.")),
  seats: z.coerce.number(t("Kursi harus angka.", "Seats must be a number.")).int(t("Kursi harus bulat.", "Seats must be a whole number."))
    .min(1, t("Minimal 1 kursi.", "At least 1 seat.")).max(500, t("Maksimal 500 kursi.", "500 seats at most.")),
});

export async function updatePackage(lang: Lang, slug: string, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)];
  await requireAdmin(say.lang);
  const parsed = packageSchema(say).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form);
  await run("UPDATE packages SET price = ?, seats = ?, active = ? WHERE slug = ?", [
    parsed.data.price,
    parsed.data.seats,
    form.get("active") ? 1 : 0,
    slug,
  ]);
  revalidatePath("/", "layout");
  return { ok: true, message: say.t("Tersimpan", "Saved") };
}

export async function finishBooking(lang: Lang, id: number) {
  const { demo } = await requireDesk(asLang(lang));
  await run(`UPDATE bookings SET status = 'selesai' WHERE id = ? AND status = 'dibayar' AND ${OWN_SIDE}`, [id, demo]);
  revalidatePath("/", "layout");
}

export async function cancelBookingAsAdmin(lang: Lang, id: number) {
  const { demo } = await requireDesk(asLang(lang));
  await run(`UPDATE bookings SET status = 'dibatalkan' WHERE id = ? AND status IN ('menunggu','dibayar') AND ${OWN_SIDE}`, [id, demo]);
  revalidatePath("/", "layout");
}

export async function toggleMessageRead(lang: Lang, id: number) {
  const { demo } = await requireDesk(asLang(lang));
  await run("UPDATE messages SET read_at = CASE WHEN read_at IS NULL THEN ? ELSE NULL END WHERE id = ? AND demo IS ?", [Date.now(), id, demo]);
  revalidatePath("/", "layout");
}
