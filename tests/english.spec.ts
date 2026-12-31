import { readFile } from "node:fs/promises";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { langOf } from "../src/i18n/routes";
import { choose, dateIn, test, unique } from "./helpers";

test.use({ locale: "en-GB" });

async function signUp(page: Page, next = "/en/account") {
  const email = unique();
  await page.goto(`/en/sign-up?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Name").fill("Grace Miller");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("secret-123");
  await page.getByRole("main").getByRole("button", { name: "Sign up" }).click();
  await page.waitForURL(`**${next}`);
  return email;
}

const pathIn = (text: string, pattern: RegExp) => new URL(pattern.exec(text)![1]!).pathname;

/** Tiap halaman di peta situs, beserta alamatnya di kedua bahasa. */
const listed = async (request: APIRequestContext) =>
  (await (await request.get("/sitemap.xml")).text()).split("<url>").slice(1).map((url) => ({ path: pathIn(url, /<loc>([^<]+)</), id: pathIn(url, /hreflang="id" href="([^"]+)"/), en: pathIn(url, /hreflang="en" href="([^"]+)"/) }));

test("tombol EN dan ID membuka halaman yang sama beserta saringannya, lalu bahasanya diingat", async ({ page }) => {
  const header = page.getByRole("banner"), html = page.locator("html");
  await page.goto("/paket?kota=kyoto&urut=murah");
  await expect(page.getByRole("status")).toHaveText("3 paket");
  await header.getByRole("link", { name: "EN read in English" }).click();
  await expect(page).toHaveURL("/en/packages?city=kyoto&sort=cheapest");
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByRole("status")).toHaveText("3 packages");
  await expect(page.getByRole("combobox", { name: "City", exact: true })).toHaveText("Kyoto");
  // Saringan yang baru dipilih ikut pindah, walau halamannya tidak dimuat ulang.
  await choose(page, "Trip length", /^6 days/);
  await expect(page.getByRole("status")).toHaveText("2 packages");
  await header.getByRole("link", { name: /^ID/ }).click();
  await expect(page).toHaveURL(/\/paket\?/);
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ kota: "kyoto", lama: "panjang", urut: "murah" });
  await expect(html).toHaveAttribute("lang", "id");

  await page.goto("/destinasi/kyoto#tempat");
  await header.getByRole("link", { name: /^EN/ }).click();
  await expect(page).toHaveURL("/en/cities/kyoto#places");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Six cities in Japan, one train line");
  await page.getByRole("contentinfo").getByRole("link", { name: "Bahasa Indonesia" }).click();
  await expect(page).toHaveURL("/");
  await expect(html).toHaveAttribute("lang", "id");
});

test("beranda berbahasa Inggris untuk pengunjung dari luar negeri, kecuali yang browsernya berbahasa Indonesia atau sudah memilih", async ({ request }) => {
  const home = async (country: string, browser: string, cookie = "") => {
    const page = await request.get("/", { headers: { "x-vercel-ip-country": country, "accept-language": browser, cookie } });
    return /<html lang="(..)"/.exec(await page.text())?.[1];
  };
  expect(await home("US", "en-US,en;q=0.9")).toBe("en");
  expect(await home("JP", "ja")).toBe("en");
  expect(await home("ID", "en-US,en;q=0.9"), "di Indonesia").toBe("id");
  expect(await home("SG", "en-US,en;q=0.9,id;q=0.8"), "browsernya juga berbahasa Indonesia").toBe("id");
  expect(await home("US", "en-US,en;q=0.9", "lang=id"), "sudah memilih Indonesia").toBe("id");
  expect(await home("ID", "id-ID,id;q=0.9", "lang=en"), "sudah memilih Inggris").toBe("en");
});

test("logo dan menu bawah membuka beranda dalam bahasa yang sedang dipakai", async ({ page }) => {
  const title = page.getByRole("heading", { level: 1 });
  for (const [from, home, menu, tab, heading] of [["/en/packages", "/en", "Bottom menu", "Home", "Six cities in Japan, one train line"], ["/paket", "/", "Menu bawah", "Beranda", "Enam kota di Jepang, satu jalur perjalanan"]] as const) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(from);
    await page.getByRole("banner").getByRole("link", { name: /^NipponVibes/ }).click();
    await expect(page).toHaveURL(home);
    await expect(title).toHaveText(heading);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(from);
    await page.getByRole("navigation", { name: menu }).getByRole("link", { name: tab }).click();
    await expect(page).toHaveURL(home);
    await expect(title).toHaveText(heading);
  }
});

test("aturan alamat mengenali nama yang dipakai Vercel saat berpindah halaman", async () => {
  // Di Vercel, isi /en diminta sebagai /en.rsc dan / disiapkan sebagai /index.segments/.... Server tes tidak begitu, jadi yang diperiksa aturannya.
  const { rewrites } = JSON.parse(await readFile(".next/routes-manifest.json", "utf8")) as { rewrites: { afterFiles: { regex: string; destination: string; has?: { key: string }[] }[] } };
  const goesTo = (path: string) => rewrites.afterFiles.find(({ regex, has = [] }) =>
    has.every(({ key }) => key === "next-router-segment-prefetch") && new RegExp(regex.replace("(?:/)?$", String.raw`(?:/)?(?:\.rsc|\.segments/.+)?$`)).test(path))?.destination;
  expect(goesTo("/en.rsc"), "beranda Inggris").toBeUndefined();
  expect(goesTo("/en.segments/_tree.segment.rsc"), "beranda Inggris").toBeUndefined();
  expect(goesTo("/index.segments/_tree.segment.rsc"), "beranda Indonesia").toBe("/id");
  expect(goesTo("/en/packages.rsc")).toBe("/en/paket");
  expect(goesTo("/paket.rsc")).toBe("/id/:path");
});

test("tiap halaman punya pasangan dalam bahasa lain, dan alamat yang salah diarahkan atau dijawab 404", async ({ request }) => {
  const pages = await listed(request);
  expect(pages.filter((p) => p.path === p.en)).toHaveLength(pages.length / 2);
  await Promise.all(pages.map(async ({ path, id, en }) => {
    const answer = await request.get(path), html = await answer.text(), link = (rel: string) => pathIn(html, new RegExp(`<link rel="${rel} href="([^"]+)"`));
    expect(answer.status(), path).toBe(200);
    expect(html, path).toContain(`<html lang="${langOf(path)}"`);
    expect([link('canonical"'), link('alternate" hrefLang="id"'), link('alternate" hrefLang="en"'), link('alternate" hrefLang="x-default"')], path).toEqual([path, id, en, en]);
  }));
  for (const [from, to] of [["/id", "/"], ["/id/paket/enam-kota", "/paket/enam-kota"], ["/en/paket/enam-kota?asal=tes", "/en/packages/six-cities?asal=tes"], ["/en/rencana", "/en/planner"], ["/en/akun/pesanan/NV1", "/en/account/bookings/NV1"]] as const) {
    const answer = await request.get(from, { maxRedirects: 0 });
    expect(answer.status(), from).toBe(308);
    expect(answer.headers().location, from).toBe(to);
  }
  for (const [path, title] of [["/tidak-ada", "Halaman tidak ditemukan"], ["/paket/tidak-ada", "Halaman tidak ditemukan"], ["/en/nowhere", "Page not found"], ["/en/packages/nowhere", "Page not found"]] as const) {
    const answer = await request.get(path);
    expect(answer.status(), path).toBe(404);
    expect(await answer.text(), path).toContain(`<title>${title} | NipponVibes</title>`);
  }
});

test("pesan dalam bahasa Inggris sampai lunas, lalu buka tiketnya dalam bahasa Indonesia", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/en/packages/osaka-japans-kitchen");
  await page.getByRole("link", { name: "Book", exact: true }).click();
  await expect(page).toHaveURL("/en/sign-in?next=%2Fen%2Fbook%2Fosaka-japans-kitchen");
  await signUp(page, "/en/book/osaka-japans-kitchen");
  const book = page.getByRole("button", { name: "Book now" });
  await page.getByLabel("Mobile number").fill("abc");
  await book.click();
  await expect(page.getByText("Choose a departure date.")).toBeVisible();
  await expect(page.getByText(/^Enter a number we can reach you on/)).toBeVisible();
  const day = page.locator(`[data-day="${dateIn(40)}"]`);
  for (let i = 0; i < 3 && !(await day.count()); i++) await page.getByRole("button", { name: "Next month" }).click();
  await day.click();
  await page.getByLabel("Mobile number").fill("+44 20 7946 0958");
  await page.getByLabel("Travel insurance").check();
  // 2 orang x (17,9 jt + asuransi 350 rb) = 36,5 jt
  await expect(page.getByText("IDR 36,500,000").first()).toBeVisible();
  await book.click();
  await page.waitForURL("**/en/account/bookings/NV*");
  const code = page.url().split("/").pop()!, main = page.getByRole("main"), ticket = page.getByRole("region", { name: "Ticket" });
  await expect(page.getByRole("timer")).toHaveText(/^(23:59|24:00):\d\d$/);
  await page.getByText("Bank transfer").click();
  await page.getByRole("button", { name: "Pay IDR 36,500,000" }).click();
  await expect(ticket).toContainText(code);
  await expect(main).toContainText("Paid byBank transfer");
  // Di tablet tiketnya sempit, tapi nama kota tujuannya tetap utuh.
  const edge = (await ticket.boundingBox())!, city = (await ticket.getByText("Osaka", { exact: true }).boundingBox())!;
  expect(city.x + city.width).toBeLessThan(edge.x + edge.width - 16);
  const calendar = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save to calendar" }).click();
  const event = (await readFile(await (await calendar).path(), "utf8")).replaceAll("\r\n ", "");
  expect(event).toContain("SUMMARY:Japan: Osaka\\, Japan’s kitchen");
  expect(event).toContain(`/en/account/bookings/${code}`);

  await page.getByRole("banner").getByRole("link", { name: /^ID/ }).click();
  await expect(page).toHaveURL(`/akun/pesanan/${code}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Osaka, dapur Jepang");
  await expect(main).toContainText("Dibayar lewatTransfer bank");
  await expect(main).toContainText("Rp 36.500.000");
});

test("cari, tanya, dan masuk dalam bahasa Inggris", async ({ page }) => {
  await page.goto("/en/cities/nara");
  await page.getByRole("button", { name: "Search NipponVibes" }).click();
  const dialog = page.getByRole("dialog", { name: "Search NipponVibes" });
  await dialog.getByRole("combobox").fill("gion");
  await expect(dialog.getByRole("group", { name: "Packages" })).toContainText("Day 2: Fushimi Inari and Gion");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/cities/kyoto#places");

  await page.goto("/en/planner?route=tokyo.3,kyoto.2&style=budget");
  await page.getByRole("button", { name: "Add a day in Nara" }).click();
  await expect(page).toHaveURL(/route=tokyo\.3,kyoto\.2,nara\.1/);
  await page.getByRole("link", { name: "Ask for a quote" }).click();
  await expect(page).toHaveURL(/\/en\/sign-in\?next=%2Fen%2Fplanner%2Fquote/);
  await page.goto("/en/contact");
  await page.getByLabel("Message").fill("Can we bring a wheelchair on the train?");
  await page.getByLabel("Name").fill("Grace Miller");
  await page.getByLabel("Email").fill("grace@");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter a valid email so we can reply.")).toBeVisible();
  await page.getByLabel("Email").fill("grace@example.com");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("heading", { name: "Message sent" })).toBeFocused();

  await page.goto("/en/sign-in");
  await page.getByLabel("Email").fill(unique());
  await page.getByLabel("Password", { exact: true }).fill("wrong-123");
  await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  const google = page.getByRole("link", { name: "Continue with Google" });
  await google.click();
  await page.getByRole("button", { name: "Batal" }).click(); // Tombol di halaman Google palsu
  await expect(page).toHaveURL(/\/en\/sign-in\?problem=cancelled/);
  await expect(page.getByText(/cancelled/)).toBeVisible();
  await google.click();
  await page.getByLabel("Sub").fill(`g-${unique()}`);
  await page.getByLabel("Surel").fill(unique());
  await page.getByLabel("Nama").fill("Grace Google");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.waitForURL("**/en/account");
  await expect(page.getByRole("main")).toContainText("Grace Google");
});

test("tidak ada kata Indonesia yang tertinggal di halaman Inggris", async ({ page, request }) => {
  await signUp(page, "/en/planner/quote?route=tokyo.3,nara.1&style=luxury");
  await page.locator("[data-day]:enabled").first().click();
  await page.getByLabel("Mobile number").fill("+44 20 7946 0000");
  await page.getByRole("button", { name: "Send request" }).click();
  await page.waitForURL("**/en/account/quotes/RT*");
  const quote = new URL(page.url()).pathname;
  for (const path of [quote, ...(await listed(request)).filter((p) => p.path === p.en).map((p) => p.path), "/en/account", "/en/book/six-cities", "/en/planner/quote?route=tokyo.3,kyoto.2&style=comfort", "/en/nowhere"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeAttached();
    const left = await page.evaluate(() => {
      // Ulasan ditulis pengunjung dalam bahasanya sendiri, dan tombol pindah bahasa memang bertuliskan bahasa tujuannya.
      const own = [...document.querySelectorAll("title, body *")].filter((el) => !el.closest("script, style, blockquote, [lang=id]"));
      const said = own.flatMap((el) => [...[...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent), ...["aria-label", "alt", "title", "placeholder"].map((name) => el.getAttribute(name))]);
      return said.join(" ").match(/\b(yang|dan|dari|untuk|dengan|atau|tidak|sudah|belum|anda|kami|hari|malam|orang|kota|paket|harga|pesan|lihat|pilih|kembali|tanggal|kereta|perjalanan)\b/gi) ?? [];
    });
    expect(left, path).toEqual([]);
  }
});

test("menu atas muat di semua lebar layar, dalam dua bahasa", async ({ page }) => {
  await signUp(page);
  for (const width of [280, 320, 360, 390, 412, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/en", "/paket/enam-kota", "/en/packages/six-cities"]) {
      await page.goto(path);
      const boxes = await page.getByRole("banner").locator("a, button").evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.bottom > 0).sort((a, b) => a.left - b.left).map((r) => [r.left, r.right] as const));
      expect(boxes.at(-1)![1], `${path} di ${width}px`).toBeLessThanOrEqual(width + 1);
      // Tombol kembali dan nama web boleh berimpit sedikit, karena keduanya punya bidang sentuh yang lebih lebar dari gambarnya.
      for (const [i, [left]] of boxes.entries()) expect(i ? boxes[i - 1]![1] - left : 0, `${path} di ${width}px, tombol ke-${i + 1}`).toBeLessThanOrEqual(8);
    }
  }
});
