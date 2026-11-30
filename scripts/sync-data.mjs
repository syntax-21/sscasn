// scripts/sync-data.mjs — Refresh CASN 2026 data & instansi logos (with retry & validation)
// Run: node scripts/sync-data.mjs

import { writeFile, mkdir, access } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const dataDir = resolve(rootDir, 'data');
const logoDir = resolve(rootDir, 'assets', 'logo');
const BASE = 'https://sscasn.januy.co.id';

const FILES = [
  { url: `${BASE}/api/formasi`, out: 'formasi.js', globalName: '__CASN_FORMASI__', required: true },
  { url: `${BASE}/api/tahapan`, out: 'tahapan.js', globalName: '__CASN_TAHAPAN__', required: false },
  { url: `${BASE}/api/updates`, out: 'updates.js', globalName: '__CASN_UPDATES__', required: false },
  { url: `${BASE}/api/meta`, out: 'meta.json', globalName: null, required: false }
];

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25_000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) return res;
      if (attempt === retries) throw new Error(`HTTP ${res.status} on ${url}`);
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise(r => setTimeout(r, 1500 * attempt));
    }
  }
}

async function exists(p) {
  try { await access(p); return true; } catch { return false; }
}

await mkdir(dataDir, { recursive: true });
await mkdir(logoDir, { recursive: true });

let formasiObj = null;

for (const item of FILES) {
  try {
    const res = await fetchWithRetry(item.url);
    const text = (await res.text()).trim();
    const parsed = JSON.parse(text); // Validate JSON before writing

    if (item.out === 'formasi.js') {
      if (!Array.isArray(parsed.rows) || parsed.rows.length === 0) {
        throw new Error('Upstream formasi.rows kosong — skip overwrite demi keamanan');
      }
      formasiObj = parsed;
    }

    const payload = item.globalName ? `window.${item.globalName}=${text};\n` : text + '\n';
    await writeFile(resolve(dataDir, item.out), payload, 'utf8');
    console.log(`Synced ${item.out} (${(payload.length / 1024).toFixed(1)} KB)`);
  } catch (err) {
    if (item.required) throw err;
    console.warn(`Skipped optional ${item.out}: ${err.message}`);
  }
}

if (formasiObj?.dict?.instansiLogo) {
  let downloaded = 0;
  let skipped = 0;
  for (const rel of formasiObj.dict.instansiLogo) {
    if (!rel) continue;
    const fname = basename(rel);
    const dst = resolve(logoDir, fname);
    if (await exists(dst)) {
      skipped++;
      continue;
    }
    const res = await fetchWithRetry(`${BASE}${rel}`, 2).catch(() => null);
    if (res && res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 200) {
        await writeFile(dst, buf);
        downloaded++;
      }
    }
  }
  console.log(`Logos: ${downloaded} baru diunduh, ${skipped} sudah ada`);
}
