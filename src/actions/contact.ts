"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { locales, type Locale } from "@/i18n/locale";
import { asLang, type Lang } from "@/i18n/routes";
import { allowAttempt } from "@/lib/auth";
import { run } from "@/lib/db";
import { invalid, valuesOf, type FormState } from "@/lib/form";

const schema = ({ t }: Locale) => z.object({
  name: z.string().trim().min(2, t("Isi nama Anda.", "Enter your name.")).max(80, t("Nama maksimal 80 huruf.", "Use 80 letters at most.")),
  email: z.string().trim().pipe(z.email(t("Tulis email yang valid supaya kami bisa membalas.", "Enter a valid email so we can reply."))),
  subject: z.string().trim().min(3, t("Isi topik pesan.", "Choose a topic.")).max(120, t("Topik maksimal 120 huruf.", "Keep the topic under 120 letters.")),
  body: z.string().trim().min(10, t("Tulis pesan minimal 10 karakter.", "Write at least 10 characters.")).max(3000, t("Pesan maksimal 3.000 karakter.", "Use 3,000 characters at most.")),
});

export async function sendMessage(lang: Lang, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)];
  const parsed = schema(say).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  if (!(await allowAttempt(`pesan:${ip}`, 5))) {
    return { message: say.t("Anda sudah mengirim beberapa pesan. Coba lagi dalam 15 menit.", "You have already sent several messages. Try again in 15 minutes."), values: valuesOf(form) };
  }
  const { name, email, subject, body } = parsed.data;
  await run("INSERT INTO messages (name, email, subject, body, created_at) VALUES (?, ?, ?, ?, ?)", [name, email, subject, body, Date.now()]);
  return { ok: true };
}
