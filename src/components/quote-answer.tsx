"use client";

import { useActionState } from "react";
import { acceptQuote, dropQuote } from "@/actions/quotes";
import { useLocale } from "@/i18n/client";
import { FormMessage, Submit } from "./form-parts";

/** Jawaban pengunjung atas harga yang ditawarkan. */
export function QuoteAnswer({ code, price }: { code: string; price: number }) {
  const { lang, t } = useLocale();
  const [state, action] = useActionState(acceptQuote.bind(null, lang, code, price), {});
  return (
    <div className="mt-5 grid gap-2.5">
      <FormMessage>{state.message}</FormMessage>
      <form action={action}><Submit pending={t("Membuat pesanan…", "Making your booking…")} className="btn btn-main w-full">{t("Setuju dan lanjut bayar", "Accept and go to payment")}</Submit></form>
      <DropQuote code={code} ask={t("Tolak harga ini? Anda bisa meminta harga baru kapan saja.", "Decline this price? You can ask for a new one at any time.")} label={t("Tolak", "Decline")} />
    </div>
  );
}

export function DropQuote({ code, ask, label }: { code: string; ask: string; label: string }) {
  const { lang, t } = useLocale();
  return (
    <form action={dropQuote.bind(null, lang, code)} onSubmit={(e) => { if (!confirm(ask)) e.preventDefault(); }}>
      <Submit pending={t("Menyimpan…", "Saving…")} className="btn btn-plain w-full">{label}</Submit>
    </form>
  );
}
