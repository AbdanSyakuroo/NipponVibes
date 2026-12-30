"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { allowAttempt } from "@/lib/auth";
import { run } from "@/lib/db";
import { invalid, valuesOf, type FormState } from "@/lib/form";

const schema = z.object({
  name: z.string().trim().min(2, "Isi nama Anda.").max(80, "Nama maksimal 80 huruf."),
  email: z.string().trim().pipe(z.email("Tulis email yang valid supaya kami bisa membalas.")),
  subject: z.string().trim().min(3, "Isi topik pesan.").max(120, "Topik maksimal 120 huruf."),
  body: z.string().trim().min(10, "Tulis pesan minimal 10 karakter.").max(3000, "Pesan maksimal 3.000 karakter."),
});

export async function sendMessage(_: FormState, form: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  if (!(await allowAttempt(`pesan:${ip}`, 5))) {
    return { message: "Anda sudah mengirim beberapa pesan. Coba lagi dalam 15 menit.", values: valuesOf(form) };
  }
  const { name, email, subject, body } = parsed.data;
  await run("INSERT INTO messages (name, email, subject, body, created_at) VALUES (?, ?, ?, ?, ?)", [name, email, subject, body, Date.now()]);
  return { ok: true };
}
