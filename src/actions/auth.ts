"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { locales, type Locale } from "@/i18n/locale";
import { asLang, type Lang } from "@/i18n/routes";
import { allowAttempt, createSession, destroySession, hashPassword, safeNext, verifyPassword } from "@/lib/auth";
import { one } from "@/lib/db";
import { finishLink } from "@/lib/google";
import { invalid, valuesOf, type FormState } from "@/lib/form";

// Bahasanya dititipkan formulir sebagai argumen pertama. Isinya datang dari browser, jadi selalu dilewatkan asLang.

const emailOf = ({ t }: Locale) => z.string().trim().toLowerCase().pipe(z.email(t("Tulis email yang valid, misalnya nama@gmail.com.", "Enter a valid email, for example name@gmail.com.")));
const tooLong = ({ t }: Locale) => t("Kata sandi terlalu panjang.", "This password is too long.");

const registerSchema = (say: Locale) => z.object({
  name: z.string().trim().min(2, say.t("Nama minimal 2 huruf.", "Use at least 2 letters.")).max(80, say.t("Nama maksimal 80 huruf.", "Use 80 letters at most.")),
  email: emailOf(say),
  password: z.string().min(8, say.t("Kata sandi minimal 8 karakter.", "Use at least 8 characters.")).max(200, tooLong(say)),
});

const loginSchema = (say: Locale) => z.object({ email: emailOf(say), password: z.string().min(1, say.t("Isi kata sandi.", "Enter your password.")).max(200, tooLong(say)) });

const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";

const tooMany = ({ t }: Locale) => t("Terlalu banyak percobaan. Coba lagi dalam 15 menit.", "Too many attempts. Try again in 15 minutes.");

export async function register(lang: Lang, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)], { t } = say;
  const parsed = registerSchema(say).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form, ["password"]);
  const { name, email, password } = parsed.data;

  const values = valuesOf(form, ["password"]);
  if (!(await allowAttempt(`daftar:${await clientIp()}`, 20))) return { message: tooMany(say), values };

  const created = await one<{ id: number }>(
    `INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [name, email, await hashPassword(password), Date.now()],
  );
  if (!created) {
    const viaGoogle = await one("SELECT 1 FROM users WHERE email = ? AND password_hash = ''", [email]);
    return {
      errors: {
        email: viaGoogle
          ? t("Email ini sudah terdaftar lewat Google. Pakai tombol Google di atas.", "This email is already registered through Google. Use the Google button above.")
          : t("Email ini sudah terdaftar. Masuk saja dengan akun itu.", "This email already has an account. Sign in with it instead."),
      },
      values,
    };
  }

  await createSession(created.id);
  redirect(safeNext(form.get("next"), say.lang));
}

export async function login(lang: Lang, _: FormState, form: FormData): Promise<FormState> {
  const say = locales[asLang(lang)];
  const parsed = loginSchema(say).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form, ["password"]);
  const { email, password } = parsed.data;

  const values = valuesOf(form, ["password"]);
  const allowed = (await allowAttempt(`masuk:${email}`, 10)) && (await allowAttempt(`masuk-ip:${await clientIp()}`, 60));
  if (!allowed) return { message: tooMany(say), values };

  const user = await one<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", [email]);
  // Tetap menghitung hash walau akun tidak ada, supaya lama respons tidak membocorkan email terdaftar.
  const valid = await verifyPassword(password, user?.password_hash ?? `x:${"00".repeat(64)}`);
  if (!user || !valid) return { message: say.t("Email atau kata sandi salah.", "Wrong email or password."), values };

  await finishLink(user.id, email);
  await createSession(user.id);
  redirect(safeNext(form.get("next"), say.lang));
}

export async function logout(lang: Lang) {
  await destroySession();
  redirect(locales[asLang(lang)].to("/"));
}
