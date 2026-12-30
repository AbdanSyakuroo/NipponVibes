"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { login, register } from "@/actions/auth";
import { FormMessage, Submit } from "./form-parts";

type Props = { mode: "masuk" | "daftar"; next: string; google: boolean; notice?: ReactNode };

const LONG_ENOUGH = 8;

export function AuthForm({ mode, next, google, notice }: Props) {
  const isRegister = mode === "daftar";
  const [state, action, pending] = useActionState(isRegister ? register : login, {});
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
        <h1 className="pass-title">{isRegister ? "Buat akun" : "Masuk"}</h1>
        <p aria-hidden lang="ja" className="pt-1 font-display text-xl leading-snug text-ticket-deep">乗車券</p>
        <span aria-hidden className="pass-punch" />
        {isRegister
          ? <p aria-hidden className="pass-line pass-name"><span className="text-ticket-deep">Atas nama</span><b>{name}</b></p>
          : <p className="pass-line">{next.startsWith("/pesan") ? "Masuk dulu, lalu lanjut memesan." : "Buka tiket dan paket yang Anda simpan."}</p>}
      </div>
      <div className="pass-body">
        {state.message ? <FormMessage>{state.message}</FormMessage> : notice}
        <input type="hidden" name="next" value={next} />
        {google && (
          <>
            {/* Bukan <Link>: alamat ini langsung keluar ke Google, jadi tidak boleh dimuat lebih dulu. */}
            <a href={`/api/auth/google${query}`} rel="nofollow" className="google"><GoogleMark />Lanjutkan dengan Google</a>
            <p className="pass-or">atau dengan email</p>
          </>
        )}
        {isRegister && <Slot label="Nama" name="name" autoComplete="name" defaultValue={values?.name} error={errors?.name} onInput={(e) => setName(e.currentTarget.value)} />}
        <Slot label="Email" name="email" type="email" autoComplete="email" defaultValue={values?.email} error={errors?.email} />
        <Slot
          label="Kata sandi" name="password" type={shown ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"}
          autoCapitalize="none" spellCheck={false} error={errors?.password} hint={showHint ? "password-hint" : undefined}
          onInput={(e) => setLength(e.currentTarget.value.length)}
        >
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Sembunyikan sandi" : "Tampilkan sandi"}>
            {shown ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </button>
        </Slot>
        {showHint && (
          <div className="-mt-1 flex items-center justify-between gap-4 text-sm text-slate">
            <p id="password-hint">{length === 0 ? "Minimal 8 karakter" : left > 0 ? `Kurang ${left} karakter lagi` : "Panjangnya sudah cukup"}</p>
            <span aria-hidden className="holes">{Array.from({ length: LONG_ENOUGH }, (_, i) => <i key={i} data-on={i < length || undefined} />)}</span>
          </div>
        )}
        <Submit pending="Sebentar…">{isRegister ? "Daftar" : "Masuk"}</Submit>
        <p className="text-center">
          {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <Link className="link" href={`/${isRegister ? "masuk" : "daftar"}${query}`}>{isRegister ? "Masuk" : "Daftar"}</Link>
        </p>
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
