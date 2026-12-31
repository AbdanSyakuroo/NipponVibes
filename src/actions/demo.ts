"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { locales } from "@/i18n/locale";
import { asLang, type Lang } from "@/i18n/routes";
import { allowAttempt, clientIp, createSession, getUser, safeNext, swapSession } from "@/lib/auth";
import { one } from "@/lib/db";
import { clearOldDemos, createDemo, DEMO_SECONDS, type DemoRole } from "@/lib/demo";

const asRole = (value: unknown): DemoRole => (value === "admin" ? "admin" : "user");

/** Masuk tanpa mendaftar, sebagai pengunjung atau admin. */
export async function startDemo(lang: Lang, wanted: DemoRole, form: FormData) {
  const { to, lang: safe } = locales[asLang(lang)], role = asRole(wanted), next = safeNext(form.get("next"), safe);
  if (!(await allowAttempt(`demo:${await clientIp()}`, 10))) redirect(to(`/masuk?gagal=demo&next=${encodeURIComponent(next)}`));
  await clearOldDemos();
  await createSession(await createDemo(role, safe), DEMO_SECONDS);
  redirect(role === "admin" ? to("/admin") : next);
}

/** Pindah ke akun pasangannya, lalu membuka halaman yang sedang menunggu peran itu. */
export async function switchDemo(lang: Lang, wanted: DemoRole) {
  const { to } = locales[asLang(lang)], user = await getUser(), role = asRole(wanted);
  if (!user?.demo) redirect(to("/masuk"));
  const other = await one<{ id: number }>("SELECT id FROM users WHERE demo = ? AND role = ?", [user.demo, role]);
  if (!other) redirect(to("/masuk"));
  await swapSession(other.id);
  revalidatePath("/", "layout");
  const quote = await one<{ code: string }>("SELECT code FROM quotes WHERE status = ? AND user_id IN (SELECT id FROM users WHERE demo = ?) ORDER BY id DESC", [role === "admin" ? "menunggu" : "ditawarkan", user.demo]);
  redirect(to(role === "admin" ? (quote ? "/admin/penawaran" : "/admin") : quote ? `/akun/penawaran/${quote.code}` : "/akun"));
}
