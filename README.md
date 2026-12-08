# CASNHub · Radar Formasi CPNS 2026

Website statis ringan (*zero-build*, siap deploy langsung ke **GitHub Pages**) untuk menjelajah, membandingkan, dan menganalisis formasi **CPNS 2026** lintas instansi — memuat **28.683 formasi / 142.954 kursi** pada **23 instansi CPNS aktif** (dari 24 instansi resmi CPNS 2026) yang bersumber dari mirror API SSCASN serta kurasi manual pengumuman resmi instansi TA 2026 (jalur non-CPNS seperti PPPK Guru, PPPK Teknis, dan Sekolah Kedinasan disembunyikan di antarmuka).

## Fitur Utama

Aplikasi terdiri dari 6 rute utama: `#jelajah`, `#instansi`, `#analitik`, `#linimasa`, `#bandingkan`, dan `#favorit`.

- **Jelajah Formasi (`#jelajah`)**
  - Pencarian instan (pintasan keyboard `/`) lintas jabatan, instansi, lokasi, dan jurusan.
  - Ringkasan hero menampilkan jumlah formasi aktif, kursi, dan rasio instansi aktif terhadap daftar resmi (`x dari 24 instansi resmi`), disertai strip status **hitung mundur penutupan pendaftaran SSCASN** dan info instansi resmi yang belum merilis formasi di SSCASN.
  - **Filter lengkap & ringkas**: filter utama (Instansi, Jurusan multi-pilih, 38 Provinsi + Pusat/Nasional, Kab/Kota, Jenjang Pendidikan, Usia, **Metode Seleksi** Full CAT / Non-CAT, dan **Syarat TOEFL**) selalu tampil; **Filter lanjutan** (*collapsible*) berisi Jenis Formasi, Seleksi/Event, Rentang Gaji, Syarat Akreditasi PT (terverifikasi 2026), Syarat STR, Terbuka Disabilitas, Hanya yang ada info gaji, dan Baru di Update Terakhir. Filter Jenis Pengadaan tidak ditampilkan karena seluruh tampilan difokuskan ke CPNS.
  - **3 mode tampilan**: Kartu Ringkas, Tabel Padat, dan **Gabung per Jabatan** (tombol *"Lihat N lokasi"* menyaring jabatan secara exact via parameter `jab`).
  - Active filter chips, paginasi `30` / `60` / `100`, serta 5 mode pengurutan.
  - Panel ringkasan instansi menampilkan statistik pelamar BKN, metode SKB, dan syarat akreditasi.
- **Syarat Akreditasi PT Terverifikasi 2026**
  - Kategori terverifikasi: **Tidak butuh akreditasi PT (SLTA)**, **Hanya terakreditasi BAN-PT/LAM** (tanpa syarat peringkat minimal), pintasan gabungan keduanya (`bebas_peringkat`), **Wajib min. B/Baik Sekali**, **Wajib A/Unggul (Cum Laude)**, serta **Cek Pengumuman** bagi instansi yang klausul peringkatnya belum terverifikasi langsung.
  - Setiap instansi terverifikasi mencantumkan nomor pengumuman resmi 2026 di `data/metode-seleksi.js` tanpa asumsi atau tebakan.
- **Profil Pencocokan Saya**: Simpan jurusan, usia, target gaji, preferensi metode seleksi, dan opsi tanpa TOEFL di `localStorage`; dapat diaktifkan atau dinonaktifkan kapan saja sebagai filter otomatis.
- **Detail Drawer**: Uraian tugas, daftar jurusan, lokasi penempatan lain, statistik pelamar BKN, syarat akreditasi, metode seleksi & rincian bobot SKB (termasuk tes yang menggugurkan), jadwal terkait, tautan portal & PDF pengumuman resmi, checklist berkas interaktif, serta salin ringkasan, salin tautan, dan cetak.
- **Dompet Berkas Global**: Checklist berkas umum terpusat yang otomatis tersinkronisasi ke seluruh formasi.
- **Direktori Instansi (`#instansi`)**: Daftar portal resmi instansi dan tautan langsung PDF pengumuman yang diselaraskan dengan **24 instansi resmi CPNS 2026** (Surat Kepala BKN No. 7758/B-KS.04.01/SD/K/2026: 15 kementerian + 9 lembaga); instansi resmi yang formasinya belum masuk SSCASN diberi label *Menunggu Formasi*, disertai filter status (`Semua`, `Formasi & PDF`, `Menunggu Formasi SSCASN`) serta cetak ringkasan instansi.
- **Analitik (`#analitik`)**:
  - Grafik distribusi berdasarkan instansi, pengadaan, jenis, metode seleksi, akreditasi PT, provinsi, jenjang, rentang gaji, top jabatan, dan top jurusan (klik bar/item untuk langsung memfilter di Jelajah).
  - Fokus analisis per jurusan, kartu tingkat persaingan pelamar BKN (jumlah pelamar, submit, rasio pelamar/kursi), serta riwayat pembaruan data.
