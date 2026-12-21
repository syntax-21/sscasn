(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/instansi.js — Direktori Portal Resmi Instansi & Akses PDF Pengumuman Cepat

  const {
    store, PROVINCES, INSTANSI_RESMI_CPNS_2026, renderInstansiLogo, escapeHtml, stripHtmlTags,
    getInstansiPelamar, fmtNum, fmtRatio, getRatioTone, fmtSalaryRange, fmtSalaryFull, fmtDateID, fmtDateTimeID,
    syncHashFromState, showToast
  } = window.CASNHub;

let instSearchTimer = null;

function buildInstansiSummaryPrintHtml(entry) {
  const dict = store.dict;
  const rows = entry.instIdx >= 0
    ? store.rows.filter(r => r.i === entry.instIdx)
    : [];

  // Group top positions by jabatan
  const byJab = new Map();
  const reqCount = new Map();
  for (const r of rows) {
    const key = r.j;
    let g = byJab.get(key);
    if (!g) {
      g = { jab: dict.jabatan[r.j] || '—', slots: 0, locs: 0, gMin: 0, gMax: 0, gp: r.gp || '—', peng: dict.pengadaan[r.p] || '' };
      byJab.set(key, g);
    }
    g.slots += r.n || 0;
    g.locs++;
    if (r._gMin > 0 && (g.gMin === 0 || r._gMin < g.gMin)) g.gMin = r._gMin;
    if (r._gMax > g.gMax) g.gMax = r._gMax;
    if (Array.isArray(r.req)) {
      for (const [reqIdx, wajib] of r.req) {
        if (!reqCount.has(reqIdx)) reqCount.set(reqIdx, { count: 0, wajib: Boolean(wajib) });
        reqCount.get(reqIdx).count++;
      }
    }
  }
  const topJabs = [...byJab.values()].sort((a, b) => b.slots - a.slots).slice(0, 40);
  const topReqs = [...reqCount.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 15)
    .map(([idx, meta]) => ({ text: stripHtmlTags(dict.persyaratan[idx] || ''), wajib: meta.wajib }))
    .filter(x => x.text);

  const reks = (store.tahapan || []).filter(t => t.instansi === entry.name);
  const rek = reks[0];
  const salStr = entry.gajiMin || entry.gajiMax ? fmtSalaryFull([entry.gajiMin, entry.gajiMax]) : 'Belum dicantumkan';
  const pel = entry.instIdx >= 0 ? getInstansiPelamar(entry.instIdx) : null;
  const ratioLbl = pel?.rasio != null ? fmtRatio(pel.rasio) : '';

  return `
    <div class="print-sheet-head">
      <div>
        <div class="print-sheet-kicker">RINGKASAN FORMASI CPNS 2026 · DICETAK ${escapeHtml(fmtDateTimeID(new Date().toISOString()))}</div>
        <h1>${escapeHtml(entry.name)}</h1>
        <p class="print-sheet-meta">
          Portal Resmi: ${escapeHtml(entry.portalUrl || entry.casnUrl || '—')}
          ${entry.pdfInfo.viewUrl ? ` · Pengumuman: ${escapeHtml(entry.pdfInfo.viewUrl)}` : ''}
        </p>
      </div>
    </div>

    <div class="print-sheet-kpis">
      <div><strong>${fmtNum(entry.formasiCount)}</strong><span>Total Formasi</span></div>
      <div><strong>${fmtNum(entry.kebutuhanCount)}</strong><span>Kebutuhan Kursi</span></div>
      <div><strong>${escapeHtml(salStr)}</strong><span>Rentang Gaji</span></div>
      ${ratioLbl ? `<div><strong>${escapeHtml(ratioLbl)}</strong><span>Rasio (Kursi:Pelamar)</span></div>` : ''}
    </div>

    ${topJabs.length ? `
      <h2>Daftar Jabatan Utama (${topJabs.length}${byJab.size > topJabs.length ? ` dari ${byJab.size}` : ''})</h2>
      <table class="print-sheet-table">
        <thead>
          <tr>
            <th>Jabatan</th>
            <th>Jenjang</th>
            <th>Lokasi</th>
            <th>Kursi</th>
            <th>Gaji</th>
          </tr>
        </thead>
        <tbody>
          ${topJabs.map(j => `
            <tr>
              <td>${escapeHtml(j.jab)}</td>
              <td>${escapeHtml(j.gp)}</td>
              <td class="mono">${fmtNum(j.locs)}</td>
              <td class="mono"><strong>${fmtNum(j.slots)}</strong></td>
              <td class="mono">${escapeHtml(fmtSalaryRange(j.gMin || j.gMax ? [j.gMin, j.gMax] : null) || '—')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}

    ${topReqs.length ? `
      <h2>Ringkasan Berkas Persyaratan Umum</h2>
      <ol class="print-sheet-list">
        ${topReqs.map(rq => `<li><strong>[${rq.wajib ? 'Wajib' : 'Opsional'}]</strong> ${escapeHtml(rq.text)}</li>`).join('')}
      </ol>
    ` : ''}

    ${rek ? `
      <h2>Jadwal Tahapan (${escapeHtml(rek.pengadaan || 'Seleksi')})</h2>
      <table class="print-sheet-table">
        <thead><tr><th>Tahapan</th><th>Mulai</th><th>Selesai</th></tr></thead>
        <tbody>
          ${(rek.tahapan || []).map(t => `
            <tr>
              <td>${escapeHtml(t.nama)}</td>
              <td class="mono">${escapeHtml(fmtDateID(t.mulai))}</td>
              <td class="mono">${escapeHtml(fmtDateID(t.akhir))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}
  `;
}

function printInstansiSummaryPdf(entry) {
  const sheet = document.getElementById('print-instansi-sheet');
  if (!sheet || !entry) return;
  sheet.innerHTML = buildInstansiSummaryPrintHtml(entry);
  sheet.hidden = false;

  const cleanup = () => {
    document.body?.classList?.remove('printing-instansi');
    sheet.hidden = true;
  };
  window.addEventListener('afterprint', cleanup, { once: true });
  if (typeof window.matchMedia === 'function') {
    const mql = window.matchMedia('print');
    if (mql && typeof mql.addEventListener === 'function') {
      const onChange = (ev) => {
        if (!ev.matches) {
          cleanup();
          mql.removeEventListener('change', onChange);
        }
      };
      mql.addEventListener('change', onChange);
    }
  }
  document.body?.classList?.add('printing-instansi');
  try {
    window.print();
  } catch {
    cleanup();
    showToast('Browser tidak mendukung cetak PDF otomatis');
  }
}

function getFilteredInstansiEntries(list, f) {
  const q = (f.q || '').trim().toLowerCase();
  const flt = f.filter === 'has_pdf' ? 'active' : f.filter;
  return list.filter(entry => {
    if (flt === 'active' && entry.formasiCount === 0 && (!entry.pdfs || entry.pdfs.length === 0)) return false;
    if (flt === 'upcoming' && entry.formasiCount > 0) return false;
    if (q) {
      const hay = [
        entry.short,
        entry.name,
        ...(entry.aliases || []),
        entry.portalHost,
        entry.casnHost,
        ...(entry.pdfs || []).map(p => p.title)
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderInstansiView() {
  const root = document.getElementById('view-instansi');
  if (!root || !store.loaded) return;

  const all = store.portalDirectory || [];
  const f = store.instansiDir;

  if (!root.querySelector('#inst-shell')) {
    const activeCnt = all.filter(x => x.formasiCount > 0).length;
    const totalPdfFiles = all.reduce((acc, x) => acc + (x.pdfs?.length || 0), 0);
    const upcomingCnt = all.filter(x => x.formasiCount === 0).length;

    const resmiCfg = store.instansiResmi || INSTANSI_RESMI_CPNS_2026;
    const kemCount = resmiCfg?.kementerian?.length || 0;
    const lemCount = resmiCfg?.lembaga?.length || 0;

    root.innerHTML = `
      <div id="inst-shell">
        <div class="hero-strip">
          <div>
            <h1 class="hero-title">Portal Resmi &amp; PDF Pengumuman Instansi</h1>
            <p class="hero-sub">Tautan file PDF pengumuman CPNS 2026 langsung dari situs resmi masing-masing instansi — klik langsung untuk membuka atau mengunduh PDF.</p>
            <p class="hero-meta">Sesuai pengumuman resmi BKN (${escapeHtml(resmiCfg?.dasar || 'Surat BKN 7758')}): ${kemCount} kementerian · ${lemCount} lembaga.</p>
          </div>
          <div class="kpi-inline">
            <div class="kpi-chip">
              <span class="kpi-chip-val">${fmtNum(all.length)}</span>
              <span class="kpi-chip-lbl">Total Instansi</span>
            </div>
            <div class="kpi-chip">
              <span class="kpi-chip-val" style="color:var(--emerald-text);">${fmtNum(activeCnt)}</span>
              <span class="kpi-chip-lbl">Formasi Aktif · ${fmtNum(totalPdfFiles)} PDF</span>
            </div>
            <div class="kpi-chip">
              <span class="kpi-chip-val">${fmtNum(upcomingCnt)}</span>
              <span class="kpi-chip-lbl">Menunggu Formasi SSCASN</span>
            </div>
          </div>
        </div>

        <div class="timeline-controls inst-controls">
          <div class="search-input-box" style="flex:1;min-width:min(240px,100%);">
            <svg class="search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" id="inst-q" class="search-input" style="height:38px;padding-right:36px;" value="${escapeHtml(f.q)}" placeholder="Cari instansi, domain, atau judul PDF… (cth: Kemenkes, BPKP, BPS, Kementan)" autocomplete="off">
            <button type="button" class="search-clear" id="inst-q-clear" style="right:8px;" aria-label="Hapus pencarian" ${f.q ? '' : 'hidden'}>×</button>
          </div>
          <div class="pill-toggle-group inst-flt-pills" id="inst-flt-pills" role="group" aria-label="Filter daftar instansi">
            <button type="button" class="pill-opt ${f.filter === 'all' ? 'active' : ''}" data-inst-flt="all">Semua</button>
            <button type="button" class="pill-opt ${f.filter === 'active' || f.filter === 'has_pdf' ? 'active' : ''}" data-inst-flt="active">Formasi &amp; PDF</button>
            <button type="button" class="pill-opt ${f.filter === 'upcoming' ? 'active' : ''}" data-inst-flt="upcoming">Menunggu Formasi SSCASN</button>
          </div>
        </div>

        <div id="inst-results-region"></div>
      </div>
    `;
    bindInstansiShellEvents(root);
  } else {
    syncInstansiControls(root, f);
  }

  renderInstansiResults(root);
}

function syncInstansiControls(root, f) {
  const qEl = root.querySelector('#inst-q');
  if (qEl && document.activeElement !== qEl && qEl.value !== f.q) qEl.value = f.q;
  const clearBtn = root.querySelector('#inst-q-clear');
  if (clearBtn) clearBtn.hidden = !f.q;
  const activeFlt = f.filter === 'has_pdf' ? 'active' : f.filter;
  root.querySelectorAll('#inst-flt-pills [data-inst-flt]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.instFlt === activeFlt);
  });
}

function renderPdfItemRow(doc) {
  const isFolder = doc.kind === 'drive_folder';
  const openHref = doc.url;
  const dlHref = doc.downloadUrl;
  return `
    <div class="pdf-direct-item">
      <a href="${escapeHtml(openHref)}" target="_blank" rel="noopener noreferrer" class="pdf-direct-link" title="${escapeHtml(doc.title)}">
        <span class="pdf-direct-icon" aria-hidden="true">${isFolder ? '📁' : '📄'}</span>
        <span class="pdf-direct-title">${escapeHtml(doc.title)}</span>
      </a>
      ${dlHref ? `
        <a href="${escapeHtml(dlHref)}" target="_blank" rel="noopener noreferrer" class="pdf-dl-pill" title="Unduh langsung file PDF">
          ↓ PDF
        </a>
      ` : `
        <a href="${escapeHtml(openHref)}" target="_blank" rel="noopener noreferrer" class="pdf-dl-pill" title="Buka folder PDF">
          Buka ↗
        </a>
      `}
    </div>
  `;
}

function renderInstansiCard(entry) {
  const logoHtml = renderInstansiLogo(entry.instIdx >= 0 ? entry.instIdx : entry.name, 40);
  const sal = entry.gajiMin || entry.gajiMax ? fmtSalaryRange([entry.gajiMin, entry.gajiMax]) : null;
  const pdfs = entry.pdfs || [];
  const headPdfs = pdfs.slice(0, 2);
  const extraPdfs = pdfs.slice(2);
  const fallbackPage = entry.announcementUrl || entry.casnUrl || entry.portalUrl;
  const pel = entry.instIdx >= 0 ? getInstansiPelamar(entry.instIdx) : null;
  const ratioLbl = pel?.rasio != null ? fmtRatio(pel.rasio) : '';
  const ratioTone = getRatioTone(pel?.rasio);

  return `
    <article class="inst-card">
      <div class="inst-card-head">
        <div class="inst-badge-wrap" style="align-items:flex-start;">
          ${logoHtml}
          <div style="min-width:0;">
            <div class="inst-card-title-row">
              <h2 class="inst-card-short">${escapeHtml(entry.short)}</h2>
              ${pdfs.length > 0
                ? `<span class="tag tag-blue mono">${pdfs.length} PDF</span>`
                : ''}
              ${entry.formasiCount > 0
                ? `<span class="tag tag-emerald">Aktif</span>`
                : `<span class="tag tag-amber">Menunggu Formasi</span>`}
              ${entry.isLatestUpdate ? `<span class="tag tag-amber">Update Baru</span>` : ''}
            </div>
            <div class="inst-card-fullname" title="${escapeHtml(entry.name)}">${escapeHtml(entry.name)}</div>
          </div>
        </div>
      </div>

      ${entry.formasiCount > 0 ? `
        <div class="tag-row">
          <span class="tag mono">${fmtNum(entry.kebutuhanCount)} kursi</span>
          <span class="tag mono">${fmtNum(entry.formasiCount)} formasi</span>
          ${ratioLbl ? `<span class="tag ${ratioTone} mono" title="Rasio persaingan rata-rata 1 kursi : ${pel.rasio.toFixed(2).replace('.', ',')} pelamar (${fmtNum(pel.pelamar)} pelamar · ${escapeHtml(pel.source)} ${escapeHtml(pel.asOfLabel)})">Rasio ${escapeHtml(ratioLbl)}</span>` : ''}
          ${sal ? `<span class="tag tag-emerald mono">${sal}</span>` : ''}
        </div>
      ` : `
        <p class="inst-card-muted">
          Termasuk instansi resmi CPNS 2026 (Surat BKN 7758), namun formasinya belum tersedia di SSCASN — pantau portal &amp; PDF resmi instansi di bawah.
        </p>
      `}

      <div class="inst-pdf-box">
        <div class="inst-pdf-label">
          ${pdfs.length > 0 ? `Dokumen PDF Langsung (${pdfs.length})` : 'Tautan Pengumuman Resmi'}
        </div>
        ${pdfs.length > 0 ? `
          <div class="pdf-direct-list">
            ${headPdfs.map(renderPdfItemRow).join('')}
          </div>
          ${extraPdfs.length > 0 ? `
            <details class="pdf-more-details">
              <summary>+ Lihat ${extraPdfs.length} file PDF lainnya</summary>
              <div class="pdf-direct-list" style="margin-top:6px;">
                ${extraPdfs.map(renderPdfItemRow).join('')}
              </div>
            </details>
          ` : ''}
        ` : `
          <div class="inst-pdf-empty">
            <span>File PDF langsung belum tersedia dari grab otomatis (situs belum merilis PDF publik atau dilindungi proteksi portal).</span>
            ${fallbackPage ? `
              <a href="${escapeHtml(fallbackPage)}" target="_blank" rel="noopener noreferrer" class="btn-primary-sm inst-btn" style="align-self:flex-start;">
                ${entry.announcementUrl ? '📄 Buka Pengumuman 2026 ↗' : '🌐 Buka Portal Resmi ↗'}
              </a>
            ` : ''}
          </div>
        `}
      </div>

      <div class="inst-card-foot">
        <div class="inst-portal-links">
          ${entry.portalUrl ? `
            <a href="${escapeHtml(entry.portalUrl)}" target="_blank" rel="noopener noreferrer" class="inst-portal-chip" title="${escapeHtml(entry.portalUrl)}">
              🌐 ${escapeHtml(entry.portalHost || 'Portal Resmi')} ↗
            </a>
          ` : ''}
          ${entry.casnUrl ? `
            <a href="${escapeHtml(entry.casnUrl)}" target="_blank" rel="noopener noreferrer" class="inst-portal-chip" title="${escapeHtml(entry.casnUrl)}">
              Portal CASN (${escapeHtml(entry.casnHost)}) ↗
            </a>
          ` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
          ${entry.formasiCount > 0 ? `
            <button type="button" class="btn-outline inst-btn" data-inst-print="${escapeHtml(entry.id)}" title="Cetak atau simpan PDF ringkasan formasi & syarat instansi ini">
              🖨️ Ringkasan
            </button>
            <button type="button" class="btn-ghost" style="color:var(--accent-text);padding:4px 8px;" data-inst-jump="${entry.instIdx}">
              Formasi →
            </button>
          ` : ''}
        </div>
      </div>
    </article>
  `;
}

function renderInstansiResults(root) {
  const box = root.querySelector('#inst-results-region');
  if (!box) return;
  const all = store.portalDirectory || [];
  const filtered = getFilteredInstansiEntries(all, store.instansiDir);

  if (!filtered.length) {
    box.innerHTML = `
      <div class="empty-state">
        <h3>Instansi tidak ditemukan</h3>
        <p>Ubah kata kunci pencarian atau pilih filter "Semua".</p>
        <button type="button" class="btn-primary" id="inst-reset-btn">Tampilkan Semua Instansi</button>
      </div>
    `;
    box.querySelector('#inst-reset-btn')?.addEventListener('click', () => {
      store.instansiDir = { q: '', filter: 'all' };
      syncHashFromState();
      syncInstansiControls(root, store.instansiDir);
      renderInstansiResults(root);
    });
    return;
  }

  box.innerHTML = `
    <div class="results-toolbar" style="margin-bottom:12px;">
      <div class="results-count">
        Menampilkan <strong>${fmtNum(filtered.length)}</strong> dari <strong>${fmtNum(all.length)}</strong> instansi
      </div>
    </div>
    <div class="inst-grid">
      ${filtered.map(renderInstansiCard).join('')}
    </div>
  `;

  box.querySelectorAll('[data-inst-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.jumpToExplorer({ instansi: btn.dataset.instJump });
    });
  });

  box.querySelectorAll('[data-inst-print]').forEach(btn => {
    btn.addEventListener('click', () => {
      const entry = all.find(x => x.id === btn.dataset.instPrint);
      if (entry) printInstansiSummaryPdf(entry);
    });
  });
}

function bindInstansiShellEvents(root) {
  const f = () => store.instansiDir;
  const qEl = root.querySelector('#inst-q');
  const clearBtn = root.querySelector('#inst-q-clear');

  qEl?.addEventListener('input', (e) => {
    const val = e.target.value;
    if (clearBtn) clearBtn.hidden = !val;
    clearTimeout(instSearchTimer);
    instSearchTimer = setTimeout(() => {
      f().q = val;
      syncHashFromState();
      renderInstansiResults(root);
    }, 120);
  });

  clearBtn?.addEventListener('click', () => {
    clearTimeout(instSearchTimer);
    if (qEl) { qEl.value = ''; qEl.focus(); }
    clearBtn.hidden = true;
    f().q = '';
    syncHashFromState();
    renderInstansiResults(root);
  });

  root.querySelectorAll('#inst-flt-pills [data-inst-flt]').forEach(btn => {
    btn.addEventListener('click', () => {
      f().filter = btn.dataset.instFlt;
      syncHashFromState();
      syncInstansiControls(root, f());
      renderInstansiResults(root);
    });
  });
}

  Object.assign(window.CASNHub, { renderInstansiView, buildInstansiSummaryPrintHtml, printInstansiSummaryPdf });
})();
