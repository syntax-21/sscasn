# CASNHub · Radar Formasi CASN 2026

Website statis ringan (zero-build, siap deploy langsung ke **GitHub Pages**) untuk menjelajah, membandingkan, dan menganalisis formasi CASN 2026 lintas instansi.

## Fitur Utama

- **Jelajah Formasi**: Pencarian instan (`/`) lintas jabatan, instansi, lokasi, dan jurusan, dengan filter Jenis Pengadaan, Instansi, Jurusan (multi-pilih), 38 Provinsi, Jenjang Pendidikan, Jenis Formasi, Usia, Gaji Minimum, dan Syarat STR. Mendukung tampilan **Kartu Ringkas** & **Tabel Padat**.
- **Profil Pencocokan Saya**: Simpan jurusan, usia, dan target gaji di browser (`localStorage`) agar formasi yang sesuai langsung tersaring dan jurusan cocok otomatis ditandai.
- **Detail & Checklist Berkas Interaktif**: Drawer slide-over berisi uraian tugas, daftar jurusan, jadwal instansi terkait, tombol salin ringkasan, dan **checklist berkas persyaratan** yang tersimpan otomatis.
- **Bandingkan (Side-by-Side)**: Bandingkan hingga 4 formasi berdampingan dengan highlight otomatis gaji tertinggi dan kuota kursi terbanyak.
- **Analitik & Insight Jurusan**: Grafik interaktif distribusi instansi, pengadaan, jenjang, rentang gaji, top jabatan, top jurusan (klik grafik untuk langsung filter di Jelajah), plus log riwayat pembaruan data.
- **Linimasa + Export Kalender (`.ics`)**: Pantau tahapan rekrutmen dengan indikator status/countdown hari dan unduh jadwal langsung ke Google/Apple/Outlook Calendar.
- **Favorit + Catatan + Backup JSON & Ekspor CSV**: Simpan formasi incaran lengkap dengan catatan pribadi, status kesiapan berkas, backup/pulihkan data lintas perangkat (`.json`), dan ekspor ke CSV.
- **Status Metode Seleksi (Full CAT vs Non-CAT)**: Mendeteksi otomatis seleksi tanpa slot SKB Non-CAT dari jadwal SSCASN serta mendukung kurasi manual per instansi/jabatan di `data/metode-seleksi.js` (aman dari overwrite `sync-data.mjs`).
- **PWA Offline & Tautan Bagikan**: Dukungan cache offline (`sw.js`) dan sinkronisasi filter/detail ke URL hash agar mudah dibagikan.
- **Mode Terang & Gelap + Responsif Mobile**: Navigasi bawah khusus layar ponsel dan dukungan navigasi keyboard.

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
3. Buka **Settings → Pages** di repository GitHub kamu:
   - Pada **Source**, pilih **GitHub Actions** (workflow `.github/workflows/deploy.yml` sudah siap pakai) — atau pilih **Deploy from a branch** → `main` / `/ (root)`.
4. Selesai! Situs langsung aktif di `https://<username>.github.io/casnhub-2026/`.

## Auto-Sync Data Otomatis (Setiap 5 Jam)

Workflow `.github/workflows/sync-data.yml` otomatis berjalan setiap **5 jam sekali** di GitHub Actions:
- Menjalankan `node scripts/sync-data.mjs` untuk menarik data formasi, tahapan, riwayat update, dan logo instansi baru (jika ada).
- Jika ada perubahan data, otomatis melakukan commit ke `main` dan langsung men-deploy ulang GitHub Pages.
- Kamu juga bisa memicu update kapan saja secara manual lewat tab **Actions → Auto-Sync Data CASN (Setiap 5 Jam) → Run workflow**.

Atau jalankan secara manual di lokal (butuh Node.js 18+):
```bash
node scripts/sync-data.mjs
```

## Pengujian & Validasi Data

Jalankan test otomatis dan validasi skema data lokal:
```bash
npm test
npm run check-data
```

## Menjalankan Secara Lokal

Bisa langsung **double-click `index.html`** di browser (tidak butuh server lokal!), atau kalau ingin pakai server lokal:
```bash
npx serve .
# atau
python -m http.server 8080
```
Lalu buka `http://localhost:8080`.
