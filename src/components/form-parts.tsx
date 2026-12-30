"use client";

import { CircleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";

type FieldProps = { label: string; name: string; error?: string; hint?: string };

const describe = (name: string, error?: string, hint?: string) =>
  [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(" ") || undefined;

function Shell({ label, name, error, hint, children }: FieldProps & { children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="mb-1.5 block font-bold">{label}</label>
      {children}
      {hint && <p id={`${name}-hint`} className="mt-1.5 text-sm text-slate">{hint}</p>}
      {error && <p id={`${name}-error`} className="mt-1.5 text-sm font-bold text-red">{error}</p>}
    </div>
  );
}

export function Input({ label, name, error, hint, ...rest }: FieldProps & ComponentProps<"input">) {
  return (
    <Shell {...{ label, name, error, hint }}>
      <input id={name} name={name} className="field" aria-invalid={!!error} aria-describedby={describe(name, error, hint)} {...rest} />
    </Shell>
  );
}

export function TextArea({ label, name, error, hint, ...rest }: FieldProps & ComponentProps<"textarea">) {
  return (
    <Shell {...{ label, name, error, hint }}>
      <textarea id={name} name={name} rows={5} className="field" aria-invalid={!!error} aria-describedby={describe(name, error, hint)} {...rest} />
    </Shell>
  );
}

export function Submit({ children, pending, className = "btn btn-main" }: { children: ReactNode; pending: string; className?: string }) {
  const status = useFormStatus();
  return <button type="submit" disabled={status.pending} className={className}>{status.pending ? pending : children}</button>;
}

export function FormMessage({ children }: { children?: string }) {
  return <div role="alert" className="empty:hidden">{children && <p className="flex gap-3 rounded-xl bg-red/8 px-4 py-3 font-bold text-red-deep"><CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" /><span>{children}</span></p>}</div>;
}
