// scripts/sync-pdfs.mjs — Grab direct official CASN/CPNS/PPPK PDF links from agency portals
// Run: node scripts/sync-pdfs.mjs
// Safe & respectful: skips CAPTCHA/anti-bot pages without bypassing, preserves existing verified links.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const dataDir = resolve(rootDir, 'data');
const portalPath = resolve(dataDir, 'portal-instansi.js');
const tahapanPath = resolve(dataDir, 'tahapan.js');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const FETCH_TIMEOUT_MS = 14_000;

const KEYWORDS_CASN = /\b(cpns|casn|pppk|rekrutmen|pengadaan|formasi|seleksi|penerimaan|lowongan|persyaratan|rincian|lampiran|kebutuhan|kelulusan|administrasi|kualdik|poltekpin|kedinasan|surat\s+pernyataan|surat\s+lamaran)\b/i;
const KEYWORDS_STRICT_PDF = /(cpns|casn|pppk|rekrutmen|pengadaan|formasi|seleksi|penerimaan|lowongan|kualdik|poltekpin|kedinasan|sekolah\s+rakyat|sekolah\s+nasional|surat[\s_-]+pernyataan|surat[\s_-]+lamaran|alokasi[\s_-]+kebutuhan)/i;
const KEYWORDS_EXCLUDE = /(buku[\s_-]+putih|rencana[\s_-]+strategis|lkjip|lakip|lakin|renstra|renja|dipa|rkakl|apbn|neraca|laporan[\s_-]+keuangan|laporan[\s_-]+kinerja|profil[\s_-]+kesehatan|kebijakan[\s_-]+umum|kebijakan[\s_-]+penyelenggaraan|penggerak[\s_-]+ham|daftar[\s_-]+informasi[\s_-]+publik|standar[\s_-]+pelayanan[\s_-]+informasi|ppid\.|perpres|permen[\s_-]+jakgara|wira[\s_-]+compressed|statistik|survei|buletin|majalah|jurnal|kebijakan[\s_-]+privasi|privacy|sitemap|login|register)/i;
const DEDICATED_CASN_HOST_RE = /^(?:casn|e-casn|rekrutmen|rekrutmen-asn|sdmao|sekdin|catar|spmb|ptb|spcp|sipencatar|osdm)\./i;
const ANTI_BOT_RE = /(cf-turnstile|challenges\.cloudflare\.com|just a moment\.\.\.|verify you are human|g-recaptcha|hcaptcha|attention required! \| cloudflare)/i;

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtmlEntities(String(html || '').replace(/<[^>]+>/g, ' '));
}

