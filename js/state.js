(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/state.js — Central state, data loader, formatters, URL state sync, and localStorage persistence

const PROVINCES = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi',
  'Sumatera Selatan', 'Bengkulu', 'Lampung', 'Kep. Bangka Belitung', 'Kepulauan Riau',
  'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur',
  'Banten', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat',
  'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara',
  'Sulawesi Tengah', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Gorontalo', 'Sulawesi Barat',
  'Maluku', 'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Selatan',
  'Papua Tengah', 'Papua Pegunungan', 'Papua Barat Daya'
];

const JENJANG_ORDER = [
  'SLTA',
  'SLTA Kejuruan',
  'SLTA Keguruan',
  'Diploma III/Sarjana Muda',
  'Diploma IV',
  'S-1/Sarjana',
  'Profesi',
  'S-2',
  'Spesialis',
  'Subspesialis',
  'S-3/Doktor'
];

const BADGE_PALETTE = [
  '#2563eb', '#059669', '#7c3aed', '#d97706', '#0891b2',
  '#db2777', '#4f46e5', '#0d9488', '#ea580c', '#16a34a',
  '#9333ea', '#0284c7', '#be123c', '#0f766e', '#ca8a04',
  '#1d4ed8', '#15803d', '#6d28d9', '#b45309', '#0369a1'
];

const INSTANSI_SHORT = {
  'Kementerian Sosial': 'KMS',
  'Badan Gizi Nasional': 'BGN',
  'Badan Intelijen Negara': 'BIN',
  'Badan Meteorologi, Klimatologi dan Geofisika': 'BMKG',
  'Badan Pangan Nasional': 'BAPANAS',
  'Badan Pemeriksa Keuangan': 'BPK',
  'Badan Pengawasan Keuangan dan Pembangunan': 'BPKP',
  'Badan Pusat Statistik': 'BPS',
  'Badan Siber dan Sandi Negara': 'BSSN',
  'Kejaksaan Republik Indonesia': 'KJG',
  'Kementerian Agama': 'KMA',
  'Kementerian Dalam Negeri': 'KMDG',
  'Kementerian Hak Asasi Manusia': 'KHAM',
  'Kementerian Hukum': 'KMH',
  'Kementerian Imigrasi dan Pemasyarakatan': 'KIP',
  'Kementerian Kehutanan': 'KHT',
  'Kementerian Kelautan dan Perikanan': 'KKP',
  'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional': 'BKKBN',
  'Kementerian Kesehatan': 'KMKES',
  'Kementerian Keuangan': 'KMK',
  'Kementerian Koperasi': 'KOP',
  'Kementerian Luar Negeri': 'KML',
  'Kementerian Pemberdayaan Perempuan dan Perlindungan Anak': 'KPPPA',
  'Kementerian Pemuda dan Olahraga': 'KMP',
  'Kementerian Pendidikan Dasar dan Menengah': 'KMDM',
  'Kementerian Pendidikan Tinggi, Sains, dan Teknologi': 'KMDT',
  'Kementerian Perencanaan Pembangunan Nasional/Bappenas': 'BPPN',
  'Kementerian Perhubungan': 'KMHB',
  'Kementerian Pertahanan': 'KEMHAN',
  'Kementerian Pertanian': 'KMT',
  'Kepolisian Negara': 'POL',
  'Mahkamah Agung RI': 'MA'
};

const INSTANSI_LOCAL_LOGO = {
  'kementerian kependudukan dan pembangunan keluarga badan kependudukan dan keluarga berencana nasional': 'logo_kemendukbangga_bkkbn.png',
  'kementerian pendidikan tinggi sains dan teknologi': 'logo_kementerian_pendidikan_tinggi_sains_dan_teknologi_kemdiktisaintek.webp',
  'kementerian pemuda dan olahraga': 'logo_kementerian_pemuda_dan_olahraga_kemenpora.webp',
  'kementerian perencanaan pembangunan nasional bappenas': 'logo_kementerian_ppn_bappenas.png',
  'badan pangan nasional': 'logo_badan_pangan_nasional_bapanas.png',
  'kementerian pemberdayaan perempuan dan perlindungan anak': 'logo_kementerian_pppa_kemenpppa.png',
  'kementerian pertahanan': 'logo_kementerian_pertahanan_kemenhan.png',
  'kementerian dalam negeri': 'logo_kementerian_dalam_negeri_kemendagri.png',
  'kementerian perhubungan': 'logo_kementerian_perhubungan_kemenhub.png',
  'badan meteorologi klimatologi dan geofisika': 'logo_bmkg.png'
};

function getInstansiCategory(name) {
  return /^kementerian\b/i.test(String(name || '').trim()) ? 'kementerian' : 'lembaga';
}

function getInstansiBadge(idx, name) {
  const color = BADGE_PALETTE[Math.abs(idx) % BADGE_PALETTE.length];
  let abbr = INSTANSI_SHORT[name];
  if (!abbr) {
    if (name.includes('BKKBN') || name.includes('Kependudukan')) {
      abbr = 'BKKBN';
    } else {
      const words = name.replace(/[^A-Za-z\s]/g, '').split(/\s+/).filter(w => w.length > 2);
      abbr = words.slice(0, 3).map(w => w[0]).join('').toUpperCase() || 'ASN';
    }
  }
  return { color, abbr };
}

