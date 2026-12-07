// scripts/sync-data.mjs — Refresh CASN 2026 data & instansi logos (with retry & validation)
// Run: node scripts/sync-data.mjs
// Validate local data only: node scripts/sync-data.mjs --check

import { writeFile, readFile, stat, mkdir, access } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const dataDir = resolve(rootDir, 'data');
const logoDir = resolve(rootDir, 'assets', 'logo');
const BASE = 'https://sscasn.januy.co.id';
const BKN_BASE = 'https://sscasn.bkn.go.id';

const FILES = [
  { url: `${BASE}/api/formasi`, out: 'formasi.js', globalName: '__CASN_FORMASI__', required: true },
  { url: `${BASE}/api/tahapan`, out: 'tahapan.js', globalName: '__CASN_TAHAPAN__', required: false },
  { url: `${BASE}/api/updates`, out: 'updates.js', globalName: '__CASN_UPDATES__', required: false },
  { url: `${BASE}/api/meta`, out: 'meta.json', globalName: null, required: false }
];

function validatePayload(out, parsed, { prevRows = 0 } = {}) {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`${out}: payload bukan objek JSON`);
  }
  if (out === 'formasi.js') {
    if (!Array.isArray(parsed.rows) || parsed.rows.length === 0) {
      throw new Error('Upstream formasi.rows kosong — skip overwrite demi keamanan');
    }
    if (prevRows >= 1000 && parsed.rows.length < prevRows * 0.7 && !process.argv.includes('--force')) {
      throw new Error(`Upstream formasi turun drastis (${parsed.rows.length} dari ${prevRows} baris) — skip overwrite; jalankan dengan --force bila memang benar`);
    }
    if (!parsed.dict || !Array.isArray(parsed.dict.instansi) || !Array.isArray(parsed.dict.jabatan)) {
      throw new Error('formasi.dict tidak lengkap');
    }
  } else if (out === 'tahapan.js') {
    if (!Array.isArray(parsed.rekrutmen)) {
      throw new Error('tahapan.rekrutmen bukan array');
    }
  } else if (out === 'updates.js') {
    if (!Array.isArray(parsed.updates)) {
      throw new Error('updates.updates bukan array');
    }
  }
}

async function fetchWithRetry(url, retries = 3, { type = 'text', timeoutMs = 90_000 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status} on ${url}`);
      const body = type === 'buffer'
        ? Buffer.from(await res.arrayBuffer())
        : await res.text();
      return { ok: true, status: res.status, headers: res.headers, body };
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise(r => setTimeout(r, 1500 * attempt));
    } finally {
      clearTimeout(timer);
    }
  }
}

export function resolveLogoInfo(rel) {
  if (!rel || typeof rel !== 'string') return null;
  const trimmed = rel.trim();
  if (!trimmed) return null;
  const isAbs = /^https?:\/\//i.test(trimmed);
  const relPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const url = isAbs ? trimmed : `${BASE}${relPath}`;
  const fallbackUrls = isAbs ? [] : [`${BKN_BASE}${relPath}`];
  const cleanPath = (isAbs ? new URL(url).pathname : trimmed).split('?')[0].split('#')[0];
  const fname = basename(cleanPath);
  return fname ? { url, fallbackUrls, fname } : null;
}

async function exists(p) {
  try { await access(p); return true; } catch { return false; }
}

function findTahapanLink(tahapanObj, instansiName) {
  const reks = Array.isArray(tahapanObj?.rekrutmen) ? tahapanObj.rekrutmen : [];
  const matches = reks
    .filter(r => r.instansi === instansiName)
    .sort((a, b) => {
      const rank = (x) => x.pengadaan === 'CPNS' ? 0 : (String(x.pengadaan || '').startsWith('PPPK') ? 1 : 2);
      return rank(a) - rank(b);
    });
  for (const rek of matches) {
    const pendaft = (rek.tahapan || []).find(s => s.nama === 'Pendaftaran' && s.link && s.link.trim() && s.link.trim() !== '-');
    if (pendaft) {
      const raw = pendaft.link.trim();
      return /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`;
    }
  }
  return '';
}

