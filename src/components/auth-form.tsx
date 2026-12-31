"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { login, register } from "@/actions/auth";
import { startDemo } from "@/actions/demo";
import { Link, useLocale } from "@/i18n/client";
import { canonicalPath } from "@/i18n/routes";
import { FormMessage, Submit } from "./form-parts";
import "@/app/styles/auth.css";
import "@/app/styles/demo.css";

type Props = { mode: "masuk" | "daftar"; next: string; google: boolean; notice?: ReactNode };

const LONG_ENOUGH = 8;

export function AuthForm({ mode, next, google, notice }: Props) {
  const { lang, t, many } = useLocale(), isRegister = mode === "daftar";
  const [state, action, pending] = useActionState((isRegister ? register : login).bind(null, lang), {});
  const [name, setName] = useState(""), [length, setLength] = useState(0), [shown, setShown] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const { values, errors } = state;
  const query = `?next=${encodeURIComponent(next)}`;

  // Setelah ditolak, kursor langsung di isian yang perlu dibetulkan. Kata sandinya sudah dikosongkan browser.
  useEffect(() => {
    if (!errors && !state.message) return;
    setLength(0);
    form.current?.querySelector<HTMLInputElement>(errors ? "[aria-invalid='true']" : "[name='password']")?.focus();
  }, [state, errors]);

  const left = LONG_ENOUGH - length;
  const showHint = isRegister && !(errors?.password && !length); // Pesan galatnya sudah menyebut hal yang sama.
  return (
    <form ref={form} action={action} noValidate className="pass" data-punched={pending || undefined}>
      <div className="pass-head">
        <span aria-hidden className="ticket-weave" />
        <h1 className="pass-title">{isRegister ? t("Buat akun", "Create account") : t("Masuk", "Sign in")}</h1>
        <p aria-hidden lang="ja" className="pt-1 font-display text-xl leading-snug text-ticket-deep">乗車券</p>
        <span aria-hidden className="pass-punch" />
        {isRegister
          ? <p aria-hidden className="pass-line pass-name"><span className="text-ticket-deep">{t("Atas nama", "Issued to")}</span><b>{name}</b></p>
          : <p className="pass-line">{canonicalPath(next).startsWith("/pesan") ? t("Masuk dulu, lalu lanjut memesan.", "Sign in first, then carry on booking.") : t("Buka tiket dan paket yang Anda simpan.", "Open your tickets and saved packages.")}</p>}
      </div>
      <div className="pass-body">
        {state.message ? <FormMessage>{state.message}</FormMessage> : notice}
        <input type="hidden" name="next" value={next} />
        {google && (
          <>
            {/* Bukan <Link>: alamat ini langsung keluar ke Google, jadi tidak boleh dimuat lebih dulu. */}
            <a href={`/api/auth/google${query}`} rel="nofollow" className="google"><GoogleMark />{t("Lanjutkan dengan Google", "Continue with Google")}</a>
            <p className="pass-or">{t("atau dengan email", "or with email")}</p>
          </>
        )}
        {isRegister && <Slot label={t("Nama", "Name")} name="name" autoComplete="name" defaultValue={values?.name} error={errors?.name} onInput={(e) => setName(e.currentTarget.value)} />}
        <Slot label="Email" name="email" type="email" autoComplete="email" defaultValue={values?.email} error={errors?.email} />
        <Slot
          label={t("Kata sandi", "Password")} name="password" type={shown ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"}
          autoCapitalize="none" spellCheck={false} error={errors?.password} hint={showHint ? "password-hint" : undefined}
          onInput={(e) => setLength(e.currentTarget.value.length)}
        >
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? t("Sembunyikan sandi", "Hide password") : t("Tampilkan sandi", "Show password")}>
            {shown ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </button>
        </Slot>
        {showHint && (
          <div className="-mt-1 flex items-center justify-between gap-4 text-sm text-slate">
            <p id="password-hint">{length === 0 ? t("Minimal 8 karakter", "At least 8 characters") : left > 0 ? t(`Kurang ${left} karakter lagi`, `${many(left, "", "more character")} to go`) : t("Panjangnya sudah cukup", "Long enough")}</p>
            <span aria-hidden className="holes">{Array.from({ length: LONG_ENOUGH }, (_, i) => <i key={i} data-on={i < length || undefined} />)}</span>
          </div>
        )}
        <Submit pending={t("Sebentar…", "One moment…")}>{isRegister ? t("Daftar", "Sign up") : t("Masuk", "Sign in")}</Submit>
        <p className="text-center">
          {isRegister ? t("Sudah punya akun?", "Already have an account?") : t("Belum punya akun?", "No account yet?")}{" "}
          <Link className="link" href={`/${isRegister ? "masuk" : "daftar"}${query}`}>{isRegister ? t("Masuk", "Sign in") : t("Daftar", "Sign up")}</Link>
        </p>
        {!isRegister && (
          <>
            <p className="pass-or">{t("atau coba tanpa daftar", "or try it without an account")}</p>
            <div className="pass-demo">
              <button formAction={startDemo.bind(null, lang, "user")} className="btn btn-plain">{t("Demo pengunjung", "Visitor demo")}</button>
              <button formAction={startDemo.bind(null, lang, "admin")} className="btn btn-plain">{t("Demo admin", "Admin demo")}</button>
            </div>
          </>
        )}
      </div>
    </form>
  );
}

function Slot({ label, name, error, hint, children, ...rest }: { label: string; name: string; error?: string; hint?: string } & ComponentProps<"input">) {
  return (
    <div>
      <div className="slot">
        <label htmlFor={name}>{label}</label>
        <input id={name} name={name} aria-invalid={!!error} aria-describedby={[error && `${name}-error`, hint].filter(Boolean).join(" ") || undefined} {...rest} />
        {children}
      </div>
      {error && <p id={`${name}-error`} className="mt-1.5 text-sm font-bold text-red">{error}</p>}
    </div>
  );
}

/** Lambang resmi Google. Warnanya tidak boleh diubah. */
const GoogleMark = () => (
  <svg aria-hidden viewBox="0 0 48 48" className="size-5 shrink-0">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
