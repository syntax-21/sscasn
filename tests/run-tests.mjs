// tests/run-tests.mjs — Automated unit & integration tests for CASNHub 2026
// Run: npm test

import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { mergeMetodeStubs, resolveLogoInfo } from '../scripts/sync-data.mjs';
import { mergeGrabbedPdfs } from '../scripts/sync-pdfs.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function createMockEnvironment() {
  const storage = new Map();
  const byId = new Map();

  const makeEl = (id = '') => {
    let html = '';
    const classes = new Set();
    const el = {
      id,
      hidden: false,
      textContent: '',
      value: '',
      checked: false,
      disabled: false,
      isConnected: true,
      dataset: {},
      style: {},
      classList: {
        toggle(c, force) {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c); else classes.delete(c);
        },
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); }
      },
      setAttribute() {},
      removeAttribute() {},
      addEventListener() {},
      removeEventListener() {},
      get innerHTML() { return html; },
      set innerHTML(val) {
        html = String(val || '');
        const matches = html.matchAll(/id="([^"]+)"/g);
        for (const m of matches) {
          if (!byId.has(m[1])) makeEl(m[1]);
        }
      },
      querySelector(sel) {
        if (sel.startsWith('#')) {
          const targetId = sel.slice(1);
          if (html && html.includes(`id="${targetId}"`)) return byId.get(targetId) || makeEl(targetId);
          return null;
        }
        return null;
      },
      querySelectorAll() { return []; },
      appendChild() {},
      remove() {},
      focus() {},
      click() {},
      setSelectionRange() {}
    };
    if (id) byId.set(id, el);
    return el;
  };

  for (const rootId of [
    'view-jelajah', 'view-instansi', 'view-analitik', 'view-linimasa', 'view-bandingkan', 'view-favorit',
    'detail-drawer', 'detail-backdrop', 'profile-modal', 'profile-backdrop',
    'docs-modal', 'docs-backdrop', 'print-instansi-sheet',
    'compare-dock', 'toast-container', 'global-loading'
  ]) {
    const el = makeEl(rootId);
    if (['detail-drawer', 'detail-backdrop', 'profile-modal', 'profile-backdrop', 'docs-modal', 'docs-backdrop'].includes(rootId)) {
      el.hidden = true;
    }
  }

  const bodyClasses = new Set();
  const document = {
    activeElement: null,
    body: {
      style: {},
      classList: {
        add(c) { bodyClasses.add(c); },
        remove(c) { bodyClasses.delete(c); },
        contains(c) { return bodyClasses.has(c); }
      }
    },
    head: { appendChild() {} },
    documentElement: { dataset: {} },
    getElementById(id) { return byId.get(id) || makeEl(id); },
    querySelector(sel) { return sel.startsWith('#') ? (byId.get(sel.slice(1)) || null) : null; },
    querySelectorAll() { return []; },
    createElement() { return makeEl(); },
    addEventListener() {}
  };

  const window = {
    location: { hash: '#jelajah', protocol: 'file:', href: 'file:///index.html', origin: 'null', pathname: '/index.html' },
    history: { replaceState() {} },
    addEventListener() {},
    scrollTo() {},
    matchMedia() { return { matches: false }; },
    confirm() { return true; }
  };

  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k)
  };

  const context = {
    window,
    document,
    localStorage,
    URL,
    URLSearchParams,
    Intl,
    Map,
    Set,
    Date,
    Number,
    String,
    Array,
    Object,
    JSON,
    Math,
    Blob: class Blob { constructor(parts) { this.parts = parts; } },
    setTimeout,
    clearTimeout,
    console
  };
  window.window = window;
  window.document = document;
  window.localStorage = localStorage;
  return { context, window, document, storage };
}

async function loadScripts(context, relPaths) {
  for (const rel of relPaths) {
    const code = await readFile(resolve(rootDir, rel), 'utf8');
    vm.runInNewContext(code, context, { filename: rel });
  }
}

const { context, window, document } = createMockEnvironment();
await loadScripts(context, [
  'data/formasi.js',
  'data/tahapan.js',
  'data/updates.js',
  'data/metode-seleksi.js',
  'data/portal-instansi.js',
  'data/pelamar-bkn.js',
  'data/instansi-resmi.js',
  'js/state.js',
  'js/drawer.js',
  'js/explorer.js',
  'js/instansi.js',
  'js/analitik.js',
  'js/linimasa.js',
  'js/compare.js'
]);

const hub = window.CASNHub;
await hub.loadAllData();

let passed = 0;
let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

await test('loadAllData memuat seluruh data CPNS & kamus secara dinamis sesuai payload', () => {
  const raw = window.__CASN_FORMASI__;
  const cpnsIdx = raw.dict.pengadaan.indexOf('CPNS');
  const cpnsRawRows = raw.rows.filter(r => r.p === cpnsIdx);
  assert.equal(hub.store.loaded, true);
  assert.equal(hub.store.rows.length, cpnsRawRows.length);
  assert.ok(hub.store.rows.length > 0);
  const expectedKeb = cpnsRawRows.reduce((acc, r) => acc + (r.n || 0), 0);
  assert.equal(hub.store.totalKebutuhan, expectedKeb);
  assert.equal(hub.store.dict.instansi.length, raw.dict.instansi.length);
  assert.ok(hub.store.kabMap.size > 0, 'kabMap harus terderivasi dari lokasiInfo');
  assert.ok(hub.store.jenjangList.includes('S-1/Sarjana'));
  assert.equal(hub.store.jenjangList.some(x => x.includes('|')), false, 'jenjangList harus sudah dipecah per token');
});

await test('getInstansiBadge selalu menghasilkan singkatan & warna valid termasuk untuk instansi baru', () => {
  for (let i = 0; i < hub.store.dict.instansi.length; i++) {
    const inst = hub.store.dict.instansi[i];
    const b = hub.getInstansiBadge(i, inst);
    assert.ok(b.abbr && b.abbr.length >= 2, `Badge instansi ${inst} harus valid`);
    assert.ok(b.color.startsWith('#'));
  }
  const futureBadge = hub.getInstansiBadge(99, 'Kementerian Contoh Nusantara Baru');
  assert.equal(futureBadge.abbr, 'KCN');
  assert.ok(futureBadge.color.startsWith('#'));
});

await test('fmtDateTimeID selalu memakai zona waktu WIB (Asia/Jakarta)', () => {
  const out = hub.fmtDateTimeID('2026-11-30T13:00:02.248Z');
  assert.ok(out.includes('20.00 WIB') || out.includes('20:00 WIB'), `Harusnya 20.00 WIB, dapat: ${out}`);
});

await test('filter jenjang pendidikan mencocokkan formasi gabungan (multi-jenjang)', () => {
  hub.store.resetFilters();
  hub.store.filters.gp = 'S-1/Sarjana';
  const rows = hub.getFilteredRows();
  const hasCombined = rows.some(r => r.gp && r.gp.includes('|'));
  assert.ok(rows.length > 0);
  assert.ok(hasCombined, 'Memilih S-1/Sarjana juga harus mencocokkan Diploma IV | S-1/Sarjana');
});

await test('filter provinsi -1 memfilter formasi Pusat / Nasional / Belum Terpetakan', () => {
  hub.store.resetFilters();
  hub.store.filters.prov = '-1';
  const rows = hub.getFilteredRows();
  assert.ok(rows.length > 0);
  assert.ok(rows.every(r => r._prov === -1));
});

await test('filter maxGaji & minGaji bekerja sesuai rentang gaji', () => {
  hub.store.resetFilters();
  hub.store.filters.minGaji = '5000000';
  hub.store.filters.maxGaji = '7000000';
  const rows = hub.getFilteredRows();
  assert.ok(rows.length > 0);
  assert.ok(rows.every(r => r.g && r._gMax >= 5_000_000 && r._gMax <= 7_000_000));
});

await test('filter jurusan menghitung hiddenNoJurCount & mendukung includeNoJur', () => {
  hub.store.resetFilters();
  hub.store.filters.jurusan = [0];
  const strictRes = hub.getFilteredRowsWithMeta();
  assert.ok(strictRes.hiddenNoJurCount > 0, 'Harus mendeteksi formasi tanpa rincian jurusan yang tersembunyi');

  hub.store.filters.includeNoJur = true;
  const relaxedRes = hub.getFilteredRowsWithMeta();
  assert.equal(relaxedRes.hiddenNoJurCount, 0);
  assert.equal(relaxedRes.rows.length, strictRes.rows.length + strictRes.hiddenNoJurCount);
});