export function mergeMetodeStubs(existingMetode, formasiObj, tahapanObj) {
  const base = existingMetode && typeof existingMetode === 'object'
    ? { updatedAt: existingMetode.updatedAt ?? null, instansi: { ...(existingMetode.instansi || {}) } }
    : { updatedAt: null, instansi: {} };

  let changed = false;
  for (const inst of formasiObj?.dict?.instansi || []) {
    const cur = base.instansi[inst];
    const discoveredLink = findTahapanLink(tahapanObj, inst);
    if (!cur) {
      base.instansi[inst] = {
        mode: 'unknown',
        catatan: '',
        sumber: discoveredLink
      };
      changed = true;
    } else if (!cur.sumber && discoveredLink) {
      base.instansi[inst] = { ...cur, sumber: discoveredLink };
      changed = true;
    }
  }
  return { merged: base, changed };
}

async function checkLocalData() {
  const ctx = { window: {} };
  for (const item of FILES) {
    const filePath = resolve(dataDir, item.out);
    if (!(await exists(filePath))) {
      if (item.required) throw new Error(`File wajib hilang: ${item.out}`);
      console.warn(`Optional missing: ${item.out}`);
      continue;
    }
    const raw = await readFile(filePath, 'utf8');
    if (item.globalName) {
      vm.runInNewContext(raw, ctx);
      validatePayload(item.out, ctx.window[item.globalName]);
    } else {
      validatePayload(item.out, JSON.parse(raw));
    }
    console.log(`OK ${item.out}`);
  }

  const formasi = ctx.window.__CASN_FORMASI__;
  const metodePath = resolve(dataDir, 'metode-seleksi.js');
  if (await exists(metodePath)) {
    vm.runInNewContext(await readFile(metodePath, 'utf8'), ctx);
    const met = ctx.window.__CASN_METODE__;
    if (!met || typeof met !== 'object' || !met.instansi || typeof met.instansi !== 'object') {
      throw new Error('metode-seleksi.js: struktur __CASN_METODE__.instansi tidak valid');
    }
    console.log('OK metode-seleksi.js');
  }
  const portalPath = resolve(dataDir, 'portal-instansi.js');
  if (await exists(portalPath)) {
    vm.runInNewContext(await readFile(portalPath, 'utf8'), ctx);
    const portals = ctx.window.__CASN_PORTALS__;
    if (!portals || !Array.isArray(portals.instansi) || portals.instansi.length === 0) {
      throw new Error('portal-instansi.js: struktur __CASN_PORTALS__.instansi tidak valid');
    }
    console.log(`OK portal-instansi.js (${portals.instansi.length} instansi)`);
  }
  const pelamarPath = resolve(dataDir, 'pelamar-bkn.js');
  if (await exists(pelamarPath)) {
    vm.runInNewContext(await readFile(pelamarPath, 'utf8'), ctx);
    const pel = ctx.window.__CASN_PELAMAR__;
    if (!pel || typeof pel !== 'object' || !pel.instansi || typeof pel.instansi !== 'object') {
      throw new Error('pelamar-bkn.js: struktur __CASN_PELAMAR__.instansi tidak valid');
    }
    console.log(`OK pelamar-bkn.js (${Object.keys(pel.instansi).length} instansi, ${pel.totalPelamar} pelamar)`);
  }
  const missingLogos = [];
  for (const rel of formasi?.dict?.instansiLogo || []) {
    const info = resolveLogoInfo(rel);
    if (!info) continue;
    const dst = resolve(logoDir, info.fname);
    if (!(await exists(dst))) missingLogos.push(info.fname);
  }
  if (missingLogos.length) {
    console.warn(`Logo belum terunduh (${missingLogos.length}): ${missingLogos.join(', ')}`);
  } else {
    console.log('Logos: semua logo instansi lengkap');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    await checkLocalData();
    process.exit(0);
  }

  await mkdir(dataDir, { recursive: true });
  await mkdir(logoDir, { recursive: true });

  let prevRows = 0;
  try {
    const formasiPath = resolve(dataDir, 'formasi.js');
    if (await exists(formasiPath)) {
      const ctx = { window: {} };
      vm.runInNewContext(await readFile(formasiPath, 'utf8'), ctx);
      prevRows = ctx.window.__CASN_FORMASI__?.rows?.length || 0;
    }
  } catch {}

  let formasiObj = null;
  let tahapanObj = null;

  for (const item of FILES) {
    try {
      const { body } = await fetchWithRetry(item.url);
      const text = body.trim();
      const parsed = JSON.parse(text);
      validatePayload(item.out, parsed, { prevRows });

      if (item.out === 'formasi.js') formasiObj = parsed;
      if (item.out === 'tahapan.js') tahapanObj = parsed;

      const payload = item.globalName ? `window.${item.globalName}=${text};\n` : text + '\n';
      await writeFile(resolve(dataDir, item.out), payload, 'utf8');
      console.log(`Synced ${item.out} (${(payload.length / 1024).toFixed(1)} KB)`);
    } catch (err) {
      if (item.required) throw err;
      console.warn(`Skipped optional ${item.out}: ${err.message}`);
    }
  }

  // Keep existing manual curations in data/metode-seleksi.js and add stubs for any newly discovered instansi
  if (formasiObj) {
    const metodePath = resolve(dataDir, 'metode-seleksi.js');
    let existingMetode = null;
    if (await exists(metodePath)) {
      const ctx = { window: {} };
      vm.runInNewContext(await readFile(metodePath, 'utf8'), ctx);
      existingMetode = ctx.window.__CASN_METODE__;
    }
    const { merged, changed } = mergeMetodeStubs(existingMetode, formasiObj, tahapanObj);
    if (changed || !existingMetode) {
      const header = '// data/metode-seleksi.js — Kurasi status metode tes per instansi (Full CAT vs Ada Non-CAT)\n'
        + '// Entri instansi baru ditambahkan otomatis tanpa menimpa kurasi manual yang sudah ada.\n';
      const sortedInst = Object.fromEntries(
        Object.entries(merged.instansi).sort(([a], [b]) => a.localeCompare(b, 'id'))
      );
      const body = JSON.stringify({ updatedAt: merged.updatedAt, instansi: sortedInst }, null, 2);
      await writeFile(metodePath, `${header}window.__CASN_METODE__ = ${body};\n`, 'utf8');
      console.log('Updated data/metode-seleksi.js (preserved existing curations)');
    }
  }

  if (formasiObj?.dict?.instansiLogo) {
    const refreshLogos = process.argv.includes('--refresh-logos');
    let downloaded = 0;
    let skipped = 0;
    let failed = 0;
    for (const rel of formasiObj.dict.instansiLogo) {
      const info = resolveLogoInfo(rel);
      if (!info) continue;
      const dst = resolve(logoDir, info.fname);
      const localStat = await stat(dst).catch(() => null);
      if (!refreshLogos && localStat && localStat.size > 200) {
        skipped++;
        continue;
      }
      const candidates = [info.url, ...(info.fallbackUrls || [])];
      let saved = false;
      for (const candidateUrl of candidates) {
        const res = await fetchWithRetry(candidateUrl, 2, { type: 'buffer', timeoutMs: 30_000 }).catch(() => null);
        const ct = (res?.headers?.get('content-type') || '').toLowerCase();
        if (res && res.ok && (!ct || ct.startsWith('image/') || ct.includes('octet-stream'))) {
          const buf = res.body;
          if (buf.length > 200) {
            await writeFile(dst, buf);
            downloaded++;
            saved = true;
            break;
          }
        }
      }
      if (!saved) {
        failed++;
        console.warn(`Gagal mengunduh logo: ${info.url}`);
      }
    }
    console.log(`Logos: ${downloaded} diunduh, ${skipped} sudah ada, ${failed} gagal`);
  }
}