function renderInstansiLogo(idxOrName, size = 34) {
  const dict = store.dict;
  let idx = -1;
  let name = '';
  if (typeof idxOrName === 'number') {
    idx = idxOrName;
    name = dict?.instansi?.[idx] || 'Instansi';
  } else {
    name = String(idxOrName || 'Instansi');
    idx = dict?.instansi ? dict.instansi.indexOf(name) : -1;
  }

  const badge = getInstansiBadge(idx >= 0 ? idx : name.length, name);
  const rawPath = idx >= 0 && dict?.instansiLogo ? dict.instansiLogo[idx] : null;
  const dictFname = rawPath ? String(rawPath).split('?')[0].split('#')[0].split('/').pop() : '';
  const localFname = INSTANSI_LOCAL_LOGO[normInstKey(name)] || '';
  const fname = (dictFname && dictFname.toLowerCase() !== 'pancasila.webp') ? dictFname : (localFname || dictFname);
  const fontSize = Math.max(8, Math.round(size * 0.3));
  const radius = Math.max(6, Math.round(size * 0.26));

  if (fname) {
    return `<span class="inst-logo-tile" style="width:${size}px;height:${size}px;border-radius:${radius}px;"><img src="./assets/logo/${escapeHtml(fname)}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.style.display='none';this.parentElement.classList.add('logo-fallback');this.nextElementSibling.hidden=false;"><span class="inst-mono" hidden style="width:100%;height:100%;font-size:${fontSize}px;border-radius:${radius}px;background:${badge.color}">${escapeHtml(badge.abbr)}</span></span>`;
  }

  return `<span class="inst-mono" style="width:${size}px;height:${size}px;font-size:${fontSize}px;border-radius:${radius}px;background:${badge.color}">${escapeHtml(badge.abbr)}</span>`;
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeCsvCell(val) {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function normalizeExternalUrl(raw) {
  if (raw == null) return null;
  let s = String(raw).trim();
  if (!s || s === '-' || s === '—' || s === '#' || s.toLowerCase() === 'null') return null;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(s)) {
    if (s.includes('.')) s = 'https://' + s.replace(/^\/+/, '');
    else return null;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function extractRootGovDomain(rawUrl) {
  const url = normalizeExternalUrl(rawUrl);
  if (!url) return '';
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    if (!host || host === 'drive.google.com' || host === 'bit.ly' || host === 'tinyurl.com') return '';
    const parts = host.split('.');
    if (parts.length >= 3 && ['go.id', 'ac.id', 'or.id', 'co.id', 'mil.id'].includes(parts.slice(-2).join('.'))) {
      return parts.slice(-3).join('.');
    }
    return host;
  } catch {
    return '';
  }
}

function getPdfActionInfo(rawUrl) {
  const url = normalizeExternalUrl(rawUrl);
  if (!url) return { kind: 'none', viewUrl: null, directDownloadUrl: null, label: '' };

  // Google Drive single file -> instant direct PDF download + preview
  const gdFileMatch = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i)
    || url.match(/drive\.google\.com\/open\?id=([A-Za-z0-9_-]+)/i);
  if (gdFileMatch) {
    const id = gdFileMatch[1];
    return {
      kind: 'direct_pdf',
      viewUrl: `https://drive.google.com/file/d/${id}/view`,
      directDownloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      label: 'Unduh PDF Pengumuman'
    };
  }

  // Google Drive folder -> folder pengumuman/PDF
  if (/drive\.google\.com\/drive\/folders\//i.test(url)) {
    return {
      kind: 'drive_folder',
      viewUrl: url,
      directDownloadUrl: null,
      label: 'Folder PDF Resmi'
    };
  }

  // Direct PDF or binary download endpoint
  if (/\.pdf(?:$|[?#])/i.test(url) || /\/download\/\d+/i.test(url) || /\/media\/\d+/i.test(url)) {
    return {
      kind: 'direct_pdf',
      viewUrl: url,
      directDownloadUrl: url,
      label: 'Unduh PDF Pengumuman'
    };
  }

  // Official announcement page
  return {
    kind: 'announcement',
    viewUrl: url,
    directDownloadUrl: null,
    label: 'Pengumuman Resmi 2026'
  };
}

function buildPdfSearchUrl(portalUrl, instansiName) {
  const domain = extractRootGovDomain(portalUrl);
  const query = domain
    ? `site:${domain} filetype:pdf (CPNS OR CASN OR PPPK) 2026`
    : `"${String(instansiName || '').trim()}" filetype:pdf (CPNS OR CASN) 2026`;
  return 'https://www.google.com/search?q=' + encodeURIComponent(query);
}

function formatCleanHost(rawUrl) {
  const url = normalizeExternalUrl(rawUrl);
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

const METODE_META = {
  full_cat: { label: 'Full CAT', shortLabel: 'Full CAT', tagClass: 'tag-emerald' },
  non_cat: { label: 'Ada Non-CAT', shortLabel: 'Non-CAT', tagClass: 'tag-amber' },
  mixed: { label: 'CAT / Non-CAT', shortLabel: 'Campuran', tagClass: 'tag-amber' },
  unknown: { label: 'Cek Pengumuman', shortLabel: 'Cek Pengumuman', tagClass: '' }
};

const AKREDITASI_META = {
  tanpa_akreditasi: { label: 'Tanpa Akreditasi PT (SLTA)', shortLabel: 'Tanpa Akr. PT', tagClass: 'tag-emerald' },
  terakreditasi: { label: 'Hanya Terakreditasi BAN-PT/LAM', shortLabel: 'Terakreditasi BAN-PT', tagClass: 'tag-blue' },
  min_b: { label: 'Min. Akreditasi B / Baik Sekali', shortLabel: 'Min. B / Baik Sekali', tagClass: 'tag-amber' },
  min_a: { label: 'Wajib A / Unggul (Cum Laude)', shortLabel: 'Wajib A / Unggul', tagClass: 'tag-violet' },
  unknown: { label: 'Cek Pengumuman (Akreditasi)', shortLabel: 'Cek Akreditasi', tagClass: '' }
};

const AKREDITASI_FILTER_VALUES = ['all', 'tanpa_akreditasi', 'terakreditasi', 'bebas_peringkat', 'min_b', 'min_a', 'unknown'];

const TOEFL_REQ_REGEX = /toefl|ielts|toeic|pte\s*academic|ept\b|bahasa\s+inggris|bahasa\s+asing|bahasa\s+spanyol|bahasa\s+prancis/i;

const SKD_PASSING_GRADE = {
  dasarHukum: 'KepmenPANRB No. 674 Tahun 2026 & PermenPANRB No. 18 Tahun 2026',
  durasi: '100 menit (130 menit disabilitas sensorik netra)',
  totalSoal: 110,
  skorMaks: 550,
  integrasi: 'SKD 40% + SKB 60% (peserta SKB maks. 3× kebutuhan jabatan)',
  skd2024: 'Opsional: pelamar dapat memilih memakai nilai SKD TA 2024 bila NIK & jenjang pendidikan sama, memenuhi NAB 2026 sesuai jalur, dan lulus administrasi 2026 (jika dipakai, tidak dapat mengikuti ujian SKD 2026).',
  materi: [
    { kode: 'TWK', nama: 'Tes Wawasan Kebangsaan', soal: 30, skorMaks: 150, ambangUmum: 65, bobot: 'Benar +5, Salah/Kosong 0' },
    { kode: 'TIU', nama: 'Tes Intelegensi Umum', soal: 35, skorMaks: 175, ambangUmum: 80, bobot: 'Benar +5, Salah/Kosong 0' },
    { kode: 'TKP', nama: 'Tes Karakteristik Pribadi', soal: 45, skorMaks: 225, ambangUmum: 166, bobot: 'Skala 1–5, Kosong 0' }
  ],
  jalur: [
    { nama: 'Kebutuhan Umum', syarat: 'TWK ≥ 65 · TIU ≥ 80 · TKP ≥ 166' },
    { nama: 'Lulusan Terbaik (Cum Laude) & Diaspora', syarat: 'Kumulatif SKD ≥ 311 · TIU ≥ 85' },
    { nama: 'Penyandang Disabilitas', syarat: 'Kumulatif SKD ≥ 286 · TIU ≥ 60' },
    { nama: 'Putra/Putri Papua', syarat: 'Kumulatif SKD ≥ 286 · TIU ≥ 60' },
    { nama: 'Olahragawan Berprestasi', syarat: 'Sesuai nilai terendah peserta kategori (KepmenPANRB 674/2026)' }
  ]
};

const SSCASN_FILE_LIMITS = [
  { dokumen: 'Pasfoto Formal (Latar Merah)', format: 'JPG / JPEG', maks: '500 KB', catatan: 'Terbaru maks. 6 bulan, kemeja rapi' },
  { dokumen: 'KTP / Surat Keterangan Dukcapil', format: 'JPG / JPEG', maks: '500 KB', catatan: 'Scan berwarna asli & terbaca jelas' },
  { dokumen: 'Surat Lamaran (+ Meterai Rp10.000)', format: 'PDF', maks: '1.000 KB', catatan: '1 meterai hanya untuk 1 dokumen (tidak boleh duplikat)' },
  { dokumen: 'Surat Pernyataan Instansi (+ Meterai)', format: 'PDF', maks: '1.000 KB', catatan: 'Sesuai format SSCASN / instansi tujuan' },
  { dokumen: 'Ijazah Asli (+ Penyetaraan LN)', format: 'PDF', maks: '1.000 KB', catatan: 'Scan berwarna ijazah asli, bukan legalisir' },
  { dokumen: 'Transkrip Nilai Asli / Rapor', format: 'PDF', maks: '1.000 KB', catatan: 'Scan asli memuat IPK / nilai lengkap' },
  { dokumen: 'Bukti Akreditasi PT / Prodi', format: 'PDF', maks: '750 KB', catatan: 'Sertifikat / tangkapan layar BAN-PT, PDDikti, atau LAM saat lulus' },
  { dokumen: 'Dokumen Khusus (STR, TOEFL, SKCK, Sehat)', format: 'PDF', maks: '750–1.000 KB', catatan: 'Sesuai persyaratan tiap formasi & instansi' }
];

const JADWAL_RESMI_BKN = {
  nomorSurat: 'Surat Kepala BKN No. 7758/B-KS.04.01/SD/K/2026 (24 Nov 2026)',
  items: [
    { tahap: 'Pengumuman Seleksi', tanggal: '25 Nov – 9 Des 2026' },
    { tahap: 'Pendaftaran Seleksi SSCASN', tanggal: '27 Nov – 21 Des 2026' },
    { tahap: 'Seleksi Administrasi & Pengumuman', tanggal: '27 Nov 2026 – 8 Jan 2027' },
    { tahap: 'Masa Sanggah & Pasca Sanggah Adm.', tanggal: '9 – 16 Jan 2027' },
    { tahap: 'Pelaksanaan SKD CPNS (CAT BKN)', tanggal: '2 – 21 Feb 2027' },
    { tahap: 'Pengumuman Hasil SKD', tanggal: '1 – 7 Mar 2027' },
    { tahap: 'Pelaksanaan SKB CAT BKN', tanggal: '30 Mar – 6 Apr 2027' },
    { tahap: 'Pelaksanaan SKB Non-CAT', tanggal: '3 – 12 Apr 2027' },
    { tahap: 'Pengumuman Hasil Akhir CPNS', tanggal: '15 – 20 Apr 2027' },
    { tahap: 'Pengisian DRH NIP CPNS', tanggal: '3 – 17 Mei 2027' },
    { tahap: 'Usul Penetapan NIP CPNS', tanggal: '8 – 22 Mei 2027' }
  ]
};

const INSTANSI_RESMI_CPNS_2026 = {
  dasar: 'Surat Kepala BKN No. 7758/B-KS.04.01/SD/K/2026',
  totalFormasiResmi: 154052,
  pendaftaran: { mulai: '2026-11-27 00:00:00', akhir: '2026-12-21 23:59:59' },
  kementerian: [
    'Kementerian Pendidikan Tinggi, Sains, dan Teknologi',
    'Kementerian Pendidikan Dasar dan Menengah',
    'Kementerian Kesehatan',
    'Kementerian Agama',
    'Kementerian Kehutanan',
    'Kementerian Koperasi',
    'Kementerian Pemuda dan Olahraga',
    'Kementerian Kelautan dan Perikanan',
    'Kementerian Hukum',
    'Kementerian Imigrasi dan Pemasyarakatan',
    'Kementerian Hak Asasi Manusia',
    'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional',
    'Kementerian Luar Negeri',
    'Kementerian Keuangan',
    'Kementerian Pertanian'
  ],
  lembaga: [
    'Badan Pengawasan Keuangan dan Pembangunan',
    'Badan Gizi Nasional',
    'Mahkamah Agung RI',
    'Kejaksaan Republik Indonesia',
    'Badan Pusat Statistik',
    'Badan Pemeriksa Keuangan',
    'Badan Intelijen Negara',
    'Badan Siber dan Sandi Negara',
    'Kepolisian Negara'
  ]
};

function extractReqBadgesFromText(cleanText) {
  const t = String(cleanText || '');
  const low = t.toLowerCase();
  if (!low) return [];
  const badges = [];
  if (TOEFL_REQ_REGEX.test(t)) {
    if (/bahasa\s+spanyol/i.test(t)) {
      badges.push({ code: 'bahasa_es', label: 'Bahasa Spanyol', tone: 'amber' });
    } else if (/bahasa\s+prancis/i.test(t)) {
      badges.push({ code: 'bahasa_fr', label: 'Bahasa Prancis', tone: 'amber' });
    } else if (/ielts\s*7(?:[.,]0)?|toefl\s*itp\s*600/i.test(t)) {
      badges.push({ code: 'toefl', label: 'TOEFL ≥600 / IELTS 7.0', tone: 'amber' });
    } else if (/toefl\s*itp[^0-9]*550/i.test(t)) {
      badges.push({ code: 'toefl', label: 'TOEFL ≥550 / IELTS 6.0', tone: 'amber' });
    } else if (/toefl\s*itp[^0-9]*500/i.test(t)) {
      badges.push({ code: 'toefl', label: 'TOEFL ≥500 / IELTS 5.5', tone: 'amber' });
    } else if (/toefl[^0-9]*450/i.test(t)) {
      badges.push({ code: 'toefl', label: 'TOEFL ≥450 / IELTS 5.0', tone: 'amber' });
    } else {
      badges.push({ code: 'toefl', label: 'TOEFL / IELTS', tone: 'amber' });
    }
  }
  if (/tidak\s+buta\s+warna/i.test(low)) {
    badges.push({ code: 'buta_warna', label: 'Tidak Buta Warna', tone: 'rose' });
  }
  if (/body\s+mass\s+index|indeks\s+massa\s+tubuh|tinggi\s+badan,\s*berat\s+badan/i.test(low)) {
    badges.push({ code: 'bmi', label: 'Surat Sehat & BMI', tone: 'amber' });
  }
  if (/skck|catatan\s+kepolisian/i.test(low)) {
    badges.push({ code: 'skck', label: 'Wajib SKCK', tone: 'violet' });
  }
  if (/belum\s+(?:pernah\s+)?menikah/i.test(low)) {
    badges.push({ code: 'belum_menikah', label: 'Belum Menikah', tone: 'amber' });
  }
  if (/sertifikat\s+bela\s+diri/i.test(low)) {
    badges.push({ code: 'beladiri', label: 'Sertifikat Bela Diri', tone: 'violet' });
  }
  if (/ankapin|atkapin/i.test(low)) {
    badges.push({ code: 'pelayaran_ahli', label: 'ANKAPIN / ATKAPIN', tone: 'blue' });
  } else if (/basic\s+safety\s+training|\bbst\b/i.test(low)) {
    badges.push({ code: 'bst', label: 'Sertifikat BST', tone: 'blue' });
  }
  if (/pengendalian\s+kebakaran\s+hutan/i.test(low)) {
    badges.push({ code: 'karhutla', label: 'Sertifikat Karhutla', tone: 'emerald' });
  }
  if (/pengalaman\s+mengajar/i.test(low)) {
    badges.push({ code: 'pengalaman', label: 'Pengalaman Mengajar ≥2 Th', tone: 'blue' });
  }
  if (/cum\s*laude|lulusan\s+terbaik/i.test(low)) {
    badges.push({ code: 'cumlaude', label: 'Cum Laude + Akr. A', tone: 'emerald' });
  }
  if (/pelamar\s+asli\s+papua/i.test(low)) {
    badges.push({ code: 'papua', label: 'Asli Papua', tone: 'emerald' });
  }
  return badges;
}

const DOC_CATEGORIES = [
  { id: 'pasfoto', label: 'Pasfoto Formal 4×6 (Latar Merah)', hint: 'Terbaru maks. 6 bulan terakhir' },
  { id: 'ijazah', label: 'Ijazah Asli (+ Penyetaraan LN)', hint: 'Scan berwarna asli, bukan legalisir' },
  { id: 'transkrip', label: 'Transkrip Nilai Asli / Rapor', hint: 'Scan berwarna asli dengan IPK/nilai' },
  { id: 'akreditasi', label: 'Bukti Akreditasi PT / Prodi', hint: 'Tangkap layar / sertifikat BAN-PT / PDDikti / LAM' },
  { id: 'lamaran', label: 'Surat Lamaran + e-Meterai / Meterai', hint: 'Ditandatangani & bermeterai Rp10.000' },
  { id: 'pernyataan', label: 'Surat Pernyataan Instansi', hint: 'Surat pernyataan bebas hukum / bersedia penempatan' },
  { id: 'skck', label: 'SKCK Kepolisian', hint: 'Surat Keterangan Catatan Kepolisian masih berlaku' },
  { id: 'sehat', label: 'Surat Keterangan Sehat / BMI / Buta Warna', hint: 'Dari dokter pemerintah / RS pemerintah' },
  { id: 'akta', label: 'Akta Kelahiran / Surat Lahir', hint: 'Dokumen identitas kelahiran resmi' },
  { id: 'bahasa', label: 'Sertifikat TOEFL / IELTS / Bahasa Asing', hint: 'Masih berlaku dari lembaga resmi' },
  { id: 'belum_menikah', label: 'Surat Keterangan Belum Menikah', hint: 'Dari Lurah / Kepala Desa sesuai KTP' }
];

function stripHtmlTags(str) {
  if (str == null) return '';
  return String(str)
    .replace(/<[^>]+>/g, '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getReqDocCategory(rawText) {
  const t = stripHtmlTags(rawText).toLowerCase();
  if (!t) return null;
  if (/cum\s*laude|lulusan\s+terbaik/.test(t)) return null;
  if (/pasfoto|pas\s*foto/.test(t)) return 'pasfoto';
  if (/ijazah/.test(t)) return 'ijazah';
  if (/akreditasi/.test(t)) return 'akreditasi';
  if (/transkrip|rapor/.test(t)) return 'transkrip';
  if (/surat\s+lamaran/.test(t)) return 'lamaran';
  if (/surat\s+pernyataan/.test(t)) return 'pernyataan';
  if (/skck|catatan\s+kepolisian/.test(t)) return 'skck';
  if (/buta\s+warna|body\s+mass\s+index|surat\s+keterangan\s+sehat|surat\s+keterangan\s+dokter/.test(t)) return 'sehat';
  if (/akta\s+kelahiran|surat\s+keterangan\s+lahir/.test(t)) return 'akta';
  if (TOEFL_REQ_REGEX.test(t)) return 'bahasa';
  if (/belum\s+(?:pernah\s+)?menikah/.test(t)) return 'belum_menikah';
  return null;
}

const numFmt = new Intl.NumberFormat('id-ID');
function fmtNum(n) {
  return numFmt.format(Number(n) || 0);
}
function fmtPct(n) {
  return Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function fmtRatio(ratio) {
  const num = Number(ratio);
  if (ratio == null || !Number.isFinite(num) || num <= 0) return '';
  const rounded = Math.round(num * 10) / 10;
  if (rounded === 0) return `1:${num.toLocaleString('id-ID', { maximumFractionDigits: 2 })}`;
  return `1:${rounded.toLocaleString('id-ID', { maximumFractionDigits: 1 })}`;
}

function getRatioTone(ratio) {
  const num = Number(ratio);
  if (!Number.isFinite(num)) return '';
  return num >= 15 ? 'tag-rose' : (num >= 5 ? 'tag-amber' : 'tag-emerald');
}

function fmtRp(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return 'Rp ' + numFmt.format(Math.round(Number(n)));
}

function fmtRpShort(n) {
  if (n == null) return '—';
  const v = Number(n);
  if (v >= 1_000_000) {
    const jt = v / 1_000_000;
    return 'Rp ' + (Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')) + ' jt';
  }
  if (v >= 1_000) return 'Rp ' + Math.round(v / 1_000) + ' rb';
  return 'Rp ' + v;
}

function fmtSalaryRange(g) {
  if (!g || !Array.isArray(g)) return null;
  const [min, max] = g;
  if (min && max && min !== max) return `${fmtRpShort(min)} – ${fmtRpShort(max)}`;
  return fmtRpShort(min || max);
}

function fmtSalaryFull(g) {
  if (!g || !Array.isArray(g)) return 'Tidak dicantumkan di portal';
  const [min, max] = g;
  if (min && max && min !== max) return `${fmtRp(min)} – ${fmtRp(max)}`;
  return fmtRp(min || max);
}

function fmtDateTimeID(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Jakarta'
  }) + ' WIB';
}

function fmtDateID(str) {
  if (!str) return '—';
  const normalized = str.includes('T') || str.includes('+') || str.endsWith('Z')
    ? str
    : str.replace(' ', 'T') + '+07:00';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    timeZone: 'Asia/Jakarta'
  });
}

function parseDT(str) {
  if (!str) return null;
  const normalized = str.includes('T') || str.includes('+') || str.endsWith('Z')
    ? str
    : str.replace(' ', 'T') + '+07:00';
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getStageStatus(mulaiStr, akhirStr, now = new Date()) {
  const start = parseDT(mulaiStr);
  const end = parseDT(akhirStr);
  if (!start || !end) return { code: 'upcoming', label: 'Terjadwal', countdown: '' };

  const wibDay = (d) => Math.floor((d.getTime() + 7 * 3_600_000) / 86_400_000);
  if (now > end) {
    return { code: 'done', label: 'Selesai', countdown: '' };
  }
  if (now >= start && now <= end) {
    const daysLeft = wibDay(end) - wibDay(now);
    return {
      code: 'live',
      label: 'Berlangsung',
      countdown: daysLeft <= 0 ? 'Berakhir hari ini' : `Sisa ${daysLeft} hari`
    };
  }
  const daysTo = wibDay(start) - wibDay(now);
  return {
    code: 'upcoming',
    label: 'Akan Datang',
    countdown: daysTo <= 0 ? 'Mulai hari ini' : `H-${daysTo}`
  };
}

function deriveKabLabel(names) {
  const clean = names.find(n => !n.includes('|') && /^(Kab\.|Kota|Adm\.)/i.test(n));
  if (clean) return clean.trim();

  for (const n of names) {
    const kppgMatch = n.match(/KPPG\s+Kelas\s+[IVX]+\s+([^|]+)/i);
    if (kppgMatch) {
      return kppgMatch[1].replace(/\s+\d+$/, '').trim();
    }
  }
  for (const n of names) {
    const polMatch = n.match(/POLRES(?:TA|TABES)?\s+(.+?)(?:\s+POLDA|$)/i);
    if (polMatch) {
      return toTitleCase(polMatch[1].trim());
    }
  }
  const segs = names[0].split('|').map(s => s.trim()).filter(Boolean);
  return segs[segs.length - 1] || names[0];
}

function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

function sortJenjangTokens(tokens) {
  return [...tokens].sort((a, b) => {
    const ia = JENJANG_ORDER.indexOf(a);
    const ib = JENJANG_ORDER.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b, 'id');
  });
}

// LocalStorage helpers
const isPlainObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const PROFILE_METODE_VALUES = ['all', 'full_cat', 'non_cat', 'mixed', 'unknown'];
function normalizeProfile(raw) {
  const base = { active: false, usia: '', jurusan: [], minGaji: '', noToefl: false, metode: 'all' };
  if (!isPlainObj(raw)) return base;
  return {
    ...base,
    ...raw,
    active: Boolean(raw.active),
    usia: raw.usia == null ? '' : String(raw.usia),
    minGaji: raw.minGaji == null ? '' : String(raw.minGaji),
    jurusan: Array.isArray(raw.jurusan) ? raw.jurusan.filter(Number.isInteger) : [],
    noToefl: Boolean(raw.noToefl),
    metode: PROFILE_METODE_VALUES.includes(raw.metode) ? raw.metode : 'all'
  };
}
function normalizeInstansiResmi(raw) {
  if (!isPlainObj(raw)) return null;
  const kem = Array.isArray(raw.kementerian) ? raw.kementerian.filter(x => typeof x === 'string' && x.trim()) : null;
  const lem = Array.isArray(raw.lembaga) ? raw.lembaga.filter(x => typeof x === 'string' && x.trim()) : null;
  if (!kem || !kem.length || !lem || !lem.length) return null;
  const pend = isPlainObj(raw.pendaftaran) ? raw.pendaftaran : {};
  return {
    dasar: typeof raw.dasar === 'string' && raw.dasar.trim() ? raw.dasar.trim() : INSTANSI_RESMI_CPNS_2026.dasar,
    totalFormasiResmi: Number(raw.totalFormasiResmi) > 0 ? Number(raw.totalFormasiResmi) : INSTANSI_RESMI_CPNS_2026.totalFormasiResmi,
    pendaftaran: {
      mulai: typeof pend.mulai === 'string' && pend.mulai.trim() ? pend.mulai.trim() : INSTANSI_RESMI_CPNS_2026.pendaftaran.mulai,
      akhir: typeof pend.akhir === 'string' && pend.akhir.trim() ? pend.akhir.trim() : INSTANSI_RESMI_CPNS_2026.pendaftaran.akhir
    },
    kementerian: kem,
    lembaga: lem
  };
}
function loadLS(key, fallback, validate) {
  try {
    const raw = localStorage.getItem('casnhub:' + key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (validate && !validate(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}
function saveLS(key, val) {
  try {
    localStorage.setItem('casnhub:' + key, JSON.stringify(val));
  } catch {}
}

const defaultFilters = () => ({
  q: '',
  event: '',
  pengadaan: '',
  jenis: '',
  instCat: 'all', // all | kementerian | lembaga
  instansi: '',
  jab: '',
  prov: '',
  includePusat: false,
  kab: '',
  gp: '',
  jurusan: [],
  includeNoJur: false,
  onlyDisabilitas: false,
  usia: '',
  minGaji: '',
  maxGaji: '',
  onlyWithSalary: false,
  strMode: 'all', // all | no | yes
  toeflMode: 'all', // all | no | yes
  akreditasi: 'all', // all | tanpa_akreditasi | terakreditasi | bebas_peringkat | min_b | min_a | unknown
  onlyLatestUpdate: false,
  metode: 'all', // all | full_cat | non_cat | mixed | unknown
  sort: 'salary_desc',
  viewMode: 'cards', // cards | table | grouped
  page: 1,
  pageSize: 30
});

const store = {
  loaded: false,
  fetchedAt: null,
  dict: null,
  lokasiInfo: [],
  rows: [],
  rowMap: new Map(),
  tahapan: [],
  tahapanByRekId: new Map(),
  updates: null,
  latestUpdatedInstansi: new Set(),
  latestUpdateMeta: null,
  reqCategoryByIdx: [],
  reqBadgesByIdx: [],
  metodeConfig: null,
  pelamarData: null,
  pelamarByInstansi: new Map(),
  portalDirectory: [],
  portalByInstansi: new Map(),
  instansiStatsByIdx: new Map(),
  instansiResmi: INSTANSI_RESMI_CPNS_2026,
  instansiResmiStats: { total: 24, aktif: 0, menunggu: [] },
  cpnsPengIdx: -1,
  activeInstansiIdx: [],
  activeEventIdx: [],
  jenisCounts: [],
  metodeCounts: { full_cat: 0, non_cat: 0, mixed: 0, unknown: 0 },
  akreditasiCounts: { tanpa_akreditasi: 0, terakreditasi: 0, bebas_peringkat: 0, min_b: 0, min_a: 0, unknown: 0 },
  disabilitasStats: { formasi: 0, kebutuhan: 0 },
  meta: null,
  totalKebutuhan: 0,
  jenjangList: [],
  kabMap: new Map(),
  kabList: [],

  // Persisted user data
  favorites: new Set(loadLS('favorites', [], Array.isArray)),
  compareIds: loadLS('compareIds', [], Array.isArray).filter(x => typeof x === 'string'),
  profile: normalizeProfile(loadLS('profile', null, isPlainObj)),
  checklists: loadLS('checklists', {}, isPlainObj),
  globalDocs: new Set(loadLS('globalDocs', [], Array.isArray)),
  notes: loadLS('notes', {}, isPlainObj),

  // UI state
  route: 'jelajah',
  drawerId: null,
  filters: defaultFilters(),
  analitik: {
    metric: 'kebutuhan', // kebutuhan | formasi
    jurusanIdx: ''
  },
  linimasa: {
    event: '',
    pengadaan: '',
    instansi: '',
    status: 'all', // all | live | upcoming | done
    q: ''
  },
  instansiDir: {
    q: '',
    filter: 'all' // all | active | has_pdf | upcoming
  },
  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },
  notify(reason = 'update') {
    for (const fn of this.listeners) fn(reason);
  },

  toggleFavorite(id) {
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      showToast('Dihapus dari Favorit');
    } else {
      this.favorites.add(id);
      showToast('Disimpan ke Favorit ★');
    }
    saveLS('favorites', [...this.favorites]);
    this.notify('fav');
  },

  clearFavorites() {
    this.favorites.clear();
    saveLS('favorites', []);
    this.notify('fav');
  },

  pruneMissingFavorites() {
    if (!this.loaded) return 0;
    const removed = [];
    for (const id of [...this.favorites]) {
      if (!this.rowMap.has(id)) {
        this.favorites.delete(id);
        delete this.notes[id];
        removed.push(id);
      }
    }
    if (removed.length > 0) {
      saveLS('favorites', [...this.favorites]);
      saveLS('notes', this.notes);
      this.notify('fav');
    }
    return removed.length;
  },

  toggleCompare(id) {
    const idx = this.compareIds.indexOf(id);
    if (idx >= 0) {
      this.compareIds.splice(idx, 1);
      showToast('Dihapus dari daftar Bandingkan');
    } else {
      const valid = this.loaded ? this.compareIds.filter(x => this.rowMap.has(x)) : this.compareIds;
      if (valid.length >= 4) {
        showToast('Maksimal 4 formasi untuk dibandingkan sekaligus');
        return;
      }
      if (valid.length !== this.compareIds.length) {
        this.compareIds = valid;
      }
      this.compareIds.push(id);
      showToast(`Ditambahkan ke Bandingkan (${this.compareIds.length}/4)`);
    }
    saveLS('compareIds', this.compareIds);
    this.notify('compare');
  },

  clearCompare() {
    this.compareIds = [];
    saveLS('compareIds', []);
    this.notify('compare');
  },

  saveProfile(next) {
    this.profile = { ...this.profile, ...next };
    saveLS('profile', this.profile);
    this.filters.page = 1;
    this.notify('profile');
  },

  isReqChecked(rowId, reqIdx) {
    const catId = this.reqCategoryByIdx?.[reqIdx] || null;
    if (catId && this.globalDocs.has(catId)) {
      return { checked: true, viaGlobal: true, catId };
    }
    const list = this.checklists[rowId];
    return {
      checked: Array.isArray(list) && list.includes(reqIdx),
      viaGlobal: false,
      catId
    };
  },

  getRowChecklistProgress(r) {
    const reqs = Array.isArray(r?.req) ? r.req : [];
    let done = 0;
    for (const [reqIdx] of reqs) {
      if (this.isReqChecked(r.id, reqIdx).checked) done++;
    }
    return { done, total: reqs.length };
  },

  toggleGlobalDoc(catId) {
    if (!catId) return;
    if (this.globalDocs.has(catId)) {
      this.globalDocs.delete(catId);
    } else {
      this.globalDocs.add(catId);
    }
    saveLS('globalDocs', [...this.globalDocs]);
    this.notify('checklist');
  },

  clearGlobalDocs() {
    this.globalDocs.clear();
    saveLS('globalDocs', []);
    this.notify('checklist');
  },

  toggleChecklist(rowId, reqIdx) {
    const catId = this.reqCategoryByIdx?.[reqIdx] || null;
    if (catId && this.globalDocs.has(catId)) {
      this.globalDocs.delete(catId);
      saveLS('globalDocs', [...this.globalDocs]);
      const cat = DOC_CATEGORIES.find(c => c.id === catId);
      showToast(`"${cat?.label || 'Dokumen'}" dihapus dari Dompet Berkas Global`);
      this.notify('checklist');
      return;
    }
    const cur = new Set(this.checklists[rowId] || []);
    if (cur.has(reqIdx)) cur.delete(reqIdx);
    else cur.add(reqIdx);
    this.checklists[rowId] = [...cur];
    saveLS('checklists', this.checklists);
    this.notify('checklist');
  },

  setNote(rowId, text) {
    if (text && text.trim()) this.notes[rowId] = text;
    else delete this.notes[rowId];
    saveLS('notes', this.notes);
  },

  resetFilters() {
    const viewMode = this.filters.viewMode;
    const pageSize = this.filters.pageSize;
    this.filters = { ...defaultFilters(), viewMode, pageSize };
    syncHashFromState();
    this.notify('filters');
  },

  jumpToExplorer(patch) {
    const viewMode = this.filters.viewMode;
    const pageSize = this.filters.pageSize;
    this.filters = { ...defaultFilters(), viewMode, pageSize, ...patch, page: 1 };
    this.route = 'jelajah';
    this.drawerId = null;
    syncHashFromState(true);
    this.notify('filters');
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  },

  exportUserBackup() {
    return {
      app: 'CASNHub',
      version: 1,
      exportedAt: new Date().toISOString(),
      favorites: [...this.favorites],
      compareIds: [...this.compareIds],
      profile: this.profile,
      checklists: this.checklists,
      globalDocs: [...this.globalDocs],
      notes: this.notes
    };
  },

  importUserBackup(payload) {
    if (!payload || typeof payload !== 'object' || payload.app !== 'CASNHub') {
      throw new Error('Format file backup tidak valid');
    }
    const validRow = (id) => typeof id === 'string' && (!this.loaded || this.rowMap.has(id));
    if (Array.isArray(payload.favorites)) {
      this.favorites = new Set(payload.favorites.filter(validRow));
      saveLS('favorites', [...this.favorites]);
    }
    if (Array.isArray(payload.compareIds)) {
      this.compareIds = payload.compareIds.filter(validRow).slice(0, 4);
      saveLS('compareIds', this.compareIds);
    }
    if (payload.profile && typeof payload.profile === 'object') {
      const jurCount = this.dict?.jurusan?.length || Infinity;
      this.profile = {
        active: Boolean(payload.profile.active),
        usia: payload.profile.usia != null ? String(payload.profile.usia) : '',
        minGaji: payload.profile.minGaji != null ? String(payload.profile.minGaji) : '',
        jurusan: Array.isArray(payload.profile.jurusan)
          ? payload.profile.jurusan.filter(n => Number.isInteger(n) && n >= 0 && n < jurCount)
          : []
      };
      saveLS('profile', this.profile);
    }
    if (payload.checklists && typeof payload.checklists === 'object') {
      const next = {};
      for (const [k, v] of Object.entries(payload.checklists)) {
        if (validRow(k) && Array.isArray(v)) {
          next[k] = v.filter(Number.isInteger);
        }
      }
      this.checklists = next;
      saveLS('checklists', this.checklists);
    }
    if (Array.isArray(payload.globalDocs)) {
      const validCats = new Set(DOC_CATEGORIES.map(c => c.id));
      this.globalDocs = new Set(payload.globalDocs.filter(id => validCats.has(id)));
      saveLS('globalDocs', [...this.globalDocs]);
    }
    if (payload.notes && typeof payload.notes === 'object') {
      const next = {};
      for (const [k, v] of Object.entries(payload.notes)) {
        if (validRow(k) && typeof v === 'string' && v.trim()) {
          next[k] = v;
        }
      }
      this.notes = next;
      saveLS('notes', this.notes);
    }
    this.notify('backup');
  }
};

function getRelatedTahapan(row) {
  if (!row) return null;
  if (row.r && store.tahapanByRekId.has(row.r)) {
    return store.tahapanByRekId.get(row.r);
  }
  const inst = store.dict?.instansi?.[row.i];
  const peng = store.dict?.pengadaan?.[row.p];
  return store.tahapan.find(t => t.instansi === inst && t.pengadaan === peng)
    || store.tahapan.find(t => t.instansi === inst)
    || null;
}

function getEffectiveFilters() {
  const f = store.filters;
  const p = store.profile;
  const effJur = new Set(f.jurusan || []);
  if (p.active && Array.isArray(p.jurusan)) {
    for (const j of p.jurusan) effJur.add(j);
  }
  const effUsia = f.usia !== '' ? Number(f.usia) : (p.active && p.usia !== '' ? Number(p.usia) : null);
  const effMinGaji = f.minGaji !== '' ? Number(f.minGaji) : (p.active && p.minGaji !== '' ? Number(p.minGaji) : null);
  const effMaxGaji = f.maxGaji !== '' ? Number(f.maxGaji) : null;
  const effToeflMode = f.toeflMode !== 'all' ? f.toeflMode : (p.active && p.noToefl ? 'no' : 'all');
  const effMetode = f.metode && f.metode !== 'all' ? f.metode : (p.active && p.metode && p.metode !== 'all' ? p.metode : 'all');
  return { effJur, effUsia, effMinGaji, effMaxGaji, effToeflMode, effMetode };
}

function getPendaftaranStatus(now = new Date()) {
  const pend = store.instansiResmi?.pendaftaran || INSTANSI_RESMI_CPNS_2026.pendaftaran;
  const st = getStageStatus(pend.mulai, pend.akhir, now);
  return {
    ...st,
    mulaiLabel: fmtDateID(pend.mulai),
    akhirLabel: fmtDateID(pend.akhir)
  };
}

function buildHashString(route = store.route || 'jelajah') {
  route = route || 'jelajah';
  const params = new URLSearchParams();

  if (route === 'jelajah') {
    const f = store.filters;
    if (f.q) params.set('q', f.q);
    if (f.event !== '') params.set('ev', f.event);
    if (f.jenis !== '') params.set('jen', f.jenis);
    if (f.instCat && f.instCat !== 'all') params.set('icat', f.instCat);
    if (f.instansi !== '') params.set('inst', f.instansi);
    if (f.jab !== '') params.set('jab', f.jab);
    if (f.prov !== '') params.set('prov', f.prov);
    if (f.includePusat) params.set('pusat', '1');
    if (f.kab !== '') params.set('kab', f.kab);
    if (f.gp !== '') params.set('gp', f.gp);
    if (f.jurusan.length) params.set('jur', f.jurusan.join(','));
    if (f.includeNoJur) params.set('nojur', '1');
    if (f.onlyDisabilitas) params.set('dis', '1');
    if (f.usia !== '') params.set('usia', f.usia);
    if (f.minGaji !== '') params.set('gaji', f.minGaji);
    if (f.maxGaji !== '') params.set('maxgaji', f.maxGaji);
    if (f.onlyWithSalary) params.set('sal', '1');
    if (f.strMode !== 'all') params.set('str', f.strMode);
    if (f.toeflMode !== 'all') params.set('toefl', f.toeflMode);
    if (f.akreditasi && f.akreditasi !== 'all') params.set('akr', f.akreditasi);
    if (f.onlyLatestUpdate) params.set('upd', '1');
    if (f.metode !== 'all') params.set('met', f.metode);
    if (f.sort !== 'salary_desc') params.set('sort', f.sort);
    if (f.viewMode !== 'cards') params.set('view', f.viewMode);
    if (f.page > 1) params.set('page', String(f.page));
    if (f.pageSize !== 30) params.set('ps', String(f.pageSize));
    if (store.drawerId) params.set('id', store.drawerId);
  } else if (route === 'analitik') {
    if (store.analitik.metric !== 'kebutuhan') params.set('metric', store.analitik.metric);
    if (store.analitik.jurusanIdx !== '') params.set('jur', store.analitik.jurusanIdx);
  } else if (route === 'linimasa') {
    const l = store.linimasa;
    if (l.q) params.set('q', l.q);
    if (l.event) params.set('ev', l.event);
    if (l.instansi) params.set('inst', l.instansi);
    if (l.status !== 'all') params.set('st', l.status);
  } else if (route === 'instansi') {
    const d = store.instansiDir;
    if (d.q) params.set('q', d.q);
    if (d.filter && d.filter !== 'all') params.set('flt', d.filter);
  }

  const qs = params.toString();
  return '#' + route + (qs ? '?' + qs : '');
}

function getJelajahHash() {
  return buildHashString('jelajah');
}

function sanitizeStateAgainstData() {
  if (!store.loaded || !store.dict) return;
  const d = store.dict;
  const f = store.filters;
  const validIdx = (val, arr) => {
    if (val === '') return '';
    if (!/^\d+$/.test(String(val))) return '';
    const n = Number(val);
    return Array.isArray(arr) && n >= 0 && n < arr.length ? String(n) : '';
  };
  f.instansi = validIdx(f.instansi, d.instansi);
  if (f.instansi !== '' && Array.isArray(store.activeInstansiIdx) && !store.activeInstansiIdx.includes(Number(f.instansi))) {
    f.instansi = '';
  }
  f.pengadaan = '';
  f.jenis = validIdx(f.jenis, d.jenis);
  f.event = validIdx(f.event, d.events);
  if (f.event !== '' && Array.isArray(store.activeEventIdx) && !store.activeEventIdx.includes(Number(f.event))) {
    f.event = '';
  }
  f.jab = validIdx(f.jab, d.jabatan);
  if (store.linimasa) store.linimasa.pengadaan = '';
  if (f.kab !== '') {
    if (!/^\d+$/.test(String(f.kab)) || !store.kabMap.has(Number(f.kab))) f.kab = '';
  }
  if (Array.isArray(f.jurusan) && Array.isArray(d.jurusan)) {
    f.jurusan = f.jurusan.filter(n => Number.isInteger(n) && n >= 0 && n < d.jurusan.length);
  }
  if (store.analitik.jurusanIdx !== '') {
    store.analitik.jurusanIdx = validIdx(store.analitik.jurusanIdx, d.jurusan);
  }
}

let isApplyingHash = false;
function syncHashFromState(push = false) {
  if (isApplyingHash || typeof window === 'undefined' || !window.location) return;
  const nextHash = buildHashString();
  if (window.location.hash === nextHash) return;
  if (push) {
    window.location.hash = nextHash;
  } else if (window.history && typeof window.history.replaceState === 'function') {
    try {
      window.history.replaceState(null, '', nextHash);
    } catch {
      window.location.hash = nextHash;
    }
  }
}

function applyHashToState(hashStr = (typeof window !== 'undefined' ? window.location.hash : '')) {
  const VALID_ROUTES = ['jelajah', 'instansi', 'analitik', 'linimasa', 'bandingkan', 'favorit'];
  const raw = (hashStr || '#jelajah').replace(/^#/, '');
  const qIdx = raw.indexOf('?');
  const routePart = (qIdx >= 0 ? raw.slice(0, qIdx) : raw).split('/')[0];
  const queryPart = qIdx >= 0 ? raw.slice(qIdx + 1) : '';
  const route = VALID_ROUTES.includes(routePart) ? routePart : 'jelajah';
  const params = new URLSearchParams(queryPart);

  isApplyingHash = true;
  try {
    store.route = route;
    if (route === 'jelajah') {
      const next = defaultFilters();
      if (qIdx >= 0) {
        if (params.has('q')) next.q = params.get('q') || '';
        const evRaw = params.get('ev');
        if (evRaw != null && /^\d+$/.test(evRaw)) next.event = evRaw;
        next.pengadaan = '';
        const jenRaw = params.get('jen');
        if (jenRaw != null && /^\d+$/.test(jenRaw)) next.jenis = jenRaw;
        if (['all', 'kementerian', 'lembaga'].includes(params.get('icat'))) next.instCat = params.get('icat');
        const instRaw = params.get('inst');
        if (instRaw != null && /^\d+$/.test(instRaw)) next.instansi = instRaw;
        const jabRaw = params.get('jab');
        if (jabRaw != null && /^\d+$/.test(jabRaw)) next.jab = jabRaw;
        const provRaw = params.get('prov');
        if (provRaw === '-1') next.prov = '-1';
        else if (provRaw != null && /^\d+$/.test(provRaw)) {
          const pv = Number(provRaw);
          if (pv >= 0 && pv < PROVINCES.length) next.prov = String(pv);
        }
        if (params.get('pusat') === '1') next.includePusat = true;
        const kabRaw = params.get('kab');
        if (kabRaw != null && /^\d+$/.test(kabRaw)) next.kab = kabRaw;
        if (params.has('gp')) next.gp = params.get('gp') || '';
        if (params.has('jur')) {
          next.jurusan = params.get('jur')
            .split(',')
            .filter(s => s.trim() !== '')
            .map(Number)
            .filter(n => Number.isInteger(n) && n >= 0);
        }
        if (params.get('nojur') === '1') next.includeNoJur = true;
        if (params.get('dis') === '1') next.onlyDisabilitas = true;
        const usiaRaw = params.get('usia');
        if (usiaRaw != null && /^\d{1,3}$/.test(usiaRaw)) next.usia = usiaRaw;
        const gajiRaw = params.get('gaji');
        if (gajiRaw != null && /^\d+$/.test(gajiRaw)) next.minGaji = gajiRaw;
        const maxGajiRaw = params.get('maxgaji');
        if (maxGajiRaw != null && /^\d+$/.test(maxGajiRaw)) next.maxGaji = maxGajiRaw;
        if (params.get('sal') === '1') next.onlyWithSalary = true;
        if (['all', 'no', 'yes'].includes(params.get('str'))) next.strMode = params.get('str');
        if (['all', 'no', 'yes'].includes(params.get('toefl'))) next.toeflMode = params.get('toefl');
        if (AKREDITASI_FILTER_VALUES.includes(params.get('akr'))) next.akreditasi = params.get('akr');
        if (params.get('upd') === '1') next.onlyLatestUpdate = true;
        if (['all', 'full_cat', 'non_cat', 'mixed', 'unknown'].includes(params.get('met'))) next.metode = params.get('met');
        if (['salary_desc', 'salary_asc', 'slots_desc', 'age_desc', 'name_asc'].includes(params.get('sort'))) {
          next.sort = params.get('sort');
        }
        if (['cards', 'table', 'grouped'].includes(params.get('view'))) next.viewMode = params.get('view');
        const pg = Number(params.get('page'));
        if (Number.isInteger(pg) && pg >= 1) next.page = pg;
        const ps = Number(params.get('ps'));
        if ([30, 60, 100].includes(ps)) next.pageSize = ps;
      }
      store.filters = next;
      store.drawerId = qIdx >= 0 ? (params.get('id') || null) : null;
    } else if (route === 'analitik' && qIdx >= 0) {
      store.analitik.metric = params.get('metric') === 'formasi' ? 'formasi' : 'kebutuhan';
      const anJur = params.get('jur');
      store.analitik.jurusanIdx = anJur != null && /^\d+$/.test(anJur) ? anJur : '';
      store.drawerId = null;
    } else if (route === 'linimasa' && qIdx >= 0) {
      store.linimasa = {
        q: params.get('q') || '',
        event: params.get('ev') || '',
        pengadaan: '',
        instansi: params.get('inst') || '',
        status: ['all', 'live', 'upcoming', 'done'].includes(params.get('st')) ? params.get('st') : 'all'
      };
      store.drawerId = null;
    } else if (route === 'instansi' && qIdx >= 0) {
      const rawFlt = params.get('flt');
      const mappedFlt = rawFlt === 'has_pdf' ? 'active' : rawFlt;
      store.instansiDir = {
        q: params.get('q') || '',
        filter: ['all', 'active', 'upcoming'].includes(mappedFlt) ? mappedFlt : 'all'
      };
      store.drawerId = null;
    } else {
      store.drawerId = params.get('id') || null;
    }
    sanitizeStateAgainstData();
  } finally {
    isApplyingHash = false;
  }
  return route;
}

function syncBodyScrollLock() {
  if (typeof document === 'undefined' || !document.body) return;
  const drawer = document.getElementById('detail-drawer');
  const profileModal = document.getElementById('profile-modal');
  const docsModal = document.getElementById('docs-modal');
  const sidebar = document.getElementById('filter-sidebar');
  const anyOpen = Boolean(
    (drawer && !drawer.hidden) ||
    (profileModal && !profileModal.hidden) ||
    (docsModal && !docsModal.hidden) ||
    (sidebar && typeof sidebar.classList?.contains === 'function' && sidebar.classList.contains('mobile-open'))
  );
  document.body.style.overflow = anyOpen ? 'hidden' : '';
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
      ta.remove();
      if (ok) return true;
    } catch {}
  }
  return false;
}

function showToast(msg) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s';
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

const FOCUSABLE_SEL = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const FOCUS_KEY_ATTRS = [
  'data-req-idx', 'data-doc-cat', 'data-pick-jur', 'data-rem-jur',
  'data-pm-pick', 'data-pm-rem', 'data-fav-id', 'data-cmp-id',
  'data-open-id', 'data-switch-row', 'data-expand-inst'
];
const activeTrapStack = [];

function getFocusKey(el) {
  if (!el) return null;
  if (el.id) {
    const safeId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(el.id) : el.id;
    return '#' + safeId;
  }
  if (typeof el.getAttribute === 'function') {
    for (const attr of FOCUS_KEY_ATTRS) {
      const val = el.getAttribute(attr);
      if (val != null && val !== '') {
        return `[${attr}="${String(val).replace(/"/g, '\\"')}"]`;
      }
    }
  }
  return null;
}

function captureFocusKey(container) {
  if (typeof document === 'undefined' || !container) return null;
  const active = document.activeElement;
  if (!active || active === document.body) return null;
  if (typeof container.contains !== 'function' || !container.contains(active)) return null;
  return getFocusKey(active);
}

function restoreFocusKey(container, key, fallbackSel) {
  if (!container || !key) return;
  const target = container.querySelector(key) || (fallbackSel ? container.querySelector(fallbackSel) : null);
  if (target && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

function activateFocusTrap(container) {
  if (!container || typeof document === 'undefined') return;
  const prevFocus = document.activeElement;
  const prevFocusKey = prevFocus ? getFocusKey(prevFocus) : null;
  const onKeyDown = (e) => {
    if (e.key !== 'Tab') return;
    const focusables = [...container.querySelectorAll(FOCUSABLE_SEL)].filter(el => el.offsetParent !== null || el === document.activeElement);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  container.addEventListener('keydown', onKeyDown);
  activeTrapStack.push({ container, prevFocus, prevFocusKey, onKeyDown });
  setTimeout(() => {
    const first = container.querySelector(FOCUSABLE_SEL);
    const isInside = typeof container.contains === 'function' && container.contains(document.activeElement);
    if (first && !isInside) first.focus();
  }, 20);
}

function releaseFocusTrap(container) {
  const idx = activeTrapStack.findIndex(x => x.container === container);
  if (idx < 0) return;
  const [entry] = activeTrapStack.splice(idx, 1);
  entry.container.removeEventListener('keydown', entry.onKeyDown);
  if (entry.prevFocus && typeof entry.prevFocus.focus === 'function' && entry.prevFocus.isConnected) {
    entry.prevFocus.focus();
  } else if (entry.prevFocusKey && typeof document !== 'undefined' && typeof document.querySelector === 'function') {
    const target = document.querySelector(entry.prevFocusKey);
    if (target && typeof target.focus === 'function') target.focus();
  }
}

function bindActivate(root, selector, handler) {
  root.querySelectorAll(selector).forEach(el => {
    el.addEventListener('click', (e) => handler(el, e));
    el.addEventListener('keydown', (e) => {
      if (e.target !== el) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler(el, e);
      }
    });
  });
}

function loadDataScript(src, required = true) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => required ? reject(new Error('Gagal memuat ' + src)) : resolve(false);
    document.head.appendChild(s);
  });
}

async function loadOptionalMeta(fallback) {
  if (window.__CASN_META__) return window.__CASN_META__;
  if (typeof fetch === 'function' && /^https?:$/i.test(window.location?.protocol || '')) {
    try {
      const res = await fetch('./data/meta.json', { cache: 'no-cache' });
      if (res.ok) return await res.json();
    } catch {}
  }
  return fallback;
}

function getOfficialLinkFromTahapan(rek) {
  if (!rek || !Array.isArray(rek.tahapan)) return null;
  const preferred = ['Pendaftaran', 'Pengumuman Lowongan'];
  for (const name of preferred) {
    const st = rek.tahapan.find(s => s.nama === name);
    const url = st ? normalizeExternalUrl(st.link) : null;
    if (url) return url;
  }
  for (const st of rek.tahapan) {
    const url = normalizeExternalUrl(st.link);
    if (url) return url;
  }
  return null;
}

function resolveMetodeFromTahapan(rek) {
  const sumber = getOfficialLinkFromTahapan(rek);
  if (!rek || !Array.isArray(rek.tahapan)) {
    return {
      mode: 'unknown',
      ...METODE_META.unknown,
      catatan: 'Belum ada data tahapan seleksi; cek pengumuman resmi instansi.',
      sumber,
      sourceType: 'default'
    };
  }
  const names = rek.tahapan.map(s => s.nama || '');
  const hasCatSkb = names.some(n => /SKB\s*CAT|SKT\s*CAT|SKTT\s*CAT|Metode\s*CAT/i.test(n));
  const hasNonCatSlot = names.some(n => /non\s*CAT|SKB\s*Tambahan/i.test(n));

  if (hasCatSkb && !hasNonCatSlot) {
    return {
      mode: 'full_cat',
      ...METODE_META.full_cat,
      catatan: 'Terdeteksi dari jadwal SSCASN: hanya tahapan CAT BKN (tanpa slot SKB Tambahan Non-CAT).',
      sumber,
      sourceType: 'tahapan'
    };
  }
  if (!hasCatSkb && hasNonCatSlot) {
    return {
      mode: 'non_cat',
      ...METODE_META.non_cat,
      catatan: 'Terdeteksi dari jadwal SSCASN: terdapat tahapan SKB Tambahan / SKT / SKTT Non-CAT.',
      sumber,
      sourceType: 'tahapan'
    };
  }
  return {
    mode: 'unknown',
    ...METODE_META.unknown,
    catatan: 'Jadwal BKN menyediakan slot SKB Tambahan generik; cek pengumuman resmi instansi untuk kepastian Full CAT / Non-CAT.',
    sumber,
    sourceType: 'default'
  };
}

function normalizeMetodeMode(val) {
  if (val == null || val === '') return null;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (['full_cat', 'fullcat', 'cat', 'cat_only', 'hanya_cat'].includes(s)) return 'full_cat';
    if (['non_cat', 'noncat', 'skb_tambahan', 'skb_non_cat', 'ada_non_cat', 'tambahan'].includes(s)) return 'non_cat';
    if (['mixed', 'campuran', 'sebagian'].includes(s)) return 'mixed';
    if (['unknown', 'belum', 'cek'].includes(s)) return 'unknown';
  }
  return null;
}

function resolveMetodeFromApi({ row, rek, dict, instansiName }) {
  const fallbackLink = getOfficialLinkFromTahapan(rek);
  // 1. Dedicated API metode payload (if ever attached)
  const apiInst = window.__CASN_METODE_API__?.instansi?.[instansiName];
  // 2. Row-level fields from future /api/formasi schema
  const rawRowMode = row
    ? (normalizeMetodeMode(row.metode)
      || (row.m != null && dict?.metode ? normalizeMetodeMode(dict.metode[row.m]) : null)
      || (row.fullCat === true || row.isFullCat === true ? 'full_cat' : null)
      || (row.nonCat === true || row.skbNonCat === true || row.hasNonCat === true ? 'non_cat' : null)
      || (row.fullCat === false ? 'non_cat' : null))
    : null;
  // 3. Dict / instansi-level field from future /api/formasi schema
  const dictInstRaw = row && dict?.instansiMetode ? dict.instansiMetode[row.i] : null;
  const dictInstMode = typeof dictInstRaw === 'object' && dictInstRaw !== null
    ? normalizeMetodeMode(dictInstRaw.mode || dictInstRaw.metode)
    : normalizeMetodeMode(dictInstRaw);
  // 4. Recruitment-level fields from future /api/tahapan schema
  const rekMode = rek
    ? (normalizeMetodeMode(rek.metode)
      || (rek.fullCat === true || rek.isFullCat === true ? 'full_cat' : null)
      || (rek.nonCat === true || rek.skbNonCat === true || rek.hasNonCat === true ? 'non_cat' : null)
      || (rek.fullCat === false ? 'non_cat' : null))
    : null;

  const mode = normalizeMetodeMode(apiInst?.mode) || rawRowMode || dictInstMode || rekMode;
  if (!mode || mode === 'unknown') return null;

  const meta = METODE_META[mode] || METODE_META.unknown;
  const sumber = normalizeExternalUrl(apiInst?.sumber || dictInstRaw?.sumber || rek?.sumber) || fallbackLink;
  const catatan = apiInst?.catatan || dictInstRaw?.catatan || rek?.catatan || row?.metodeCatatan
    || (mode === 'full_cat'
      ? 'Terdeteksi otomatis dari API: Full CAT BKN.'
      : (mode === 'non_cat'
        ? 'Terdeteksi otomatis dari API: Terdapat tes tambahan Non-CAT.'
        : 'Terdeteksi otomatis dari API: Sebagian jabatan memiliki tes Non-CAT.'));

  return {
    mode,
    ...meta,
    catatan,
    sumber,
    sourceType: 'api'
  };
}

function resolveMetodeInfo({ row, instansiName, jabatanName, rek, dict }) {
  const cfg = store.metodeConfig?.instansi?.[instansiName];
  const apiResolved = resolveMetodeFromApi({ row, rek, dict: dict || store.dict, instansiName });
  const fallback = resolveMetodeFromTahapan(rek);
  const cfgSumber = cfg ? normalizeExternalUrl(cfg.sumber) : null;

  if (cfg && ['full_cat', 'non_cat', 'mixed'].includes(cfg.mode)) {
    let effMode = cfg.mode;
    if (effMode === 'mixed' && Array.isArray(cfg.jabatanNonCat) && cfg.jabatanNonCat.length > 0 && jabatanName) {
      const jabLower = jabatanName.toLowerCase();
      const hitNonCat = cfg.jabatanNonCat.some(pat => pat && jabLower.includes(String(pat).toLowerCase()));
      effMode = hitNonCat ? 'non_cat' : (cfg.nonMatchMode || 'full_cat');
    }
    const meta = METODE_META[effMode] || METODE_META.unknown;
    return {
      mode: effMode,
      ...meta,
      catatan: cfg.catatan || (effMode === 'full_cat' ? 'Full CAT BKN (berdasarkan pengumuman instansi).' : 'Terdapat tes tambahan Non-CAT (berdasarkan pengumuman instansi).'),
      sumber: cfgSumber || apiResolved?.sumber || fallback.sumber,
      nomorPengumuman: cfg.nomorPengumuman || '',
      skbItems: Array.isArray(cfg.skbItems) ? cfg.skbItems : [],
      skbGroups: Array.isArray(cfg.skbGroups) ? cfg.skbGroups : [],
      syaratKhusus: Array.isArray(cfg.syaratKhusus) ? cfg.syaratKhusus : [],
      sourceType: 'curated'
    };
  }

  if (apiResolved) {
    return {
      ...apiResolved,
      sumber: cfgSumber || apiResolved.sumber,
      nomorPengumuman: cfg?.nomorPengumuman || '',
      skbItems: [],
      skbGroups: [],
      syaratKhusus: Array.isArray(cfg?.syaratKhusus) ? cfg.syaratKhusus : []
    };
  }

  const portalFallback = store.portalByInstansi?.get(normInstKey(instansiName));
  const portalLink = portalFallback?.pdfInfo?.viewUrl || portalFallback?.casnUrl || portalFallback?.portalUrl || null;

  return {
    ...fallback,
    catatan: (cfg && cfg.catatan) ? cfg.catatan : fallback.catatan,
    sumber: cfgSumber || fallback.sumber || portalLink,
    nomorPengumuman: cfg?.nomorPengumuman || '',
    skbItems: Array.isArray(cfg?.skbItems) ? cfg.skbItems : [],
    skbGroups: Array.isArray(cfg?.skbGroups) ? cfg.skbGroups : [],
    syaratKhusus: Array.isArray(cfg?.syaratKhusus) ? cfg.syaratKhusus : []
  };
}

function getRowMetode(r) {
  if (!r) return { mode: 'unknown', ...METODE_META.unknown, catatan: '', sumber: null, sourceType: 'default' };
  const instansiName = store.dict?.instansi?.[r.i] || '';
  const jabatanName = store.dict?.jabatan?.[r.j] || '';
  const rek = getRelatedTahapan(r);
  return resolveMetodeInfo({ row: r, instansiName, jabatanName, rek, dict: store.dict });
}

function getRekMetode(rek) {
  if (!rek) return { mode: 'unknown', ...METODE_META.unknown, catatan: '', sumber: null, sourceType: 'default' };
  return resolveMetodeInfo({ row: null, instansiName: rek.instansi || '', jabatanName: '', rek, dict: store.dict });
}

function isSltaOnlyTokens(gpTokens) {
  return Array.isArray(gpTokens) && gpTokens.length > 0 && gpTokens.every(tok => /^SLTA\b/i.test(String(tok || '').trim()));
}

function resolveAkreditasiInfo({ row, instansiName, jenisName, gpTokens, hasCumLaudeReq }) {
  const cfg = store.metodeConfig?.instansi?.[instansiName];
  const akrCfg = cfg?.akreditasi || null;
  const rujukan = akrCfg?.rujukan || (cfg?.nomorPengumuman ? `Pengumuman No. ${cfg.nomorPengumuman}` : '');
  const sumber = normalizeExternalUrl(cfg?.sumber);

  if (isSltaOnlyTokens(gpTokens)) {
    return {
      mode: 'tanpa_akreditasi',
      ...AKREDITASI_META.tanpa_akreditasi,
      verifiedBy: 'pdf_2026',
      rujukan: rujukan || 'Persyaratan SSCASN BKN 2026',
      catatan: 'Formasi jenjang SLTA/SMA/SMK sederajat tidak memerlukan akreditasi perguruan tinggi (cukup ijazah terdaftar Kemendikdasmen/Kemenag).',
      sumber
    };
  }

  const isCumLaude = Boolean(hasCumLaudeReq) || /lulusan\s+terbaik|cum\s*laude/i.test(String(jenisName || ''));
  if (isCumLaude) {
    return {
      mode: 'min_a',
      ...AKREDITASI_META.min_a,
      verifiedBy: 'pdf_2026',
      rujukan: rujukan || 'Persyaratan SSCASN BKN 2026',
      catatan: 'Formasi Lulusan Terbaik (Cum Laude) wajib berasal dari Perguruan Tinggi terakreditasi A/Unggul dan Program Studi terakreditasi A/Unggul pada saat kelulusan.',
      sumber
    };
  }

  const byJenisMode = jenisName && akrCfg?.byJenis ? akrCfg.byJenis[jenisName] : null;
  const rawMode = byJenisMode || akrCfg?.default || 'unknown';
  const mode = AKREDITASI_META[rawMode] ? rawMode : 'unknown';

  let catatan = akrCfg?.catatan || 'Cek pengumuman resmi instansi untuk kepastian syarat peringkat akreditasi PT/Prodi.';
  if (byJenisMode === 'terakreditasi' && mode === 'terakreditasi' && akrCfg?.default === 'min_b') {
    catatan = `Khusus jalur ${jenisName}: hanya mensyaratkan PT & Prodi terakreditasi BAN-PT/LAM tanpa peringkat minimal (berbeda dari formasi Umum/Disabilitas yang wajib min. B).`;
  }

  return {
    mode,
    ...AKREDITASI_META[mode],
    verifiedBy: akrCfg?.verifiedBy || 'belum_terverifikasi',
    rujukan,
    catatan,
    sumber
  };
}

function getRowAkreditasi(r) {
  if (!r) return { mode: 'unknown', ...AKREDITASI_META.unknown, verifiedBy: 'belum_terverifikasi', rujukan: '', catatan: '', sumber: null };
  const instansiName = store.dict?.instansi?.[r.i] || '';
  const jenisName = store.dict?.jenis?.[r.jf] || '';
  return resolveAkreditasiInfo({
    row: r,
    instansiName,
    jenisName,
    gpTokens: r._gpTokens,
    hasCumLaudeReq: r._hasCumLaudeReq
  });
}

function getInstansiAkreditasi(instansiName) {
  const cfg = store.metodeConfig?.instansi?.[instansiName];
  const akrCfg = cfg?.akreditasi || null;
  const rawMode = akrCfg?.default || 'unknown';
  const mode = AKREDITASI_META[rawMode] ? rawMode : 'unknown';
  return {
    mode,
    ...AKREDITASI_META[mode],
    byJenis: akrCfg?.byJenis || null,
    verifiedBy: akrCfg?.verifiedBy || 'belum_terverifikasi',
    rujukan: akrCfg?.rujukan || (cfg?.nomorPengumuman ? `Pengumuman No. ${cfg.nomorPengumuman}` : ''),
    catatan: akrCfg?.catatan || 'Cek pengumuman resmi instansi untuk kepastian syarat peringkat akreditasi PT/Prodi.',
    sumber: normalizeExternalUrl(cfg?.sumber)
  };
}

async function loadAllData() {
  await Promise.all([
    window.__CASN_FORMASI__ ? Promise.resolve(true) : loadDataScript('./data/formasi.js', true),
    window.__CASN_TAHAPAN__ ? Promise.resolve(true) : loadDataScript('./data/tahapan.js', false),
    window.__CASN_UPDATES__ ? Promise.resolve(true) : loadDataScript('./data/updates.js', false),
    window.__CASN_METODE__ ? Promise.resolve(true) : loadDataScript('./data/metode-seleksi.js', false),
    window.__CASN_PORTALS__ ? Promise.resolve(true) : loadDataScript('./data/portal-instansi.js', false),
    window.__CASN_PELAMAR__ ? Promise.resolve(true) : loadDataScript('./data/pelamar-bkn.js', false),
    window.__CASN_INSTANSI_RESMI__ ? Promise.resolve(true) : loadDataScript('./data/instansi-resmi.js', false)
  ]);

  const data = window.__CASN_FORMASI__;
  if (!data || !Array.isArray(data.rows)) throw new Error('Data formasi tidak ditemukan di ./data/formasi.js');

  store.instansiResmi = normalizeInstansiResmi(window.__CASN_INSTANSI_RESMI__) || INSTANSI_RESMI_CPNS_2026;

  store.fetchedAt = data.fetchedAt;
  store.dict = data.dict;
  store.lokasiInfo = data.lokasiInfo || [];

  store.tahapan = [];
  store.tahapanByRekId = new Map();
  if (window.__CASN_TAHAPAN__ && Array.isArray(window.__CASN_TAHAPAN__.rekrutmen)) {
    store.tahapan = window.__CASN_TAHAPAN__.rekrutmen.filter(t => t && t.pengadaan === 'CPNS');
    for (const rek of store.tahapan) {
      if (rek.rekrutmenId) store.tahapanByRekId.set(rek.rekrutmenId, rek);
    }
  }
  if (window.__CASN_UPDATES__) {
    store.updates = window.__CASN_UPDATES__;
  }
  store.metodeConfig = window.__CASN_METODE__ || null;
  store.pelamarData = window.__CASN_PELAMAR__ || null;
  store.pelamarByInstansi = new Map();
  if (store.pelamarData && store.pelamarData.instansi && typeof store.pelamarData.instansi === 'object') {
    for (const [name, info] of Object.entries(store.pelamarData.instansi)) {
      if (!info || typeof info !== 'object') continue;
      store.pelamarByInstansi.set(normInstKey(name), {
        instansi: name,
        pelamar: Number(info.pelamar) || 0,
        submit: Number(info.submit) || 0,
        asOf: store.pelamarData.asOf || null,
        asOfLabel: store.pelamarData.asOfLabel || '',
        source: store.pelamarData.source || 'BKN (@BKNgoid)'
      });
    }
  }

  const { instansi, jabatan, lokasi, pengadaan, jenis, events, persyaratan } = data.dict;
  const cpnsIdx = Array.isArray(pengadaan) ? pengadaan.indexOf('CPNS') : -1;
  store.cpnsPengIdx = cpnsIdx;
  const sourceRows = cpnsIdx >= 0 ? data.rows.filter(r => r.p === cpnsIdx) : [];

  // Map latest changed update instansi indices
  store.latestUpdatedInstansi = new Set();
  store.latestUpdateMeta = null;
  const latestChanged = (store.updates?.updates || []).find(
    u => u && u.status === 'changed' && Array.isArray(u.instansiChanges) && u.instansiChanges.length
  );
  if (latestChanged) {
    const names = [];
    for (const ic of latestChanged.instansiChanges) {
      if (ic.baru || (ic.formasi || 0) > 0 || (ic.rowsDelta || 0) > 0) {
        const idx = instansi.indexOf(ic.instansi);
        if (idx >= 0) store.latestUpdatedInstansi.add(idx);
        names.push(ic.instansi);
      }
    }
    if (store.latestUpdatedInstansi.size > 0) {
      store.latestUpdateMeta = { at: latestChanged.at, instansiNames: names };
    }
  }

  // Precompute TOEFL/Bahasa requirements, Cum Laude A/Unggul reqs, universal document categories, & structured requirement badges
  const toeflReqSet = new Set();
  const cumLaudeReqSet = new Set();
  store.reqBadgesByIdx = [];
  store.reqCategoryByIdx = (persyaratan || []).map((text, idx) => {
    const clean = stripHtmlTags(text);
    if (TOEFL_REQ_REGEX.test(clean)) toeflReqSet.add(idx);
    if (/cum\s*laude|akreditasi[^.]*a\/unggul/i.test(clean)) cumLaudeReqSet.add(idx);
    store.reqBadgesByIdx[idx] = extractReqBadgesFromText(clean);
    return getReqDocCategory(clean);
  });

  const disJenisSet = new Set();
  (jenis || []).forEach((jName, idx) => {
    if (/disabil/i.test(String(jName || ''))) disJenisSet.add(idx);
  });
  const instCatByIdx = (instansi || []).map(name => getInstansiCategory(name));
  const jenisCounts = new Array((jenis || []).length).fill(0);
  const metodeCounts = { full_cat: 0, non_cat: 0, mixed: 0, unknown: 0 };
  const akreditasiCounts = { tanpa_akreditasi: 0, terakreditasi: 0, bebas_peringkat: 0, min_b: 0, min_a: 0, unknown: 0 };
  let disFormasi = 0;
  let disKebutuhan = 0;

  const gpTokenSet = new Set();
  const kabBuckets = new Map();
  let totalKeb = 0;

  // Derive clean Kabupaten/Kota labels from lokasiInfo + dict.lokasi
  for (let i = 0; i < store.lokasiInfo.length; i++) {
    const lInfo = store.lokasiInfo[i];
    if (!lInfo || typeof lInfo.kab !== 'number' || lInfo.kab < 0) continue;
    const kId = lInfo.kab;
    if (!kabBuckets.has(kId)) {
      kabBuckets.set(kId, { id: kId, prov: typeof lInfo.prov === 'number' ? lInfo.prov : -1, names: [] });
    }
    if (lokasi[i]) kabBuckets.get(kId).names.push(lokasi[i]);
  }

  store.kabMap = new Map();
  for (const [kId, bucket] of kabBuckets.entries()) {
    store.kabMap.set(kId, {
      id: kId,
      prov: bucket.prov,
      name: deriveKabLabel(bucket.names)
    });
  }
  store.kabList = [...store.kabMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));

  const instStatsAgg = new Map();
  const activeEventSet = new Set();
  const activeKabSet = new Set();
  store.rowMap = new Map();
  store.rowsByGroup = new Map();
  store.rows = sourceRows.map((r) => {
    totalKeb += r.n || 0;
    if (typeof r.e === 'number' && r.e >= 0) activeEventSet.add(r.e);
    if (r.jf >= 0 && r.jf < jenisCounts.length) jenisCounts[r.jf]++;
    const isDisabilitas = disJenisSet.has(r.jf);
    if (isDisabilitas) {
      disFormasi++;
      disKebutuhan += r.n || 0;
    }

    const gpTokens = r.gp ? r.gp.split('|').map(s => s.trim()).filter(Boolean) : [];
    for (const tok of gpTokens) gpTokenSet.add(tok);

    const lInfo = store.lokasiInfo[r.l];
    const prov = lInfo && typeof lInfo.prov === 'number' && lInfo.prov >= 0 && lInfo.prov < PROVINCES.length ? lInfo.prov : -1;
    const kab = lInfo && typeof lInfo.kab === 'number' && lInfo.kab >= 0 ? lInfo.kab : -1;
    const provName = prov >= 0 ? PROVINCES[prov] : 'Pusat Nasional';
    const kabName = kab >= 0 ? (store.kabMap.get(kab)?.name || '') : '';
    if (kab >= 0) activeKabSet.add(kab);
    const gMin = r.g ? (r.g[0] || 0) : 0;
    const gMax = r.g ? (r.g[1] || r.g[0] || 0) : 0;
    const hasToefl = Array.isArray(r.req) && r.req.some(([reqIdx]) => toeflReqSet.has(reqIdx));
    const hasCumLaudeReq = Array.isArray(r.req) && r.req.some(([reqIdx]) => cumLaudeReqSet.has(reqIdx));
    const akrInfo = resolveAkreditasiInfo({
      row: r,
      instansiName: instansi[r.i] || '',
      jenisName: jenis[r.jf] || '',
      gpTokens,
      hasCumLaudeReq
    });
    if (akreditasiCounts[akrInfo.mode] != null) akreditasiCounts[akrInfo.mode]++;
    if (akrInfo.mode === 'tanpa_akreditasi' || akrInfo.mode === 'terakreditasi') akreditasiCounts.bebas_peringkat++;

    // Structured requirement badges strictly derived from valid SSCASN dict.persyaratan & r.str
    const reqBadges = [];
    const seenBadge = new Set();
    if (r.str) {
      seenBadge.add('str');
      reqBadges.push({ code: 'str', label: 'Wajib STR', tone: 'rose' });
    }
    if (Array.isArray(r.req)) {
      for (let k = 0; k < r.req.length; k++) {
        const list = store.reqBadgesByIdx[r.req[k][0]];
        if (!list) continue;
        for (let b = 0; b < list.length; b++) {
          const item = list[b];
          if (seenBadge.has(item.code)) continue;
          seenBadge.add(item.code);
          reqBadges.push(item);
        }
      }
    }

    const rek = (r.r && store.tahapanByRekId.get(r.r))
      || store.tahapan.find(t => t.instansi === instansi[r.i] && t.pengadaan === pengadaan[r.p])
      || store.tahapan.find(t => t.instansi === instansi[r.i])
      || null;
    const metInfo = resolveMetodeInfo({
      row: r,
      instansiName: instansi[r.i] || '',
      jabatanName: jabatan[r.j] || '',
      rek,
      dict: data.dict
    });
    if (metodeCounts[metInfo.mode] != null) metodeCounts[metInfo.mode]++;

    // Aggregate per-instansi rich summary stats
    let agg = instStatsAgg.get(r.i);
    if (!agg) {
      agg = {
        instIdx: r.i,
        name: instansi[r.i] || '',
        category: instCatByIdx[r.i] || 'lembaga',
        formasi: 0,
        kebutuhan: 0,
        jabSet: new Set(),
        locSet: new Set(),
        pengSet: new Set(),
        disFormasi: 0,
        disKebutuhan: 0,
        gMin: 0,
        gMax: 0,
        badgeCounts: new Map()
      };
      instStatsAgg.set(r.i, agg);
    }
    agg.formasi++;
    agg.kebutuhan += r.n || 0;
    agg.jabSet.add(r.j);
    agg.locSet.add(r.l);
    if (pengadaan[r.p]) agg.pengSet.add(pengadaan[r.p]);
    if (isDisabilitas) {
      agg.disFormasi++;
      agg.disKebutuhan += r.n || 0;
    }
    if (gMin > 0 && (agg.gMin === 0 || gMin < agg.gMin)) agg.gMin = gMin;
    if (gMax > agg.gMax) agg.gMax = gMax;
    for (const bd of reqBadges) {
      const prev = agg.badgeCounts.get(bd.code);
      if (prev) prev.count++;
      else agg.badgeCounts.set(bd.code, { ...bd, count: 1 });
    }

    // Precompute lowercase searchable string for instant client filtering
    const searchStr = [
      jabatan[r.j] || '',
      instansi[r.i] || '',
      lokasi[r.l] || '',
      provName,
      kabName,
      pengadaan[r.p] || '',
      jenis[r.jf] || '',
      r.gp || '',
      events[r.e]?.nama || '',
      metInfo.label,
      reqBadges.map(x => x.label).join(' ')
    ].join(' ').toLowerCase();

    const enriched = {
      ...r,
      _prov: prov,
      _kab: kab,
      _gpTokens: gpTokens,
      _gMin: gMin,
      _gMax: gMax,
      _hasToefl: hasToefl,
      _hasCumLaudeReq: hasCumLaudeReq,
      _akreditasi: akrInfo.mode,
      _isDisabilitas: isDisabilitas,
      _instCat: instCatByIdx[r.i] || 'lembaga',
      _reqBadges: reqBadges,
      _metode: metInfo.mode,
      _search: searchStr
    };
    store.rowMap.set(r.id, enriched);
    const gk = `${r.i}:${r.j}`;
    if (!store.rowsByGroup.has(gk)) store.rowsByGroup.set(gk, []);
    store.rowsByGroup.get(gk).push(enriched);
    return enriched;
  });

  store.totalKebutuhan = totalKeb;
  store.jenisCounts = jenisCounts;
  store.metodeCounts = metodeCounts;
  store.akreditasiCounts = akreditasiCounts;
  store.disabilitasStats = { formasi: disFormasi, kebutuhan: disKebutuhan };
  store.jenjangList = sortJenjangTokens(gpTokenSet);
  store.activeInstansiIdx = [...instStatsAgg.keys()].sort((a, b) => a - b);
  store.activeEventIdx = [...activeEventSet].sort((a, b) => a - b);
  store.kabList = store.kabList.filter(k => activeKabSet.has(k.id));

  store.instansiStatsByIdx = new Map();
  for (const [idx, agg] of instStatsAgg.entries()) {
    const pel = store.pelamarByInstansi.get(normInstKey(agg.name)) || null;
    const rasio = pel && agg.kebutuhan > 0 ? (pel.pelamar / agg.kebutuhan) : null;
    const submitPct = pel && pel.pelamar > 0 ? Math.round((pel.submit / pel.pelamar) * 1000) / 10 : 0;
    const topReqBadges = [...agg.badgeCounts.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    store.instansiStatsByIdx.set(idx, {
      instIdx: idx,
      name: agg.name,
      category: agg.category,
      formasi: agg.formasi,
      kebutuhan: agg.kebutuhan,
      jabatanCount: agg.jabSet.size,
      lokasiCount: agg.locSet.size,
      pengadaanList: [...agg.pengSet],
      disFormasi: agg.disFormasi,
      disKebutuhan: agg.disKebutuhan,
      gMin: agg.gMin,
      gMax: agg.gMax,
      topReqBadges,
      pelamar: pel ? { ...pel, rasio, submitPct } : null
    });
  }

  buildInstansiDirectory();

  store.meta = await loadOptionalMeta({
    fetchedAt: data.fetchedAt,
    rows: store.rows.length,
    kebutuhan: totalKeb,
    instansi: instansi.length,
    tahapanFetchedAt: window.__CASN_TAHAPAN__?.fetchedAt || null
  });

  store.loaded = true;

  const validCompareIds = store.compareIds.filter(id => store.rowMap.has(id));
  if (validCompareIds.length !== store.compareIds.length) {
    store.compareIds = validCompareIds;
    saveLS('compareIds', store.compareIds);
  }
  sanitizeStateAgainstData();
}

function normInstKey(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function collectTahapanLinksForInstansi(instansiName) {
  const seen = new Set();
  const docs = [];
  if (!instansiName) return docs;
  const target = normInstKey(instansiName);
  for (const rek of store.tahapan || []) {
    if (normInstKey(rek.instansi) !== target) continue;
    for (const s of rek.tahapan || []) {
      const url = normalizeExternalUrl(s.link);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      docs.push({
        url,
        label: s.nama || 'Pengumuman',
        pengadaan: rek.pengadaan || '',
        event: rek.event || '',
        pdf: getPdfActionInfo(url)
      });
    }
  }
  return docs;
}

function buildInstansiDirectory() {
  const dictInst = store.dict?.instansi || [];
  const dictPeng = store.dict?.pengadaan || [];

  // Aggregate live stats per dict.instansi index
  const statsByIdx = new Map();
  for (let i = 0; i < store.rows.length; i++) {
    const r = store.rows[i];
    let st = statsByIdx.get(r.i);
    if (!st) {
      st = { formasi: 0, kebutuhan: 0, gMin: 0, gMax: 0, pengSet: new Set() };
      statsByIdx.set(r.i, st);
    }
    st.formasi++;
    st.kebutuhan += r.n || 0;
    if (r._gMin > 0 && (st.gMin === 0 || r._gMin < st.gMin)) st.gMin = r._gMin;
    if (r._gMax > st.gMax) st.gMax = r._gMax;
    if (dictPeng[r.p]) st.pengSet.add(dictPeng[r.p]);
  }

  const findDictIdx = (entry) => {
    const candidates = [entry.name, entry.short, ...(entry.aliases || [])].filter(Boolean).map(normInstKey);
    for (let i = 0; i < dictInst.length; i++) {
      const k = normInstKey(dictInst[i]);
      if (candidates.includes(k)) return i;
    }
    for (let i = 0; i < dictInst.length; i++) {
      const k = normInstKey(dictInst[i]);
      if (candidates.some(c => c.length >= 6 && (k.includes(c) || c.includes(k)))) return i;
    }
    return -1;
  };

  const curated = Array.isArray(window.__CASN_PORTALS__?.instansi) ? window.__CASN_PORTALS__.instansi : [];
  const matchedDictIndices = new Set();
  const dir = [];

  const createEntry = (raw, instIdx) => {
    const officialName = instIdx >= 0 ? dictInst[instIdx] : raw.name;
    const shortName = raw.short || officialName;
    const st = instIdx >= 0 ? statsByIdx.get(instIdx) : null;
    const tahapanDocs = collectTahapanLinksForInstansi(officialName);
    const metodeSumber = normalizeExternalUrl(store.metodeConfig?.instansi?.[officialName]?.sumber);

    const portalUrl = normalizeExternalUrl(raw.portal);
    let casnUrl = normalizeExternalUrl(raw.casnUrl);
    if (casnUrl && portalUrl && casnUrl.replace(/\/+$/, '') === portalUrl.replace(/\/+$/, '')) {
      casnUrl = null;
    }

    // Grabbed direct PDFs from data/portal-instansi.js (populated by scripts/sync-pdfs.mjs)
    const pdfs = [];
    const seenPdf = new Set();
    const pushPdf = (item) => {
      const viewUrl = normalizeExternalUrl(item?.url);
      const downloadUrl = normalizeExternalUrl(item?.downloadUrl);
      const key = (downloadUrl || viewUrl || '').replace(/\/+$/, '');
      if (!viewUrl || !key || seenPdf.has(key)) return;
      seenPdf.add(key);
      pdfs.push({
        title: String(item.title || `Pengumuman CASN 2026 — ${shortName}`).trim(),
        url: viewUrl,
        downloadUrl: downloadUrl || null,
        kind: item.kind === 'drive_folder' ? 'drive_folder' : 'pdf'
      });
    };
    if (Array.isArray(raw.pdfs)) {
      for (const p of raw.pdfs) pushPdf(p);
    }
    // Also merge any direct PDF/Drive links discovered from tahapan.js if not already included
    for (const d of tahapanDocs) {
      if (d.pdf.kind === 'direct_pdf' || d.pdf.kind === 'drive_folder') {
        pushPdf({
          title: d.label ? `${d.label} (${d.pengadaan || 'CASN 2026'})` : `Pengumuman CASN 2026 — ${shortName}`,
          url: d.pdf.viewUrl,
          downloadUrl: d.pdf.directDownloadUrl,
          kind: d.pdf.kind === 'drive_folder' ? 'drive_folder' : 'pdf'
        });
      }
    }

    const bestTahapanPage = tahapanDocs[0];
    const announcementUrl = normalizeExternalUrl(raw.pdfUrl)
      || bestTahapanPage?.url
      || (metodeSumber && metodeSumber !== portalUrl ? metodeSumber : null);

    const firstPdf = pdfs[0] || null;
    const pdfInfo = firstPdf
      ? {
          kind: firstPdf.kind === 'drive_folder' ? 'drive_folder' : 'direct_pdf',
          viewUrl: firstPdf.url,
          directDownloadUrl: firstPdf.downloadUrl,
          label: firstPdf.kind === 'drive_folder' ? 'Folder PDF Resmi' : 'Unduh PDF Pengumuman'
        }
      : getPdfActionInfo(announcementUrl);

    return {
      id: normInstKey(officialName).replace(/\s+/g, '-'),
      instIdx,
      short: shortName,
      name: officialName,
      aliases: raw.aliases || [],
      portalUrl,
      portalHost: formatCleanHost(portalUrl),
      casnUrl,
      casnHost: formatCleanHost(casnUrl),
      announcementUrl,
      pdfs,
      pdfInfo,
      tahapanDocs,
      formasiCount: st?.formasi || 0,
      kebutuhanCount: st?.kebutuhan || 0,
      gajiMin: st?.gMin || 0,
      gajiMax: st?.gMax || 0,
      pengadaanList: st ? [...st.pengSet] : [],
      isLatestUpdate: instIdx >= 0 && store.latestUpdatedInstansi.has(instIdx)
    };
  };

  const resmiCfg = store.instansiResmi || INSTANSI_RESMI_CPNS_2026;
  const resmiNames = [
    ...resmiCfg.kementerian,
    ...resmiCfg.lembaga
  ];
  const resmiKeys = new Set(resmiNames.map(normInstKey));
  const isResmi = (entry) => {
    const keys = [entry.name, entry.short, ...(entry.aliases || [])].filter(Boolean).map(normInstKey);
    return keys.some(k => resmiKeys.has(k));
  };

  for (const item of curated) {
    const instIdx = findDictIdx(item);
    if (instIdx >= 0) matchedDictIndices.add(instIdx);
    const entry = createEntry(item, instIdx);
    entry.isResmi = isResmi(entry);
    if (!entry.isResmi && entry.formasiCount === 0) continue;
    dir.push(entry);
  }

  // Auto-include any newly synced instansi from formasi.js not yet in portal-instansi.js
  for (let i = 0; i < dictInst.length; i++) {
    if (matchedDictIndices.has(i)) continue;
    const name = dictInst[i];
    const badge = getInstansiBadge(i, name);
    const entry = createEntry({ short: badge.abbr, name, aliases: [], portal: '', casnUrl: '', pdfUrl: '' }, i);
    entry.isResmi = isResmi(entry);
    if (!entry.isResmi && entry.formasiCount === 0) continue;
    dir.push(entry);
  }

  const presentKeys = new Set(dir.map(e => normInstKey(e.name)));
  for (const name of resmiNames) {
    const key = normInstKey(name);
    if (presentKeys.has(key)) continue;
    const instIdx = dictInst.findIndex(d => normInstKey(d) === key);
    const badge = getInstansiBadge(instIdx, name);
    const entry = createEntry({ short: badge.abbr, name, aliases: [], portal: '', casnUrl: '', pdfUrl: '' }, instIdx);
    entry.isResmi = true;
    dir.push(entry);
    presentKeys.add(key);
  }

  // Sort: active formasi first (by kebutuhan desc), then portal-ready upcoming instansi alphabetically
  dir.sort((a, b) => {
    const aAct = a.formasiCount > 0 ? 1 : 0;
    const bAct = b.formasiCount > 0 ? 1 : 0;
    if (aAct !== bAct) return bAct - aAct;
    if (aAct && b.kebutuhanCount !== a.kebutuhanCount) return b.kebutuhanCount - a.kebutuhanCount;
    return a.short.localeCompare(b.short, 'id');
  });

  store.portalDirectory = dir;
  store.instansiResmiStats = {
    total: resmiNames.length,
    aktif: dir.filter(e => e.isResmi && e.formasiCount > 0).length,
    menunggu: dir.filter(e => e.isResmi && e.formasiCount === 0).map(e => e.short)
  };
  store.portalByInstansi = new Map();
  for (const entry of dir) {
    if (entry.instIdx >= 0) store.portalByInstansi.set(entry.instIdx, entry);
    store.portalByInstansi.set(normInstKey(entry.name), entry);
    store.portalByInstansi.set(normInstKey(entry.short), entry);
  }
}

function getInstansiPortal(idxOrName) {
  if (typeof idxOrName === 'number') {
    return store.portalByInstansi.get(idxOrName) || null;
  }
  return store.portalByInstansi.get(normInstKey(idxOrName)) || null;
}

function getInstansiPelamar(idxOrName) {
  let name = '';
  let idx = -1;
  if (typeof idxOrName === 'number') {
    idx = idxOrName;
    name = store.dict?.instansi?.[idx] || '';
  } else {
    name = String(idxOrName || '');
    idx = store.dict?.instansi ? store.dict.instansi.indexOf(name) : -1;
  }
  if (idx >= 0 && store.instansiStatsByIdx.has(idx)) {
    return store.instansiStatsByIdx.get(idx).pelamar;
  }
  const raw = store.pelamarByInstansi.get(normInstKey(name));
  if (!raw) return null;
  const submitPct = raw.pelamar > 0 ? Math.round((raw.submit / raw.pelamar) * 1000) / 10 : 0;
  return { ...raw, rasio: null, submitPct };
}

function getInstansiStats(instIdx) {
  const idx = Number(instIdx);
  if (!Number.isInteger(idx) || idx < 0) return null;
  const st = store.instansiStatsByIdx.get(idx);
  if (!st) return null;
  const name = st.name;
  const portal = getInstansiPortal(idx) || getInstansiPortal(name);
  const rek = store.tahapan.find(t => t.instansi === name && t.pengadaan === 'CPNS')
    || store.tahapan.find(t => t.instansi === name)
    || null;
  const metode = resolveMetodeInfo({ row: null, instansiName: name, jabatanName: '', rek, dict: store.dict });
  const akreditasi = getInstansiAkreditasi(name);
  return { ...st, portal, metode, akreditasi };
}

function rowMatchesBaseFilters(r, f, effUsia, effMinGaji, effMaxGaji, tokens, dict) {
  if (f.event !== '' && r.e !== Number(f.event)) return false;
  if (f.pengadaan !== '' && r.p !== Number(f.pengadaan)) return false;
  if (f.jenis !== '' && r.jf !== Number(f.jenis)) return false;
  if (f.onlyDisabilitas && !r._isDisabilitas) return false;
  if (f.instCat && f.instCat !== 'all' && r._instCat !== f.instCat) return false;
  if (f.instansi !== '' && r.i !== Number(f.instansi)) return false;
  if (f.jab !== '' && r.j !== Number(f.jab)) return false;
  if (f.prov !== '') {
    if (f.prov === '-1') {
      if (r._prov !== -1) return false;
    } else if (f.includePusat) {
      if (r._prov !== Number(f.prov) && r._prov !== -1) return false;
    } else if (r._prov !== Number(f.prov)) {
      return false;
    }
  }
  if (f.kab !== '' && r._kab !== Number(f.kab)) return false;
  if (f.gp !== '' && !r._gpTokens.includes(f.gp) && r.gp !== f.gp) return false;
  if (f.strMode === 'no' && r.str) return false;
  if (f.strMode === 'yes' && !r.str) return false;
  if (f.toeflMode === 'no' && r._hasToefl) return false;
  if (f.toeflMode === 'yes' && !r._hasToefl) return false;
  if (f.akreditasi && f.akreditasi !== 'all') {
    if (f.akreditasi === 'bebas_peringkat') {
      if (r._akreditasi !== 'tanpa_akreditasi' && r._akreditasi !== 'terakreditasi') return false;
    } else if (r._akreditasi !== f.akreditasi) {
      return false;
    }
  }
  if (f.onlyLatestUpdate && !store.latestUpdatedInstansi.has(r.i)) return false;
  if (f.metode && f.metode !== 'all' && r._metode !== f.metode) return false;
  if (f.onlyWithSalary && !r.g) return false;

  if (effMinGaji != null && !Number.isNaN(effMinGaji) && effMinGaji > 0) {
    if (!r.g || r._gMax < effMinGaji) return false;
  }
  if (effMaxGaji != null && !Number.isNaN(effMaxGaji) && effMaxGaji > 0) {
    if (!r.g || r._gMax > effMaxGaji) return false;
  }

  if (effUsia != null && !Number.isNaN(effUsia) && effUsia > 0) {
    if (r.u && (effUsia < r.u[0] || effUsia > r.u[1])) return false;
  }

  if (tokens.length > 0) {
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      if (r._search.includes(tok)) continue;
      let jurHit = false;
      if (r.jur && r.jur.length > 0) {
        for (let k = 0; k < r.jur.length; k++) {
          if (dict.jurusan[r.jur[k]].toLowerCase().includes(tok)) {
            jurHit = true;
            break;
          }
        }
      }
      if (!jurHit) return false;
    }
  }

  return true;
}

function getFilteredRowsWithMeta() {
  const f = store.filters;
  const dict = store.dict;
  const { effJur, effUsia, effMinGaji, effMaxGaji, effToeflMode, effMetode } = getEffectiveFilters();
  const fEff = { ...f, toeflMode: effToeflMode, metode: effMetode };

  const tokens = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hasJurFilter = effJur.size > 0;

  const out = [];
  let hiddenNoJurCount = 0;

  for (let idx = 0; idx < store.rows.length; idx++) {
    const r = store.rows[idx];
    if (!rowMatchesBaseFilters(r, fEff, effUsia, effMinGaji, effMaxGaji, tokens, dict)) continue;

    if (hasJurFilter) {
      if (!r.jur || r.jur.length === 0) {
        if (f.includeNoJur) {
          out.push(r);
        } else {
          hiddenNoJurCount++;
        }
        continue;
      }
      let hit = false;
      for (let k = 0; k < r.jur.length; k++) {
        if (effJur.has(r.jur[k])) { hit = true; break; }
      }
      if (!hit) continue;
    }

    out.push(r);
  }

  // Sort
  const jab = dict.jabatan;
  switch (f.sort) {
    case 'salary_desc':
      out.sort((a, b) => (b._gMax - a._gMax) || (b.n - a.n));
      break;
    case 'salary_asc':
      out.sort((a, b) => {
        if (!a._gMin && !b._gMin) return b.n - a.n;
        if (!a._gMin) return 1;
        if (!b._gMin) return -1;
        return a._gMin - b._gMin;
      });
      break;
    case 'slots_desc':
      out.sort((a, b) => (b.n - a.n) || (b._gMax - a._gMax));
      break;
    case 'age_desc':
      out.sort((a, b) => ((b.u?.[1] || 0) - (a.u?.[1] || 0)) || (b.n - a.n));
      break;
    case 'name_asc':
      out.sort((a, b) => (jab[a.j] || '').localeCompare(jab[b.j] || '', 'id'));
      break;
  }

  return { rows: out, hiddenNoJurCount };
}

function getFilteredRows() {
  return getFilteredRowsWithMeta().rows;
}

function getGroupedRows(rows, sortMode = store.filters.sort) {
  const map = new Map();
  for (let idx = 0; idx < rows.length; idx++) {
    const r = rows[idx];
    const key = `${r.i}:${r.j}`;
    let grp = map.get(key);
    if (!grp) {
      grp = {
        key,
        i: r.i,
        j: r.j,
        rows: [],
        totalSlots: 0,
        provSet: new Set(),
        pengSet: new Set(),
        jenisSet: new Set(),
        gpSet: new Set(),
        gMin: 0,
        gMax: 0,
        uMin: Infinity,
        uMax: 0,
        hasStr: false,
        hasToefl: false,
        sampleRow: r
      };
      map.set(key, grp);
    }
    grp.rows.push(r);
    grp.totalSlots += r.n || 0;
    grp.provSet.add(r._prov);
    grp.pengSet.add(r.p);
    grp.jenisSet.add(r.jf);
    for (const gpTok of r._gpTokens) grp.gpSet.add(gpTok);
    if (r._gMin > 0 && (grp.gMin === 0 || r._gMin < grp.gMin)) grp.gMin = r._gMin;
    if (r._gMax > grp.gMax) grp.gMax = r._gMax;
    if (r.u) {
      if (r.u[0] < grp.uMin) grp.uMin = r.u[0];
      if (r.u[1] > grp.uMax) grp.uMax = r.u[1];
    }
    if (r.str) grp.hasStr = true;
    if (r._hasToefl) grp.hasToefl = true;
    if ((r.n || 0) > (grp.sampleRow.n || 0)) grp.sampleRow = r;
  }

  const groups = [...map.values()];
  const jab = store.dict?.jabatan || [];
  switch (sortMode) {
    case 'salary_desc':
      groups.sort((a, b) => (b.gMax - a.gMax) || (b.totalSlots - a.totalSlots));
      break;
    case 'salary_asc':
      groups.sort((a, b) => {
        if (!a.gMin && !b.gMin) return b.totalSlots - a.totalSlots;
        if (!a.gMin) return 1;
        if (!b.gMin) return -1;
        return a.gMin - b.gMin;
      });
      break;
    case 'slots_desc':
      groups.sort((a, b) => (b.totalSlots - a.totalSlots) || (b.gMax - a.gMax));
      break;
    case 'age_desc':
      groups.sort((a, b) => (b.uMax - a.uMax) || (b.totalSlots - a.totalSlots));
      break;
    case 'name_asc':
      groups.sort((a, b) => (jab[a.j] || '').localeCompare(jab[b.j] || '', 'id'));
      break;
  }
  return groups;
}

  Object.assign(window.CASNHub, {
    PROVINCES,
    JENJANG_ORDER,
    INSTANSI_SHORT,
    DOC_CATEGORIES,
    SKD_PASSING_GRADE,
    SSCASN_FILE_LIMITS,
    JADWAL_RESMI_BKN,
    INSTANSI_RESMI_CPNS_2026,
    stripHtmlTags,
    getReqDocCategory,
    extractReqBadgesFromText,
    getInstansiCategory,
    getInstansiBadge,
    renderInstansiLogo,
    escapeHtml,
    sanitizeCsvCell,
    normalizeExternalUrl,
    extractRootGovDomain,
    getPdfActionInfo,
    buildPdfSearchUrl,
    formatCleanHost,
    getInstansiPortal,
    getInstansiPelamar,
    getInstansiStats,
    normalizeMetodeMode,
    METODE_META,
    AKREDITASI_META,
    getRowMetode,
    getRekMetode,
    getRowAkreditasi,
    getInstansiAkreditasi,
    fmtNum,
    fmtPct,
    fmtRatio,
    getRatioTone,
    fmtRp,
    fmtRpShort,
    fmtSalaryRange,
    fmtSalaryFull,
    fmtDateTimeID,
    fmtDateID,
    parseDT,
    getStageStatus,
    defaultFilters,
    store,
    getRelatedTahapan,
    getEffectiveFilters,
    getPendaftaranStatus,
    buildHashString,
    getJelajahHash,
    syncHashFromState,
    applyHashToState,
    sanitizeStateAgainstData,
    loadLS,
    syncBodyScrollLock,
    copyTextToClipboard,
    showToast,
    captureFocusKey,
    restoreFocusKey,
    activateFocusTrap,
    releaseFocusTrap,
    bindActivate,
    loadAllData,
    getFilteredRows,
    getFilteredRowsWithMeta,
    getGroupedRows
  });
})();
