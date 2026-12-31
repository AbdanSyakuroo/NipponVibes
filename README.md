# NipponVibes

Web pemesanan paket wisata ke enam kota di Jepang: Urayasu, Tokyo, Shibuya, Kyoto, Nara, dan Osaka. Tersedia dalam bahasa Indonesia dan Inggris di [nipponvibes.vercel.app](https://nipponvibes.vercel.app).

*In English: a booking site for trips to six cities in Japan, designed as one continuous train journey from dawn to night. [Open the English version](https://nipponvibes.vercel.app/en).*

![Beranda: kereta cepat melintas di danau di depan Gunung Fuji](docs/beranda.webp)

![Tokyo terlihat dari jendela kabin kereta](docs/kabin.webp)

![Kereta masuk peron, tiap jendelanya satu tempat wisata](docs/peron.webp)

![Halaman kota Kyoto saat senja](docs/kyoto.webp)

![Rencana harian dibaca dari jendela kereta, dengan peta yang mengikuti harinya](docs/rencana.webp)

![Penyusun rute di atas peta relief](docs/rute.webp)

![Halaman kontak: menulis kartu pos di dalam gerbong](docs/kontak.webp)

![Versi bahasa Inggris: halaman kota Nara](docs/inggris.webp)

![Penutup setiap halaman: kereta terakhir melintas di danau yang sama pada malam hari](docs/malam.webp)

![Lima layar di HP: beranda, daftar kota, saringan paket, rencana harian, dan tiket yang sudah dibayar](docs/hp.webp)

## Dulu dan sekarang

Versi pertamanya tugas kelas 10 SMK: halaman HTML dan Bootstrap yang diunggah ke GitHub Januari 2024, tanpa server dan tanpa database. Desember 2026 webnya dibangun ulang dari nol. Versi lamanya masih tersimpan di [legacy/](legacy/).

| | Dulu | Sekarang |
|---|---|---|
| Beranda | ![Beranda lama: foto jalan di Jepang dengan kotak pencarian](docs/banding/dulu-beranda.webp) | ![Beranda baru: kereta cepat 3D di depan Gunung Fuji](docs/banding/kini-beranda.webp) |
| Paket | ![Paket lama: tiga kartu dengan harga 100 dolar](docs/banding/dulu-paket.webp) | ![Paket baru: delapan paket dengan pencarian dan harga rupiah](docs/banding/kini-paket.webp) |
| Pemesanan | ![Pemesanan lama: formulir abu-abu](docs/banding/dulu-pesan.webp) | ![Pemesanan baru: kalender, pratinjau tiket, dan total harga](docs/banding/kini-pesan.webp) |
| Harga | $100 untuk semua paket, sudah dengan tiket pulang pergi | Dihitung dari biaya sebenarnya, mulai Rp 15,9 juta |
| Pesanan | Simulasi: tombolnya langsung membuka halaman sukses, isiannya tidak tersimpan | Tersimpan di database, kursinya tidak bisa dipesan melebihi kuota |
| Akun dan admin | Jendela masuk sebagai tampilan | Daftar, masuk, riwayat pesanan, dan halaman admin |

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Database SQLite dibuat otomatis di `data/nipponvibes.db`.

### Membuat akun admin

1. Daftar akun biasa di `/daftar`.
2. Jalankan `npm run admin -- email-anda@contoh.com`.
3. Masuk lagi. Admin langsung dibawa ke `/admin`.

### Menyalakan masuk dengan Google

1. Buka https://console.cloud.google.com, buat proyek baru, lalu isi nama aplikasi dan email di **Google Auth Platform**. Pilih pengguna **External**.
2. Di menu **Clients**, buat client dengan jenis **Web application**.
3. Isi **Authorized redirect URIs**, harus sama persis:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://alamat-web-anda/api/auth/google/callback` setelah online
4. Salin Client ID dan Client secret ke `.env.local`, lalu jalankan ulang `npm run dev`:

   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

Selama aplikasinya masih berstatus **Testing**, hanya email di daftar **Test users** yang dijamin bisa masuk. Tekan **Publish app** di menu **Audience** supaya semua orang bisa.

Selama kuncinya belum diisi, tombol Google tidak tampil dan masuk dengan email tetap jalan. Akun lama yang memakai kata sandi baru tersambung ke Google setelah pemiliknya masuk sekali dengan kata sandinya, supaya akun orang lain tidak bisa direbut.

## Fitur

- **Naik kereta di beranda:** kereta cepat 3D melintas di danau di depan Gunung Fuji. Menggulir layar membawa pengunjung naik, lalu keenam kota terlihat dari jendela kabin. Di antara kota, kereta melewati jembatan, hutan bambu, dan terowongan, dengan laju yang sesuai kereta aslinya. Tombol di kiri dan kanan jendela membawa ke kota sebelum dan sesudahnya, jadi tidak harus menggulir.
- **Kereta di peron:** lebih ke bawah di beranda, kereta yang sama masuk peron dan keenam gerbongnya lewat mengikuti gulir. Satu gerbong untuk satu kota, satu jendela untuk satu tempat wisata.
- **Dari fajar sampai malam:** web dibuka saat fajar di Danau Kawaguchi, dan setiap halaman ditutup di danau yang sama pada malam hari. Kereta terakhirnya melintasi keenam stasiun, dan tiap stasiun bisa dibuka.
- **Suara perjalanan:** tekan ikon suara di atas halaman, atau **Nyalakan suara** di beranda. Tiap tempat punya suaranya sendiri: danau saat fajar, kabin kereta, keramaian Shibuya, kuil di Kyoto, sampai serangga malam di kaki halaman. Saat kereta tiba terdengar melodi pendek milik stasiunnya, seperti di Jepang. Suaranya mati sampai dinyalakan, dan rekamannya baru diunduh saat itu.
- **Rencana harian dari jendela kereta:** di halaman paket, pemandangan di jendela dan petanya berganti mengikuti hari yang sedang dibaca. Setelah memesan, tiap harinya memakai tanggal perjalanan itu.
- **Dunia stasiun di halaman lain:** papan keberangkatan LED untuk memilih paket, papan nama stasiun di tiap kota, stempel stasiun yang bisa dikumpulkan sampai ujung jalur, dan jendela kabin yang memperlihatkan perhentian berikutnya.
- **Foto yang bisa dimasuki:** tiap foto punya peta kedalaman, jadi nama kotanya berdiri di balik gunung, menara, atau pagoda. Pemandangan bergeser mengikuti kursor, sedangkan daun maple dan kelopak sakura tertiup oleh gerakannya. Saat di kotanya turun hujan atau salju, di fotonya juga.
- **Tata letak sendiri untuk HP dan tablet:** di HP menunya ada di bawah layar, digambar seperti jalur kereta yang keretanya pindah ke halaman yang dibuka. Saringan dan dropdown menjadi laci yang naik dari bawah dan bisa ditarik turun, kota serta tempat wisata digeser ke samping, sedangkan harga dan tombol pesan selalu terlihat. Tablet memakai menu lengkap di atas dan susunan dua kolom, termasuk tablet besar yang dipegang tegak.
- **Cari dari halaman mana pun:** tekan ikon cari, `/`, atau `Ctrl+K`, lalu ketik nama kota, tempat, atau kegiatan. Hasilnya langsung muncul dengan foto dan harga, sampai ke hari ke berapa tempat itu dikunjungi. Dropdown-nya juga memuat foto dan harga, dan bisa dipakai dengan papan ketik.
- **Dua bahasa:** tiap halaman ada dalam bahasa Indonesia dan Inggris, sampai ke alamatnya (`/paket/enam-kota` dan `/en/packages/six-cities`), formulir, tiket, tanggal, dan gambar pratinjaunya. Tombol **EN** atau **ID** di atas halaman membuka halaman yang sama dalam bahasa lainnya, dan pilihannya diingat. Pengunjung dari luar Indonesia langsung mendapat beranda berbahasa Inggris, kecuali browsernya memakai bahasa Indonesia.
- **Rute sendiri sampai jadi tiket:** susun kota dan harinya di peta, lalu minta penawaran. Admin mengisi harga, isi, dan masa berlakunya, dan pengunjung menyetujui atau menolaknya di akunnya. Yang disetujui menjadi pesanan biasa: dibayar, keluar tiketnya, dan punya rencana harian yang disusun dari rute itu.
- **Mode demo:** di halaman masuk, tekan **Demo pengunjung** atau **Demo admin** untuk mencoba tanpa mendaftar. Sakelar di bawah layar memindahkan peran, jadi seluruh alur penawaran bisa dicoba sendirian. Tiap demo punya datanya sendiri dan dihapus sesudah sehari. Admin demo tidak bisa melihat data pengguna asli atau mengubah harga paket.
- **Kartu pos di halaman kontak:** pesan ditulis di kartu pos, prangkonya mengikuti topik yang dipilih, dan kartunya dicap saat terkirim. Papan LED memberi tahu apakah layanan sedang buka. Ulasan juga ditulis di kartu pos, lengkap dengan cap stasiun kotanya.
- **Nyaman untuk semua:** ada tombol jeda, dan pilihannya diingat. Tanpa WebGL atau dengan setelan gerak minim, isinya tetap lengkap dengan foto biasa. Semua bisa dipakai dengan papan ketik.
- **Bisa dipasang di HP:** lewat menu "Tambahkan ke layar utama" di browser, web ini terbuka seperti aplikasi.
- **Tamu:** jelajah kota, cari dan saring paket, susun rute di peta dengan perkiraan biaya, galeri foto dan video, cuaca dan jam Jepang.
- **Akun:** daftar dan masuk dengan email (atau Google, kalau kuncinya sudah diisi), simpan paket, pesan, minta penawaran untuk rute sendiri, bayar (simulasi), cetak tiket, simpan jadwalnya ke kalender, batalkan, tulis ulasan setelah perjalanan selesai.
- **Admin:** ringkasan pendapatan, denah kursi untuk keberangkatan terdekat, kelola pesanan menurut statusnya, beri harga untuk rute sendiri, ubah harga dan kuota, baca pesan masuk.

## Teknologi

Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4, TypeScript 7, libSQL/SQLite, Zod 4, GSAP (ScrollTrigger, SplitText), Lenis, WebGL 2 dengan shader sendiri, Web Audio, Playwright.

## Harga, kecepatan, dan SEO

- **Harga paket** dihitung dari biaya sebenarnya per Desember 2026 (tiket pesawat, hotel, pemandu, kereta, tiket masuk) dan dibandingkan dengan agen di Jakarta. Rinciannya ada di `src/content/packages.ts`, dan admin bisa mengubahnya di `/admin/paket`.
- **Lighthouse** di komputer lokal, untuk semua halaman umum dalam kedua bahasa: performa 100 di laptop dan 99-100 di HP (bisa turun beberapa angka saat komputernya sibuk). Aksesibilitas, praktik terbaik, dan SEO 100. Ukur dengan `npm run build && npm start`, bukan `npm run dev`, dan muat halamannya sekali dulu supaya gambarnya sudah tersimpan.
- **SEO:** alamat kanonis, sitemap, gambar pratinjau sendiri untuk tiap halaman saat linknya dibagikan, dan data terstruktur untuk paket, jejak halaman, serta tanya jawab. Halaman Indonesia dan Inggris saling ditautkan dengan `hreflang`, supaya mesin pencari menampilkan bahasa yang tepat. Isi `NEXT_PUBLIC_SITE_URL` dengan alamat web yang sebenarnya sebelum online.

## Susunan folder

```
src/
  app/
    [lang]/     halaman, satu folder per alamat, dipakai oleh kedua bahasa
    api/        pencarian dan masuk dengan Google
    styles/     gaya per bagian, dimuat hanya oleh halaman yang memakainya
  i18n/         dua bahasa: pasangan alamat dan cara mengambil tulisannya
  components/   komponen tampilan
    scene/      foto 3D dan perjalanan kereta di beranda
    motion/     gerak bersama: angka bergulir, pindah halaman
  motion/       gerak saat digulir (GSAP) dan gulir halus (Lenis)
  scene/        mesin foto 3D: shader, pengaturan tiap foto, kanvas
    train/      kereta, jalurnya, dan kabinnya (diunduh hanya saat dipakai)
  sound/        suara tiap tempat dan pencampurnya (diunduh hanya saat dinyalakan)
  content/      isi web: kota, paket, waktu kereta, kontak
  actions/      proses di server: masuk, pesan, bayar, admin
  lib/          database, sesi, harga, format
public/images/  foto yang sudah dikompres
public/scenes/  peta kedalaman dan latar untuk setiap pemandangan
public/relief/  peta relief Jepang
public/suara/   rekaman tiap tempat dan melodi stasiun
public/bagikan/ gambar pratinjau link untuk tiap halaman, en/ untuk bahasa Inggris
public/ikon/    ikon saat web dipasang di HP
scripts/        pembuat admin, foto, pemandangan, peta, suara, pratinjau link, dan font
tests/          tes otomatis di browser
legacy/         web versi lama (Bootstrap), tidak dipakai lagi
```

Untuk mengganti teks kota atau paket, ubah berkas di `src/content/`. Harga dan kuota yang sudah tersimpan di database diubah lewat `/admin/paket`.

Tiap tulisan punya dua versi yang ditulis berdampingan: `{ id: "Paket", en: "Packages" }` di berkas isi, atau `t("Paket", "Packages")` di halaman dan komponen. Link di kode selalu memakai alamat Indonesianya, lalu diubah sendiri mengikuti bahasa halaman. Alamat Inggris untuk halaman atau paket baru ditambahkan di `src/i18n/routes.ts`.

Jalur rel dan letak stasiun di peta ada di `src/content/geo.ts`. Waktu, tarif, dan laju kereta ada di `src/content/rail.ts`. Letak nama, titik fokus, air, dan daun di tiap foto ada di `src/scene/places.ts`. Untuk memberi gerak pada elemen baru, cukup tambahkan atribut seperti `data-lines` atau `data-unveil`. Daftarnya ada di `src/motion/choreography.tsx`.

### Membuat ulang gambar dan suara

Hanya perlu kalau bahannya berubah.

| Yang berubah | Perintah |
| --- | --- |
| Foto baru di pemandangan | `python scripts/build-scenes.py` |
| Bentuk kereta atau warna gerbong | `python scripts/build-nose.py` |
| Batas wilayah peta | `node scripts/build-relief.mjs jepang`, lalu `node scripts/build-relief.mjs jalur` |
| Kota atau paket baru, atau judul dan foto pembuka halaman | `npm run build && npm start`, lalu `node scripts/build-share.mjs` di terminal lain |
| Danau dan kereta malam di kaki halaman | `python scripts/build-night.py` |
| Suara tempat atau melodi stasiun | `python scripts/build-sound.py` |
| Huruf Jepang baru di teks | `python scripts/build-fonts.py` |

Yang perlu dipasang untuk menjalankannya tertulis di awal setiap skrip.

## Tes

```bash
npm run build
npm test
```

Tes memakai Google Chrome dan database terpisah.

## Menaruh di internet

GitHub Pages hanya bisa untuk web statis, jadi tidak bisa menjalankan versi ini. Pakai Vercel dengan database Turso:

1. Buat database di https://turso.tech, lalu salin URL dan tokennya.
2. Impor repo ini di https://vercel.com.
3. Isi `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `NEXT_PUBLIC_SITE_URL`, `GOOGLE_CLIENT_ID`, dan `GOOGLE_CLIENT_SECRET` (lihat `.env.example`).

## Belum ada

- Pembayaran sungguhan. Tempat menyambungkannya ada di `payBooking` dalam `src/actions/bookings.ts`.
- Pengiriman email, termasuk lupa kata sandi. Karena itu, penawaran yang sudah siap ditandai titik merah di menu akun.

## Sumber foto, suara, dan data

Kredit foto dan peta wajib ada di web. Letaknya di kaki setiap halaman, isinya di `src/content/credits.ts`.

- Tokyo Disneyland Cinderella Castle, [siang](https://commons.wikimedia.org/w/index.php?curid=143712527) dan [malam](https://commons.wikimedia.org/w/index.php?curid=143712010), oleh Dick Thomas Johnson, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Dipotong dan disesuaikan.
- [Kasuga Taisha lanterns room 3](https://commons.wikimedia.org/w/index.php?curid=150920498) oleh Immanuelle, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Dipotong dan disesuaikan.
- [Chureito pagoda and Mount Fuji](https://commons.wikimedia.org/wiki/File:12-Chureito-pagoda-and-Mount-Fuji-Japan_(29677439878).jpg) oleh Dang Son, CC0.
- [Fuji Kawaguchi](https://commons.wikimedia.org/wiki/File:Fuji_Kawaguchi_457.JPG) oleh Marion & Christoph Aistleitner, CC0. Dipotong dan disesuaikan.
- Peta relief: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen), dari GMTED2010 dan SRTM (U.S. Geological Survey) serta ETOPO1 (U.S. National Oceanic and Atmospheric Administration).
- Suara: tujuh belas rekaman CC0 dari [Freesound](https://freesound.org), tautannya satu per satu ada di kaki halaman. Melodi stasiunnya disusun untuk web ini, dan "Sakura Sakura" adalah lagu rakyat Jepang yang bebas hak cipta.