- **Linimasa (`#linimasa`)**: Pantau tahapan seleksi beserta status dan hitungan mundur hari kalender WIB (`Berakhir hari ini`, `Sisa n hari`, `H-n`), **Panduan Resmi** (passing grade SKD & batas ukuran berkas SSCASN), serta ekspor kalender `.ics` per instansi maupun *"Export Semua Terfilter"* (lengkap dengan pengingat `H-1`).
- **Bandingkan (`#bandingkan`)**: Bandingkan hingga 4 formasi berdampingan (gaji, kuota kursi, syarat akreditasi, metode seleksi, jadwal terdekat, dan kecocokan profil).
- **Favorit (`#favorit`)**: Simpan formasi incaran dengan catatan pribadi, status kesiapan berkas, notifikasi + tombol *Bersihkan* untuk favorit non-CPNS/kedaluwarsa yang tersembunyi, backup/pulihkan data lintas perangkat (`.json`), dan ekspor `.csv` (aman terhadap *formula injection*).
- **Shareable URL Hash**: Seluruh filter tersimpan pada hash URL sehingga mudah dibagikan. Parameter tidak valid atau indeks di luar data otomatis diabaikan.
  | Parameter | Fungsi | Parameter | Fungsi |
  |---|---|---|---|
  | `q` | Kata kunci pencarian | `akr` | Syarat akreditasi PT |
  | `inst` | Indeks instansi | `met` | Metode seleksi |
  | `jab` | Indeks jabatan (exact) | `str` / `toefl` | Syarat STR / Bahasa |
  | `prov` / `kab` | Wilayah provinsi / kab-kota | `dis` | Terbuka disabilitas (`1`) |
  | `jur` | Indeks jurusan (dipisah koma) | `view` / `sort` | Mode tampilan & urut |
  | `gp` | Jenjang pendidikan | `page` / `ps` | Halaman & ukuran (`30`/`60`/`100`) |
  | `usia` / `gaji` / `maxgaji` | Batas usia & rentang gaji | `id` | ID formasi di Detail Drawer |
- **PWA & Dukungan Offline**: Service worker (`sw.js`) menggunakan strategi *network-first* dengan fallback cache untuk app shell dan file `data/`. Mode offline aktif ketika diakses lewat `https://` atau `localhost`.
- **Mode Terang/Gelap & Responsif Mobile**: Navigasi bawah khusus layar kecil, panel filter mobile, navigasi keyboard, serta *focus trap* pada modal dan drawer.

## Struktur Project

```text
.
├── index.html                  # Dokumen utama aplikasi & kerangka modal/drawer
├── css/style.css               # Gaya antarmuka, tema terang/gelap, responsif, & cetak
├── js/
│   ├── state.js                # Store, loader data, filter, URL hash, helper & focus trap
│   ├── explorer.js             # Halaman Jelajah, panel filter, kartu/tabel/grouped, Profil Saya
│   ├── drawer.js               # Detail Drawer & modal Dompet Berkas Global
│   ├── instansi.js             # Direktori portal instansi & ringkasan cetak
│   ├── analitik.js             # Dashboard grafik, fokus jurusan, persaingan BKN, riwayat update
│   ├── linimasa.js             # Jadwal tahapan, Panduan Resmi, & generator file .ics
│   ├── compare.js              # Halaman Bandingkan, Compare Dock, Favorit, CSV, & backup JSON
│   └── app.js                  # Entry point, router hash, tema, pintasan keyboard, & registrasi SW
├── data/                       # Dataset SSCASN & hasil kurasi resmi
├── assets/logo/                # Logo instansi lokal + ikon PWA
├── scripts/                    # Script sinkronisasi data & crawler PDF resmi
├── tests/run-tests.mjs         # Rangkaian test otomatis Node.js (24 skenario)
├── sw.js                       # Service worker cache offline
├── manifest.json               # Manifest PWA
└── .github/workflows/          # Workflow auto-sync & deploy GitHub Pages
```

## Sumber Data (`data/`)

