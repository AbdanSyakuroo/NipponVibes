import type { z } from "zod";

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

/** Pesan galat pertama per kolom, plus isian terakhir agar formulir tidak kosong lagi. */
export function invalid(error: z.ZodError, form: FormData, hide: string[] = []): FormState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { errors, values: valuesOf(form, hide) };
}

export function valuesOf(form: FormData, hide: string[] = []) {
  const values: Record<string, string> = {};
  for (const [key, value] of form) if (typeof value === "string" && !hide.includes(key)) values[key] = value;
  return values;
}