await test('URL hash state round-trip (buildHashString <-> applyHashToState)', () => {
  hub.store.resetFilters();
  hub.store.route = 'jelajah';
  hub.store.filters.q = 'analis';
  hub.store.filters.prov = '-1';
  hub.store.filters.jurusan = [1, 5];
  hub.store.filters.includeNoJur = true;
  hub.store.filters.maxGaji = '10000000';
  hub.store.filters.metode = 'full_cat';
  hub.store.drawerId = hub.store.rows[0].id;

  const hash = hub.buildHashString();
  assert.ok(hash.startsWith('#jelajah?'));
  assert.ok(hash.includes('q=analis'));
  assert.ok(hash.includes('met=full_cat'));
  assert.ok(hash.includes('id=' + hub.store.rows[0].id));

  hub.store.resetFilters();
  hub.store.drawerId = null;
  hub.applyHashToState(hash);
  assert.equal(hub.store.filters.q, 'analis');
  assert.equal(hub.store.filters.prov, '-1');
  assert.deepEqual([...hub.store.filters.jurusan], [1, 5]);
  assert.equal(hub.store.filters.includeNoJur, true);
  assert.equal(hub.store.filters.maxGaji, '10000000');
  assert.equal(hub.store.filters.metode, 'full_cat');
  assert.equal(hub.store.drawerId, hub.store.rows[0].id);
});

