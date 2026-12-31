import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { langs, localPath } from "../src/i18n/routes";
import { choose, dateIn, test, unique } from "./helpers";

async function register(page: Page, name = "Sari Wijaya", next = "/akun") {
  const email = unique();
  await page.goto(`/daftar?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Nama").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("rahasia-123");
  await page.getByRole("main").getByRole("button", { name: "Daftar" }).click();
  await page.waitForURL(`**${next}`);
  return email;
}

const makeAdmin = (email: string) => execFileSync("node", ["scripts/make-admin.mjs", email], { env: { ...process.env, DATABASE_URL: "file:data/test.db" } });

/** Selama halaman lama berganti ke halaman baru, ketukan belum sampai ke isinya. */
const settled = (page: Page) => page.waitForFunction(() => !document.getAnimations().some((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition")));

async function pickDate(page: Page, iso: string) {
  const day = page.locator(`[data-day="${iso}"]`);
  await expect(page.getByRole("button", { name: "Bulan berikutnya" })).toBeVisible();
  for (let i = 0; i < 12 && !(await day.count()); i++) await page.getByRole("button", { name: "Bulan berikutnya" }).click();
  await day.click();
}

async function fillBooking(page: Page, slug: string, date: string, extraGuests = 0) {
  await page.goto(`/pesan/${slug}`);
  await pickDate(page, date);
  for (let i = 0; i < extraGuests; i++) await page.getByRole("button", { name: "Tambah tamu" }).click();
  await page.getByLabel("Nomor HP").fill("0812 3456 7890");
}

test("pesan, bayar, selesai, lalu tulis ulasan", async ({ page, browser }) => {
  await page.goto("/paket/osaka-dapur-jepang");
  await page.getByRole("link", { name: "Pesan paket ini" }).click();
  await expect(page).toHaveURL(/\/masuk\?next=/);
  await register(page, "Sari Wijaya", "/pesan/osaka-dapur-jepang");
  await fillBooking(page, "osaka-dapur-jepang", dateIn(40), 3);
  await page.getByLabel("Asuransi perjalanan").check();
  // 5 orang x 17,9 jt = 89,5 jt; diskon 5% = 4,475 jt; asuransi 5 x 350 rb = 1,75 jt
  await expect(page.getByRole("complementary")).toContainText("86.775.000");
  // Hotel bintang 4 dihitung per malam: 5 orang x 4 malam x 750 rb = 15 jt.
  await page.getByLabel("Naik ke hotel bintang 4").check();
  await expect(page.getByRole("complementary")).toContainText("101.775.000");
  await page.getByLabel("Naik ke hotel bintang 4").uncheck();
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await page.waitForURL("**/akun/pesanan/NV*");
  const code = page.url().split("/").pop()!;
  await expect(page.getByRole("timer")).toHaveText(/^(23\.59|24\.00)\.\d\d$/);
  await expect(page.getByText(/^Hari 1: /)).toBeVisible();
  expect((await page.request.get(`/akun/pesanan/${code}/kalender`)).status(), "kalender baru ada sesudah lunas").toBe(404);
  await page.getByText("QRIS").click();
  await page.getByRole("button", { name: /^Bayar/ }).click();
  await expect(page.getByRole("region", { name: "Tiket" })).toContainText(code);
  const calendar = page.waitForEvent("download");
  await page.getByRole("link", { name: "Simpan ke kalender" }).click();
  const event = (await readFile(await (await calendar).path(), "utf8")).replaceAll("\r\n ", "");
  expect(event).toContain(`DTSTART;VALUE=DATE:${dateIn(40).replaceAll("-", "")}`);
  expect(event).toContain("SUMMARY:Jepang: Osaka\\, dapur Jepang");
  await page.goto("/akun");
  await expect(page.getByRole("region", { name: "Berangkat" })).toContainText(/(39|40) hari lagi/); // Beda sehari kalau di Jakarta sudah lewat tengah malam.
  await page.getByRole("link", { name: "Buka tiketnya" }).click();
  await page.waitForURL(`**/akun/pesanan/${code}`);
  await expect(page.getByText("Bagaimana perjalanannya?")).toHaveCount(0);

  const admin = await browser.newPage();
  const adminEmail = await register(admin, "Admin Tes");
  expect((await admin.goto("/admin"))?.status()).toBe(404);
  makeAdmin(adminEmail);
  await admin.goto("/admin/pesanan");
  await admin.getByRole("listitem").filter({ hasText: code }).getByRole("button", { name: "Tandai selesai" }).click();
  await expect(admin.getByRole("listitem").filter({ hasText: code })).toContainText("Selesai");
  await admin.getByRole("navigation", { name: "Saring status" }).getByRole("link", { name: /^Selesai/ }).click();
  await expect(admin).toHaveURL(/status=selesai/);
  await expect(admin.getByRole("listitem").filter({ hasText: code })).toBeVisible();
  await admin.goto("/admin");
  await expect(admin.getByText("Pendapatan")).toBeVisible();

  // Admin mengubah harga, halaman publik ikut berubah.
  await admin.goto("/admin/paket");
  const row = admin.locator("form").filter({ hasText: "Shibuya akhir pekan panjang" });
  await row.getByLabel("Harga per orang").fill("15100000");
  await row.getByRole("button", { name: "Simpan" }).click();
  await expect(row.getByText("Tersimpan")).toBeVisible();
  await expect(row.getByLabel("Harga per orang")).toHaveValue("15100000");
  await admin.goto("/paket/shibuya-akhir-pekan");
  await expect(admin.getByRole("complementary")).toContainText("15.100.000");

  await page.reload();
  await page.locator(".star-pick label").last().click();
  await expect(page.getByRole("radio", { name: "5 bintang" })).toBeChecked();
  await page.getByLabel("Cerita Anda").fill("Takoyaki di Dotonbori enak sekali.");
  await page.getByRole("button", { name: "Kirim ulasan" }).click();
  await expect(page.getByText("Ulasan Anda")).toBeVisible();
  await page.goto("/paket/osaka-dapur-jepang");
  await expect(page.getByText("Takoyaki di Dotonbori enak sekali.")).toBeVisible();
  await expect(page.getByText("5,0 dari 1 ulasan")).toBeVisible();

  // Pesanan orang lain tidak bisa dibuka.
  expect((await admin.goto(`/akun/pesanan/${code}`))?.status()).toBe(404);
});

test("kuota tidak bisa dilewati walau dipesan bersamaan", async ({ browser }) => {
  const pages = await Promise.all([1, 2, 3].map(async () => (await browser.newContext()).newPage()));
  await Promise.all(pages.map(async (p) => { await register(p); await fillBooking(p, "nara-kota-rusa", dateIn(60), 8); }));
  await Promise.all(pages.map((p) => p.getByRole("button", { name: "Pesan sekarang" }).click()));
  await Promise.all(pages.map((p) => expect(p.getByText(/Sisa 6 kursi|Bayar sebelum/)).toBeVisible()));
  const won = pages.filter((p) => p.url().includes("/akun/pesanan/"));
  expect(won).toHaveLength(1);

  // Pembatalan melepas kursi lagi.
  won[0]!.on("dialog", (d) => d.accept());
  await won[0]!.getByRole("button", { name: "Batalkan pesanan" }).click();
  await expect(won[0]!.getByText("Pesanan ini sudah dibatalkan.")).toBeVisible();
  const other = pages.find((p) => p !== won[0])!;
  await other.getByRole("button", { name: "Pesan sekarang" }).click();
  await other.waitForURL("**/akun/pesanan/NV*");
});

test("isian salah ditolak dengan pesan yang jelas", async ({ page }) => {
  const email = await register(page);
  await page.goto("/pesan/kyoto-kota-kuil");
  await expect(page.locator(`[data-day="${dateIn(2)}"]:enabled`)).toHaveCount(0);
  await page.getByLabel("Nomor HP").fill("0812 3456 7890");
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await expect(page.getByText("Pilih tanggal berangkat.")).toBeVisible();
  // Tanggal yang dipaksakan lewat permintaan langsung tetap ditolak server.
  await page.locator("input[name=departOn]").evaluate((el: HTMLInputElement, v) => { el.value = v; }, dateIn(2));
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await expect(page.getByText(/Pilih tanggal antara/)).toBeVisible();
  await expect(page.getByLabel("Nomor HP")).toHaveValue("0812 3456 7890");
  // Penolakannya hilang begitu tanggal lain dipilih.
  await pickDate(page, dateIn(60));
  await expect(page.getByText(/Pilih tanggal antara/)).toHaveCount(0);
  await page.mouse.wheel(0, -2000); // Header kembali begitu layar digulir naik.
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page.getByRole("link", { name: "Masuk", exact: true })).toBeVisible();
  await page.goto("/masuk?next=//example.org");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("salah-total");
  await page.getByRole("main").getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByText("Email atau kata sandi salah.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByLabel("Kata sandi").fill("rahasia-123");
  await page.getByRole("main").getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/akun");
  expect(new URL(page.url()).host).toBe("localhost:3100");
});

test("cari, saring, dan simpan paket", async ({ page }) => {
  await page.goto("/");
  await choose(page, "Ke mana?", /^Kyoto/);
  await choose(page, "Berapa lama?", /^6 hari/);
  await page.getByRole("button", { name: "Cari paket" }).click();
  await expect(page).toHaveURL(/kota=kyoto/);
  await expect(page.getByRole("status")).toHaveText("2 paket");
  await page.goto("/paket");
  await page.getByLabel("Kota atau tempat").fill("gion");
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await expect(page).toHaveURL(/q=gion/);
  await expect(page.getByRole("status")).toHaveText("3 paket");
  await choose(page, "Lama perjalanan", /^6 hari/);
  await expect(page.getByRole("status")).toHaveText("2 paket");
  await page.goto("/paket?urut=murah");
  await expect(page.getByRole("article").first()).toContainText("Nara");
  await page.goto("/paket?q=tidakada");
  await expect(page.getByText("Tidak ada paket yang cocok.", { exact: false })).toBeVisible();

  await register(page, "Budi", "/paket");
  await page.getByRole("button", { name: "Simpan Nara, kota rusa" }).click();
  await expect(page.getByRole("button", { name: "Simpan Nara, kota rusa" })).toHaveAttribute("aria-pressed", "true");
  await page.waitForLoadState("networkidle");
  await page.goto("/akun");
  await expect(page.getByRole("article")).toHaveCount(1);
});

test("tambahan yang dicentang tetap ikut sesudah pesanan sempat ditolak", async ({ page }) => {
  await register(page);
  await fillBooking(page, "tokyo-ibu-kota", dateIn(90));
  await page.getByLabel("Asuransi perjalanan").check();
  await page.getByLabel("Ini perjalanan bisnis").check();
  await page.getByLabel("Nomor HP").fill("abc");
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await expect(page.getByText("Tulis nomor yang bisa dihubungi", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Asuransi perjalanan")).toBeChecked();
  await page.getByLabel("Nomor HP").fill("0812 3456 7890");
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await page.waitForURL("**/akun/pesanan/NV*");
  await expect(page.getByRole("main")).toContainText("Asuransi perjalanan");
  await expect(page.getByRole("main")).toContainText("Bisnis");
});

test("alamat tujuan sesudah masuk tidak bisa keluar dari web", async ({ request }) => {
  for (const next of ["//", "/.//example.org", "//example.org", "/\\example.org", "https://example.org"]) {
    const page = await request.get(`/masuk?next=${encodeURIComponent(next)}`);
    expect(page.status(), next).toBe(200);
    expect(await page.text(), next).toContain('name="next" value="/akun"');
  }
});

test("rute yang disusun tetap ada sesudah melihat halaman lain", async ({ page }) => {
  await page.goto("/rencana?rute=tokyo.3,kyoto.2&gaya=hemat");
  await page.getByRole("button", { name: "Tambah hari di Nara" }).click();
  await expect(page).toHaveURL(/nara\.1/);
  await page.getByRole("banner").getByRole("link", { name: "Paket", exact: true }).click();
  await page.waitForURL("**/paket");
  await page.goBack();
  await expect(page.getByRole("status", { name: "Hari di Nara" })).toContainText("1");
  await expect(page).toHaveURL(/nara\.1/);
});

test("susun rute, minta penawaran, setujui, lalu bayar", async ({ page, browser }) => {
  await page.goto("/rencana?rute=tokyo.3,kyoto.2&gaya=hemat");
  const route = page.getByRole("region", { name: "Rute Anda" });
  await expect(route).toContainText("5 hari");
  await expect(route).toContainText("2 jam 15 menit");
  await page.getByRole("button", { name: "Tambah hari di Nara" }).click();
  await expect(page).toHaveURL(/nara\.1/);
  await page.getByRole("link", { name: "Minta penawaran" }).click();
  await page.waitForURL(/\/masuk\?next=/);
  await page.goto(page.url().replace("/masuk", "/daftar"));
  await page.getByLabel("Nama").fill("Budi");
  await page.getByLabel("Email").fill(unique());
  await page.getByLabel("Kata sandi").fill("rahasia-123");
  await page.getByRole("main").getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL("/rencana/penawaran?rute=tokyo.3,kyoto.2,nara.1&gaya=hemat");
  await page.getByRole("button", { name: "Kirim permintaan" }).click();
  await expect(page.getByText("Pilih tanggal berangkat.")).toBeVisible();
  await pickDate(page, dateIn(50));
  await page.getByRole("button", { name: "Tambah tamu" }).click();
  await page.getByLabel("Nomor HP").fill("0812 3456 7890");
  await page.getByRole("button", { name: "Kirim permintaan" }).click();
  await page.waitForURL("**/akun/penawaran/RT*");
  const code = page.url().split("/").at(-1)!, main = page.getByRole("main");
  await expect(main).toContainText("Menunggu harga");

  const admin = await browser.newPage();
  makeAdmin(await register(admin, "Admin Harga"));
  await admin.goto("/admin/penawaran?status=menunggu");
  const ask = admin.getByRole("listitem").filter({ hasText: code });
  await expect(ask).toContainText("Tokyo 3 hari, Kyoto 2 hari, Nara 1 hari");
  await ask.getByLabel(/^Harga untuk 3 orang/).fill("500");
  await ask.getByRole("button", { name: "Kirim harga" }).click();
  await expect(ask.getByText("Harga minimal Rp 1.000.000.")).toBeVisible();
  await ask.getByLabel(/^Harga untuk 3 orang/).fill("45000000");
  await ask.getByRole("button", { name: "Kirim harga" }).click();
  await expect(ask).toHaveCount(0); // Tidak lagi menunggu harga.

  await page.goto("/akun");
  await expect(page.getByRole("banner").getByRole("link", { name: /harga penawaran sudah siap/ })).toBeVisible();
  await page.getByRole("link", { name: "Lihat penawarannya" }).click();
  await expect(main).toContainText("Rp 15.000.000 per orang");
  // Admin mengganti harganya selagi pengunjung masih melihat harga lama: persetujuannya tidak boleh berlaku untuk harga baru.
  await admin.goto("/admin/penawaran?status=ditawarkan");
  await ask.getByLabel(/^Harga untuk 3 orang/).fill("48000000");
  await ask.getByRole("button", { name: "Kirim harga baru" }).click();
  await expect(ask).toContainText("Harga yang dikirim: Rp 48.000.000");
  await page.getByRole("button", { name: "Setuju dan lanjut bayar" }).click();
  await expect(page.getByText("Penawaran ini baru saja berubah.", { exact: false })).toBeVisible();
  await expect(main).toContainText("Rp 48.000.000");
  // Penawaran orang lain tidak bisa dibuka.
  expect((await admin.goto(`/akun/penawaran/${code}`))?.status()).toBe(404);

  await page.getByRole("button", { name: "Setuju dan lanjut bayar" }).click();
  await page.waitForURL("**/akun/pesanan/NV*");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rute Tokyo, Kyoto, Nara");
  await page.getByLabel("QRIS").check();
  await page.getByRole("button", { name: /^Bayar Rp/ }).click();
  await expect(main).toContainText("Sudah dibayar");
  await expect(main).toContainText("Kereta ke Nara, lalu pulang");
  const calendar = await page.request.get(`${page.url()}/kalender`);
  expect(await calendar.text()).toContain("SUMMARY:Jepang: Rute Tokyo\\, Kyoto\\, Nara");
  await page.goto("/akun");
  await expect(page.getByRole("heading", { name: "Penawaran rute" })).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("link", { name: /sudah siap/ })).toHaveCount(0);
});

test("penawaran bisa ditarik, ditolak, dan diminta lagi", async ({ page, browser }) => {
  await page.goto("/rencana?rute=tokyo.2");
  await expect(page.getByText("Penawaran bisa diminta mulai 3 hari.")).toBeVisible();
  await register(page, "Tono", "/akun");
  const ask = async () => {
    await pickDate(page, dateIn(70));
    await page.getByLabel("Nomor HP").fill("0812 3456 7890");
    await page.getByRole("button", { name: "Kirim permintaan" }).click();
    await page.waitForURL("**/akun/penawaran/RT*");
    return page.url().split("/").at(-1)!;
  };
  page.on("dialog", (d) => d.accept());
  await page.goto("/rencana/penawaran?rute=osaka.4&gaya=mewah");
  await ask();
  await page.getByRole("button", { name: "Batalkan permintaan" }).click();
  await expect(page.getByText("Permintaan ini sudah Anda batalkan.")).toBeVisible();
  await page.getByRole("link", { name: "Minta harga baru" }).click();
  await expect(page).toHaveURL("/rencana/penawaran?rute=osaka.4&gaya=mewah");
  const code = await ask();

  const admin = await browser.newPage();
  admin.on("dialog", (d) => d.accept());
  makeAdmin(await register(admin, "Admin Tolak"));
  await admin.goto("/admin/penawaran");
  const row = admin.getByRole("listitem").filter({ hasText: code });
  await row.getByLabel(/^Harga untuk 2 orang/).fill("90000000");
  await row.getByRole("button", { name: "Kirim harga" }).click();
  await expect(row).toContainText("Harga siap");
  await page.reload();
  await page.getByRole("button", { name: "Tolak", exact: true }).click();
  await expect(page.getByText("Anda menolak harga ini.", { exact: false })).toBeVisible();

  await page.goto("/rencana/penawaran?rute=osaka.4&gaya=mewah");
  const third = await ask();
  await admin.reload();
  await admin.getByRole("listitem").filter({ hasText: third }).getByRole("button", { name: "Tidak bisa dilayani" }).click();
  await expect(admin.getByRole("listitem").filter({ hasText: third }).getByRole("button")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Maaf, kami tidak bisa melayani rute ini", { exact: false })).toBeVisible();
});

test("cari dari header, lalu dropdown dan saran lewat papan ketik", async ({ page }) => {
  await page.goto("/destinasi/nara");
  await page.getByRole("button", { name: "Cari di NipponVibes" }).click();
  const dialog = page.getByRole("dialog", { name: "Cari di NipponVibes" });
  await dialog.getByRole("combobox").fill("gion");
  await expect(dialog.getByRole("group", { name: "Tempat" }).getByRole("option")).toHaveCount(1);
  await expect(dialog.getByRole("group", { name: "Paket" })).toContainText("Hari 2: Fushimi Inari dan Gion");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/destinasi\/kyoto#tempat$/);
  await expect(dialog).toHaveCount(0);

  await page.goto("/paket");
  await page.keyboard.press("Control+k");
  await dialog.getByRole("combobox").fill("bali");
  await expect(dialog.getByText("Tidak ada yang cocok", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  const city = page.getByRole("combobox", { name: "Kota", exact: true });
  await city.focus();
  await page.keyboard.press("ArrowDown");
  await expect(city).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(city).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.type("os");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/kota=osaka/);
  await expect(city).toHaveText("Osaka");
  await expect(city).toBeFocused();

  await page.goto("/paket");
  await page.getByLabel("Kota atau tempat").fill("kinka");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=Kinkaku-ji/);
  await expect(page.getByRole("status")).toHaveText("3 paket");
});

test("kartu pos di layar sentuh: topik, paket, lalu kirim", async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  await page.goto("/kontak?paket=nara-kota-rusa");
  await expect(page.getByRole("combobox", { name: "Paket" })).toContainText("Nara, kota rusa");
  await page.getByRole("combobox", { name: "Topik" }).tap();
  await page.getByRole("option", { name: /^Rombongan besar/ }).tap();
  await expect(page.getByRole("combobox", { name: "Topik" })).toHaveText("Rombongan besar");
  await page.getByLabel("Pesan").fill("Kami 18 orang dari satu kantor.");
  await page.getByLabel("Nama").fill("Budi");
  await page.getByLabel("Email").fill("budi@");
  await page.getByRole("button", { name: "Kirim pesan" }).tap();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Pesan")).toHaveValue("Kami 18 orang dari satu kantor.");
  await page.getByLabel("Email").fill("budi@example.com");
  await page.getByRole("button", { name: "Kirim pesan" }).tap();
  await expect(page.getByRole("heading", { name: "Pesan terkirim" })).toBeFocused();
  await expect(page.locator(".postmark")).toBeInViewport({ ratio: 0.99 });
  await page.getByRole("button", { name: "Tulis kartu lagi" }).tap();
  await expect(page.getByLabel("Pesan")).toHaveValue("");
});

test("papan keberangkatan diam saat kursor berhenti di batas dua baris", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/destinasi/kyoto");
  const rows = page.locator(".board-row"), top = () => rows.nth(1).evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await rows.nth(0).hover();
  const before = await top();
  await rows.nth(1).hover();
  await expect(rows.nth(1)).toHaveAttribute("data-on");
  expect(await top()).toBe(before);
});

test.describe("di HP", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("menu bawah, deretan kota, lalu tombol kembali", async ({ page }) => {
    await page.goto("/");
    const tabs = page.getByRole("navigation", { name: "Menu bawah" });
    await expect(tabs.getByRole("link")).toHaveText(["Beranda", "Destinasi", "Paket", "Rute", "Akun"]);
    await expect(tabs.getByRole("link", { name: "Beranda" })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("link", { name: "Destinasi" }).tap();
    await page.waitForURL("**/destinasi");
    await settled(page);
    // Titik di peta jalur menggeser deretannya sampai kota itu.
    await page.getByRole("navigation", { name: "Pilih kota" }).getByRole("button", { name: "Osaka" }).tap();
    const osaka = page.locator(".line-cities").getByRole("link", { name: /^Osaka/ });
    await expect(osaka).toBeInViewport({ ratio: 0.95 });
    await osaka.tap();
    await page.waitForURL("**/destinasi/osaka");
    await expect(tabs.getByRole("link", { name: "Destinasi" })).toHaveAttribute("aria-current", "page");
    await page.getByRole("link", { name: "Kembali ke daftar kota" }).tap();
    await page.waitForURL("**/destinasi");
    // Tombol kembali milik browser juga mengembalikan keretanya ke menu yang benar.
    await tabs.getByRole("link", { name: "Paket" }).tap();
    await page.waitForURL("**/paket");
    await page.goBack();
    await page.waitForURL("**/destinasi");
    await expect(tabs.locator("[data-on]")).toHaveText("Destinasi");
  });

  test("beranda: naik kereta lalu pindah kota dengan panah di bawah jendela", async ({ page }) => {
    await page.goto("/");
    const film = page.getByRole("region", { name: "Perjalanan melewati enam kota" }), stops = film.getByRole("navigation", { name: "Perhentian" });
    await film.getByRole("button", { name: "Naik keretanya" }).tap();
    await expect(stops.getByRole("button", { name: "Urayasu" })).toHaveAttribute("aria-current", "true", { timeout: 12_000 });
    await film.getByRole("button", { name: "Ke Tokyo" }).tap();
    await expect(stops.getByRole("button", { name: "Tokyo" })).toHaveAttribute("aria-current", "true", { timeout: 12_000 });
  });

  test("beranda di HP mendatar: tombolnya tidak saling menutupi", async ({ page }) => {
    const opening = page.getByRole("region", { name: "Perjalanan melewati enam kota" });
    for (const [width, height] of [[568, 320], [667, 375], [844, 390], [932, 430]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      // Percobaan mengetuk gagal kalau titik tengah tombolnya tertutup.
      for (const name of ["Cari", "Naik keretanya"]) await opening.getByRole("button", { name }).click({ trial: true });
    }
  });

  test("tombol kembali di atas tidak pernah keluar dari web", async ({ page }) => {
    await page.goto("about:blank");
    await page.goto("/paket/jalur-kansai");
    const back = page.getByRole("link", { name: "Kembali ke daftar paket" });
    await back.tap();
    await page.waitForURL("**/paket");
    await page.goBack();
    await page.waitForURL("**/paket/jalur-kansai");
    await back.tap();
    await page.waitForURL("**/paket");
  });

  test("saringan dari bawah layar, lalu bilah harga", async ({ page }) => {
    await page.goto("/paket");
    const sheet = page.getByRole("dialog", { name: "Saring paket" }), count = page.getByRole("status");
    await page.getByRole("button", { name: /^Saring/ }).tap();
    await sheet.getByText("Kyoto").tap();
    await sheet.getByText("Harga terendah").tap();
    await sheet.getByRole("button", { name: "Lihat 3 paket" }).tap();
    await expect(page).toHaveURL(/kota=kyoto.*urut=murah/);
    await expect(sheet).toBeHidden();
    await expect(count).toHaveText("3 paket");
    await page.getByRole("link", { name: "Lepas saringan Kyoto" }).tap();
    await expect(count).toHaveText("8 paket");

    // Lacinya juga menutup kalau ditarik ke bawah.
    await page.getByRole("button", { name: /^Saring/ }).tap();
    await expect(sheet.getByRole("button", { name: "Lihat 8 paket" })).toBeInViewport({ ratio: 0.99 });
    const head = (await sheet.locator(".drawer-head").boundingBox())!;
    await page.mouse.move(head.x + 120, head.y + 14);
    await page.mouse.down();
    await page.mouse.move(head.x + 120, head.y + 280, { steps: 8 });
    await page.mouse.up();
    await expect(sheet).toBeHidden();

    await page.getByRole("link", { name: /^Nara, kota rusa/ }).tap();
    await page.waitForURL("**/paket/nara-kota-rusa");
    await expect(page.getByRole("link", { name: "Pesan", exact: true })).toBeInViewport({ ratio: 0.99 });
    await expect(page.getByRole("navigation", { name: "Menu bawah" })).toHaveCount(0);
  });

  test("dropdown tetap bisa dipakai di iPhone lama yang belum mengenal popover", async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ["showPopover", "hidePopover", "togglePopover"]) Reflect.deleteProperty(HTMLElement.prototype, name);
    });
    await page.goto("/kontak");
    const topic = page.getByRole("combobox", { name: "Topik" }), list = page.getByRole("listbox", { name: "Topik" });
    await expect(list).toBeHidden();
    await topic.tap();
    await expect(list.getByRole("option").last()).toBeInViewport({ ratio: 0.99 });
    await list.getByRole("option", { name: /^Rombongan besar/ }).tap();
    await expect(topic).toHaveText("Rombongan besar");
    await expect(list).toBeHidden();
  });

  test("dropdown jadi laci, dan kaki halamannya dilipat", async ({ page }) => {
    await page.goto("/");
    const city = page.getByRole("combobox", { name: "Ke mana?" }), list = page.getByRole("listbox", { name: "Ke mana?" });
    await city.tap();
    await expect(list.getByRole("option").last()).toBeInViewport({ ratio: 0.99 });
    await page.touchscreen.tap(195, 80); // Bagian gelap di atas laci.
    await expect(list).toBeHidden();
    await expect(city).toHaveText("Semua kota");
    await city.tap();
    await list.getByRole("option", { name: /^Nara/ }).tap();
    await expect(city).toHaveText("Nara");
    await page.getByRole("button", { name: "Cari paket" }).tap();
    await expect(page).toHaveURL(/kota=nara/);

    const foot = page.getByRole("contentinfo"), hours = foot.getByText("Senin–Kamis").filter({ visible: true });
    await expect(hours).toHaveCount(0);
    await foot.getByText("Jam layanan").filter({ visible: true }).tap();
    await expect(hours).toHaveCount(1);
  });
});

for (const [name, width, height, wide] of [["tablet tegak", 820, 1180, false], ["tablet besar tegak", 1024, 1366, false], ["laptop", 1366, 768, true]] as const) {
  test(`${name}: menu lengkap di atas, dan tombol pesannya selalu terlihat`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/paket/enam-kota");
    await expect(page.getByRole("navigation", { name: "Utama" }).getByRole("link")).toHaveCount(4);
    await expect(page.getByRole("navigation", { name: "Menu bawah" })).toHaveCount(0);
    await page.getByRole("heading", { name: "Rencana 10 hari" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("link", { name: wide ? "Pesan paket ini" : "Pesan", exact: true })).toBeInViewport({ ratio: 0.99 });
    await expect(page.getByRole("link", { name: wide ? "Pesan" : "Pesan paket ini", exact: true })).toHaveCount(0);
  });
}

test("daftar kota, siang dan malam, lalu galeri", async ({ page }) => {
  await page.goto("/destinasi");
  await page.getByRole("link", { name: /^Nara/ }).first().click();
  await page.waitForURL("**/destinasi/nara");
  const views = page.getByRole("group", { name: "Lihat Nara saat" });
  for (const time of ["Malam", "Siang"]) {
    await views.getByText(time).click();
    await expect(views.getByRole("radio", { name: time })).toBeChecked();
  }
  const thumbs = page.getByRole("button", { name: /Perbesar foto/ });
  const second = (await thumbs.nth(1).getAttribute("aria-label"))!.replace("Perbesar foto: ", "");
  await thumbs.first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog")).toContainText(second);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  // Sesudah deretannya ditarik dengan tetikus, Enter tetap membuka foto.
  const box = (await thumbs.first().boundingBox())!, y = box.y + box.height / 2;
  await page.mouse.move(box.x + 300, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 150, y, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toBeHidden();
  await thumbs.first().press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

const cities = ["Urayasu", "Tokyo", "Shibuya", "Kyoto", "Nara", "Osaka"];

test("beranda: harga di layar pertama, enam kota lewat gulir, lalu paket", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.getByText(/Mulai Rp.*per orang/)).toBeInViewport();
  await expect(page.getByRole("button", { name: "Cari paket" })).toBeInViewport();
  const film = page.getByRole("region", { name: "Perjalanan melewati enam kota" });
  await page.getByRole("button", { name: "Naik keretanya" }).click();
  const stops = film.getByRole("navigation", { name: "Perhentian" });
  for (const city of cities) {
    await stops.getByRole("button", { name: city }).click();
    await expect(stops.getByRole("button", { name: city })).toHaveAttribute("aria-current", "true", { timeout: 12_000 });
    await expect(film.getByRole("link", { name: `Jelajahi ${city}` })).toBeInViewport();
  }
  const main = page.getByRole("main");

  // Papan keberangkatan memuat semua paket, dan jendelanya mengikuti baris yang ditunjuk.
  const board = main.locator(".board-set");
  await expect(board.getByRole("listitem")).toHaveCount(8);
  await board.getByRole("link", { name: /^Osaka, dapur Jepang/ }).hover();
  await expect(board.getByText("Tur makan malam, kastil, dan sehari di Universal.")).toBeVisible();

  await main.getByRole("button", { name: "Nara", exact: true }).last().click();
  await expect(main.getByRole("link", { name: "Lanjut atur harinya" })).toHaveAttribute("href", "/rencana?rute=tokyo.2,kyoto.2,nara.2,osaka.2");
  await main.getByRole("button", { name: /Simpan tiketnya/ }).click();
  await expect(main.getByRole("region", { name: "Contoh tiket" })).toContainText("Lunas");

  // Jendela gerbong dibawa ke layar saat dituju dengan papan ketik, dari gerbong pertama sampai terakhir.
  for (const name of ["Tokyo DisneySea", "Shinsekai", "Kinkaku-ji"]) {
    const carriage = main.getByRole("link", { name });
    await carriage.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(carriage).toBeFocused();
    await page.waitForTimeout(1500);
    await expect(carriage).toBeInViewport({ ratio: 0.98 });
  }
  await page.keyboard.press("Enter");
  await page.waitForURL("**/destinasi/kyoto");
  await expect(page.getByRole("heading", { level: 1, name: "Kyoto" })).toBeAttached();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.getByRole("link", { name: /Lihat paket, mulai/ })).toBeInViewport();
  // Kembali ke beranda membawa pengunjung ke tempat ia tadi berhenti.
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(2000);
});

test("beranda bisa dijelajahi dengan tombol kiri kanan dan panah papan ketik", async ({ page }) => {
  await page.goto("/");
  const film = page.getByRole("region", { name: "Perjalanan melewati enam kota" });
  const city = (name: string) => expect(film.getByRole("navigation", { name: "Perhentian" }).getByRole("button", { name })).toHaveAttribute("aria-current", "true", { timeout: 12_000 });
  await film.getByRole("button", { name: "Naik keretanya" }).click();
  await city("Urayasu");
  await film.getByRole("button", { name: "Ke Tokyo" }).click();
  await city("Tokyo");
  await film.getByRole("button", { name: "Ke Urayasu" }).click();
  await city("Urayasu");
  // Lima tekanan cepat berarti lima kota.
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await city("Osaka");
  await film.getByRole("button", { name: "Lihat paket" }).click();
  await expect(page.getByRole("heading", { name: "Papan keberangkatan" })).toBeInViewport();

  // Kereta di peron: tombolnya menyebut gerbong berikutnya, dan yang terakhir menuju penyusun rute.
  const train = page.locator(".passing");
  await train.evaluate((el) => scrollTo({ top: scrollY + el.getBoundingClientRect().top + 5, behavior: "instant" }));
  for (const name of ["Urayasu", "Tokyo", "Shibuya", "Kyoto", "Nara", "Osaka"]) await train.getByRole("button", { name: `Ke ${name}` }).last().click();
  await expect(train.getByRole("link", { name: "Shinsekai" })).toBeInViewport({ ratio: 0.9 });
  await train.getByRole("button", { name: "Susun rute" }).click();
  await expect(page.getByRole("heading", { name: "Susun rute sendiri" })).toBeInViewport();
});

test("suara baru diunduh sesudah dinyalakan, mengikuti tempatnya, lalu bisa dimatikan", async ({ page }) => {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to instanceof AudioDestinationNode) connect.call(this, ((window as Window & { meter?: AnalyserNode }).meter = new AnalyserNode(this.context)));
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
  });
  /** Gelombang tertinggi yang sedang keluar ke pengeras suara. */
  const loudness = () => page.evaluate(() => {
    const { meter } = window as Window & { meter?: AnalyserNode }, wave = new Float32Array(meter?.fftSize ?? 0);
    meter?.getFloatTimeDomainData(wave);
    return wave.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  });
  const files = new Set<string>(), header = page.getByRole("banner");
  page.on("request", (r) => { if (r.url().includes("/suara/")) files.add(new URL(r.url()).pathname.slice(7, -4)); });

  await page.goto("/");
  await page.waitForTimeout(1500);
  expect([...files]).toEqual([]);
  await page.getByRole("region", { name: "Perjalanan melewati enam kota" }).getByRole("button", { name: "Nyalakan suara" }).click();
  await expect.poll(loudness).toBeGreaterThan(0.01);
  expect(files).toContain("danau");

  await header.getByRole("link", { name: "Destinasi" }).click();
  await expect(page).toHaveURL("/destinasi");
  await expect.poll(() => [...files]).toContain("kyoto");
  await page.keyboard.press("End");
  await expect.poll(() => [...files]).toContain("malam");
  await expect.poll(loudness).toBeGreaterThan(0.01);

  await page.keyboard.press("Home");
  await header.getByRole("button", { name: "Matikan suara" }).click();
  await expect(header.getByRole("button", { name: "Nyalakan suara" })).toBeVisible();
  await expect.poll(loudness).toBeLessThan(0.005);
});

test("gerak di foto bisa dijeda, dan pilihannya diingat", async ({ page }) => {
  await page.goto("/paket");
  const live = await page.locator(".scene canvas").waitFor({ timeout: 8000 }).then(() => true, () => false);
  test.skip(!live, "Komputer ini tidak punya WebGL2 yang cukup cepat, jadi yang tampil foto biasa.");
  const photo = page.locator(".scene").first();
  const moving = async (wait: number) => !(await photo.screenshot()).equals(await page.waitForTimeout(wait).then(() => photo.screenshot()));
  expect(await moving(700)).toBe(true);
  const main = page.locator("#isi"), foot = page.getByRole("contentinfo");
  await main.getByRole("button", { name: "Jeda gerak di foto" }).click();
  await page.mouse.move(5, 700);
  await page.waitForTimeout(3500);
  expect(await moving(700)).toBe(false);
  await page.reload();
  await expect(main.getByRole("button", { name: "Jalankan gerak di foto" })).toBeVisible();
  // Kereta malam di kaki halaman ikut berhenti, dan bisa dijalankan dari sana.
  const train = foot.locator(".foot-train"), state = () => train.evaluate((el) => getComputedStyle(el).animationPlayState);
  await train.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  expect(await state()).toBe("paused");
  await foot.getByRole("button", { name: "Jalankan gerak di foto" }).click();
  await expect.poll(state).toBe("running");
});

for (const [name, still] of [["gerak minim", true], ["tanpa WebGL", false]] as const) {
  test(`${name}: foto dan pilihan tetap lengkap`, async ({ browser }) => {
    const page = await (await browser.newContext(still ? { reducedMotion: "reduce" } : {})).newPage();
    if (!still) await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type.startsWith("webgl") ? null : (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof original;
    });
    await page.goto("/destinasi/kyoto");
    const hero = page.locator(".scene").first();
    const photo = hero.locator(".scene-photo[data-on] img");
    await expect(photo).toHaveAttribute("data-photo", "kyoto-yasaka");
    await hero.getByText("Siang").click();
    await expect(photo).toHaveAttribute("data-photo", "kyoto-fushimi");
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(hero.locator("canvas")).toHaveCount(0);

    // Keretanya tetap ada di beranda, sebagai foto.
    await page.goto("/");
    const film = page.getByRole("region", { name: "Perjalanan melewati enam kota" });
    await expect(film.getByRole("img", { name: /Kereta cepat putih/ })).toBeInViewport();
    await film.getByRole("button", { name: "Naik keretanya" }).click();
    await expect(film.getByRole("link", { name: "Jelajahi Urayasu" })).toBeInViewport();
    await expect(film.locator("canvas")).toHaveCount(0);
  });
}

test("stempel stasiun terkumpul dari kota ke kota sampai ujung jalur", async ({ page }) => {
  await page.goto("/destinasi/nara");
  await page.getByRole("button", { name: "Ambil stempel Nara" }).click();
  await expect(page.getByText("1 dari 6 terkumpul", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Stempel Nara, diambil/ })).toBeDisabled();

  await page.getByRole("link", { name: "Perhentian berikutnya: Osaka" }).click();
  await page.waitForURL("**/destinasi/osaka");
  await page.getByRole("button", { name: "Ambil stempel Osaka" }).click();
  await expect(page.getByText("2 dari 6 terkumpul", { exact: false })).toBeVisible();
  // Osaka ujung jalurnya, jadi keretanya berbalik.
  await expect(page.getByRole("link", { name: /^Perhentian berikutnya/ })).toHaveCount(0);
  await page.getByRole("region", { name: "Arah balik" }).getByRole("link", { name: "Lanjut ke Nara" }).click();
  await page.waitForURL("**/destinasi/nara");

  await register(page);
  await expect(page.getByText("2 dari 6 terkumpul", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Osaka, sudah dicap" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Tokyo, belum dicap" })).toBeVisible();
});

test("halaman tetap terbuka saat penyimpanan browser diblokir atau rusak", async ({ browser }) => {
  for (const rig of [
    () => localStorage.setItem("stempel", "null"),
    () => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("ditolak", "SecurityError"); } }),
  ]) {
    const page = await browser.newPage();
    await page.addInitScript(rig);
    await page.goto("/destinasi/nara");
    await page.getByRole("button", { name: "Ambil stempel Nara" }).click();
    await expect(page.getByText("1 dari 6 terkumpul", { exact: false })).toBeVisible();
    await page.close();
  }
});

test("saran bulan dan kalender lewat keyboard", async ({ page }) => {
  await page.goto("/destinasi");
  await page.getByRole("button", { name: "November" }).click();
  await expect(page.getByRole("status")).toContainText("November: Urayasu, Tokyo, Shibuya, Kyoto, Nara, Osaka.");
  await page.getByRole("button", { name: "Juli" }).click();
  await expect(page.getByRole("status")).toContainText("Juli: Shibuya.");

  await register(page, "Budi", "/pesan/kyoto-kota-kuil");
  const start = page.locator("[data-day]:enabled").first();
  const iso = (await start.getAttribute("data-day"))!;
  await start.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  const picked = new Date(Date.parse(iso) + 7 * 864e5).toISOString().slice(0, 10);
  await expect(page.locator("input[name=departOn]")).toHaveValue(picked);
});

for (const width of [320, 768, 1024, 1920]) for (const lang of langs) {
  test(`tidak ada geser ke samping di lebar ${width}px, bahasa ${lang}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    await register(page);
    for (const path of ["/", "/destinasi", "/destinasi/nara", "/destinasi/osaka", "/paket", "/paket/enam-kota", "/pesan/enam-kota", "/rencana", "/kontak", "/akun"].map((p) => localPath(p, lang))) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}

test.describe("masuk dengan Google", () => {
  async function chooseGoogle(page: Page, who: { sub: string; email: string; name?: string; unverified?: boolean }, next = "/akun") {
    await page.goto(`/masuk?next=${encodeURIComponent(next)}`);
    await page.getByRole("link", { name: "Lanjutkan dengan Google" }).click();
    await page.getByLabel("Sub").fill(who.sub);
    await page.getByLabel("Surel").fill(who.email);
    await page.getByLabel("Nama").fill(who.name ?? "");
    if (who.unverified) await page.getByLabel("Belum diverifikasi").check();
    await page.getByRole("button", { name: "Lanjut" }).click();
  }
  const logout = (page: Page) => page.context().clearCookies();

  test("akun baru, lalu masuk lagi ke akun yang sama", async ({ page }) => {
    const who = { sub: `g-${unique()}`, email: unique(), name: "Raka Google" };
    await chooseGoogle(page, who, "/pesan/kyoto");
    await page.waitForURL("**/pesan/kyoto");
    await logout(page);
    await chooseGoogle(page, { ...who, email: unique() }); // Email di Google boleh berubah, akunnya tetap.
    await page.waitForURL("**/akun");
    await expect(page.getByRole("main")).toContainText("Raka");
    await logout(page);
    // Akun Google tidak punya kata sandi, jadi tidak bisa dibuka atau direbut lewat formulir.
    await page.goto("/masuk");
    await page.getByLabel("Email").fill(who.email);
    await page.getByLabel("Kata sandi").fill("apa-saja-123");
    await page.getByRole("main").getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByText("Email atau kata sandi salah.")).toBeVisible();
    await page.goto("/daftar");
    await page.getByLabel("Nama").fill("Orang Lain");
    await page.getByLabel("Email").fill(who.email);
    await page.getByLabel("Kata sandi").fill("rahasia-123");
    await page.getByRole("main").getByRole("button", { name: "Daftar" }).click();
    await expect(page.getByText(/sudah terdaftar lewat Google/)).toBeVisible();
  });

  test("akun berkata sandi baru tersambung setelah kata sandinya benar", async ({ page }) => {
    const email = await register(page, "Dewi Lama");
    const who = { sub: `g-${unique()}`, email, name: "Dewi Google" };
    await logout(page);
    await chooseGoogle(page, who);
    await expect(page.getByText(/sudah punya akun dengan kata sandi/)).toBeVisible();
    expect((await page.context().cookies()).some((c) => c.name === "nv_session")).toBe(false);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Kata sandi").fill("rahasia-123");
    await page.getByRole("main").getByRole("button", { name: "Masuk" }).click();
    await page.waitForURL("**/akun");
    await logout(page);
    await chooseGoogle(page, who);
    await page.waitForURL("**/akun");
    await expect(page.getByRole("main")).toContainText("Dewi");
  });

  test("dibatalkan, dipalsukan, atau belum diverifikasi tidak bisa masuk", async ({ page }) => {
    await page.goto("/masuk");
    await page.getByRole("link", { name: "Lanjutkan dengan Google" }).click();
    await page.getByRole("button", { name: "Batal" }).click();
    await expect(page.getByText(/dibatalkan/)).toBeVisible();
    await page.goto("/api/auth/google/callback?state=karangan&code=karangan");
    await expect(page.getByText(/sudah habis/)).toBeVisible();
    await chooseGoogle(page, { sub: `g-${unique()}`, email: unique(), unverified: true });
    await expect(page.getByText(/tidak bisa memastikan akun Anda/)).toBeVisible();
    await page.goto("/akun");
    await expect(page).toHaveURL(/\/masuk/);
  });
});

