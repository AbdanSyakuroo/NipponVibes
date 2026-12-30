"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { allowAttempt, createSession, destroySession, hashPassword, safeNext, verifyPassword } from "@/lib/auth";
import { one, run } from "@/lib/db";
import { finishLink } from "@/lib/google";
import { invalid, valuesOf, type FormState } from "@/lib/form";

const email = z.string().trim().toLowerCase().pipe(z.email("Tulis email yang valid, misalnya nama@gmail.com."));

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 huruf.").max(80, "Nama maksimal 80 huruf."),
  email,
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(200, "Kata sandi terlalu panjang."),
});

const loginSchema = z.object({ email, password: z.string().min(1, "Isi kata sandi.").max(200, "Kata sandi terlalu panjang.") });

const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";

const TOO_MANY = "Terlalu banyak percobaan. Coba lagi dalam 15 menit.";

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form, ["password"]);
  const { name, email, password } = parsed.data;

  const values = valuesOf(form, ["password"]);
  if (!(await allowAttempt(`daftar:${await clientIp()}`, 20))) return { message: TOO_MANY, values };

  const created = await one<{ id: number }>(
    `INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [name, email, await hashPassword(password), Date.now()],
  );
  if (!created) {
    const viaGoogle = await one("SELECT 1 FROM users WHERE email = ? AND password_hash = ''", [email]);
    return { errors: { email: viaGoogle ? "Email ini sudah terdaftar lewat Google. Pakai tombol Google di atas." : "Email ini sudah terdaftar. Masuk saja dengan akun itu." }, values };
  }

  await createSession(created.id);
  redirect(safeNext(form.get("next")));
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error, form, ["password"]);
  const { email, password } = parsed.data;

  const values = valuesOf(form, ["password"]);
  const allowed = (await allowAttempt(`masuk:${email}`, 10)) && (await allowAttempt(`masuk-ip:${await clientIp()}`, 60));
  if (!allowed) return { message: TOO_MANY, values };

  const user = await one<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", [email]);
  // Tetap menghitung hash walau akun tidak ada, supaya lama respons tidak membocorkan email terdaftar.
  const valid = await verifyPassword(password, user?.password_hash ?? `x:${"00".repeat(64)}`);
  if (!user || !valid) return { message: "Email atau kata sandi salah.", values };

  await finishLink(user.id, email);
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