| File | Pengelolaan | Keterangan |
|---|---|---|
| `formasi.js`, `tahapan.js`, `updates.js`, `meta.json` | Sinkronisasi otomatis | Ditarik oleh `sync-data.mjs` dan ditimpa setiap kali sync berhasil. |
| `metode-seleksi.js` | Kurasi manual (aman dari overwrite) | Berisi metode seleksi, rincian SKB, syarat akreditasi PT, dan nomor pengumuman 2026. `sync-data.mjs` hanya menambah stub instansi baru. |
| `portal-instansi.js` | Kurasi manual (aman dari overwrite) | Portal resmi dan tautan PDF pengumuman. `sync-pdfs.mjs` menjaga PDF kurasi di urutan teratas dan hanya menambah tautan baru hingga batas 5. |
| `pelamar-bkn.js` | Kurasi manual | Statistik pelamar & submit resmi BKN per instansi CPNS 2026. |
| `instansi-resmi.js` | Kurasi manual (aman dari overwrite) | Daftar resmi 24 instansi CPNS 2026, kuota resmi BKN, dan tanggal pendaftaran SSCASN; perbarui di sini bila BKN merevisi daftar. |

## Cara Deploy ke GitHub Pages

1. Buat repository baru di GitHub (misalnya `casnhub-2026`).
2. Push seluruh isi folder ini ke branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial CASNHub 2026"
   git branch -M main
   git remote add origin https://github.com/<username>/casnhub-2026.git
   git push -u origin main
   ```
3. Buka **Settings → Pages** di repository GitHub:
   - Pada **Source**, pilih **GitHub Actions** (workflow `.github/workflows/deploy.yml` sudah siap pakai) — atau pilih **Deploy from a branch** → `main` / `/ (root)`.
4. Situs langsung aktif di `https://<username>.github.io/casnhub-2026/`.

## Auto-Sync Data (Setiap 4 Jam)

Workflow **Auto-Sync Data CASN (Setiap 4 Jam)** (`.github/workflows/sync-data.yml`) berjalan terjadwal dengan cron `15 */4 * * *` (UTC) dan batas waktu `timeout-minutes: 30`. Urutan kerjanya:

1. Menjalankan `node scripts/sync-data.mjs` untuk memperbarui dataset dan logo instansi.
2. Menjalankan `node scripts/sync-pdfs.mjs` (`continue-on-error: true`) untuk melengkapi tautan PDF resmi.
3. Menjalankan `npm test`.
4. Melakukan commit & push ke `main` **hanya jika** seluruh test lulus dan ada perubahan di `data/` atau `assets/logo/`.
5. Workflow `.github/workflows/deploy.yml` otomatis men-deploy ulang GitHub Pages setelah sync selesai dengan status sukses.

Sync juga bisa dipicu manual lewat **Actions → Auto-Sync Data CASN (Setiap 4 Jam) → Run workflow**. Sebagai pengaman, payload `formasi.js` yang kosong ditolak, dan penurunan baris di bawah 70% dari data lokal otomatis dibatalkan agar respons parsial dari upstream tidak merusak data.

## Script & Perintah

Membutuhkan **Node.js 20+** (menggunakan `fetch` bawaan).

| Perintah / Flag | Fungsi |
|---|---|
| `npm test` | Menjalankan seluruh test otomatis (`tests/run-tests.mjs`). |
| `npm run check-data` | Memvalidasi skema seluruh file di `data/` dan kelengkapan logo instansi. |
| `npm run sync` | Menjalankan `scripts/sync-data.mjs` untuk sinkronisasi data & logo baru. |
| `node scripts/sync-data.mjs --force` | Memaksa overwrite meski jumlah baris formasi turun di bawah 70%. |
| `node scripts/sync-data.mjs --refresh-logos` | Mengunduh ulang seluruh logo instansi. |
| `npm run sync-pdfs` | Mengambil dan menambahkan tautan PDF baru ke `portal-instansi.js`. |
| `node scripts/sync-pdfs.mjs --replace` | Mengganti daftar PDF yang ada dengan hasil crawl terbaru. |

## Pengujian

```bash
npm test
npm run check-data
```

`npm test` mencakup **24 test** (filter formasi, akreditasi PT, URL hash round-trip & sanitasi, countdown kalender WIB, ekspor `.ics` & `.csv`, serta render modul UI di mock DOM), sedangkan `npm run check-data` memastikan validitas skema file data dan kelengkapan seluruh logo.

## Menjalankan Secara Lokal

Bisa langsung **double-click `index.html`** di browser tanpa server lokal (catatan: mode offline/PWA service worker tidak aktif pada protokol `file://`). Untuk menjalankan lewat server lokal beserta dukungan PWA penuh:

```bash
npx serve .
# atau
python -m http.server 8080
```

Lalu buka `http://localhost:8080`.

---

> **Disclaimer:** CASNHub bukan situs resmi BKN maupun instansi penyelenggara. Selalu periksa pengumuman resmi masing-masing instansi dan portal `sscasn.bkn.go.id` sebelum melakukan pendaftaran.