function toAbsoluteUrl(raw, baseUrl) {
  if (!raw) return null;
  const cleaned = decodeHtmlEntities(raw).replace(/\\u002F/gi, '/').replace(/\\\//g, '/').trim();
  if (!cleaned || cleaned.startsWith('#') || /^(javascript|mailto|tel|data):/i.test(cleaned)) return null;
  try {
    const u = new URL(cleaned, baseUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    u.hash = '';
    return u.href;
  } catch {
    return null;
  }
}

export function classifyDirectDocUrl(url) {
  if (!url) return null;
  const gdFile = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i)
    || url.match(/drive\.google\.com\/open\?id=([A-Za-z0-9_-]+)/i)
    || url.match(/drive\.google\.com\/uc\?(?:[^#]*&)?id=([A-Za-z0-9_-]+)/i);
  if (gdFile) {
    const id = gdFile[1];
    return {
      kind: 'pdf',
      url: `https://drive.google.com/file/d/${id}/view`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`
    };
  }
  if (/drive\.google\.com\/drive\/folders\/([A-Za-z0-9_-]+)/i.test(url)) {
    return {
      kind: 'drive_folder',
      url,
      downloadUrl: null
    };
  }
  if (/\.pdf(?:$|[?#])/i.test(url)) {
    return {
      kind: 'pdf',
      url,
      downloadUrl: url
    };
  }
  if (/\/(download|unduh|media|lampiran|berkas|dokumen|file)\/\d+/i.test(url)
    || /[?&](?:download|file|attachment)=/i.test(url)) {
    return {
      kind: 'pdf',
      url,
      downloadUrl: url
    };
  }
  return null;
}

function cleanPdfTitle(rawText, url, fallbackLabel = '') {
  const genericRe = /^(download|unduh|unduh\s+file\s+pengumuman|klik\s*di\s*sini|di\s*sini|disini|lihat|lihat\s+pengumuman(\s+lengkap)?|buka|pdf|pengumuman|selengkapnya|file|lampiran\s+pdf|dokumen)$/i;
  let t = stripTags(rawText)
    .replace(/^[\s•\-–—|·]+|[\s•\-–—|·]+$/g, '')
    .replace(/\s*\(unduh\)\s*$/i, '')
    .trim();

  let fromFile = '';
  try {
    const u = new URL(url);
    const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (seg && !/^\d+$/.test(seg) && !/^(view|download|file|media|uc)$/i.test(seg)) {
      fromFile = seg
        .replace(/\.pdf$/i, '')
        .replace(/^(?:\d{8}|\d{5}|1-S\.Peng)-/i, '')
        .replace(/[_+]+/g, ' ')
        .replace(/-/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
  } catch {}

  if (!t || t.length < 4 || genericRe.test(t)) {
    t = fromFile || fallbackLabel || 'Dokumen PDF Pengumuman';
  } else if (/^\d+\s+1-S\.Peng/i.test(t) && fromFile) {
    t = fromFile;
  }
  return t.length > 105 ? t.slice(0, 102).trim() + '…' : t;
}

function getCanonicalFileKey(url) {
  try {
    const u = new URL(url);
    const gd = url.match(/(?:file\/d\/|[?&]id=)([A-Za-z0-9_-]+)/i);
    if (gd) return 'gd:' + gd[1];
    const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
    if (seg.endsWith('.pdf')) return `${u.hostname.replace(/^www\./, '')}:${seg}`;
    return url.replace(/\/+$/, '').toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

function scoreCandidate(url, text, pageContext = '') {
  const ownHay = `${text} ${url}`.toLowerCase();
  const fullHay = `${text} ${url} ${pageContext}`.toLowerCase();
  if (KEYWORDS_EXCLUDE.test(ownHay)) return -200;

  let isDedicatedHost = false;
  try {
    isDedicatedHost = DEDICATED_CASN_HOST_RE.test(new URL(url).hostname)
      || DEDICATED_CASN_HOST_RE.test(new URL(pageContext).hostname);
  } catch {}

  const hasStrictKeyword = KEYWORDS_STRICT_PDF.test(ownHay)
    || (isDedicatedHost && (KEYWORDS_STRICT_PDF.test(fullHay) || /pengumuman/i.test(fullHay)));
  if (!hasStrictKeyword) return -150;

  let score = 0;
  if (/2026/.test(ownHay)) score += 60;
  else if (/2026/.test(fullHay)) score += 35;
  else if (/2025/.test(ownHay)) score += 5;
  else if (/202[0-4]|201\d/.test(ownHay)) score -= 50;

  if (/\b(cpns|casn)\b/.test(ownHay)) score += 35;
  if (/\bpppk\b/.test(ownHay)) score += 22;
  if (/pengumuman/i.test(ownHay)) score += 20;
  if (/(formasi|rincian|alokasi|kebutuhan|lampiran|persyaratan|kualdik)/i.test(ownHay)) score += 18;
  if (/jadwal|seleksi|rekrutmen|penerimaan|surat[\s_-]+pernyataan/i.test(ownHay)) score += 12;
  if (/paruh[\s_-]+waktu/i.test(ownHay)) score -= 25;
  if (/\.pdf(?:$|[?#])/i.test(url)) score += 15;
  if (/drive\.google\.com\/file\/d\//i.test(url)) score += 14;
  if (/drive\.google\.com\/drive\/folders\//i.test(url)) score += 10;
  return score;
}

async function fetchUrl(url, method = 'GET') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,application/pdf,*/*;q=0.8',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.7'
      }
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const finalUrl = res.url || url;
    if (method === 'HEAD') {
      return { ok: res.ok, status: res.status, ct, finalUrl, text: '' };
    }
    if (ct.includes('application/pdf') || ct.includes('application/octet-stream')) {
      try { await res.body?.cancel(); } catch {}
      return { ok: res.ok, status: res.status, ct, finalUrl, text: '', isBinaryPdf: true };
    }
    const text = await res.text();
    const gated = res.status === 403 || res.status === 429 || (text.length < 40_000 && ANTI_BOT_RE.test(text));
    return { ok: res.ok && !gated, status: res.status, ct, finalUrl, text, gated };
  } catch (err) {
    return { ok: false, status: 0, ct: '', finalUrl: url, text: '', error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

export function extractLinksFromHtml(html, baseUrl) {
  const docLinks = [];
  const navLinks = [];
  const seen = new Set();
  const baseHost = (() => { try { return new URL(baseUrl).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const baseRoot = baseHost.split('.').slice(-3).join('.');

  const pushDoc = (rawUrl, rawText) => {
    const abs = toAbsoluteUrl(rawUrl, baseUrl);
    if (!abs || seen.has(abs)) return;
    const cls = classifyDirectDocUrl(abs);
    if (!cls) return;
    seen.add(abs);
    docLinks.push({
      ...cls,
      title: cleanPdfTitle(rawText, abs),
      score: scoreCandidate(abs, rawText, baseUrl)
    });
  };

  // 1. <a href="...">text</a>
  const aRe = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = aRe.exec(html)) !== null) {
    const href = m[1] || m[2] || m[3] || '';
    const text = stripTags(m[4] || '');
    const abs = toAbsoluteUrl(href, baseUrl);
    if (!abs) continue;

    const cls = classifyDirectDocUrl(abs);
    if (cls) {
      pushDoc(abs, text);
      continue;
    }

    // Candidate 1-hop subpage on same agency root domain
    try {
      const host = new URL(abs).hostname.replace(/^www\./, '');
      const sameAgency = host === baseHost || (baseRoot && host.endsWith('.' + baseRoot)) || host === baseRoot;
      if (sameAgency && !/\.(jpg|jpeg|png|webp|gif|svg|css|js|ico|mp4|zip|rar)(?:$|\?)/i.test(abs)) {
        const hay = `${text} ${abs}`;
        if (KEYWORDS_CASN.test(hay) && !KEYWORDS_EXCLUDE.test(hay)) {
          navLinks.push({ url: abs, text, score: scoreCandidate(abs, text) });
        }
      }
    } catch {}
  }

  // 2. <iframe src="...">, <embed src="...">, <object data="...">
  const mediaRe = /<(?:iframe|embed|object)\b[^>]*\b(?:src|data)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
  while ((m = mediaRe.exec(html)) !== null) {
    const src = m[1] || m[2] || '';
    if (src) pushDoc(src, 'Lampiran PDF');
  }

  // 3. Raw PDF / Google Drive URLs inside inline scripts/JSON (__NEXT_DATA__, Nuxt, etc.)
  const rawPdfRe = /https?:\\?\/\\?\/[^\s"'<>\\)]+?(?:\.pdf(?:\?[^\s"'<>\\)]*)?|drive\.google\.com\\?\/(?:file\\?\/d\\?\/[A-Za-z0-9_-]+(?:\\?\/view[^\s"'<>\\)]*)?|drive\\?\/folders\\?\/[A-Za-z0-9_-]+))/gi;
  while ((m = rawPdfRe.exec(html)) !== null) {
    pushDoc(m[0], '');
  }

  // Deduplicate navLinks and keep top candidates
  const uniqueNav = [];
  const seenNav = new Set([baseUrl]);
  for (const n of navLinks.sort((a, b) => b.score - a.score)) {
    if (seenNav.has(n.url)) continue;
    seenNav.add(n.url);
    uniqueNav.push(n);
  }

  return { docLinks, navLinks: uniqueNav.slice(0, 4) };
}

async function grabPdfsForEntry(entry, tahapanUrls = []) {
  const seeds = [];
  const addSeed = (u) => {
    if (u && /^https?:\/\//i.test(u) && !seeds.includes(u)) seeds.push(u);
  };
  addSeed(entry.pdfUrl);
  for (const u of tahapanUrls) addSeed(u);
  addSeed(entry.casnUrl);
  addSeed(entry.portal);

  const found = new Map();
  const addDoc = (doc, sourceTag) => {
    const key = getCanonicalFileKey(doc.downloadUrl || doc.url);
    const existing = found.get(key);
    const cleanTitle = cleanPdfTitle(doc.title, doc.url, `Pengumuman CASN 2026 — ${entry.short}`);
    if (!existing || doc.score > existing.score) {
      found.set(key, {
        title: cleanTitle,
        url: doc.url,
        downloadUrl: doc.downloadUrl || null,
        kind: doc.kind,
        score: doc.score,
        source: sourceTag
      });
    }
  };

  let blockedCount = 0;
  let fetchedPages = 0;
  const visited = new Set();

  for (const seed of seeds) {
    if (visited.has(seed)) continue;
    visited.add(seed);

    // Direct PDF or Drive link already?
    const directCls = classifyDirectDocUrl(seed);
    if (directCls) {
      addDoc({
        ...directCls,
        title: directCls.kind === 'drive_folder'
          ? `Folder PDF Pengumuman ${entry.short}`
          : cleanPdfTitle(`Pengumuman CASN 2026 — ${entry.short}`, seed),
        score: 120
      }, 'sscasn');
      continue;
    }

    const res = await fetchUrl(seed);
    fetchedPages++;
    if (res.isBinaryPdf && res.ok) {
      addDoc({
        kind: 'pdf',
        url: res.finalUrl,
        downloadUrl: res.finalUrl,
        title: cleanPdfTitle(`Pengumuman CASN 2026 — ${entry.short}`, res.finalUrl),
        score: 120
      }, 'direct');
      continue;
    }
    if (res.gated) {
      blockedCount++;
      continue;
    }
    if (!res.ok || !res.text) continue;

    // Redirect landed on a direct Drive/PDF?
    const redirCls = classifyDirectDocUrl(res.finalUrl);
    if (redirCls) {
      addDoc({
        ...redirCls,
        title: redirCls.kind === 'drive_folder'
          ? `Folder PDF Pengumuman ${entry.short}`
          : cleanPdfTitle(`Pengumuman CASN 2026 — ${entry.short}`, res.finalUrl),
        score: 115
      }, 'redirect');
      continue;
    }

    const { docLinks, navLinks } = extractLinksFromHtml(res.text, res.finalUrl);
    for (const d of docLinks) {
      if (d.score >= 30) addDoc(d, 'crawl');
    }

    // Follow up to 3 high-priority CASN/pengumuman subpages if we don't yet have 2026 PDFs
    const hasStrong2026 = [...found.values()].some(x => x.kind === 'pdf' && x.score >= 85);
    if (!hasStrong2026) {
      for (const nav of navLinks.slice(0, 3)) {
        if (visited.has(nav.url)) continue;
        visited.add(nav.url);
        const sub = await fetchUrl(nav.url);
        fetchedPages++;
        if (sub.isBinaryPdf && sub.ok) {
          addDoc({
            kind: 'pdf',
            url: sub.finalUrl,
            downloadUrl: sub.finalUrl,
            title: cleanPdfTitle(nav.text, sub.finalUrl, `Pengumuman CASN 2026 — ${entry.short}`),
            score: Math.max(85, nav.score + 20)
          }, 'crawl');
          continue;
        }
        if (sub.gated) { blockedCount++; continue; }
        if (!sub.ok || !sub.text) continue;
        const subRedir = classifyDirectDocUrl(sub.finalUrl);
        if (subRedir) {
          addDoc({ ...subRedir, title: cleanPdfTitle(nav.text, sub.finalUrl, `Pengumuman CASN 2026 — ${entry.short}`), score: Math.max(85, nav.score + 20) }, 'crawl');
          continue;
        }
        const subExtracted = extractLinksFromHtml(sub.text, sub.finalUrl);
        for (const d of subExtracted.docLinks) {
          if (d.score >= 30) addDoc(d, 'crawl');
        }
      }
    }
  }

  let items = [...found.values()].sort((a, b) => b.score - a.score);
  // If we have strong 2026 documents, drop older 2024/2025 ones
  const has2026 = items.some(x => /2026/.test(`${x.title} ${x.url}`) || x.source === 'sscasn');
  if (has2026) {
    items = items.filter(x => !(/202[0-5]/.test(`${x.title} ${x.url}`) && !/2026/.test(`${x.title} ${x.url}`)));
  }

  const ranked = items
    .slice(0, 5)
    .map(({ title, url, downloadUrl, kind }) => ({
      title,
      url,
      ...(downloadUrl ? { downloadUrl } : {}),
      kind
    }));

  return { pdfs: ranked, blocked: blockedCount > 0 && ranked.length === 0, fetchedPages };
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

export function mergeGrabbedPdfs(existingPdfs, crawledPdfs, { replace = false, limit = 5 } = {}) {
  const prev = Array.isArray(existingPdfs) ? existingPdfs : [];
  const next = Array.isArray(crawledPdfs) ? crawledPdfs : [];
  if (replace) return next.slice(0, limit);
  if (next.length === 0) return prev.slice(0, limit);

  // Merge: keep newly crawled PDFs first, then preserve previously verified PDFs that may be temporarily unreachable (e.g. geo-block on CI)
  const out = [];
  const seen = new Set();
  for (const item of [...next, ...prev]) {
    if (!item || !item.url) continue;
    const key = getCanonicalFileKey(item.downloadUrl || item.url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const replaceMode = process.argv.includes('--replace');
  const ctx = { window: {} };
  vm.runInNewContext(await readFile(portalPath, 'utf8'), ctx);
  const portalsObj = ctx.window.__CASN_PORTALS__;
  if (!portalsObj || !Array.isArray(portalsObj.instansi)) {
    throw new Error('data/portal-instansi.js tidak valid');
  }

  let tahapanReks = [];
  try {
    vm.runInNewContext(await readFile(tahapanPath, 'utf8'), ctx);
    tahapanReks = ctx.window.__CASN_TAHAPAN__?.rekrutmen || [];
  } catch {}

  const tahapanLinksByName = new Map();
  for (const rek of tahapanReks) {
    const key = String(rek.instansi || '').toLowerCase().trim();
    if (!tahapanLinksByName.has(key)) tahapanLinksByName.set(key, []);
    for (const st of rek.tahapan || []) {
      const raw = String(st.link || '').trim();
      if (!raw || raw === '-') continue;
      const abs = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`;
      if (!tahapanLinksByName.get(key).includes(abs)) tahapanLinksByName.get(key).push(abs);
    }
  }

  console.log(`Mulai grab PDF langsung dari ${portalsObj.instansi.length} portal instansi...`);

  let totalWithPdfs = 0;
  let totalPdfLinks = 0;

  const updatedList = await runPool(portalsObj.instansi, 6, async (entry) => {
    const tLinks = tahapanLinksByName.get(String(entry.name || '').toLowerCase().trim()) || [];
    const { pdfs, blocked, fetchedPages } = await grabPdfsForEntry(entry, tLinks);

    // Never wipe previously verified PDFs when a .go.id server geo-blocks or times out from CI runners
    const finalPdfs = mergeGrabbedPdfs(entry.pdfs, pdfs, { replace: replaceMode });
    const preservedOnly = pdfs.length === 0 && finalPdfs.length > 0;
    if (finalPdfs.length > 0) {
      totalWithPdfs++;
      totalPdfLinks += finalPdfs.length;
    }

    const tag = finalPdfs.length > 0
      ? `OK (${finalPdfs.length} PDF/dok${preservedOnly ? ', dipertahankan' : ''})`
      : (blocked ? 'BLOCKED (anti-bot/403)' : 'NONE (belum ada PDF publik)');
    console.log(`  [${entry.short}] ${tag} — ${fetchedPages} halaman diperiksa`);

    return {
      ...entry,
      pdfs: finalPdfs
    };
  });

  const changed = JSON.stringify(updatedList) !== JSON.stringify(portalsObj.instansi);
  if (!changed) {
    console.log(`\nTidak ada perubahan tautan PDF (${totalWithPdfs}/${updatedList.length} instansi, total ${totalPdfLinks} tautan). File dipertahankan.`);
    process.exit(0);
  }

  const header = '// data/portal-instansi.js — Direktori Portal Resmi & Tautan PDF Pengumuman Instansi CASN 2026\n'
    + '// Diperbarui otomatis oleh scripts/sync-pdfs.mjs tanpa menimpa portal resmi yang sudah dikurasi.\n';
  const payload = {
    updatedAt: new Date().toISOString(),
    instansi: updatedList
  };
  await writeFile(portalPath, `${header}window.__CASN_PORTALS__ = ${JSON.stringify(payload, null, 2)};\n`, 'utf8');
  console.log(`\nSelesai! ${totalWithPdfs}/${updatedList.length} instansi memiliki tautan PDF/dokumen langsung (total ${totalPdfLinks} tautan).`);
}
