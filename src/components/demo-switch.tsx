"use client";

import { useFormStatus } from "react-dom";
import { switchDemo } from "@/actions/demo";
import { useLocale } from "@/i18n/client";
import "@/app/styles/demo.css";

/** Sakelar peran selama mode demo, selalu di bawah layar. */
export function DemoSwitch({ role }: { role: "user" | "admin" }) {
  const { lang, t } = useLocale();
  return (
    <div role="group" aria-label={t("Mode demo", "Demo mode")} className="demo-switch no-print">
      <span className="demo-name">{t("Mode demo", "Demo mode")}</span>
      {(["user", "admin"] as const).map((r) => (
        <form key={r} action={switchDemo.bind(null, lang, r)}><Side on={r === role}>{r === "admin" ? "Admin" : t("Pengunjung", "Visitor")}</Side></form>
      ))}
    </div>
  );
}

function Side({ on, children }: { on: boolean; children: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" aria-pressed={on} disabled={on || pending} data-pending={pending || undefined}>{children}</button>;
}
