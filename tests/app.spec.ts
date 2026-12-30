import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const dateIn = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const unique = () => `tes-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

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

async function pickDate(page: Page, iso: string) {
  const day = page.locator(`[data-day="${iso}"]`);
  await expect(page.getByRole("button", { name: "Bulan berikutnya" })).toBeVisible();
  for (let i = 0; i < 12 && !(await day.count()); i++) await page.getByRole("button", { name: "Bulan berikutnya" }).click();
  await day.click();
}

/** Memilih dari dropdown dengan klik, seperti pengunjung. */
async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("listbox", { name: label, exact: true }).getByRole("option", { name: option }).click();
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
  await page.getByText("QRIS").click();
  await page.getByRole("button", { name: /^Bayar/ }).click();
  await expect(page.getByRole("region", { name: "Tiket" })).toContainText(code);
  await page.goto("/akun");
  await expect(page.getByRole("region", { name: "Berangkat" })).toContainText(/(39|40) hari lagi/); // Beda sehari kalau di Jakarta sudah lewat tengah malam.
  await page.getByRole("link", { name: "Buka tiketnya" }).click();
  await page.waitForURL(`**/akun/pesanan/${code}`);
  await expect(page.getByText("Bagaimana perjalanannya?")).toHaveCount(0);

  const admin = await browser.newPage();
  const adminEmail = await register(admin, "Admin Tes");
  expect((await admin.goto("/admin"))?.status()).toBe(404);
  execFileSync("node", ["scripts/make-admin.mjs", adminEmail], { env: { ...process.env, DATABASE_URL: "file:data/test.db" } });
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
  await page.getByText("5", { exact: true }).last().click();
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

test("susun rute lalu minta penawaran", async ({ page }) => {
  await page.goto("/rencana?rute=tokyo.3,kyoto.2&gaya=hemat");
  const route = page.getByRole("region", { name: "Rute Anda" });
  await expect(route).toContainText("5 hari");
  await expect(route).toContainText("2 jam 15 menit");
  await page.getByRole("button", { name: "Tambah hari di Nara" }).click();
  await expect(page).toHaveURL(/nara\.1/);
  await page.getByRole("link", { name: "Minta penawaran" }).click();
  await expect(page.getByLabel("Pesan")).toHaveValue(/Nara, 1 hari/);
  await page.getByLabel("Nama").fill("Budi");
  await page.getByLabel("Email").fill("budi@example.com");
  await page.getByRole("button", { name: "Kirim pesan" }).click();
  await expect(page.getByText("Pesan terkirim")).toBeVisible();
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

test("gerak di foto bisa dijeda, dan pilihannya diingat", async ({ page }) => {
  await page.goto("/paket");
  const live = await page.locator(".scene canvas").waitFor({ timeout: 8000 }).then(() => true, () => false);
  test.skip(!live, "Komputer ini tidak punya WebGL2 yang cukup cepat, jadi yang tampil foto biasa.");
  const photo = page.locator(".scene").first();
  const moving = async (wait: number) => !(await photo.screenshot()).equals(await page.waitForTimeout(wait).then(() => photo.screenshot()));
  expect(await moving(700)).toBe(true);
  await page.getByRole("button", { name: "Jeda gerak di foto" }).click();
  await page.mouse.move(5, 700);
  await page.waitForTimeout(3500);
  expect(await moving(700)).toBe(false);
  await page.reload();
  await expect(page.getByRole("button", { name: "Jalankan gerak di foto" })).toBeVisible();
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

for (const width of [320, 768, 1024, 1920]) {
  test(`tidak ada geser ke samping di lebar ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    await register(page);
    for (const path of ["/", "/destinasi", "/destinasi/nara", "/destinasi/osaka", "/paket", "/paket/enam-kota", "/pesan/enam-kota", "/rencana", "/kontak", "/akun"]) {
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