test("formulir daftar: nama tercetak, sandi bisa dilihat, muat satu layar", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto("/daftar");
  await expect(page.getByRole("link", { name: "Masuk", exact: true }).last()).toBeInViewport({ ratio: 0.99 });
  const main = page.getByRole("main"), password = page.getByLabel("Kata sandi");
  await page.getByLabel("Nama").fill("Sari Wijaya");
  await expect(main.locator(".pass-name b")).toHaveText("Sari Wijaya");
  await password.fill("rahas");
  await expect(main.getByText("Kurang 3 karakter lagi")).toBeVisible();
  await main.getByRole("button", { name: "Tampilkan sandi" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByLabel("Email").fill("bukan-email");
  await main.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByText(/Tulis email yang valid/)).toBeVisible();
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByLabel("Nama")).toHaveValue("Sari Wijaya");
  await expect(main.locator(".pass-name b")).toHaveText("Sari Wijaya");
});

test("tiap halaman punya gambar pratinjau sendiri saat linknya dibagikan", async ({ request }) => {
  const paths = [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  const images = await Promise.all(paths.map(async (path) => {
    const html = await (await request.get(path)).text(), image = new URL(/<meta property="og:image" content="([^"]+)"/.exec(html)![1]!).pathname;
    const answer = await request.head(image);
    expect(`${answer.status()} ${answer.headers()["content-type"]}`, path).toBe("200 image/jpeg");
    return image;
  }));
  expect(new Set(images).size).toBe(paths.length);
  for (const lang of langs) {
    const app = await (await request.get(localPath("/app.webmanifest", lang))).json();
    expect([app.lang, app.start_url]).toEqual([lang, localPath("/", lang)]);
    for (const icon of app.icons) expect((await request.head(icon.src)).status(), icon.src).toBe(200);
  }
});

