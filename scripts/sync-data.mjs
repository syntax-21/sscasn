// scripts/sync-data.mjs — Optional helper to refresh CASN 2026 data & instansi logos
// Run: node scripts/sync-data.mjs

import { writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const dataDir = resolve(rootDir, 'data');
const logoDir = resolve(rootDir, 'assets', 'logo');
const BASE = 'https://sscasn.januy.co.id';

const FILES = [
  { url: `${BASE}/api/formasi`, out: 'formasi.js', globalName: '__CASN_FORMASI__' },
  { url: `${BASE}/api/tahapan`, out: 'tahapan.js', globalName: '__CASN_TAHAPAN__' },
  { url: `${BASE}/api/updates`, out: 'updates.js', globalName: '__CASN_UPDATES__' },
  { url: `${BASE}/api/meta`, out: 'meta.json', globalName: null }
];

await mkdir(dataDir, { recursive: true });
await mkdir(logoDir, { recursive: true });

let formasiObj = null;

for (const item of FILES) {
  const res = await fetch(item.url);
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${item.url}`);
  const text = (await res.text()).trim();
  const parsed = JSON.parse(text);
  if (item.out === 'formasi.js') formasiObj = parsed;
  const payload = item.globalName ? `window.${item.globalName}=${text};\n` : text + '\n';
  await writeFile(resolve(dataDir, item.out), payload, 'utf8');
  console.log(`Synced ${item.out} (${(payload.length / 1024).toFixed(1)} KB)`);
}

if (formasiObj?.dict?.instansiLogo) {
  let ok = 0;
  for (const rel of formasiObj.dict.instansiLogo) {
    if (!rel) continue;
    const fname = basename(rel);
    const res = await fetch(`${BASE}${rel}`).catch(() => null);
    if (res && res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      await writeFile(resolve(logoDir, fname), buf);
      ok++;
    }
  }
  console.log(`Synced ${ok}/${formasiObj.dict.instansiLogo.length} instansi logos`);
}
