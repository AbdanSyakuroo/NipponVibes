"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { run } from "@/lib/db";
import { invalid, type FormState } from "@/lib/form";

const packageSchema = z.object({
  price: z.coerce.number("Harga harus angka.").int("Harga harus bulat.").min(100_000, "Harga minimal Rp 100.000.").max(1_000_000_000, "Harga terlalu besar."),
  seats: z.coerce.number("Kursi harus angka.").int("Kursi harus bulat.").min(1, "Minimal 1 kursi.").max(500, "Maksimal 500 kursi."),
});

export async function updatePackage(slug: string, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = packageSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form);
  await run("UPDATE packages SET price = ?, seats = ?, active = ? WHERE slug = ?", [
    parsed.data.price,
    parsed.data.seats,
    form.get("active") ? 1 : 0,
    slug,
  ]);
  revalidatePath("/", "layout");
  return { ok: true, message: "Tersimpan" };
}

export async function finishBooking(id: number) {
  await requireAdmin();
  await run("UPDATE bookings SET status = 'selesai' WHERE id = ? AND status = 'dibayar'", [id]);
  revalidatePath("/admin", "layout");
}

export async function cancelBookingAsAdmin(id: number) {
  await requireAdmin();
  await run("UPDATE bookings SET status = 'dibatalkan' WHERE id = ? AND status IN ('menunggu','dibayar')", [id]);
  revalidatePath("/admin", "layout");
}

export async function toggleMessageRead(id: number) {
  await requireAdmin();
  await run("UPDATE messages SET read_at = CASE WHEN read_at IS NULL THEN ? ELSE NULL END WHERE id = ?", [Date.now(), id]);
  revalidatePath("/admin", "layout");
}
