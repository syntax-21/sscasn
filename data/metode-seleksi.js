// data/metode-seleksi.js — Kurasi terverifikasi metode seleksi & rincian SKB CPNS/PPPK 2026 dari PDF Pengumuman Resmi Instansi
// Hanya memuat data yang diverifikasi langsung dari dokumen pengumuman resmi TA 2026 (tanpa asumsi/tebakan).
// Entri instansi baru ditambahkan otomatis tanpa menimpa kurasi manual yang sudah ada.
window.__CASN_METODE__ = {
  "updatedAt": "2026-12-04T08:00:00.000Z",
  "instansi": {
    "Badan Gizi Nasional": {
      "mode": "full_cat",
      "nomorPengumuman": "001/PANSELNAS.BGN/XI/2026",
      "catatan": "SKB Full CAT BKN (100%): 80–100 soal, durasi 90 menit (120 menit disabilitas netra). Integrasi akhir SKD 40% + SKB 60%.",
      "sumber": "https://drive.google.com/file/d/15rhLSxg2MdqSynsw23b4m_PRjCuQHhyz/view",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false, "catatan": "80–100 soal, durasi 90 menit (120 menit disabilitas netra)" }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 (Umum) atau 2,75 (Penyandang Disabilitas & Putra/Putri Papua) pada skala 4,00",
        "Perguruan Tinggi & Program Studi terakreditasi min. B/Baik Sekali BAN-PT/LAM (Cum Laude: A/Unggul)"
      ],
      "akreditasi": {
        "default": "min_b",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. 001/PANSELNAS.BGN/XI/2026 (hal. 11–12)",
        "catatan": "Wajib Perguruan Tinggi & Program Studi terakreditasi paling rendah B/Baik Sekali pada BAN-PT/LAM saat kelulusan (Cum Laude: A/Unggul)."
      }
    },
    "Badan Intelijen Negara": {
      "mode": "non_cat",
      "nomorPengumuman": "PENG-01/PANSEL CPNS/XI/2026",
      "catatan": "SKB dilaksanakan terpusat di Jakarta meliputi CAT BKN serta SKB Tambahan Non-CAT (Psikologi yang menggugurkan, Pemeriksaan Bakat & Minat, Kesehatan Fisik/Medis/Jiwa & Kesegaran Jasmani, Wawancara/Mental Ideologi, dan Pantukhir).",
      "sumber": "https://www.bin.go.id/",
      "skbItems": [
        { "nama": "SKB Substansi Jabatan (CAT BKN)", "bobot": "Utama", "menggugurkan": false },
        { "nama": "Tes Psikologi", "bobot": "Non-CAT", "menggugurkan": true, "catatan": "Bersifat menggugurkan; kecerdasan, sikap kerja, kehidupan perasaan, penyesuaian sosial" },
        { "nama": "Pemeriksaan Bakat & Minat", "bobot": "Non-CAT", "menggugurkan": false, "catatan": "Tidak menggugurkan; bahan pertimbangan Pantukhir" },
        { "nama": "Kesehatan Fisik/Medis/Jiwa & Kesegaran Jasmani", "bobot": "Non-CAT", "menggugurkan": true },
        { "nama": "Wawancara / Mental Ideologi & Pantukhir", "bobot": "Non-CAT", "menggugurkan": true }
      ],
      "syaratKhusus": [
        "Pelaksanaan tahapan SKB terpusat di Jakarta sesuai pengumuman PENG-01/PANSEL CPNS/XI/2026",
        "PTN/PTS Akreditasi Unggul IPK min. 3,30; PTS selain Unggul (terakreditasi BAN-PT/LAM) IPK min. 3,50"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pengumuman_2026",
        "rujukan": "Pengumuman No. PENG-01/PANSEL CPNS/XI/2026",
        "catatan": "PT dan/atau Prodi terakreditasi BAN-PT/LAM saat kelulusan tanpa syarat peringkat minimal (catatan: PTN/PTS Unggul IPK ≥3,30; PTS selain Unggul IPK ≥3,50). Formasi SLTA tidak butuh akreditasi PT."
      }
    },
    "Badan Pemeriksa Keuangan": {
      "mode": "non_cat",
      "nomorPengumuman": "01/B/S.Peng/SETJEN/KPG.02.01/11/2026",
      "catatan": "SKB gabungan CAT BKN (50%) dan SKB Tambahan (50%): Psikologi Lanjutan 25% & Psikiatri 15% bersifat menggugurkan (NAB 51,00), plus Wawancara Pengguna 10%.",
      "sumber": "https://rekrutmen-asn.bpk.go.id/wp-content/uploads/2026/11/1-S.Peng-Pengumuman-Tentang-Pengadaan-Calon-Pegawai-Negeri-Sipil-Pada-Pelaksana-Badan-Pemeriksa-Keuangan-TA-2026.pdf",
      "skbItems": [
        { "nama": "SKB CAT BKN (Kemampuan Umum & Khusus)", "bobot": "50%", "menggugurkan": false },
        { "nama": "Tes Psikologi Lanjutan", "bobot": "25%", "menggugurkan": true, "catatan": "Nilai Ambang Batas 51,00" },
        { "nama": "Tes Psikiatri", "bobot": "15%", "menggugurkan": true, "catatan": "Nilai Ambang Batas 51,00" },
        { "nama": "Tes Wawancara Pengguna (User Interview)", "bobot": "10%", "menggugurkan": false }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 pada skala 4,00",
        "Perguruan Tinggi dan/atau Program Studi terakreditasi BAN-PT/LAM saat kelulusan (tanpa syarat peringkat minimal)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. 01/B/S.Peng/SETJEN/KPG.02.01/11/2026 (hal. 4)",
        "catatan": "Hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM saat kelulusan tanpa syarat peringkat minimal (C/Baik dapat melamar)."
      }
    },
    "Badan Pengawasan Keuangan dan Pembangunan": {
      "mode": "non_cat",
      "nomorPengumuman": "KP.00.01/PENG-2/SU/02/2026",
      "catatan": "SKB terdiri dari CAT BKN (50%) + SKB Tambahan Psikotes (40%, ambang batas minimal 61) & Wawancara (10%).",
      "sumber": "https://www.bpkp.go.id/assets//pengumuman/file/1/20261127161700%20Pengumuman%20Pengadaan%20PNS%20BPKP%20TA%202026_signed.pdf",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false, "catatan": "30% dari nilai akhir" },
        { "nama": "Psikotes", "bobot": "40%", "menggugurkan": true, "catatan": "Nilai ambang batas min. 61 (24% dari nilai akhir)" },
        { "nama": "Wawancara", "bobot": "10%", "menggugurkan": false, "catatan": "6% dari nilai akhir" }
      ],
      "syaratKhusus": [
        "IPK paling rendah 3,00 pada skala 4,00",
        "Institusi perguruan tinggi dan program studi terakreditasi pada pangkalan data BAN-PT (tanpa syarat peringkat minimal)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. KP.00.01/PENG-2/SU/02/2026 (hal. 2)",
        "catatan": "Hanya mensyaratkan PT dan Prodi terakreditasi pada pangkalan data BAN-PT tanpa syarat peringkat minimal (C/Baik dapat melamar)."
      }
    },
    "Badan Pusat Statistik": {
      "mode": "full_cat",
      "nomorPengumuman": "B-2/02000/KP.100/2026",
      "catatan": "SKB Full CAT BKN (100%) tanpa SKB Tambahan Non-CAT. Integrasi nilai akhir: SKD 40% + SKB 60%.",
      "sumber": "https://casn.bps.go.id/assets/docs/2026/20261129-Pengumuman-Lowongan-CPNS-BPS-Tahun-2026.pdf",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false, "catatan": "Tanpa tes tambahan Non-CAT" }
      ],
      "syaratKhusus": [
        "IPK minimal 2,75 pada skala 4,00",
        "Unggah bukti akreditasi program studi (PDF) dari BAN-PT/PDDikti saat kelulusan (tanpa syarat peringkat minimal)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. B-2/02000/KP.100/2026 (hal. 3–4, 6)",
        "catatan": "Hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/PDDikti saat kelulusan tanpa syarat peringkat minimal (C/Baik dapat melamar)."
      }
    },
    "Badan Siber dan Sandi Negara": {
      "mode": "non_cat",
      "nomorPengumuman": "PENG.102/BSSN/SU/KP.02.01/11/2026",
      "catatan": "SKB terdiri dari Substansi Jabatan CAT BKN (50%), Seleksi Potensi (50%), serta Seleksi Kesehatan & Penelitian Personel (Litpers) yang bersifat menggugurkan.",
      "sumber": "https://www.bssn.go.id/media/uploads/2026/11/PUM-Seleksi-Pengadaan-CPNS-BSSN-TA-2026_revisi-BKN.pdf",
      "skbItems": [
        { "nama": "SKB Substansi Jabatan (CAT BKN)", "bobot": "50%", "menggugurkan": false },
        { "nama": "Seleksi Potensi", "bobot": "50%", "menggugurkan": false },
        { "nama": "Seleksi Kesehatan", "bobot": "Sistem Gugur", "menggugurkan": true },
        { "nama": "Penelitian Personel (Litpers)", "bobot": "Sistem Gugur", "menggugurkan": true, "catatan": "Penelusuran rekam jejak" }
      ],
      "syaratKhusus": [
        "Tidak buta warna (baik parsial maupun total) — wajib unggah Surat Keterangan Tidak Buta Warna",
        "Nilai rapor Matematika & Bahasa Inggris minimal 80 (semester I–VI)",
        "Seluruh formasi CPNS BSSN 2026 berjenjang SLTA/SMK sederajat (tidak membutuhkan akreditasi perguruan tinggi)"
      ],
      "akreditasi": {
        "default": "tanpa_akreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. PENG.102/BSSN/SU/KP.02.01/11/2026 (hal. 2–4)",
        "catatan": "Seluruh formasi CPNS BSSN 2026 (200 kursi) merupakan kualifikasi SLTA/SMK sederajat — tidak membutuhkan akreditasi perguruan tinggi."
      }
    },
    "Kejaksaan Republik Indonesia": {
      "mode": "non_cat",
      "nomorPengumuman": "PENG-1/C/Cp.2/11/2026",
      "catatan": "SKB meliputi CAT BKN (50%), Tes Praktik Kerja (40%), Tes Wawancara (10%), serta Tes Kesehatan (Jasmani & Jiwa) dan Psikotes dengan sistem MS/TMS yang bersifat menggugurkan.",
      "sumber": "https://rekrutmen.kejaksaan.go.id/media/pengumuman/2026/PENG-1_2026_Pengadaan_CPNS_2026_signed.pdf",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
        { "nama": "Tes Praktik Kerja", "bobot": "40%", "menggugurkan": false, "catatan": "Simulasi telaah perkara / keamanan informasi / komputer / uji kasus nakes" },
        { "nama": "Tes Wawancara", "bobot": "10%", "menggugurkan": false },
        { "nama": "Tes Kesehatan (Jasmani & Jiwa) & Psikotes", "bobot": "Sistem Gugur (MS/TMS)", "menggugurkan": true }
      ],
      "syaratKhusus": [
        "Akreditasi PT & Prodi: Umum & Disabilitas min. B/Sangat Baik, Cum Laude A/Unggul, Putra/Putri Papua cukup Terakreditasi",
        "Syarat tinggi badan & tidak buta warna sesuai lampiran jabatan",
        "Khusus Jaksa Ahli Pertama: belum pernah menikah dan bersedia tidak menikah hingga diangkat PNS",
        "Sertifikat TOEFL/IELTS/TOEIC asli masih berlaku bagi jabatan yang mensyaratkan"
      ],
      "akreditasi": {
        "default": "min_b",
        "byJenis": {
          "Putra/Putri Papua": "terakreditasi"
        },
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. PENG-1/C/Cp.2/11/2026 (hal. 6, 8)",
        "catatan": "Formasi Umum & Disabilitas wajib PT & Prodi minimal B/Sangat Baik; Cum Laude wajib A/Unggul; khusus Putra/Putri Papua cukup Terakreditasi BAN-PT/LAM tanpa peringkat minimal."
      }
    },
    "Kementerian Agama": {
      "mode": "non_cat",
      "nomorPengumuman": "1/SJ/KP.00.1/Peng/11/2026",
      "catatan": "SKB terdiri dari CAT BKN (50%), Praktik dan Sikap Kerja Berwawasan Moderasi Beragama (40%), serta Wawancara Moderasi Beragama (10%). Integrasi akhir SKD 40% + SKB 60%.",
      "sumber": "https://drive.google.com/file/d/1QxBI3ywEs-kfpMLix_LevD1qF0BPiDvz/view?usp=drive_link",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
        { "nama": "Praktik & Sikap Kerja Berwawasan Moderasi Beragama", "bobot": "40%", "menggugurkan": false },
        { "nama": "Wawancara Moderasi Beragama", "bobot": "10%", "menggugurkan": false }
      ],
      "syaratKhusus": [
        "Cek lampiran PDF resmi Kemenag untuk syarat satuan kerja & kualifikasi keagamaan/bahasa asing"
      ],
      "akreditasi": {
        "default": "unknown",
        "verifiedBy": "belum_terverifikasi",
        "rujukan": "Pengumuman No. 1/SJ/KP.00.1/Peng/11/2026",
        "catatan": "Wajib PT dan/atau Prodi terakreditasi BAN-PT/LAM/PDDikti saat kelulusan; cek naskah lengkap pengumuman resmi Kemenag untuk kepastian ada/tidaknya syarat peringkat minimal per jabatan/satker."
      }
    },
    "Kementerian Hak Asasi Manusia": {
      "mode": "non_cat",
      "nomorPengumuman": "SEK-1143.KP.02.01 TAHUN 2026",
      "catatan": "SKB terdiri dari CAT BKN Substansi Jabatan (50%), Tes Praktik Kerja (40%), dan Wawancara (10%).",
      "sumber": "https://cdn3.kemenham.go.id/Pengumuman%20Pengadaan%20CPNS%20Kementerian%20HAM%20TA%202026.pdf",
      "skbItems": [
        { "nama": "SKB Substansi Jabatan (CAT BKN)", "bobot": "50%", "menggugurkan": false },
        { "nama": "Tes Praktik Kerja", "bobot": "40%", "menggugurkan": false },
        { "nama": "Wawancara", "bobot": "10%", "menggugurkan": false }
      ],
      "syaratKhusus": [
        "IPK minimal 2,75 (skala 4,00)",
        "Tangkapan layar status akreditasi prodi dari direktori BAN-PT / LAM saat kelulusan (Umum: tanpa peringkat minimal; Cum Laude: A/Unggul)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. SEK-1143.KP.02.01 TAHUN 2026 (hal. 3–6)",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM saat kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul; SLTA: tanpa akreditasi PT)."
      }
    },
    "Kementerian Hukum": {
      "mode": "full_cat",
      "nomorPengumuman": "SEK.2-KP.02.01-326",
      "catatan": "SKB Full CAT BKN (100%) tanpa SKB tambahan Non-CAT. Integrasi akhir SKD 40% + SKB 60%.",
      "sumber": "https://casn.kemenkum.go.id/download/1",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false, "catatan": "Tanpa tes tambahan Non-CAT" }
      ],
      "syaratKhusus": [
        "IPK minimal 2,75 (Umum) dengan PT & Prodi terakreditasi BAN-PT saat kelulusan (tanpa peringkat minimal)",
        "Khusus Cum Laude: PT & Prodi terakreditasi A/Unggul pada tahun kelulusan"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. SEK.2-KP.02.01-326 (hal. 2–5)",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT pada tahun kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul; SLTA: tanpa akreditasi PT)."
      }
    },
    "Kementerian Imigrasi dan Pemasyarakatan": {
      "mode": "non_cat",
      "nomorPengumuman": "SDM/SA.02.01/19/2026",
      "catatan": "SKB berbeda per kelompok jabatan: Pengaman Pemasyarakatan & Pemeriksa Keimigrasian Pemula SLTA (CAT 50% + Kesamaptaan 30% menggugurkan + Kesehatan 10% menggugurkan + Wawancara 10%); Umum/Teknis/Nakes/Pelaksana SLTA lain (CAT 70% + Kesehatan 20% menggugurkan + Wawancara 10%); JF Khusus (CAT 50% + Praktik Kerja 30% + Kesehatan 15% menggugurkan + Wawancara 5%).",
      "sumber": "https://seleksicasn.kemenimipas.go.id/pengumuman/seleksi-pengadaan-calon-pegawai-negeri-sipil-kementerian-imigrasi-dan-pemasyarakatan-tahun-anggaran-2026",
      "skbGroups": [
        {
          "label": "Pengaman Pemasyarakatan Pemula & Pemeriksa Keimigrasian Pemula (SLTA)",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
            { "nama": "Tes Kesamaptaan", "bobot": "30%", "menggugurkan": true },
            { "nama": "Tes Kesehatan (Pengamatan Fisik)", "bobot": "10%", "menggugurkan": true },
            { "nama": "Wawancara", "bobot": "10%", "menggugurkan": false }
          ]
        },
        {
          "label": "Jabatan Umum / Tenaga Teknis / Kesehatan / Pelaksana SLTA Lainnya",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "70%", "menggugurkan": false },
            { "nama": "Tes Kesehatan", "bobot": "20%", "menggugurkan": true },
            { "nama": "Wawancara", "bobot": "10%", "menggugurkan": false }
          ]
        },
        {
          "label": "Jabatan Fungsional Khusus (Pranata Komputer / Widyaiswara)",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
            { "nama": "Praktik Kerja", "bobot": "30%", "menggugurkan": false },
            { "nama": "Tes Kesehatan", "bobot": "15%", "menggugurkan": true },
            { "nama": "Wawancara", "bobot": "5%", "menggugurkan": false }
          ]
        }
      ],
      "syaratKhusus": [
        "Tes Kesehatan & Kesamaptaan bersifat menggugurkan bila tidak memenuhi ambang batas fisik/medis",
        "Pelamar D-III/S-1/S-2 jalur Umum cukup PT/Prodi terakreditasi BAN-PT (Cum Laude: A/Unggul); formasi SLTA tanpa akreditasi PT"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pengumuman_2026",
        "rujukan": "Pengumuman No. SDM/SA.02.01/19/2026",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT pada tahun kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul; SLTA: tanpa akreditasi PT)."
      }
    },
    "Kementerian Kehutanan": {
      "mode": "non_cat",
      "nomorPengumuman": "PG.2/MENHUT-SETJEN/ROSDM/PEG.02/11/2026",
      "catatan": "SKB jabatan lapangan menggabungkan CAT BKN dan Kesamaptaan (Polhut Ahli Pertama: CAT 60% + Samapta 30%; Polhut Terampil/Pemula & Manggala Agni: CAT 50% + Samapta 40%) serta pemeriksaan kesehatan (MS/TMS); tersedia tambahan/komponen 10% sertifikat kompetensi bidang kehutanan/karhutla (cek rincian bobot tiap jabatan di PDF resmi).",
      "sumber": "https://casn.kehutanan.go.id/",
      "skbItems": [
        { "nama": "SKB Substansi Jabatan (CAT BKN)", "bobot": "50–60%", "menggugurkan": false, "catatan": "Ahli Pertama 60%; Terampil/Pemula 50%" },
        { "nama": "Tes Kesamaptaan (Jabatan Lapangan)", "bobot": "30–40%", "menggugurkan": false, "catatan": "Ahli Pertama 30%; Terampil/Pemula 40%" },
        { "nama": "Pemeriksaan Kesehatan Jasmani", "bobot": "MS / TMS", "menggugurkan": true },
        { "nama": "Sertifikat Kompetensi Kehutanan/Karhutla", "bobot": "+10% SKB", "menggugurkan": false, "catatan": "Bagi jabatan tertentu (Polhut, Manggala Agni, PEH, Penyuluh, Perawat Satwa); cek PDF resmi" }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 (D-III/D-IV/S-1), 3,25 (S-2), atau nilai rata-rata ijazah 7,00 (SLTA/SMK)",
        "Jabatan lapangan (Polisi Kehutanan / Manggala Agni) mewajibkan syarat fisik, kesehatan, & kesamaptaan sesuai lampiran",
        "Lulusan PT cukup terakreditasi BAN-PT/LAM saat kelulusan (tanpa peringkat minimal); formasi SLTA/SMK tidak butuh akreditasi PT"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pengumuman_2026",
        "rujukan": "Pengumuman No. PG.2/MENHUT-SETJEN/ROSDM/PEG.02/11/2026",
        "catatan": "Pelamar PT (D-III/S-1/S-2) hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM saat kelulusan tanpa syarat peringkat minimal; 1.365 formasi SLTA/SMK tidak membutuhkan akreditasi PT."
      }
    },
    "Kementerian Kelautan dan Perikanan": {
      "mode": "non_cat",
      "nomorPengumuman": "B.1389/SJ/KP.310/XI/2026",
      "catatan": "SKB terdiri dari CAT BKN (50%) dan SKB Tambahan Non-CAT (50%) mencakup Tes Potensi & Kepribadian Karakter, IQ, Situational Judgement Test (SJT), serta tes tambahan jabatan tertentu (seperti praktik/fisik awak kapal).",
      "sumber": "https://sdmao.kkp.go.id/",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
        { "nama": "SKB Tambahan (Potensi/Kepribadian, IQ, SJT, dll.)", "bobot": "50%", "menggugurkan": false }
      ],
      "syaratKhusus": [
        "Jabatan pelayaran/pengawas kapal tertentu mensyaratkan sertifikat BST / ANKAPIN / ATKAPIN sesuai lampiran",
        "Pelamar PT hanya mensyaratkan PT/Prodi terakreditasi BAN-PT/LAM tanpa peringkat minimal; formasi SLTA/SMK tanpa akreditasi PT"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pengumuman_2026",
        "rujukan": "Pengumuman No. B.1389/SJ/KP.310/XI/2026",
        "catatan": "Pelamar PT hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM saat kelulusan tanpa syarat peringkat minimal; 54 formasi SLTA/SMK tidak membutuhkan akreditasi PT."
      }
    },
    "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional": {
      "mode": "full_cat",
      "nomorPengumuman": "7608/KP.02.02/B4/2026",
      "catatan": "SKB Full CAT BKN (100%) tanpa SKB Tambahan Non-CAT. Integrasi nilai akhir: SKD 40% + SKB 60%.",
      "sumber": "https://drive.google.com/drive/folders/1h8uxuCdjRXsDqtqodFoHwDGUXQcRk3ui",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false, "catatan": "Tanpa tes tambahan Non-CAT" }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 (Umum), 2,75 (Putra/Putri Papua), atau 3,51 (Cum Laude)",
        "Wajib sertifikat TOEFL ITP/Prediction ≥450 atau IELTS ≥5,0 (2 tahun terakhir; dikecualikan bagi Putra/Putri Papua)",
        "PT & Prodi terakreditasi BAN-PT/LAM saat kelulusan (Umum: tanpa peringkat minimal; Cum Laude: A/Unggul)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pengumuman_2026",
        "rujukan": "Pengumuman No. 7608/KP.02.02/B4/2026",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT & Prodi terakreditasi BAN-PT/LAM saat kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul)."
      }
    },
    "Kementerian Kesehatan": {
      "mode": "mixed",
      "jabatanNonCat": ["dokter"],
      "nonMatchMode": "full_cat",
      "nomorPengumuman": "KP.01.02/A/19423/2026",
      "catatan": "Tenaga Kesehatan mengikuti SKB Full CAT BKN (100%). Khusus Tenaga Medis (Dokter/Dokter Gigi): CAT BKN 65% + Portofolio 25% + Wawancara 10% (keduanya tidak menggugurkan).",
      "sumber": "https://casn.kemkes.go.id/documents26/cpns/Pengumuman_Pengadaan_CPNS_2026.pdf",
      "skbGroups": [
        {
          "label": "Jabatan Tenaga Kesehatan (Bidan, Perawat, Apoteker, dll.)",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false }
          ]
        },
        {
          "label": "Jabatan Tenaga Medis (Dokter / Dokter Gigi / Spesialis)",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "65%", "menggugurkan": false },
            { "nama": "SKB Tambahan Portofolio", "bobot": "25%", "menggugurkan": false, "catatan": "Tidak menggugurkan" },
            { "nama": "SKB Tambahan Wawancara", "bobot": "10%", "menggugurkan": false, "catatan": "Tidak menggugurkan" }
          ]
        }
      ],
      "syaratKhusus": [
        "Perguruan Tinggi/Prodi terakreditasi BAN-PT / LAM-PTKes / Pusdiknakes saat kelulusan (tanpa syarat peringkat minimal)",
        "STR aktif sesuai daftar jabatan pada Lampiran 2 SE Persyaratan Kualdik & STR CPNS 2026"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. KP.01.02/A/19423/2026 (hal. 2)",
        "catatan": "Hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM-PTKes/Pusdiknakes saat kelulusan tanpa syarat peringkat minimal (C/Baik dapat melamar)."
      }
    },
    "Kementerian Keuangan": {
      "mode": "non_cat",
      "nomorPengumuman": "PENG-1/PANREK/2026",
      "catatan": "SKB terdiri dari CAT BKN (50%), Psikotes (30%, menggugurkan), dan Tes Kesehatan & Kebugaran / TKK (20%, menggugurkan).",
      "sumber": "https://drive.google.com/file/d/1pqq78ZZaKxGykY60JTEuNGXG6ciCBImn/view?usp=sharing",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
        { "nama": "Psikotes", "bobot": "30%", "menggugurkan": true, "catatan": "Menggugurkan bila tidak memenuhi aspek psikologis" },
        { "nama": "Tes Kesehatan dan Kebugaran (TKK)", "bobot": "20%", "menggugurkan": true, "catatan": "Menggugurkan bila tidak memenuhi kriteria kesehatan" }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 (S-1/D-IV & D-III umum; jabatan tertentu cek lampiran PENG-1/PANREK/2026)",
        "Umum/Disabilitas/Papua cukup PT/Prodi terakreditasi BAN-PT/LAM (Cum Laude: A/Unggul; SLTA: tanpa akreditasi PT)",
        "Jabatan lapangan/pelayaran tertentu mensyaratkan tidak buta warna & tinggi badan min. 165 cm (pria) / 157 cm (wanita) atau 163 cm (awak kapal)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. PENG-1/PANREK/2026 (hal. 2, 4, 6–7)",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM/PDDikti saat kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul; SLTA: tanpa akreditasi PT)."
      }
    },
    "Kementerian Koperasi": {
      "mode": "full_cat",
      "nomorPengumuman": "12/Pum/SM.KOP/2026",
      "catatan": "SKB Full CAT BKN (100%) tanpa SKB Tambahan Non-CAT. Integrasi akhir SKD 40% + SKB 60%, dengan tambahan afirmasi +10% nilai maks. SKB bagi pelamar yang memenuhi syarat khusus TPK/KDKMP.",
      "sumber": "https://pengumuman-cpns2026.kop.go.id/",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false, "catatan": "Tanpa tes tambahan Non-CAT" },
        { "nama": "Afirmasi TPK ≥120 (KDKMP / Kampung Nelayan)", "bobot": "+10% SKB", "menggugurkan": false }
      ],
      "syaratKhusus": [
        "Cek pengumuman No. 12/Pum/SM.KOP/2026 di pengumuman-cpns2026.kop.go.id untuk ketentuan afirmasi KDKMP",
        "Umum: PT/Prodi terakreditasi BAN-PT tanpa syarat peringkat minimal (IPK min. 2,75); Cum Laude: A/Unggul"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pengumuman_2026",
        "rujukan": "Pengumuman No. 12/Pum/SM.KOP/2026",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT saat kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul)."
      }
    },
    "Kementerian Luar Negeri": {
      "mode": "non_cat",
      "nomorPengumuman": "PENGUMUMAN/00006/KP/11/2026/03",
      "catatan": "SKB terdiri dari Substansi Jabatan CAT BKN (50%), Tes Kemampuan Bahasa Asing (40%), Tes Esai & Wawancara Substansi (10%), serta Pemeriksaan Kesehatan Fisik & Psikis (sistem gugur).",
      "sumber": "https://e-casn.kemlu.go.id/assets/lib/2026/00006-PENGUMUMAN%20PEMBUKAAN%20SELEKSI%20PENGADAAN%20CPNS%20KEMLU%20TA%202026-signed.pdf",
      "skbItems": [
        { "nama": "SKB Substansi Jabatan (CAT BKN)", "bobot": "50%", "menggugurkan": false },
        { "nama": "Tes Kemampuan Bahasa Asing", "bobot": "40%", "menggugurkan": false },
        { "nama": "Tes Esai & Wawancara Substansi", "bobot": "10%", "menggugurkan": false },
        { "nama": "Pemeriksaan Kesehatan Fisik & Psikis", "bobot": "Sistem Gugur", "menggugurkan": true }
      ],
      "syaratKhusus": [
        "Wajib sertifikat bahasa asing (TOEFL/IELTS atau bahasa resmi PBB sesuai formasi) yang masih berlaku",
        "IPK minimal 2,80; resmi tanpa syarat peringkat akreditasi minimal (cukup terakreditasi BAN-PT/LAM saat lulus)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. PENGUMUMAN/00006/KP/11/2026/03 (hal. 8, 13)",
        "catatan": "Resmi tanpa syarat peringkat akreditasi minimal — hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/LAM/PDDikti saat kelulusan (C/Baik dapat melamar)."
      }
    },
    "Kementerian Pendidikan Dasar dan Menengah": {
      "mode": "mixed",
      "jabatanNonCat": ["guru"],
      "nonMatchMode": "unknown",
      "nomorPengumuman": "26289/B/MDM.A/KP.01.01/2026",
      "catatan": "Untuk JF Guru (Sekolah Nasional Terintegrasi): SKB CAT BKN 50% + Praktik Mengajar 35% + Kemampuan Bahasa Inggris 15%. Untuk jabatan non-guru, cek lampiran di casn.kemendikdasmen.go.id.",
      "sumber": "https://casn.kemendikdasmen.go.id/",
      "skbGroups": [
        {
          "label": "Jabatan Fungsional Guru (Sekolah Nasional Terintegrasi)",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
            { "nama": "Praktik Mengajar", "bobot": "35%", "menggugurkan": false },
            { "nama": "Kemampuan Bahasa Inggris", "bobot": "15%", "menggugurkan": false }
          ]
        }
      ],
      "syaratKhusus": [
        "Pelamar JF Guru SNT: IPK minimal 3,25 (skala 4,00) dan memiliki Sertifikat Pendidik (PPG)",
        "Pelamar jabatan non-guru (Teknis/Nakes): IPK minimal 3,00 (skala 4,00)",
        "Cek pengumuman lengkap No. 26289/B/MDM.A/KP.01.01/2026 di casn.kemendikdasmen.go.id"
      ],
      "akreditasi": {
        "default": "unknown",
        "verifiedBy": "belum_terverifikasi",
        "rujukan": "casn.kemendikdasmen.go.id",
        "catatan": "Wajib PT dan/atau Prodi terakreditasi BAN-PT/LAM saat kelulusan; cek naskah pengumuman lengkap di casn.kemendikdasmen.go.id untuk memastikan ada/tidaknya syarat peringkat minimal."
      }
    },
    "Kementerian Pendidikan Tinggi, Sains, dan Teknologi": {
      "mode": "non_cat",
      "nomorPengumuman": "4471/DST/A3/KP.01.00/2026",
      "catatan": "Membuka 10.456 formasi (Dosen, Tendik, Guru & Tendik SMA Unggul Garuda). SKB mencakup CAT BKN serta SKB Tambahan Non-CAT (Dosen: Wawancara & Microteaching; SMA Unggul Garuda: Psikotes, Microteaching, & Wawancara).",
      "sumber": "https://osdm.kemdiktisaintek.go.id/pengadaan/uploads/jalur/PENGUMUMAN-SELEKSI-PENERIMAAN-CPNS-KEMDIKTISAINTEK-TA-2026-u-f63a099f0098.pdf",
      "skbGroups": [
        {
          "label": "Jabatan Fungsional Dosen",
          "items": [
            { "nama": "SKB CAT (Etika/Tri Dharma, Literasi Inggris, Penalaran, Psikologi)", "bobot": "Utama", "menggugurkan": false },
            { "nama": "Wawancara & Praktik Mengajar (Microteaching)", "bobot": "Non-CAT", "menggugurkan": false }
          ]
        },
        {
          "label": "Guru & Tendik SMA Unggul Garuda Baru",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "Utama", "menggugurkan": false },
            { "nama": "Psikotes, Microteaching & Wawancara", "bobot": "Non-CAT", "menggugurkan": false }
          ]
        }
      ],
      "syaratKhusus": [
        "Cek lampiran Pengumuman No. 4471/DST/A3/KP.01.00/2026 di osdm.kemdiktisaintek.go.id/pengadaan"
      ],
      "akreditasi": {
        "default": "unknown",
        "verifiedBy": "belum_terverifikasi",
        "rujukan": "Pengumuman No. 4471/DST/A3/KP.01.00/2026",
        "catatan": "Cek lampiran resmi di osdm.kemdiktisaintek.go.id/pengadaan untuk rincian syarat akreditasi per jabatan (Dosen/Tendik/SMA Unggul Garuda)."
      }
    },
    "Kementerian Pertanian": {
      "mode": "full_cat",
      "nomorPengumuman": "B-3728/KP.110/A2/11/2026",
      "catatan": "Seleksi menggunakan SKD CAT (40%) dan SKB CAT BKN (60%) tanpa SKB tambahan Non-CAT. Khusus formasi Disabilitas dapat dilakukan verifikasi tatap muka sebelum pengumuman administrasi.",
      "sumber": "https://casn.pertanian.go.id/berkas/01a229d1-adaa-7c41-9d0c-3d29e7ffad16/pengumuman-cpns-kementan-tahun-2026.pdf",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "100%", "menggugurkan": false }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 (dan 3,25 untuk beberapa jabatan tertentu sesuai lampiran)",
        "PT & Prodi terakreditasi BAN-PT/PDDikti saat kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul; SLTA: tanpa akreditasi PT)"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. B-3728/KP.110/A2/11/2026 (hal. 2, 4–7, 9)",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/PDDikti saat kelulusan tanpa syarat peringkat minimal (Cum Laude: A/Unggul; 90 formasi SLTA/SMK tanpa akreditasi PT)."
      }
    },
    "Kementerian Sosial": {
      "mode": "non_cat",
      "nomorPengumuman": "1995/1/KP.01.01/06/2026",
      "catatan": "Seleksi PPPK Sekolah Rakyat terdiri dari Seleksi Kompetensi CAT BKN dan Seleksi Kompetensi Tambahan (Psikotes, Tes Bahasa Inggris, Wawancara) bagi maks. 2× kebutuhan.",
      "sumber": "https://drive.google.com/file/d/15EJ5MxAjvQF8tAFj8ID4EHCO8kaNBhR7/view",
      "skbItems": [
        { "nama": "Seleksi Kompetensi CAT BKN", "bobot": "Utama", "menggugurkan": false },
        { "nama": "Seleksi Kompetensi Tambahan (Psikotes, Bahasa Inggris, Wawancara)", "bobot": "Integrasi", "menggugurkan": false, "catatan": "Diikuti maks. 2× jumlah kebutuhan" }
      ],
      "syaratKhusus": [
        "IPK minimal 3,00 pada skala 4,00",
        "PT & Prodi terakreditasi BAN-PT/LAM-PTKes saat kelulusan tanpa syarat peringkat minimal (4 formasi PPPK Teknis SLTA tanpa akreditasi PT)",
        "Bersedia bertempat tinggal di sekitar lingkungan Sekolah Rakyat",
        "Pelamar tidak aktif mengajar wajib pengalaman mengajar kumulatif minimal 2 tahun"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. 1995/1/KP.01.01/06/2026 (hal. 5)",
        "catatan": "PPPK Sekolah Rakyat jenjang PT mensyaratkan PT & Prodi terakreditasi BAN-PT/LAM-PTKes saat kelulusan tanpa syarat peringkat minimal; 4 formasi PPPK Teknis SLTA tidak membutuhkan akreditasi PT."
      }
    },
    "Kepolisian Negara": {
      "mode": "non_cat",
      "nomorPengumuman": "Peng/33/XI/KEP./2026",
      "catatan": "SKB terdiri dari CAT BKN (70%) dan Tes Psikologi Polri (30%), ditambah Pemeriksaan Kesehatan (Rikkes) dan Penelusuran Mental Kepribadian (PMK) sesuai ketentuan pada PDF PENG/33/XI/KEP./2026.",
      "sumber": "https://drive.google.com/file/d/1ROe2trdad2Tk6Vl3Uk5BUFGWZpzOP9Hf/view",
      "skbItems": [
        { "nama": "SKB CAT BKN", "bobot": "70%", "menggugurkan": false },
        { "nama": "Tes Psikologi Polri", "bobot": "30%", "menggugurkan": false },
        { "nama": "Pemeriksaan Kesehatan (Rikkes)", "bobot": "Non-CAT (cek PDF)", "menggugurkan": true },
        { "nama": "Penelusuran Mental Kepribadian (PMK)", "bobot": "Non-CAT (cek PDF)", "menggugurkan": true }
      ],
      "syaratKhusus": [
        "IPK minimal 2,75 (Umum) dengan PTN/PTS & Prodi terakreditasi BAN-PT/LAM-PTKes saat lulus (Cum Laude: A/Unggul)",
        "Tinggi badan minimal 155 cm (pria) / 150 cm (wanita) serta ketentuan fisik/bebas tato sesuai PDF PENG/33/XI/KEP./2026",
        "Buka PDF resmi PENG/33/XI/KEP./2026 untuk rincian ambang batas & syarat tiap satuan kerja"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman Kapolri No. PENG/33/XI/KEP./2026 (hal. 4–6)",
        "catatan": "Jalur Umum/Disabilitas/Papua hanya mensyaratkan PTN/PTS & Prodi terakreditasi BAN-PT/LAM-PTKes/Pusdiknakes saat ijazah dikeluarkan tanpa syarat peringkat minimal (Cum Laude: A/Unggul)."
      }
    },
    "Mahkamah Agung RI": {
      "mode": "non_cat",
      "nomorPengumuman": "34/SEK/PENG.KP1.1.2/XI/2026",
      "catatan": "SKB berbeda per kelompok jabatan: Analis Perkara/Calon Hakim (CAT 50% + Potensi Akademik 25% + Psikotes 15% + Wawancara 10%), Pengamanan Persidangan (CAT 50% + Kesamaptaan 30% menggugurkan + Psikotes 10% + Wawancara 10%), Jabatan Lainnya (CAT 50% + Potensi Akademik MA 40% + Wawancara 10%).",
      "sumber": "https://www.mahkamahagung.go.id/media/15383",
      "skbGroups": [
        {
          "label": "Analis Perkara Peradilan / Calon Hakim",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
            { "nama": "Potensi Akademik Tertulis", "bobot": "25%", "menggugurkan": false },
            { "nama": "Psikotes", "bobot": "15%", "menggugurkan": false },
            { "nama": "Wawancara (+ Kitab Kuning utk Hakim Agama)", "bobot": "10%", "menggugurkan": false }
          ]
        },
        {
          "label": "Pengadministrasi Perkantoran / Pengamanan Persidangan",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
            { "nama": "Kesamaptaan", "bobot": "30%", "menggugurkan": true, "catatan": "Bersifat menggugurkan" },
            { "nama": "Psikotes", "bobot": "10%", "menggugurkan": false },
            { "nama": "Wawancara", "bobot": "10%", "menggugurkan": false }
          ]
        },
        {
          "label": "Jabatan Teknis / Administrasi Lainnya",
          "items": [
            { "nama": "SKB CAT BKN", "bobot": "50%", "menggugurkan": false },
            { "nama": "Potensi Akademik Muatan MA & Peradilan", "bobot": "40%", "menggugurkan": false },
            { "nama": "Wawancara", "bobot": "10%", "menggugurkan": false }
          ]
        }
      ],
      "syaratKhusus": [
        "IPK minimal 2,75–3,00 sesuai jabatan (Calon Hakim min. 3,00; jabatan lain min. 2,75; SLTA rata-rata 7,0)",
        "Pelamar PT cukup terakreditasi BAN-PT/PDDikti tanpa syarat peringkat minimal; Pengamanan Persidangan SLTA tidak butuh akreditasi PT",
        "Sertifikat TOEFL: Calon Hakim ITP ≥475 / iBT ≥50 / IELTS ≥5,0; S-1/D-III lainnya ITP ≥450 / iBT ≥45 (Pengamanan Persidangan tanpa TOEFL)",
        "Pengamanan Persidangan: maks. 25 th, belum pernah menikah, tinggi badan (♂165 / ♀158 cm) & IMT dokter pemerintah, sertifikat bela diri diutamakan"
      ],
      "akreditasi": {
        "default": "terakreditasi",
        "verifiedBy": "pdf_2026",
        "rujukan": "Pengumuman No. 34/SEK/PENG.KP1.1.2/XI/2026 (hal. 4, 7, 9)",
        "catatan": "Pelamar D-III/S-1 hanya mensyaratkan PT dan/atau Prodi terakreditasi BAN-PT/PDDikti saat kelulusan tanpa syarat peringkat minimal; formasi Pengamanan Persidangan SLTA tidak membutuhkan akreditasi PT."
      }
    }
  }
};
