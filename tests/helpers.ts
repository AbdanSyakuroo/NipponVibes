import { test as base, type Page } from "@playwright/test";

/** Tiap tes datang dari alamat IP sendiri, karena web ini membatasi berapa akun yang dibuat dari satu IP. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, use, { testId }) => use({ "x-forwarded-for": `10.${testId.slice(-6).match(/../g)!.map((pair) => parseInt(pair, 16)).join(".")}` }),
});

export const dateIn = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
export const unique = () => `tes-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

/** Memilih dari dropdown dengan klik, seperti pengunjung. */
export async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("listbox", { name: label, exact: true }).getByRole("option", { name: option }).click();
}