test("formulir pesan: keretanya maju mengikuti bagian yang terisi", async ({ page }) => {
  await register(page, "Sari Wijaya", "/pesan/kyoto-kota-kuil");
  const stops = page.locator(".book-stops > .stop"), passed = () => stops.evaluateAll((all) => all.filter((s) => s.hasAttribute("data-past")).length);
  expect(await passed()).toBe(0);
  await pickDate(page, dateIn(60));
  await expect.poll(passed).toBe(1);
  await page.getByLabel("Nomor HP").fill("0812 3456 7890");
  await expect.poll(passed).toBe(3);
});

test("demo: satu orang mencoba kedua peran sampai tiketnya keluar", async ({ page }) => {
  await page.goto("/rencana/penawaran?rute=tokyo.3,osaka.2&gaya=nyaman");
  await page.getByRole("button", { name: "Demo pengunjung" }).click();
  await expect(page).toHaveURL("/rencana/penawaran?rute=tokyo.3,osaka.2&gaya=nyaman");
  await pickDate(page, dateIn(50));
  await page.getByLabel("Nomor HP").fill("0812 3456 7890");
  await page.getByRole("button", { name: "Kirim permintaan" }).click();
  await page.waitForURL("**/akun/penawaran/RT*");
  const peran = page.getByRole("group", { name: "Mode demo" });
  await peran.getByRole("button", { name: "Admin" }).click();
  await page.waitForURL("**/admin/penawaran");
  await page.getByLabel(/^Harga untuk 2 orang/).fill("40000000");
  await page.getByRole("button", { name: "Kirim harga" }).click();
  await expect(page.getByRole("main")).toContainText("Harga siap");
  await peran.getByRole("button", { name: "Pengunjung" }).click();
  await page.waitForURL("**/akun/penawaran/RT*");
  await page.getByRole("button", { name: "Setuju dan lanjut bayar" }).click();
  await page.waitForURL("**/akun/pesanan/NV*");
  await page.getByLabel("QRIS").check();
  await page.getByRole("button", { name: /^Bayar Rp/ }).click();
  await expect(page.getByRole("main")).toContainText("Sudah dibayar");
  // Pengunjung demo tetap bukan admin. Halaman peran satunya mengantar ke halaman utama sendiri, bukan ke 404.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/akun$/);
  const tiket = await page.getByRole("main").locator('a[href^="/akun/pesanan/"]').first().getAttribute("href");
  await page.goto(tiket!);
  await peran.getByRole("button", { name: "Admin" }).click();
  await page.waitForURL("**/admin");
  await page.goBack();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ringkasan");
});