await test('normalizeExternalUrl menormalkan link domain tanpa protokol dan menolak placeholder "-"', () => {
  assert.equal(hub.normalizeExternalUrl('-'), null);
  assert.equal(hub.normalizeExternalUrl('   '), null);
  assert.equal(hub.normalizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(hub.normalizeExternalUrl('casn.kehutanan.go.id'), 'https://casn.kehutanan.go.id/');
  assert.equal(hub.normalizeExternalUrl(' https://kop.go.id/pengumuman-cpns2026 '), 'https://kop.go.id/pengumuman-cpns2026');
});

await test('metode seleksi otomatis mendeteksi Full CAT / Non-CAT dari tahapan dan mendukung override kurasi', async () => {
  hub.store.resetFilters();
  hub.store.filters.metode = 'full_cat';
  const fullCatRows = hub.getFilteredRows();
  assert.ok(fullCatRows.length > 0, 'Seleksi Sekolah Rakyat tanpa slot SKB Non-CAT harus terdeteksi full_cat');
  assert.ok(fullCatRows.every(r => r._metode === 'full_cat'));

  hub.store.resetFilters();
  hub.store.filters.metode = 'non_cat';
  const nonCatRows = hub.getFilteredRows();
  assert.ok(nonCatRows.length > 0, 'Seleksi Guru Agama Sekolah Rakyat dengan SKT Non-CAT harus terdeteksi non_cat');
  assert.ok(nonCatRows.every(r => r._metode === 'non_cat'));

  // Simulasikan kurasi instansi mixed dengan jabatanNonCat
  const prevCfg = window.__CASN_METODE__;
  window.__CASN_METODE__ = {
    instansi: {
      'Kementerian Keuangan': {
        mode: 'full_cat',
        catatan: 'Full CAT contoh test',
        sumber: 'https://rekrutmen.kemenkeu.go.id'
      },
      'Kementerian Hukum': {
        mode: 'mixed',
        jabatanNonCat: ['Penjaga Tahanan'],
        catatan: 'Sebagian jabatan kesamaptaan'
      }
    }
  };
  await hub.loadAllData();
  const kemenkeuRow = hub.store.rows.find(r => hub.store.dict.instansi[r.i] === 'Kementerian Keuangan');
  assert.equal(kemenkeuRow._metode, 'full_cat');
  assert.equal(hub.getRowMetode(kemenkeuRow).catatan, 'Full CAT contoh test');

  const kemenkumRows = hub.store.rows.filter(r => hub.store.dict.instansi[r.i] === 'Kementerian Hukum');
  assert.ok(kemenkumRows.length > 0);
  const nonCatKemenkum = kemenkumRows.find(r => hub.store.dict.jabatan[r.j].toLowerCase().includes('penjaga tahanan'));
  if (nonCatKemenkum) assert.equal(nonCatKemenkum._metode, 'non_cat');

  window.__CASN_METODE__ = prevCfg;
  await hub.loadAllData();
});

await test('field API masa depan (row/dict/rek) terdeteksi otomatis tanpa menimpa kurasi manual', async () => {
  const prevCfg = window.__CASN_METODE__;
  const rawFormasi = window.__CASN_FORMASI__;
  const cpnsIdx = rawFormasi.rows.findIndex(r => rawFormasi.dict.pengadaan[r.p] === 'CPNS');
  assert.ok(cpnsIdx >= 0);
  const targetRow = rawFormasi.rows[cpnsIdx];
  const instName = rawFormasi.dict.instansi[targetRow.i];

  // Simulasikan mode unknown di kurasi, lalu API mengirim fullCat: true pada row
  window.__CASN_METODE__ = { instansi: { [instName]: { mode: 'unknown', catatan: '', sumber: '' } } };
  targetRow.fullCat = true;
  await hub.loadAllData();
  const loadedRow = hub.store.rowMap.get(targetRow.id);
  assert.equal(loadedRow._metode, 'full_cat');
  assert.equal(hub.getRowMetode(loadedRow).sourceType, 'api');

  // Kurasi manual non_cat harus tetap menang atas field API
  window.__CASN_METODE__ = { instansi: { [instName]: { mode: 'non_cat', catatan: 'Override manual' } } };
  await hub.loadAllData();
  assert.equal(hub.store.rowMap.get(targetRow.id)._metode, 'non_cat');
  assert.equal(hub.getRowMetode(hub.store.rowMap.get(targetRow.id)).sourceType, 'curated');

  delete targetRow.fullCat;
  window.__CASN_METODE__ = prevCfg;
  await hub.loadAllData();
});

await test('mergeMetodeStubs menambah instansi baru tanpa menimpa kurasi manual yang ada', () => {
  const existing = {
    updatedAt: null,
    instansi: {
      'Badan Pusat Statistik': { mode: 'full_cat', catatan: 'Sudah dikurasi', sumber: 'https://casn.bps.go.id/' }
    }
  };
  const fakeFormasi = { dict: { instansi: ['Badan Pusat Statistik', 'Kementerian Baru'] } };
  const fakeTahapan = {
    rekrutmen: [
      { instansi: 'Kementerian Baru', tahapan: [{ nama: 'Pendaftaran', link: 'casn.baru.go.id' }] }
    ]
  };
  const { merged, changed } = mergeMetodeStubs(existing, fakeFormasi, fakeTahapan);
  assert.equal(changed, true);
  assert.equal(merged.instansi['Badan Pusat Statistik'].mode, 'full_cat');
  assert.equal(merged.instansi['Badan Pusat Statistik'].catatan, 'Sudah dikurasi');
  assert.equal(merged.instansi['Kementerian Baru'].mode, 'unknown');
  assert.equal(merged.instansi['Kementerian Baru'].sumber, 'https://casn.baru.go.id');

  const relLogo = resolveLogoInfo('/assets/logo/casn_phtc_2026/logo_baru.webp?v=2');
  assert.equal(relLogo.fname, 'logo_baru.webp');
  assert.equal(relLogo.url, 'https://sscasn.januy.co.id/assets/logo/casn_phtc_2026/logo_baru.webp?v=2');
  assert.deepEqual(relLogo.fallbackUrls, ['https://sscasn.bkn.go.id/assets/logo/casn_phtc_2026/logo_baru.webp?v=2']);

  const absLogo = resolveLogoInfo('https://cdn.example.com/img/kemenbaru.webp#x');
  assert.equal(absLogo.fname, 'kemenbaru.webp');
  assert.equal(absLogo.url, 'https://cdn.example.com/img/kemenbaru.webp#x');
  assert.deepEqual(absLogo.fallbackUrls, []);
});

await test('analitik.js merender riwayat gagal & instansi baru tanpa undefined atau (0)', () => {
  const htmlReal = hub.renderUpdateHistory(hub.store.updates);
  assert.ok(!htmlReal.includes('undefined'), 'Riwayat pembaruan tidak boleh memuat "undefined"');
  const htmlSample = hub.renderUpdateHistory({
    total: 2,
    updates: [
      { at: '2026-11-30T14:00:20.968Z', status: 'failed' },
      {
        at: '2026-11-30T13:00:02.248Z',
        status: 'changed',
        rows: 12088,
        kebutuhan: 124910,
        instansi: 20,
        rowsDelta: 206,
        kebutuhanDelta: 10629,
        instansiChanges: [{ instansi: 'Instansi Baru', formasi: 206, kebutuhan: 10629, baru: true }]
      }
    ]
  });
  assert.ok(!htmlSample.includes('undefined'));
  assert.ok(htmlSample.includes('Gagal'), 'Entri status failed harus menampilkan label Gagal');
  assert.ok(htmlSample.includes('Baru +206'), 'Instansi baru harus menampilkan Baru +206, bukan (0)');
});

await test('analitik summary menghitung weighted avg, median, dan topProv', () => {
  const summary = hub.computeAnalitikSummary(hub.store.rows, 'kebutuhan', true);
  assert.ok(summary.avgMaxSalary > 0);
  assert.ok(summary.medianMaxSalary > 0);
  assert.ok(summary.topProv.length > 0);
  const bucketSum = summary.salaryBuckets.reduce((a, b) => a + b.val, 0);
  const slotWithSal = hub.store.rows.filter(r => r._gMax > 0).reduce((a, r) => a + r.n, 0);
  assert.equal(bucketSum, slotWithSal);
});

await test('linimasa buildICS membuat UID deterministik, escape valid, dan VALARM', () => {
  const ev = [{
    rekrutmenId: 'rek-123',
    instansi: 'Kementerian Keuangan, RI',
    event: 'CASN 2026',
    pengadaan: 'CPNS',
    nama: 'Pendaftaran; Tahap 1',
    mulai: '2026-09-01 00:00:00',
    akhir: '2026-09-10 23:59:00',
    link: 'https://example.com/pengumuman'
  }];
  const ics1 = hub.buildICS(ev);
  const ics2 = hub.buildICS(ev);
  assert.equal(ics1, ics2, 'UID ICS harus deterministik');
  assert.ok(ics1.includes('BEGIN:VALARM'));
  assert.ok(ics1.includes('Kementerian Keuangan\\, RI'));
  assert.ok(ics1.includes('Pendaftaran\\; Tahap 1'));
});

await test('CSV export aman terhadap formula injection & JSON backup round-trip valid', () => {
  hub.store.resetFilters();
  const sample = hub.store.rows[0];
  hub.store.favorites = new Set([sample.id]);
  hub.store.setNote(sample.id, '=CMD("calc")');
  hub.store.toggleChecklist(sample.id, 0);

  const csv = hub.buildFavCSV([sample], hub.store.dict);
  assert.ok(csv.includes(`"'=CMD(""calc"")"`), 'Formula injection harus dinetralkan dengan prefix apostrof');
  assert.ok(csv.includes('"Seleksi","Pengadaan","Jenis","Metode Seleksi"'));

  const backup = hub.store.exportUserBackup();
  hub.store.clearFavorites();
  hub.store.clearGlobalDocs();
  hub.store.notes = {};
  hub.store.checklists = {};
  hub.store.importUserBackup(backup);

  assert.equal(hub.store.favorites.has(sample.id), true);
  assert.equal(hub.store.notes[sample.id], '=CMD("calc")');
  assert.deepEqual([...hub.store.checklists[sample.id]], [0]);
});

await test('filter TOEFL/Bahasa, filter Update Terakhir, dan Mode Gabung Jabatan bekerja akurat', () => {
  hub.store.resetFilters();
  hub.store.filters.toeflMode = 'yes';
  const withToefl = hub.getFilteredRows();
  assert.ok(withToefl.length > 0 && withToefl.every(r => r._hasToefl));

  hub.store.filters.toeflMode = 'no';
  const withoutToefl = hub.getFilteredRows();
  assert.ok(withoutToefl.length > 0 && withoutToefl.every(r => !r._hasToefl));
  assert.equal(withToefl.length + withoutToefl.length, hub.store.rows.length);

  hub.store.resetFilters();
  hub.store.filters.onlyLatestUpdate = true;
  const updRows = hub.getFilteredRows();
  if (hub.store.latestUpdatedInstansi.size > 0) {
    assert.ok(updRows.length > 0 && updRows.every(r => hub.store.latestUpdatedInstansi.has(r.i)));
  }

  hub.store.resetFilters();
  const grouped = hub.getGroupedRows(hub.store.rows);
  assert.ok(grouped.length > 0 && grouped.length < hub.store.rows.length);
  const sumSlots = grouped.reduce((acc, g) => acc + g.totalSlots, 0);
  assert.equal(sumSlots, hub.store.totalKebutuhan);
});

await test('Dompet Berkas Global menyinkronkan checklist lintas formasi & membersihkan tag HTML persyaratan', () => {
  hub.store.clearGlobalDocs();
  hub.store.checklists = {};
  const sample = hub.store.rows.find(r => Array.isArray(r.req)
    && r.req.some(([i]) => hub.store.reqCategoryByIdx[i] === 'pasfoto')
    && r.req.some(([i]) => hub.store.reqCategoryByIdx[i] === 'ijazah')) || hub.store.rows[0];
  const before = hub.store.getRowChecklistProgress(sample);
  assert.equal(before.done, 0);

  hub.store.toggleGlobalDoc('pasfoto');
  hub.store.toggleGlobalDoc('ijazah');
  const after = hub.store.getRowChecklistProgress(sample);
  assert.ok(after.done >= 2, 'Pasfoto & Ijazah dari Dompet Berkas harus otomatis terhitung siap');

  const backup = hub.store.exportUserBackup();
  assert.ok(backup.globalDocs.includes('pasfoto'));
  hub.store.clearGlobalDocs();
  assert.equal(hub.store.globalDocs.size, 0);
  hub.store.importUserBackup(backup);
  assert.equal(hub.store.globalDocs.has('pasfoto'), true);
  hub.store.clearGlobalDocs();

  assert.equal(hub.stripHtmlTags('<b>Test</b>\r\nTeks'), 'Test Teks');
});

await test('seluruh modul UI (Explorer, Grouped, Drawer, DocsModal, Analitik, Linimasa, Compare, Favorit) merender tanpa error', () => {
  hub.store.resetFilters();
  hub.store.compareIds = [hub.store.rows[0].id, hub.store.rows[1].id];
  hub.store.favorites = new Set([hub.store.rows[0].id]);

  hub.renderExplorer();
  assert.ok(document.getElementById('exp-results-region').innerHTML.includes('f-card'));

  hub.store.filters.viewMode = 'grouped';
  hub.renderExplorer();
  assert.ok(document.getElementById('exp-results-region').innerHTML.includes('lokasi'));
  hub.store.filters.viewMode = 'cards';

  hub.openProfileModal();
  assert.ok(document.getElementById('profile-modal').innerHTML.includes('Profil Pencocokan Saya'));
  hub.closeProfileModal();

  hub.openDocsModal();
  assert.ok(document.getElementById('docs-modal').innerHTML.includes('Dompet Berkas Global'));
  hub.closeDocsModal();

  const multiRow = hub.store.rows.find(r => (hub.store.rowsByGroup.get(`${r.i}:${r.j}`)?.length || 0) > 1) || hub.store.rows[0];
  hub.openDetailDrawer(multiRow.id, { updateHash: false });
  const drawerHtml = document.getElementById('detail-drawer').innerHTML;
  assert.ok(drawerHtml.includes('Checklist Berkas Persyaratan'));
  assert.ok(drawerHtml.includes('Penempatan Lain Jabatan Ini'));
  assert.ok(!drawerHtml.includes('<b>'), 'Tag HTML literal dari persyaratan harus sudah dibersihkan');
  hub.closeDetailDrawer({ updateHash: false });

  hub.renderAnalitik();
  assert.ok(document.getElementById('an-body').innerHTML.includes('Top 12 Wilayah Penempatan'));

  hub.renderLinimasa();
  assert.ok(document.getElementById('tl-results-region').innerHTML.includes('tl-card'));

  hub.renderCompareDock();
  hub.renderCompareView();
  assert.ok(document.getElementById('view-bandingkan').innerHTML.includes('Syarat TOEFL'));

  hub.renderFavoritesView();
  assert.ok(document.getElementById('view-favorit').innerHTML.includes('Dompet Berkas'));
});

await test('nested overlay scroll lock & buildICS link normalization & CSS stacking checks', async () => {
  const row = hub.store.rows[0];
  hub.openDetailDrawer(row.id, { updateHash: false });
  assert.equal(document.body.style.overflow, 'hidden');
  hub.openDocsModal();
  assert.equal(document.body.style.overflow, 'hidden');
  hub.closeDocsModal();
  assert.equal(document.body.style.overflow, 'hidden', 'Body scroll lock harus tetap aktif saat drawer masih terbuka');
  hub.closeDetailDrawer({ updateHash: false });
  assert.equal(document.body.style.overflow, '', 'Body scroll lock harus dilepas saat semua overlay tertutup');

  const icsBadLink = hub.buildICS([{
    rekrutmenId: 'r-1',
    instansi: 'Test Instansi',
    event: 'CASN 2026',
    pengadaan: 'CPNS',
    nama: 'Pendaftaran',
    mulai: '2026-09-01 00:00:00',
    akhir: '2026-09-10 23:59:00',
    link: '-'
  }]);
  assert.ok(!icsBadLink.includes('URL:-'), 'Placeholder link "-" tidak boleh masuk ke ICS');

  const icsDomainLink = hub.buildICS([{
    rekrutmenId: 'r-2',
    instansi: 'Test Instansi',
    event: 'CASN 2026',
    pengadaan: 'CPNS',
    nama: 'Pendaftaran',
    mulai: '2026-09-01 00:00:00',
    akhir: '2026-09-10 23:59:00',
    link: 'casn.bkn.go.id'
  }]);
  assert.ok(icsDomainLink.includes('URL:https://casn.bkn.go.id/'), 'Link domain tanpa protokol harus dinormalisasi ke https');

  const css = await readFile(resolve(rootDir, 'css/style.css'), 'utf8');
  const m1024 = css.match(/@media\s*\(max-width:\s*1024px\)\s*\{[\s\S]*?\n\}/);
  assert.ok(m1024, 'Breakpoint 1024px harus ada');
  assert.ok(!m1024[0].includes('cmp-row-lbl'), 'Breakpoint 1024px tidak boleh menimpa sticky cmp-row-lbl di mobile');
  assert.ok(m1024[0].includes('minmax(0, 1fr)'), 'Grid mobile harus memakai minmax(0, 1fr) agar tabel tidak overflow');
});

await test('direktori instansi sesuai 24 instansi resmi CPNS 2026 & tautan PDF langsung (tanpa Google dork)', () => {
  const dir = hub.store.portalDirectory;
  assert.equal(dir.length, 24, `Harus memuat tepat 24 instansi resmi CPNS 2026, dapat ${dir.length}`);

  const expectedHosts = [
    'kehutanan.go.id', 'kemdiktisaintek.go.id', 'casn.kemkes.go.id', 'kemendikdasmen.go.id',
    'casn.kemenag.go.id', 'bpkp.go.id', 'bgn.go.id', 'kop.go.id', 'kemenkum.go.id',
    'kemenham.go.id', 'kemenimipas.go.id', 'rekrutmen.mahkamahagung.go.id', 'kejaksaan.go.id',
    'bps.go.id', 'casn.pertanian.go.id', 'kkp.go.id',
    'rekrutmen.kemenkeu.go.id', 'bpk.go.id', 'kemendukbangga.go.id',
    'bssn.go.id', 'e-casn.kemlu.go.id', 'kemenpora.go.id'
  ];
  const hosts = new Set(dir.map(d => d.portalHost));
  for (const h of expectedHosts) {
    assert.ok(hosts.has(h), `Portal resmi ${h} harus terdaftar di portalDirectory`);
  }

  const excludedNames = ['bappenas', 'badan pangan nasional', 'kemenpppa', 'kementerian pertahanan', 'kementerian sosial'];
  const dirLower = dir.map(d => d.name.toLowerCase());
  for (const ex of excludedNames) {
    assert.equal(dirLower.some(n => n.includes(ex)), false, `${ex} tidak boleh tampil di direktori instansi CPNS 2026`);
  }

  const allResmi = [...hub.INSTANSI_RESMI_CPNS_2026.kementerian, ...hub.INSTANSI_RESMI_CPNS_2026.lembaga];
  assert.equal(allResmi.length, 24);
  for (const name of allResmi) {
    assert.ok(dirLower.includes(name.toLowerCase()), `Instansi resmi "${name}" wajib ada di portalDirectory`);
  }

  const activeEntries = dir.filter(d => d.formasiCount > 0);
  const waitingShorts = dir.filter(d => d.formasiCount === 0).map(d => d.short).sort();
  assert.equal(activeEntries.length, hub.store.activeInstansiIdx.length, 'Jumlah instansi aktif di direktori harus cocok dengan activeInstansiIdx');
  assert.equal(activeEntries.length + waitingShorts.length, 24, 'Total instansi aktif + menunggu harus 24');
  assert.ok(activeEntries.length >= 23 && activeEntries.length <= 24, `Harus ada 23–24 instansi aktif CPNS 2026, dapat ${activeEntries.length}`);
  assert.ok(waitingShorts.every(s => ['Kemendikti Saintek', 'Kemenpora'].includes(s)), `Instansi menunggu tak terduga: ${waitingShorts.join(', ')}`);

  // Pastikan link PDF langsung tersedia & valid (tidak menghapus data saat CI geo-blocked)
  const withPdfs = dir.filter(d => Array.isArray(d.pdfs) && d.pdfs.length > 0);
  assert.ok(withPdfs.length >= 10, `Minimal 10 instansi harus punya tautan PDF langsung, dapat ${withPdfs.length}`);
  for (const entry of withPdfs) {
    for (const doc of entry.pdfs) {
      assert.ok(doc.title && doc.title.length >= 3, `Judul PDF ${entry.short} harus valid`);
      assert.ok(/^https?:\/\//.test(doc.url), `URL PDF ${entry.short} harus valid`);
      assert.ok(!doc.url.includes('google.com/search'), `URL PDF ${entry.short} tidak boleh Google dork`);
      assert.equal(/sekdin|poltekpin|pppk|ptb\.stin/i.test(`${doc.title} ${doc.url}`), false, `PDF ${entry.short} tidak boleh memuat dokumen non-CPNS (${doc.title})`);
    }
  }

  const kemenkeu = hub.getInstansiPortal('Kementerian Keuangan');
  assert.ok(kemenkeu && kemenkeu.pdfs.length >= 1);
  assert.ok(kemenkeu.pdfs[0].downloadUrl.includes('drive.google.com/uc?export=download&id='));

  // Verifikasi mergeGrabbedPdfs mempertahankan PDF terverifikasi saat crawler terkena timeout/geo-block di CI
  const existingSample = [
    { title: 'Pengumuman BPKP 2026', url: 'https://www.bpkp.go.id/test.pdf', downloadUrl: 'https://www.bpkp.go.id/test.pdf', kind: 'pdf' }
  ];
  assert.deepEqual(mergeGrabbedPdfs(existingSample, []), existingSample, 'Crawl kosong tidak boleh menghapus PDF lama');
  const mergedWithNew = mergeGrabbedPdfs(existingSample, [
    { title: 'Lampiran Baru', url: 'https://www.bpkp.go.id/lampiran.pdf', downloadUrl: 'https://www.bpkp.go.id/lampiran.pdf', kind: 'pdf' }
  ]);
  assert.equal(mergedWithNew.length, 2, 'PDF baru dan lama harus tergabung tanpa duplikat');

  // Render halaman Instansi & pastikan tidak menggunakan tautan Google dork atau filter has_pdf terpisah
  hub.renderInstansiView();
  const instViewHtml = document.getElementById('view-instansi').innerHTML;
  assert.ok(instViewHtml.includes('Formasi &amp; PDF'), 'Filter Formasi & PDF harus digabung jadi satu');
  assert.equal(instViewHtml.includes('data-inst-flt="has_pdf"'), false, 'Filter has_pdf tidak boleh terpisah lagi');
  const instHtml = document.getElementById('inst-results-region').innerHTML;
  assert.ok(instHtml.includes('↓ PDF'));
  assert.ok(!instHtml.includes('google.com/search'), 'Tombol PDF tidak boleh mengarah ke pencarian Google');
  assert.ok(!instHtml.includes('/pengumuman/berkas/'), 'URL PDF Kemenkes tidak boleh mengarah ke endpoint JSON /pengumuman/berkas/');

  const printHtml = hub.buildInstansiSummaryPrintHtml(kemenkeu);
  assert.ok(printHtml.includes('Kementerian Keuangan') && printHtml.includes('Daftar Jabatan Utama'));

  // Drawer juga menampilkan daftar PDF langsung tanpa Google dork
  const kemenkeuRow = hub.store.rows.find(r => r.i === kemenkeu.instIdx);
  hub.openDetailDrawer(kemenkeuRow.id, { updateHash: false });
  const drawerHtml = document.getElementById('detail-drawer').innerHTML;
  assert.ok(drawerHtml.includes('Portal Resmi &amp; PDF Pengumuman'));
  assert.ok(drawerHtml.includes('drive.google.com/uc?export=download&amp;id='));
  assert.ok(!drawerHtml.includes('google.com/search'));
  hub.closeDetailDrawer({ updateHash: false });
});

await test('data pelamar BKN, kurasi SKB PDF 2026, filter baru, UI baru, & jadwal sync 4 jam', async () => {
  // 1. Validasi data pelamar BKN (@BKNgoid)
  const pel = window.__CASN_PELAMAR__;
  assert.ok(pel && pel.instansi, 'window.__CASN_PELAMAR__ harus termuat');
  const entries = Object.values(pel.instansi);
  assert.equal(entries.length, 23, 'Infografis CPNS BKN harus memuat 23 instansi');
  const sumPel = entries.reduce((a, b) => a + b.pelamar, 0);
  const sumSub = entries.reduce((a, b) => a + b.submit, 0);
  const hasSeparateTotalDate = Boolean(pel.totalAsOfLabel && pel.totalAsOfLabel !== pel.asOfLabel);
  if (hasSeparateTotalDate) {
    assert.equal(sumPel, 2190524, 'Jumlah pelamar 23 instansi harus sesuai snapshot rincian 18 Des 2026');
    assert.equal(sumSub, 1329711, 'Jumlah submit 23 instansi harus sesuai snapshot rincian 18 Des 2026');
    assert.ok(pel.totalPelamar >= sumPel, 'Total pelamar terbaru tidak boleh lebih kecil dari snapshot rincian lama');
    assert.ok(pel.totalSubmit >= sumSub, 'Total submit terbaru tidak boleh lebih kecil dari snapshot rincian lama');
    assert.equal(pel.totalAsOfLabel, '21 Des 2026');
  } else {
    assert.equal(sumPel, pel.totalPelamar, 'Total pelamar harus sama persis dengan penjumlahan 23 instansi');
    assert.equal(sumSub, pel.totalSubmit, 'Total submit harus sama persis dengan penjumlahan 23 instansi');
  }
  assert.equal(pel.totalPelamar, 3217145);
  assert.equal(pel.totalSubmit, 2577727);

  const kemenhutIdx = hub.store.dict.instansi.indexOf('Kementerian Kehutanan');
  const pelKemenhut = hub.getInstansiPelamar(kemenhutIdx);
  assert.ok(pelKemenhut && pelKemenhut.pelamar === 341558 && pelKemenhut.submit === 210770 && pelKemenhut.rasio > 0);
  const polriIdx = hub.store.dict.instansi.indexOf('Kepolisian Negara');
  const pelPolri = hub.getInstansiPelamar(polriIdx);
  assert.ok(pelPolri && pelPolri.pelamar === 19135 && pelPolri.submit === 9500 && pelPolri.rasio > 0);
  const kemdikIdx = hub.store.dict.instansi.indexOf('Kementerian Pendidikan Tinggi, Sains, dan Teknologi');
  const pelKemdik = hub.getInstansiPelamar(kemdikIdx);
  assert.ok(pelKemdik && pelKemdik.pelamar === 91971 && pelKemdik.submit === 53400 && pelKemdik.rasio > 0);
  assert.equal(pel.asOfLabel, '18 Des 2026, 09.00 WIB');
  assert.equal(hub.getInstansiPelamar('Kementerian Sosial'), null, 'Kemensos PPPK tidak termasuk infografis CPNS BKN');

  // 1b. Validasi seluruh logo instansi aktif, direktori portal, & linimasa tersedia di assets/logo/
  const allInstansiNames = new Set([
    ...hub.store.dict.instansi,
    ...hub.store.portalDirectory.map(d => d.name),
    ...hub.store.tahapan.map(t => t.instansi)
  ]);
  for (const instName of allInstansiNames) {
    const html = hub.renderInstansiLogo(instName, 34);
    const m = html.match(/src="\.\/assets\/logo\/([^"]+)"/);
    assert.ok(m && m[1], `Logo untuk instansi "${instName}" harus merujuk file lokal di assets/logo/`);
    assert.notEqual(m[1], 'pancasila.webp', `Instansi "${instName}" harus memakai logo resmi instansi, bukan pancasila.webp`);
    await access(resolve(rootDir, 'assets', 'logo', m[1]));
  }

  // 2. Validasi kurasi SKB dari PDF 2026 (termasuk mixed Kemenkes & Kemendikdasmen)
  const kemenkesIdx = hub.store.dict.instansi.indexOf('Kementerian Kesehatan');
  const dokterRow = hub.store.rows.find(r => r.i === kemenkesIdx && /dokter/i.test(hub.store.dict.jabatan[r.j]));
  const nakesRow = hub.store.rows.find(r => r.i === kemenkesIdx && !/dokter/i.test(hub.store.dict.jabatan[r.j]));
  assert.equal(hub.getRowMetode(dokterRow).mode, 'non_cat', 'Kemenkes Tenaga Medis (Dokter) punya SKB tambahan Portofolio & Wawancara');
  assert.equal(hub.getRowMetode(nakesRow).mode, 'full_cat', 'Kemenkes Tenaga Kesehatan adalah Full CAT BKN 100%');

  const kmdmIdx = hub.store.dict.instansi.indexOf('Kementerian Pendidikan Dasar dan Menengah');
  const guruRow = hub.store.rows.find(r => r.i === kmdmIdx && /guru/i.test(hub.store.dict.jabatan[r.j]));
  const nonGuruRow = hub.store.rows.find(r => r.i === kmdmIdx && !/guru/i.test(hub.store.dict.jabatan[r.j]));
  assert.equal(hub.getRowMetode(guruRow).mode, 'non_cat', 'Kemendikdasmen JF Guru punya Praktik Mengajar & Bahasa Inggris');
  assert.equal(hub.getRowMetode(nonGuruRow).mode, 'unknown', 'Kemendikdasmen Non-Guru tidak boleh ditebak sebagai Full CAT');

  const bpkpIdx = hub.store.dict.instansi.indexOf('Badan Pengawasan Keuangan dan Pembangunan');
  const bpkpSt = hub.getInstansiStats(bpkpIdx);
  assert.equal(bpkpSt.metode.mode, 'non_cat');
  assert.ok(bpkpSt.metode.nomorPengumuman.includes('PENG-2'), 'Nomor pengumuman resmi BPKP harus terisi');
  assert.ok(bpkpSt.metode.skbItems.length >= 3, 'Rincian bobot SKB BPKP harus terisi');

  const polriSt = hub.getInstansiStats(polriIdx);
  assert.equal(polriSt.metode.mode, 'non_cat');
  assert.ok(polriSt.metode.nomorPengumuman.includes('Peng/33/XI/KEP./2026'));
  const kemenkopIdx = hub.store.dict.instansi.indexOf('Kementerian Koperasi');
  assert.equal(hub.getInstansiStats(kemenkopIdx).metode.mode, 'full_cat');
  const bkkbnIdx = hub.store.dict.instansi.indexOf('Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional');
  assert.equal(hub.getInstansiStats(bkkbnIdx).metode.mode, 'full_cat');

  // 3. Validasi filter instCat, onlyDisabilitas, includePusat, & URL hash round-trip
  hub.store.filters = { ...hub.defaultFilters(), instCat: 'lembaga' };
  const lemRows = hub.getFilteredRows();
  assert.ok(lemRows.length > 0 && lemRows.every(r => r._instCat === 'lembaga'));

  hub.store.filters = { ...hub.defaultFilters(), onlyDisabilitas: true };
  const disRows = hub.getFilteredRows();
  assert.equal(disRows.length, hub.store.disabilitasStats.formasi);
  assert.ok(disRows.length > 0 && disRows.every(r => r._isDisabilitas));

  hub.store.filters = { ...hub.defaultFilters(), prov: '10', includePusat: false };
  const jktOnly = hub.getFilteredRows();
  hub.store.filters = { ...hub.defaultFilters(), prov: '10', includePusat: true };
  const jktPlusPusat = hub.getFilteredRows();
  assert.ok(jktPlusPusat.length > jktOnly.length, 'includePusat harus menambahkan unit pusat/nasional saat filter provinsi aktif');

  hub.store.route = 'jelajah';
  hub.store.filters = { ...hub.defaultFilters(), instCat: 'kementerian', onlyDisabilitas: true, prov: '10', includePusat: true };
  const hash = hub.buildHashString();
  assert.ok(hash.includes('icat=kementerian') && hash.includes('dis=1') && hash.includes('pusat=1'));
  hub.store.filters = hub.defaultFilters();
  hub.applyHashToState(hash);
  assert.equal(hub.store.filters.instCat, 'kementerian');
  assert.equal(hub.store.filters.onlyDisabilitas, true);
  assert.equal(hub.store.filters.includePusat, true);

  // 4. Lencana syarat penting (_reqBadges) dari persyaratan SSCASN valid
  const hasAnyBadges = hub.store.rows.some(r => Array.isArray(r._reqBadges) && r._reqBadges.length > 0);
  assert.ok(hasAnyBadges, 'Harus ada formasi dengan lencana syarat penting dari dict.persyaratan');

  // 5. Render UI baru (Carousel, Ringkasan Instansi, Panduan SKD, Analitik Persaingan) & sidebar dengan #flt-metode
  hub.store.filters = { ...hub.defaultFilters(), instansi: String(bpkpIdx) };
  hub.renderExplorer();
  const expHtml = document.getElementById('view-jelajah').innerHTML;
  assert.ok(expHtml.includes('id="flt-metode"'), 'Sidebar harus menampilkan filter Metode Seleksi');
  assert.ok(document.getElementById('exp-instansi-bar').innerHTML.includes('inst-carousel-track'));
  const sumHtml = document.getElementById('exp-instansi-summary').innerHTML;
  assert.ok(sumHtml.includes('KP.00.01/PENG-2/SU/02/2026') && sumHtml.includes('Psikotes') && sumHtml.includes('pelamar'));
  assert.ok(sumHtml.includes('Rasio <strong>1:'), 'Ringkasan instansi harus menampilkan rasio pembanding 1:X');
  assert.ok(document.getElementById('exp-instansi-bar').innerHTML.includes('· 1:'), 'Carousel instansi harus menampilkan rasio pembanding 1:X');

  assert.equal(hub.fmtRatio(155.82), '1:155,8');
  assert.equal(hub.fmtRatio(7), '1:7');
  assert.equal(hub.fmtRatio(0.04), '1:0,04');
  assert.equal(hub.fmtRatio(null), '');
  assert.equal(hub.fmtRatio(0), '');

  hub.renderInstansiView();
  const instHtml = document.getElementById('inst-results-region').innerHTML;
  assert.ok(instHtml.includes('Rasio 1:'), 'Kartu direktori instansi harus menampilkan rasio pembanding 1:X');
  const kemenkeuPortal = hub.getInstansiPortal('Kementerian Keuangan');
  const printHtml = hub.buildInstansiSummaryPrintHtml(kemenkeuPortal);
  assert.ok(printHtml.includes('Rasio (Kursi:Pelamar)') && printHtml.includes('1:25,9'), 'Ringkasan cetak instansi harus menampilkan rasio 1:X');
  const kemenkeuRow = hub.store.rows.find(r => r.i === kemenkeuPortal.instIdx);
  hub.openDetailDrawer(kemenkeuRow.id, { updateHash: false });
  const drawerHtml = document.getElementById('detail-drawer').innerHTML;
  assert.ok(drawerHtml.includes('Rasio <strong>1:25,9</strong>'), 'Detail drawer harus menampilkan rasio 1:X');
  hub.closeDetailDrawer({ updateHash: false });

  hub.renderLinimasa();
  const guideHtml = document.getElementById('tl-guide-region').innerHTML;
  assert.ok(guideHtml.includes('Panduan Resmi CPNS 2026') && guideHtml.includes('TWK') && guideHtml.includes('166'));

  hub.renderAnalitik();
  const anHtml = document.getElementById('an-body').innerHTML;
  assert.ok(anHtml.includes('Pelamar, Submit &amp; Rasio Persaingan CPNS 2026') && anHtml.includes('3.217.145') && anHtml.includes('2.577.727') && anHtml.includes('21 Des 2026') && anHtml.includes('18 Des 2026, 09.00 WIB'));
  assert.ok(anHtml.includes('>1:155,8<'), 'Kartu persaingan di Analitik harus menampilkan rasio 1:X (contoh Kemenkum 1:155,8)');

  // 6. Validasi workflow GitHub Actions (cron valid & nama workflow cocok dengan deploy.yml)
  const syncYml = await readFile(resolve(rootDir, '.github/workflows/sync-data.yml'), 'utf8');
  const deployYml = await readFile(resolve(rootDir, '.github/workflows/deploy.yml'), 'utf8');
  assert.ok(/\bcron:\s*['"][^'"]+['"]/.test(syncYml), 'sync-data.yml harus memiliki jadwal cron yang valid');
  const wfNameMatch = syncYml.match(/^name:\s*(.+)$/m);
  assert.ok(wfNameMatch && deployYml.includes(wfNameMatch[1].trim()), 'Nama workflow di deploy.yml harus cocok dengan sync-data.yml');

  hub.store.filters = hub.defaultFilters();
});

await test('filter & verifikasi syarat akreditasi PT (Tanpa Akreditasi PT, Hanya Terakreditasi BAN-PT, Min. B, Cum Laude, Unknown)', () => {
  const counts = hub.store.akreditasiCounts;
  const totalCounted = counts.tanpa_akreditasi + counts.terakreditasi + counts.min_b + counts.min_a + counts.unknown;
  assert.equal(totalCounted, hub.store.rows.length, 'Penjumlahan seluruh kategori akreditasi harus sama dengan total formasi');
  assert.equal(counts.bebas_peringkat, counts.tanpa_akreditasi + counts.terakreditasi);
  assert.ok(counts.tanpa_akreditasi > 1500, 'Harus mendeteksi formasi SLTA/sederajat tanpa akreditasi PT');
  assert.ok(counts.terakreditasi > 15000, 'Harus mendeteksi formasi terverifikasi hanya terakreditasi BAN-PT/LAM');

  // 1. Filter Tanpa Akreditasi PT -> semua harus SLTA-only (termasuk BSSN)
  hub.store.filters = { ...hub.defaultFilters(), akreditasi: 'tanpa_akreditasi' };
  const sltaRows = hub.getFilteredRows();
  assert.equal(sltaRows.length, counts.tanpa_akreditasi);
  assert.ok(sltaRows.every(r => r._akreditasi === 'tanpa_akreditasi' && r._gpTokens.every(t => /^SLTA\b/i.test(t))));
  const bssnIdx = hub.store.dict.instansi.indexOf('Badan Siber dan Sandi Negara');
  assert.ok(sltaRows.some(r => r.i === bssnIdx), 'BSSN (100% SLTA) harus masuk Tanpa Akreditasi PT');

  // 2. Filter Hanya Terakreditasi BAN-PT/LAM -> tidak boleh memuat BGN, Kejaksaan Umum/Disabilitas, Cum Laude, atau instansi belum terverifikasi
  hub.store.filters = { ...hub.defaultFilters(), akreditasi: 'terakreditasi' };
  const terakrRows = hub.getFilteredRows();
  assert.equal(terakrRows.length, counts.terakreditasi);
  const bgnIdx = hub.store.dict.instansi.indexOf('Badan Gizi Nasional');
  const kejIdx = hub.store.dict.instansi.indexOf('Kejaksaan Republik Indonesia');
  const kemenagIdx = hub.store.dict.instansi.indexOf('Kementerian Agama');
  const kmdmIdx = hub.store.dict.instansi.indexOf('Kementerian Pendidikan Dasar dan Menengah');
  const bkkbnIdx = hub.store.dict.instansi.indexOf('Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional');
  assert.equal(terakrRows.some(r => r.i === bgnIdx), false, 'BGN (min. B) tidak boleh masuk filter Hanya Terakreditasi BAN-PT');
  assert.equal(terakrRows.some(r => r.i === kemenagIdx), false, 'Kemenag (belum terverifikasi PDF lengkap) tidak boleh ditebak sebagai Hanya Terakreditasi');
  assert.equal(terakrRows.some(r => r.i === kmdmIdx), false, 'Kemendikdasmen (belum terverifikasi PDF lengkap) tidak boleh ditebak sebagai Hanya Terakreditasi');
  assert.equal(terakrRows.some(r => r.i === bkkbnIdx), true, 'Kemendukbangga/BKKBN (terverifikasi 7608/KP.02.02/B4/2026) harus masuk Hanya Terakreditasi');
  assert.equal(terakrRows.some(r => /lulusan terbaik/i.test(hub.store.dict.jenis[r.jf] || '')), false, 'Cum Laude (A/Unggul) tidak boleh masuk Hanya Terakreditasi');

  // Kejaksaan: Umum & Disabilitas harus min_b, Putra/Putri Papua harus terakreditasi, Cum Laude harus min_a
  const kejRows = hub.store.rows.filter(r => r.i === kejIdx);
  const kejUmum = kejRows.find(r => hub.store.dict.jenis[r.jf] === 'Umum');
  const kejPapua = kejRows.find(r => hub.store.dict.jenis[r.jf] === 'Putra/Putri Papua');
  const kejCum = kejRows.find(r => hub.store.dict.jenis[r.jf] === 'Lulusan Terbaik');
  assert.equal(kejUmum._akreditasi, 'min_b', 'Kejaksaan Umum wajib Min. B/Sangat Baik sesuai PDF hal. 8');
  assert.equal(kejPapua._akreditasi, 'terakreditasi', 'Kejaksaan Putra/Putri Papua cukup Terakreditasi sesuai PDF hal. 8');
  assert.equal(kejCum._akreditasi, 'min_a', 'Kejaksaan Cum Laude wajib A/Unggul sesuai PDF hal. 6 & 8');

  // 3. Filter gabungan bebas_peringkat
  hub.store.filters = { ...hub.defaultFilters(), akreditasi: 'bebas_peringkat' };
  const bebasRows = hub.getFilteredRows();
  assert.equal(bebasRows.length, counts.bebas_peringkat);
  assert.ok(bebasRows.every(r => r._akreditasi === 'tanpa_akreditasi' || r._akreditasi === 'terakreditasi'));

  // 4. URL hash round-trip & UI render (Explorer sidebar, Drawer, Analitik, Bandingkan)
  hub.store.route = 'jelajah';
  hub.store.filters = { ...hub.defaultFilters(), akreditasi: 'terakreditasi' };
  const hash = hub.buildHashString();
  assert.ok(hash.includes('akr=terakreditasi'), 'URL hash harus menyimpan filter akr');
  hub.store.filters = hub.defaultFilters();
  hub.applyHashToState(hash);
  assert.equal(hub.store.filters.akreditasi, 'terakreditasi');

  hub.renderExplorer();
  assert.ok(document.getElementById('view-jelajah').innerHTML.includes('id="flt-akreditasi"'));
  assert.ok(document.getElementById('exp-chips-region').innerHTML.includes('Akreditasi:'));

  hub.openDetailDrawer(kejUmum.id, { updateHash: false });
  const drwHtml = document.getElementById('detail-drawer').innerHTML;
  assert.ok(drwHtml.includes('Syarat Akreditasi Perguruan Tinggi') && drwHtml.includes('PENG-1/C/Cp.2/11/2026'));
  hub.closeDetailDrawer({ updateHash: false });

  hub.store.compareIds = [kejUmum.id, kejPapua.id];
  hub.renderCompareView();
  assert.ok(document.getElementById('view-bandingkan').innerHTML.includes('Syarat Akreditasi PT'));

  hub.renderAnalitik();
  assert.ok(document.getElementById('an-body').innerHTML.includes('Syarat Akreditasi PT (Terverifikasi 2026)'));

  hub.store.filters = hub.defaultFilters();
});

await test('perbaikan bug audit: countdown WIB, jadwal print CPNS, filter jabatan exact, compare stale, sanitasi hash, ICS, merge PDF, fmtPct', () => {
  // 1. Countdown WIB calendar days
  const now = new Date('2026-08-30T10:00:00+07:00');
  assert.equal(hub.getStageStatus('2026-08-01 00:00:00', '2026-08-30 23:59:00', now).countdown, 'Berakhir hari ini');
  assert.equal(hub.getStageStatus('2026-08-01 00:00:00', '2026-08-31 23:59:00', now).countdown, 'Sisa 1 hari');
  assert.equal(hub.getStageStatus('2026-08-30 15:00:00', '2026-09-05 23:59:00', now).countdown, 'Mulai hari ini');
  assert.equal(hub.getStageStatus('2026-09-01 15:00:00', '2026-09-05 23:59:00', now).countdown, 'H-2');

  // 2. Print summary Instansi memprioritaskan jadwal CPNS daripada Sekolah Kedinasan
  const kemenkeu = hub.getInstansiPortal('Kementerian Keuangan');
  const printHtml = hub.buildInstansiSummaryPrintHtml(kemenkeu);
  assert.ok(printHtml.includes('Jadwal Tahapan (CPNS)'), 'Print summary Kemenkeu harus menampilkan Jadwal Tahapan (CPNS)');

  // 3. Exact jabatan filter (`jab`) mencegah kolisi substring (cth. Dokter Ahli Pertama vs Dokter Gigi)
  const kejIdx = hub.store.dict.instansi.indexOf('Kejaksaan Republik Indonesia');
  const dokIdx = hub.store.dict.jabatan.indexOf('Dokter Ahli Pertama');
  assert.ok(kejIdx >= 0 && dokIdx >= 0);
  hub.store.filters = { ...hub.defaultFilters(), instansi: String(kejIdx), jab: String(dokIdx) };
  const exactJabRows = hub.getFilteredRows();
  assert.ok(exactJabRows.length > 0 && exactJabRows.every(r => r.i === kejIdx && r.j === dokIdx));

  // 4. Hash round-trip `jab`, sanitasi param invalid, dan bare `#jelajah` mereset filter
  hub.store.route = 'jelajah';
  const jabHash = hub.buildHashString();
  assert.ok(jabHash.includes(`jab=${dokIdx}`));
  hub.store.filters = hub.defaultFilters();
  hub.applyHashToState(jabHash);
  assert.equal(hub.store.filters.jab, String(dokIdx));

  hub.applyHashToState('#jelajah?gaji=abc&prov=99&inst=999999&jur=');
  assert.equal(hub.store.filters.minGaji, '');
  assert.equal(hub.store.filters.prov, '');
  assert.equal(hub.store.filters.instansi, '');
  assert.equal(hub.store.filters.jurusan.length, 0);

  hub.store.filters = { ...hub.defaultFilters(), instansi: String(kejIdx), jab: String(dokIdx) };
  hub.applyHashToState('#jelajah');
  assert.equal(hub.store.filters.instansi, '');
  assert.equal(hub.store.filters.jab, '');

  // 5. Stale compareIds tidak memblokir batas 4 formasi
  const real1 = hub.store.rows[0];
  const real2 = hub.store.rows[1];
  hub.store.compareIds = ['ghost-1', 'ghost-2', 'ghost-3', real1.id];
  hub.store.toggleCompare(real2.id);
  assert.deepEqual(hub.store.compareIds, [real1.id, real2.id]);
  hub.store.clearCompare();

  // 6. loadLS menolak tipe JSON yang salah
  window.localStorage.setItem('casnhub:testbad', '5');
  assert.deepEqual(hub.loadLS('testbad', [], Array.isArray), []);
  window.localStorage.removeItem('casnhub:testbad');

  // 7. ICS menyertakan DTSTAMP & UID konsisten lintas posisi indeks
  const stageA = {
    rekrutmenId: 'rek-123',
    instansi: 'Kementerian Keuangan',
    event: 'CASN 2026',
    pengadaan: 'CPNS',
    nama: 'Pendaftaran',
    mulai: '2026-09-01 00:00:00',
    akhir: '2026-09-10 23:59:00',
    link: 'https://example.com'
  };
  const stageB = { ...stageA, nama: 'Seleksi Administrasi', mulai: '2026-09-11 00:00:00' };
  const icsSingle = hub.buildICS([stageA]);
  const icsMulti = hub.buildICS([stageB, stageA]);
  assert.ok(icsSingle.includes('DTSTAMP:'), 'ICS wajib memiliki DTSTAMP');
  const uidSingle = icsSingle.match(/^UID:(.+)$/m)?.[1];
  const uidMultiMatches = [...icsMulti.matchAll(/^UID:(.+)$/gm)].map(m => m[1]);
  assert.ok(uidSingle && uidMultiMatches.includes(uidSingle), 'UID tahap yang sama harus identik di Export Single & Export Semua');

  // 8. mergeGrabbedPdfs memprioritaskan 5 PDF kurasi lama terhadap hasil crawl baru
  const curated5 = Array.from({ length: 5 }, (_, k) => ({
    title: `Kurasi ${k + 1}`,
    url: `https://example.go.id/curated-${k + 1}.pdf`,
    downloadUrl: `https://example.go.id/curated-${k + 1}.pdf`,
    kind: 'pdf'
  }));
  const crawled2 = Array.from({ length: 2 }, (_, k) => ({
    title: `Crawl ${k + 1}`,
    url: `https://example.go.id/crawled-${k + 1}.pdf`,
    downloadUrl: `https://example.go.id/crawled-${k + 1}.pdf`,
    kind: 'pdf'
  }));
  assert.deepEqual(mergeGrabbedPdfs(curated5, crawled2), curated5);

  // 9. Format persentase lokal Indonesia
  assert.equal(hub.fmtPct(85.3), '85,3');

  hub.store.resetFilters();
});

await test('hanya CPNS ditampilkan & UI disederhanakan tanpa filter pengadaan', () => {
  const raw = window.__CASN_FORMASI__;
  const cpnsIdx = raw.dict.pengadaan.indexOf('CPNS');
  const expectedRows = raw.rows.filter(r => r.p === cpnsIdx);
  const expectedKeb = expectedRows.reduce((acc, r) => acc + (r.n || 0), 0);

  assert.ok(cpnsIdx >= 0);
  assert.equal(hub.store.rows.length, expectedRows.length);
  assert.equal(hub.store.totalKebutuhan, expectedKeb);
  assert.ok(hub.store.rows.every(r => hub.store.dict.pengadaan[r.p] === 'CPNS'), 'Semua baris harus CPNS');

  const kemensosIdx = hub.store.dict.instansi.indexOf('Kementerian Sosial');
  const expectedActiveInst = new Set(expectedRows.map(r => r.i)).size;
  assert.equal(hub.store.activeInstansiIdx.length, expectedActiveInst);
  assert.ok(hub.store.activeInstansiIdx.length >= 23 && hub.store.activeInstansiIdx.length <= 24, `Harus memuat 23–24 instansi CPNS aktif, dapat ${hub.store.activeInstansiIdx.length}`);
  assert.equal(hub.store.activeInstansiIdx.includes(kemensosIdx), false, 'Kementerian Sosial (non-CPNS) tidak boleh ada di activeInstansiIdx');
  assert.ok(hub.store.tahapan.every(t => t.pengadaan === 'CPNS'), 'Semua jadwal tahapan harus CPNS');
  assert.equal(hub.store.portalDirectory.some(e => e.name === 'Kementerian Sosial'), false, 'Direktori instansi tidak boleh memuat Kementerian Sosial');

  hub.store.resetFilters();
  hub.renderExplorer();
  const expHtml = document.getElementById('view-jelajah').innerHTML;
  assert.equal(expHtml.includes('id="flt-pengadaan"'), false, 'Filter Jenis Pengadaan tidak boleh muncul');
  assert.ok(expHtml.includes('id="flt-more"'), 'Filter lanjutan collapsible harus ada');
  assert.ok(expHtml.includes('id="flt-metode"'), 'Filter Metode Seleksi harus ada di sidebar');
  assert.ok(expHtml.includes('id="flt-toefl"'), 'Filter Syarat TOEFL harus ada di sidebar');
  assert.ok(expHtml.indexOf('id="flt-toefl"') < expHtml.indexOf('id="flt-more"'), 'Filter TOEFL harus berada di filter utama (sebelum Filter lanjutan)');

  const totalMetode = Object.values(hub.store.metodeCounts || {}).reduce((a, b) => a + b, 0);
  assert.equal(totalMetode, hub.store.rows.length, 'Total metodeCounts harus sama dengan jumlah rows');

  hub.store.filters = { ...hub.defaultFilters(), metode: 'full_cat' };
  const rowsFull = hub.getFilteredRows();
  assert.equal(rowsFull.length, hub.store.metodeCounts.full_cat);
  assert.ok(rowsFull.every(r => r._metode === 'full_cat'));

  if (hub.store.metodeCounts.non_cat > 0) {
    hub.store.filters = { ...hub.defaultFilters(), metode: 'non_cat' };
    const rowsNonCat = hub.getFilteredRows();
    assert.equal(rowsNonCat.length, hub.store.metodeCounts.non_cat);
    assert.ok(rowsNonCat.every(r => r._metode === 'non_cat'));
  }

  hub.store.filters = { ...hub.defaultFilters(), toeflMode: 'no' };
  const rowsNoToefl = hub.getFilteredRows();
  assert.ok(rowsNoToefl.length > 0 && rowsNoToefl.every(r => r._hasToefl === false));

  hub.store.filters = { ...hub.defaultFilters(), toeflMode: 'yes' };
  const rowsYesToefl = hub.getFilteredRows();
  assert.ok(rowsYesToefl.length > 0 && rowsYesToefl.every(r => r._hasToefl === true));

  hub.applyHashToState('#jelajah?peng=0');
  assert.equal(hub.store.filters.pengadaan, '', 'Parameter hash peng=0 harus diabaikan');
  hub.store.resetFilters();
});

await test('data instansi resmi, hitung mundur pendaftaran, profil TOEFL/metode, & favorit tersembunyi', () => {
  assert.equal(hub.store.instansiResmi.kementerian.length, 15);
  assert.equal(hub.store.instansiResmi.lembaga.length, 9);
  assert.equal(hub.store.instansiResmi.totalFormasiResmi, 154052);
  const expectedAktif = hub.store.portalDirectory.filter(e => e.isResmi && e.formasiCount > 0).length;
  const expectedMenunggu = hub.store.portalDirectory.filter(e => e.isResmi && e.formasiCount === 0).map(e => e.short).sort();
  assert.equal(hub.store.instansiResmiStats.total, 24);
  assert.equal(hub.store.instansiResmiStats.aktif, expectedAktif);
  assert.ok(expectedAktif >= 23 && expectedAktif <= 24, `Instansi resmi aktif harus 23–24, dapat ${expectedAktif}`);
  assert.equal(hub.store.instansiResmiStats.aktif + hub.store.instansiResmiStats.menunggu.length, 24);
  const menungguSorted = [...hub.store.instansiResmiStats.menunggu].sort();
  assert.equal(JSON.stringify(menungguSorted), JSON.stringify(expectedMenunggu));

  const regLive = hub.getPendaftaranStatus(new Date('2026-12-04T12:00:00+07:00'));
  assert.equal(regLive.code, 'live');
  assert.equal(regLive.countdown, 'Sisa 17 hari');
  assert.equal(hub.getPendaftaranStatus(new Date('2026-12-22T08:00:00+07:00')).code, 'done');
  assert.equal(hub.getPendaftaranStatus(new Date('2026-11-20T08:00:00+07:00')).code, 'upcoming');

  const jelajahEl = document.getElementById('view-jelajah');
  jelajahEl.innerHTML = '';
  hub.store.resetFilters();
  hub.renderExplorer();
  const expHtml = jelajahEl.innerHTML;
  assert.ok(expHtml.includes('id="exp-status-strip"'), 'Strip status pendaftaran harus tampil di Jelajah');
  assert.ok(expHtml.includes(`${expectedAktif} dari 24 instansi resmi`), `Hero harus menampilkan ${expectedAktif} dari 24 instansi resmi`);
  if (expectedMenunggu.length > 0) {
    assert.ok(expHtml.includes(expectedMenunggu[0]), 'Catatan instansi yang menunggu formasi harus tampil');
  }

  const prevProfile = { ...hub.store.profile, jurusan: [...(hub.store.profile.jurusan || [])] };
  try {
    hub.store.saveProfile({ active: true, noToefl: true, metode: 'full_cat', jurusan: [], usia: '', minGaji: '' });
    const profRows = hub.getFilteredRows();
    assert.ok(profRows.length > 0 && profRows.every(r => r._hasToefl === false && r._metode === 'full_cat'));
  } finally {
    hub.store.saveProfile(prevProfile);
  }

  hub.store.favorites.add('id-tidak-ada');
  hub.renderFavoritesView();
  const favHtml = document.getElementById('view-favorit').innerHTML;
  assert.ok(favHtml.includes('id="fav-hidden-notice"'), 'Notifikasi favorit tersembunyi harus muncul');
  const prunedCount = hub.store.pruneMissingFavorites();
  assert.ok(prunedCount >= 1);
  assert.equal(hub.store.favorites.has('id-tidak-ada'), false);

  // Verifikasi hasil perbaikan audit data kurasi
  const metInst = window.__CASN_METODE__.instansi;
  assert.equal(metInst['Kementerian Pendidikan Dasar dan Menengah'].nomorPengumuman, '26289/B/MDM.A/KP.01.01/2026');
  const binPsiko = metInst['Badan Intelijen Negara'].skbItems.find(x => /psikologi/i.test(x.nama));
  assert.equal(binPsiko?.menggugurkan, true);
  assert.ok(metInst['Kementerian Luar Negeri'].skbItems.some(x => x.bobot === '40%') && metInst['Kementerian Luar Negeri'].skbItems.some(x => x.bobot === '10%'));
  assert.ok(hub.SKD_PASSING_GRADE.jalur.some(j => /diaspora/i.test(j.nama)));
  assert.ok(hub.SKD_PASSING_GRADE.jalur.some(j => /olahragawan/i.test(j.nama)));
  hub.store.resetFilters();
});

console.log(`\nTotal: ${passed} passed, ${failed} failed`);