test("admin demo tidak bisa melihat atau mengubah yang asli", async ({ page, browser }) => {
  // Pengguna dan admin sungguhan, masing-masing dengan datanya.
  const email = await register(page, "Rahasia Asli");
  await fillBooking(page, "nara-kota-rusa", dateIn(120));
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await page.waitForURL("**/akun/pesanan/NV*");
  const code = page.url().split("/").at(-1)!;
  const real = await browser.newPage();
  const adminEmail = await register(real, "Admin Asli");
  makeAdmin(adminEmail);

  const demo = await browser.newPage();
  await demo.goto("/masuk");
  await demo.getByRole("button", { name: "Demo admin" }).click();
  await demo.waitForURL("**/admin");
  const main = demo.getByRole("main");
  await demo.goto("/admin/pesanan");
  await expect(main.getByText("Tamu Demo")).toBeVisible();
  await expect(main).not.toContainText(code);
  await expect(main).not.toContainText(email);
  await demo.goto("/admin/pesan");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(["Belum dibacaSoal paket"]);
  await demo.goto("/admin/paket");
  await expect(main.getByRole("button", { name: "Simpan" })).toHaveCount(0);
  await expect(main.getByLabel("Harga per orang").first()).toBeDisabled();
  // Pesanan demo tidak muncul di meja admin sungguhan.
  await real.goto("/admin/pesanan");
  const mine = real.getByRole("listitem").filter({ hasText: code });
  await expect(mine).toBeVisible();
  await expect(real.getByRole("main")).not.toContainText("Tamu Demo");
  // Permintaan yang dipalsukan: tombol di halaman demo diarahkan ke pesanan orang lain. Pesanannya harus tetap utuh.
  await real.goto("/admin/pesanan");
  const plain = await real.request.get("/admin/pesanan");
  const target = await real.evaluate(([html, code]) => {
    const row = [...new DOMParser().parseFromString(html!, "text/html").querySelectorAll("li")].find((li) => li.textContent!.includes(code!) && li.querySelector("form"))!;
    return Object.fromEntries([...new FormData(row.querySelector("form")!)].map(([k, v]) => [k, String(v)]));
  }, [await plain.text(), code]);
  expect(Object.keys(target).length).toBeGreaterThan(0);
  await demo.request.post("/admin/pesanan", { multipart: target });
  await real.reload();
  await expect(mine).toContainText("Menunggu pembayaran");
  // Permintaan yang sama dari admin sungguhan memang membatalkannya, jadi yang tadi benar-benar ditolak.
  await real.request.post("/admin/pesanan", { multipart: target });
  await real.reload();
  await expect(mine).toContainText("Dibatalkan");

  // Admin sungguhan langsung tiba di mejanya sesudah masuk.
  await real.getByRole("button", { name: "Keluar" }).click();
  await real.goto("/masuk");
  await real.getByLabel("Email").fill(adminEmail);
  await real.getByLabel("Kata sandi").fill("rahasia-123");
  await real.getByRole("main").getByRole("button", { name: "Masuk", exact: true }).click();
  await real.waitForURL("**/admin");
  await expect(real.getByRole("group", { name: "Mode demo" })).toHaveCount(0);
});
