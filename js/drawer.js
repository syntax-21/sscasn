(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/drawer.js — Detail Slide-Over Drawer with Interactive Document Checklist & Related Timeline

  const {
    store, PROVINCES, DOC_CATEGORIES, stripHtmlTags, renderInstansiLogo, escapeHtml,
    normalizeExternalUrl, getRowMetode, getRowAkreditasi, getInstansiPortal, getInstansiPelamar, fmtNum, fmtPct, fmtRatio, fmtSalaryFull, fmtDateID,
    getStageStatus, getRelatedTahapan, getEffectiveFilters, syncHashFromState, syncBodyScrollLock,
    copyTextToClipboard, showToast, captureFocusKey, restoreFocusKey, activateFocusTrap, releaseFocusTrap
  } = window.CASNHub;

let currentDrawerId = null;
let lastRenderedDrawerId = null;

function openDetailDrawer(id, { updateHash = true } = {}) {
  const row = store.rowMap.get(id);
  if (!row) return;
  const drawer = document.getElementById('detail-drawer');
  const backdrop = document.getElementById('detail-backdrop');
  if (!drawer || !backdrop) return;

  const wasClosed = drawer.hidden;
  currentDrawerId = id;
  store.drawerId = id;
  backdrop.hidden = false;
  drawer.hidden = false;
  syncBodyScrollLock();
  if (updateHash && store.route === 'jelajah') syncHashFromState();
  renderDetailDrawer();
  if (wasClosed) activateFocusTrap(drawer);
}

function closeDetailDrawer({ updateHash = true } = {}) {
  const drawer = document.getElementById('detail-drawer');
  const backdrop = document.getElementById('detail-backdrop');
  if (!drawer || drawer.hidden) {
    currentDrawerId = null;
    lastRenderedDrawerId = null;
    store.drawerId = null;
    return;
  }
  currentDrawerId = null;
  lastRenderedDrawerId = null;
  store.drawerId = null;
  if (backdrop) backdrop.hidden = true;
  drawer.hidden = true;
  syncBodyScrollLock();
  releaseFocusTrap(drawer);
  if (updateHash && store.route === 'jelajah') syncHashFromState();
}

function refreshDrawerIfOpen() {
  if (currentDrawerId) renderDetailDrawer();
  refreshDocsModalIfOpen();
}

function renderDetailDrawer() {
  const drawer = document.getElementById('detail-drawer');
  const r = store.rowMap.get(currentDrawerId);
  if (!drawer || !r) return;

  const isSameRow = lastRenderedDrawerId === r.id;
  const prevScrollTop = isSameRow ? (drawer.querySelector('.drawer-body')?.scrollTop || 0) : 0;
  const focusKey = isSameRow ? captureFocusKey(drawer) : null;
  lastRenderedDrawerId = r.id;

  const dict = store.dict;
  const inst = dict.instansi[r.i] || '—';
  const jab = dict.jabatan[r.j] || '—';
  const loc = dict.lokasi[r.l] || '—';
  const prov = r._prov >= 0 ? PROVINCES[r._prov] : 'Pusat / Nasional';
  const eventName = dict.events[r.e]?.nama || 'Seleksi CASN 2026';
  const peng = dict.pengadaan[r.p] || '—';
  const jenis = dict.jenis[r.jf] || '—';
  const jobdesc = r.jd >= 0 ? dict.jobdesc[r.jd] : null;

  const isFav = store.favorites.has(r.id);
  const isCmp = store.compareIds.includes(r.id);

  // User matched jurusan, age, & salary check (matches list filtering precedence)
  const { effJur, effUsia, effMinGaji } = getEffectiveFilters();
  const matchedJurSet = effJur;
  const userAge = Number.isFinite(effUsia) && effUsia > 0 ? effUsia : null;
  let ageBadge = '';
  if (userAge && r.u) {
    const ok = userAge >= r.u[0] && userAge <= r.u[1];
    ageBadge = ok
      ? `<span class="tag tag-emerald" style="margin-left:6px;">✓ Cocok (${userAge} th)</span>`
      : `<span class="tag tag-rose" style="margin-left:6px;">Di luar rentang (${userAge} th)</span>`;
  }

  const userMinSal = Number.isFinite(effMinGaji) && effMinGaji > 0 ? effMinGaji : null;
  let salaryBadge = '';
  if (userMinSal && r.g) {
    salaryBadge = r._gMax >= userMinSal
      ? `<span class="tag tag-emerald" style="margin-left:6px;">✓ Sesuai target</span>`
      : `<span class="tag tag-amber" style="margin-left:6px;">Di bawah target</span>`;
  }

  // Interactive document checklist (merged with Dompet Berkas Global)
  const reqs = Array.isArray(r.req) ? r.req : [];
  const { done: checkedCount } = store.getRowChecklistProgress(r);

  // Other locations for the same (instansi, jabatan)
  const groupRows = store.rowsByGroup?.get(`${r.i}:${r.j}`) || [];
  const otherLocs = groupRows.filter(x => x.id !== r.id);

  // Related jadwal tahapan, portal resmi, pelamar BKN, akreditasi & metode seleksi
  const relatedRek = getRelatedTahapan(r);
  const portal = getInstansiPortal(r.i) || getInstansiPortal(inst);
  const pelamar = getInstansiPelamar(r.i);
  const metode = getRowMetode(r);
  const akreditasi = getRowAkreditasi(r);
  const akrVerifyLbl = akreditasi.verifiedBy === 'pdf_2026'
    ? 'Terverifikasi PDF 2026'
    : (akreditasi.verifiedBy === 'pengumuman_2026' ? 'Terverifikasi Pengumuman 2026' : 'Perlu Cek Pengumuman');
  const now = new Date();

  const renderDrawerSkbDetails = () => {
    if (metode.skbGroups && metode.skbGroups.length) {
      return `
        <div class="skb-groups" style="margin-top:8px;">
          ${metode.skbGroups.map(grp => `
            <div class="skb-group-block">
              <div class="skb-group-title">${escapeHtml(grp.label)}</div>
              <div class="skb-pill-list">
                ${(grp.items || []).map(it => `
                  <span class="skb-item-pill ${it.menggugurkan ? 'is-gugur' : ''}">
                    <strong>${escapeHtml(it.nama)}</strong>
                    <span class="mono">${escapeHtml(it.bobot)}</span>
                    ${it.menggugurkan ? `<span class="skb-gugur-tag">Menggugurkan</span>` : ''}
                  </span>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    if (metode.skbItems && metode.skbItems.length) {
      return `
        <div class="skb-pill-list" style="margin-top:8px;">
          ${metode.skbItems.map(it => `
            <span class="skb-item-pill ${it.menggugurkan ? 'is-gugur' : ''}" title="${escapeHtml(it.catatan || '')}">
              <strong>${escapeHtml(it.nama)}</strong>
              <span class="mono">${escapeHtml(it.bobot)}</span>
              ${it.menggugurkan ? `<span class="skb-gugur-tag">Menggugurkan</span>` : ''}
            </span>
          `).join('')}
        </div>
      `;
    }
    return '';
  };

  drawer.innerHTML = `
    <div class="drawer-header">
      <div style="min-width:0;">
        <div style="display:flex;align-items:center;gap:9px;margin-bottom:7px;">
          ${renderInstansiLogo(r.i, 36)}
          <span style="font-size:13px;font-weight:600;color:var(--ink-2);">${escapeHtml(inst)}</span>
        </div>
        <h2 id="drawer-title" style="margin:0;font-size:17px;font-weight:800;line-height:1.3;">${escapeHtml(jab)}</h2>
        <div style="margin-top:6px;font-size:12.5px;color:var(--ink-2);">${escapeHtml(loc)} · <strong>${escapeHtml(prov)}</strong></div>
        <div class="tag-row" style="margin-top:8px;">
          <span class="tag ${metode.tagClass}">${escapeHtml(metode.label)}</span>
          <span class="tag ${akreditasi.tagClass}" title="${escapeHtml(akreditasi.catatan)}">${escapeHtml(akreditasi.shortLabel)}</span>
          <span class="tag">${escapeHtml(jenis)}</span>
          <span class="tag">${escapeHtml(eventName)}</span>
          ${r.str ? `<span class="tag tag-rose">Wajib STR</span>` : `<span class="tag tag-emerald">Tanpa STR</span>`}
          ${r._hasToefl ? `<span class="tag tag-amber">Wajib TOEFL</span>` : ''}
        </div>
      </div>
      <button type="button" class="icon-btn" id="drawer-close" aria-label="Tutup panel">×</button>
    </div>

    <div class="drawer-body">
      <div class="drawer-kpi-grid">
        <div class="drawer-kpi">
          <div class="drawer-kpi-lbl">Kebutuhan Formasi</div>
          <div class="drawer-kpi-val mono">${fmtNum(r.n)} kursi</div>
        </div>
        <div class="drawer-kpi">
          <div class="drawer-kpi-lbl">Rentang Gaji / Bulan</div>
          <div class="drawer-kpi-val mono" style="color:${r.g ? 'var(--emerald-text)' : 'var(--ink-3)'};font-size:13.5px;">${fmtSalaryFull(r.g)} ${salaryBadge}</div>
        </div>
        <div class="drawer-kpi">
          <div class="drawer-kpi-lbl">Batas Usia Pelamar</div>
          <div class="drawer-kpi-val mono">${r.u ? `${r.u[0]} – ${r.u[1]} tahun` : '—'} ${ageBadge}</div>
        </div>
        <div class="drawer-kpi">
          <div class="drawer-kpi-lbl">Jenjang Pendidikan</div>
          <div class="drawer-kpi-val" style="font-size:13.5px;">${escapeHtml(r.gp || 'Sesuai kualifikasi')}</div>
        </div>
      </div>

      ${pelamar ? `
        <details class="drawer-section drawer-fold">
          <summary>
            <span>Statistik Pelamar Instansi (CPNS 2026)</span>
            <span class="mono" style="font-size:11px;color:var(--ink-2);text-transform:none;">${fmtNum(pelamar.pelamar)} pelamar${pelamar.rasio != null ? ` · ${escapeHtml(fmtRatio(pelamar.rasio))}` : ''}</span>
          </summary>
          <div class="drawer-pelamar-box" style="margin-top:8px;margin-bottom:0;">
            <div class="drawer-pelamar-top">
              <span class="drawer-pelamar-title">Statistik Pelamar Instansi</span>
              <span class="drawer-pelamar-src">${escapeHtml(pelamar.source)} · ${escapeHtml(pelamar.asOfLabel)}</span>
            </div>
            <div class="drawer-pelamar-nums">
              <span><strong>${fmtNum(pelamar.pelamar)}</strong> pelamar</span>
              <span>·</span>
              <span><strong>${fmtNum(pelamar.submit)}</strong> submit (${fmtPct(pelamar.submitPct)}%)</span>
              ${pelamar.rasio != null ? `<span>·</span><span title="1 kursi berbanding rata-rata ${pelamar.rasio.toFixed(2).replace('.', ',')} pelamar">Rasio <strong>${escapeHtml(fmtRatio(pelamar.rasio))}</strong> (${pelamar.rasio.toFixed(2).replace('.', ',')} pelamar/kursi)</span>` : ''}
            </div>
          </div>
        </details>
      ` : ''}

      <details class="drawer-section drawer-fold">
        <summary>
          <span>Syarat Akreditasi Perguruan Tinggi</span>
          <span class="tag ${akreditasi.tagClass}" style="text-transform:none;">${escapeHtml(akreditasi.shortLabel || akreditasi.label)}</span>
        </summary>
        <div class="jobdesc-box" style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <span class="tag ${akreditasi.verifiedBy === 'belum_terverifikasi' ? '' : 'tag-emerald'}" style="font-size:10.5px;">${escapeHtml(akrVerifyLbl)}</span>
            <span class="tag ${akreditasi.tagClass}">${escapeHtml(akreditasi.label)}</span>
          </div>
          <div>${escapeHtml(akreditasi.catatan)}</div>
          ${akreditasi.rujukan ? `<div style="font-size:11.5px;color:var(--ink-3);">Rujukan resmi: <strong style="color:var(--ink-2);">${escapeHtml(akreditasi.rujukan)}</strong></div>` : ''}
        </div>
      </details>

      ${r._reqBadges && r._reqBadges.length ? `
        <div class="drawer-section">
          <h3>Syarat Penting Terdeteksi (SSCASN)</h3>
          <div class="tag-row">
            ${r._reqBadges.map(bd => `<span class="tag tag-${escapeHtml(bd.tone)}">${escapeHtml(bd.label)}</span>`).join('')}
          </div>
        </div>
      ` : ''}

      ${portal ? `
        <div class="drawer-section">
          <h3>
            <span>Portal Resmi &amp; PDF Pengumuman</span>
            <a href="#instansi" id="drw-open-instansi" style="color:var(--accent-text);font-size:11.5px;text-transform:none;">Semua instansi →</a>
          </h3>
          <div class="jobdesc-box" style="display:flex;flex-direction:column;gap:8px;">
            ${portal.pdfs && portal.pdfs.length ? `
              <div class="pdf-direct-list">
                ${portal.pdfs.slice(0, 3).map(doc => `
                  <div class="pdf-direct-item">
                    <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" class="pdf-direct-link" title="${escapeHtml(doc.title)}">
                      <span class="pdf-direct-icon" aria-hidden="true">${doc.kind === 'drive_folder' ? '📁' : '📄'}</span>
                      <span class="pdf-direct-title">${escapeHtml(doc.title)}</span>
                    </a>
                    ${doc.downloadUrl ? `
                      <a href="${escapeHtml(doc.downloadUrl)}" target="_blank" rel="noopener noreferrer" class="pdf-dl-pill">↓ PDF</a>
                    ` : `
                      <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" class="pdf-dl-pill">Buka ↗</a>
                    `}
                  </div>
                `).join('')}
              </div>
            ` : (portal.announcementUrl ? `
              <div>
                <a href="${escapeHtml(portal.announcementUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary-sm inst-btn">
                  📄 Buka Pengumuman 2026 ↗
                </a>
              </div>
            ` : '')}
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${portal.portalUrl ? `
                <a href="${escapeHtml(portal.portalUrl)}" target="_blank" rel="noopener noreferrer" class="inst-portal-chip">
                  🌐 ${escapeHtml(portal.portalHost || 'Website Resmi')} ↗
                </a>
              ` : ''}
              ${portal.casnUrl ? `
                <a href="${escapeHtml(portal.casnUrl)}" target="_blank" rel="noopener noreferrer" class="inst-portal-chip">
                  Portal CASN (${escapeHtml(portal.casnHost)}) ↗
                </a>
              ` : ''}
            </div>
          </div>
        </div>
      ` : ''}

      <details class="drawer-section drawer-fold">
        <summary>
          <span>Metode Seleksi &amp; Rincian SKB</span>
          <span class="tag ${metode.tagClass}" style="text-transform:none;">${escapeHtml(metode.shortLabel || metode.label)}</span>
        </summary>
        <div class="jobdesc-box" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
          ${metode.nomorPengumuman ? `<div><span class="tag mono" style="font-size:10.5px;">No. ${escapeHtml(metode.nomorPengumuman)}</span></div>` : ''}
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <span style="flex:1;min-width:min(200px,100%);">${escapeHtml(metode.catatan)}</span>
            ${metode.sumber ? `<a href="${escapeHtml(metode.sumber)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:28px;font-size:12px;">Pengumuman Resmi ↗</a>` : ''}
          </div>
          ${renderDrawerSkbDetails()}
          ${metode.syaratKhusus && metode.syaratKhusus.length ? `
            <div style="border-top:1px solid var(--border);padding-top:8px;margin-top:2px;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--ink-3);margin-bottom:4px;">Ketentuan Penting Pengumuman Instansi</div>
              <ul class="inst-syarat-list">
                ${metode.syaratKhusus.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      </details>

      ${jobdesc ? `
        <details class="drawer-section drawer-fold">
          <summary><span>Uraian Tugas</span></summary>
          <div class="jobdesc-box" style="margin-top:8px;">${escapeHtml(jobdesc)}</div>
        </details>
      ` : ''}

      <div class="drawer-section">
        <h3>
          <span>Kualifikasi Jurusan (${r.jur?.length || 0})</span>
        </h3>
        ${r.jur && r.jur.length ? `
          <div class="jurusan-cloud">
            ${r.jur.map(jIdx => `
              <span class="jur-chip ${matchedJurSet.has(jIdx) ? 'matched' : ''}">${matchedJurSet.has(jIdx) ? '✓ ' : ''}${escapeHtml(dict.jurusan[jIdx])}</span>
            `).join('')}
          </div>
        ` : `<div class="jobdesc-box" style="color:var(--ink-3);">Tidak ada daftar jurusan spesifik pada data portal — cek pengumuman resmi instansi.</div>`}
      </div>

      <details class="drawer-section drawer-fold">
        <summary>
          <span>Checklist Berkas Persyaratan</span>
          <span class="mono" style="color:var(--emerald-text);text-transform:none;">${checkedCount}/${reqs.length} siap</span>
        </summary>
        <div style="margin-top:8px;">
          <div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
            <button type="button" class="btn-outline" id="drw-open-docs" style="height:26px;padding:0 9px;font-size:11.5px;">Dompet Berkas (${store.globalDocs.size}/${DOC_CATEGORIES.length})</button>
          </div>
          ${reqs.length ? `
            <div class="req-list">
              ${reqs.map(([reqIdx, wajib]) => {
                const st = store.isReqChecked(r.id, reqIdx);
                const text = stripHtmlTags(dict.persyaratan[reqIdx] || 'Persyaratan dokumen');
                return `
                  <label class="req-item ${st.checked ? 'checked' : ''}">
                    <input type="checkbox" data-req-idx="${reqIdx}" ${st.checked ? 'checked' : ''}>
                    <div style="flex:1;">
                      <div style="margin-bottom:3px;display:flex;gap:5px;flex-wrap:wrap;">
                        <span class="tag ${wajib ? 'tag-rose' : 'tag-amber'}" style="font-size:10px;padding:1px 6px;">${wajib ? 'Wajib' : 'Kondisional / Opsional'}</span>
                        ${st.viaGlobal ? `<span class="tag tag-emerald" style="font-size:10px;padding:1px 6px;">Dompet Berkas</span>` : ''}
                      </div>
                      <div class="req-text">${escapeHtml(text)}</div>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
          ` : `<div class="jobdesc-box" style="color:var(--ink-3);">Belum ada rincian berkas persyaratan di data ini.</div>`}
        </div>
      </details>

      ${otherLocs.length ? `
        <details class="drawer-section drawer-fold">
          <summary>
            <span>Penempatan Lain Jabatan Ini (${otherLocs.length} lokasi lain)</span>
          </summary>
          <div style="margin-top:8px;">
            <div style="display:flex;justify-content:flex-end;margin-bottom:6px;">
              <button type="button" class="btn-ghost" id="drw-see-all-locs" style="color:var(--accent-text);font-size:11.5px;padding:2px 6px;">Lihat semua (${groupRows.length}) →</button>
            </div>
            <div class="jobdesc-box" style="display:flex;flex-direction:column;gap:6px;">
              ${otherLocs.slice(0, 8).map(ol => `
                <button type="button" class="jur-picker-item" style="padding:6px 8px;border-radius:6px;border:1px solid var(--border);" data-switch-row="${ol.id}">
                  <span style="text-align:left;">
                    <strong style="display:block;font-size:12.5px;">${escapeHtml(dict.lokasi[ol.l] || '—')}</strong>
                    <span style="font-size:11.5px;color:var(--ink-3);">${escapeHtml(ol._prov >= 0 ? PROVINCES[ol._prov] : 'Pusat / Nasional')}</span>
                  </span>
                  <span class="slot-pill" style="font-size:11.5px;">${fmtNum(ol.n)} kursi</span>
                </button>
              `).join('')}
              ${otherLocs.length > 8 ? `<div style="font-size:12px;color:var(--ink-3);padding-top:2px;">+${otherLocs.length - 8} lokasi lainnya</div>` : ''}
            </div>
          </div>
        </details>
      ` : ''}

      ${relatedRek ? `
        <div class="drawer-section">
          <h3>
            <span>Jadwal Terkait</span>
            <a href="#linimasa" id="drawer-go-tl" style="color:var(--accent-text);font-size:11.5px;text-transform:none;">Lihat semua (${relatedRek.tahapan.length}) →</a>
          </h3>
          <div class="jobdesc-box" style="display:flex;flex-direction:column;gap:9px;">
            ${relatedRek.tahapan.slice(0, 6).map(t => {
              const st = getStageStatus(t.mulai, t.akhir, now);
              const stClass = st.code === 'live' ? 'tag-blue' : (st.code === 'upcoming' ? 'tag-amber' : '');
              const linkUrl = normalizeExternalUrl(t.link);
              return `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;font-size:12.5px;">
                  <div style="min-width:0;">
                    <div style="font-weight:600;color:var(--ink);">${escapeHtml(t.nama)}</div>
                    <div class="mono" style="font-size:11.5px;color:var(--ink-3);margin-top:2px;">${fmtDateID(t.mulai)} – ${fmtDateID(t.akhir)}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                    <span class="tag ${stClass}" style="font-size:10.5px;">${escapeHtml(st.countdown || st.label)}</span>
                    ${linkUrl ? `<a href="${escapeHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:24px;padding:0 8px;font-size:11px;">Pengumuman ↗</a>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
            ${relatedRek.tahapan.length > 6 ? `<div style="font-size:12px;color:var(--ink-3);">+${relatedRek.tahapan.length - 6} tahapan lainnya di menu Linimasa</div>` : ''}
          </div>
        </div>
      ` : ''}
    </div>

    <div class="drawer-footer">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn-outline ${isFav ? 'active-fav' : ''}" id="drw-fav">
          ${isFav ? '★ Tersimpan' : '☆ Favorit'}
        </button>
        <button type="button" class="btn-outline ${isCmp ? 'active-cmp' : ''}" id="drw-cmp">
          ${isCmp ? '✓ Dibandingkan' : '⇄ Bandingkan'}
        </button>
        <button type="button" class="btn-outline" id="drw-copy" title="Salin ringkasan formasi">Salin</button>
        <button type="button" class="btn-outline" id="drw-share" title="Salin tautan langsung formasi">Link</button>
        <button type="button" class="btn-outline" id="drw-print" title="Cetak atau simpan PDF">Cetak</button>
      </div>
      <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener noreferrer" class="btn-primary-sm">
        Daftar SSCASN ↗
      </a>
    </div>
  `;

  drawer.querySelector('#drawer-close').onclick = () => closeDetailDrawer();
  drawer.querySelector('#drw-fav').onclick = () => store.toggleFavorite(r.id);
  drawer.querySelector('#drw-cmp').onclick = () => store.toggleCompare(r.id);
  drawer.querySelector('#drawer-go-tl')?.addEventListener('click', (e) => {
    e.preventDefault();
    store.linimasa.instansi = relatedRek.instansi;
    store.linimasa.pengadaan = '';
    closeDetailDrawer({ updateHash: false });
    window.location.hash = '#linimasa';
  });
  drawer.querySelector('#drw-copy').onclick = async () => {
    const base = window.location.href.split('#')[0];
    const shareUrl = `${base}#jelajah?id=${encodeURIComponent(r.id)}`;
    const summary = [
      `Formasi CASN 2026 — ${jab}`,
      `Instansi: ${inst}`,
      `Lokasi: ${loc}`,
      `Pengadaan: ${peng} (${jenis})`,
      `Kebutuhan: ${r.n} kursi | Usia: ${r.u ? r.u[0] + '-' + r.u[1] + ' th' : '-'}`,
      `Gaji: ${fmtSalaryFull(r.g)}`,
      `Jenjang: ${r.gp || '-'}`,
      `Tautan Formasi: ${shareUrl}`,
      `Portal Resmi: https://sscasn.bkn.go.id/`
    ].join('\n');
    const ok = await copyTextToClipboard(summary);
    showToast(ok ? 'Ringkasan formasi disalin ke clipboard ✓' : 'Gagal menyalin otomatis');
  };
  drawer.querySelector('#drw-share').onclick = async () => {
    const base = window.location.href.split('#')[0];
    const url = `${base}#jelajah?id=${encodeURIComponent(r.id)}`;
    const ok = await copyTextToClipboard(url);
    showToast(ok ? 'Tautan formasi disalin ✓' : 'Gagal menyalin tautan');
  };
  drawer.querySelector('#drw-print').onclick = () => {
    const cleanup = () => document.body?.classList?.remove('printing-drawer');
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
    document.body?.classList?.add('printing-drawer');
    try { window.print(); } catch { cleanup(); }
  };
  drawer.querySelector('#drw-open-docs')?.addEventListener('click', openDocsModal);
  drawer.querySelector('#drw-open-instansi')?.addEventListener('click', (e) => {
    e.preventDefault();
    closeDetailDrawer({ updateHash: false });
    window.location.hash = '#instansi';
  });
  drawer.querySelector('#drw-see-all-locs')?.addEventListener('click', () => {
    closeDetailDrawer({ updateHash: false });
    store.jumpToExplorer({ instansi: String(r.i), jab: String(r.j), viewMode: 'cards' });
  });
  drawer.querySelectorAll('[data-switch-row]').forEach(btn => {
    btn.addEventListener('click', () => openDetailDrawer(btn.dataset.switchRow));
  });
  drawer.querySelectorAll('input[data-req-idx]').forEach(cb => {
    cb.addEventListener('change', () => {
      store.toggleChecklist(r.id, Number(cb.dataset.reqIdx));
    });
  });

  const nextBody = drawer.querySelector('.drawer-body');
  if (nextBody && prevScrollTop > 0) nextBody.scrollTop = prevScrollTop;
  restoreFocusKey(drawer, focusKey, '#drawer-close');
}

/* =========================================================
   Dompet Berkas Global Modal
   ========================================================= */
function openDocsModal() {
  const modal = document.getElementById('docs-modal');
  const backdrop = document.getElementById('docs-backdrop');
  if (!modal || !backdrop) return;
  backdrop.hidden = false;
  modal.hidden = false;
  syncBodyScrollLock();
  renderDocsModal();
  activateFocusTrap(modal);
}

function closeDocsModal() {
  const modal = document.getElementById('docs-modal');
  const backdrop = document.getElementById('docs-backdrop');
  if (backdrop) backdrop.hidden = true;
  if (modal && !modal.hidden) {
    modal.hidden = true;
    syncBodyScrollLock();
    releaseFocusTrap(modal);
  }
}

function refreshDocsModalIfOpen() {
  const modal = document.getElementById('docs-modal');
  if (modal && !modal.hidden) renderDocsModal();
}

function renderDocsModal() {
  const modal = document.getElementById('docs-modal');
  if (!modal) return;
  const prevScrollTop = modal.querySelector('.modal-body')?.scrollTop || 0;
  const focusKey = captureFocusKey(modal);
  const doneCount = store.globalDocs.size;

  modal.innerHTML = `
    <div class="modal-head">
      <h2 id="docs-modal-title">Dompet Berkas Global (${doneCount}/${DOC_CATEGORIES.length})</h2>
      <button type="button" class="icon-btn" id="dm-close" aria-label="Tutup">×</button>
    </div>
    <div class="modal-body">
      <p style="margin:0;font-size:13px;color:var(--ink-2);">
        Centang berkas umum yang sudah kamu siapkan sekali saja — status kesiapan berkas di <strong>seluruh formasi &amp; Favorit</strong> otomatis tersinkronisasi.
      </p>
      <div class="req-list">
        ${DOC_CATEGORIES.map(cat => {
          const checked = store.globalDocs.has(cat.id);
          return `
            <label class="req-item ${checked ? 'checked' : ''}">
              <input type="checkbox" data-doc-cat="${cat.id}" ${checked ? 'checked' : ''}>
              <div style="flex:1;">
                <div class="req-text" style="font-weight:600;">${escapeHtml(cat.label)}</div>
                <div style="font-size:12px;color:var(--ink-3);margin-top:2px;">${escapeHtml(cat.hint)}</div>
              </div>
            </label>
          `;
        }).join('')}
      </div>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn-ghost" id="dm-clear" style="color:var(--rose-text);">Kosongkan Semua</button>
      <button type="button" class="btn-primary" id="dm-done">Selesai</button>
    </div>
  `;

  modal.querySelector('#dm-close').onclick = closeDocsModal;
  modal.querySelector('#dm-done').onclick = closeDocsModal;
  modal.querySelector('#dm-clear').onclick = () => {
    store.clearGlobalDocs();
    showToast('Dompet berkas dikosongkan');
  };
  modal.querySelectorAll('input[data-doc-cat]').forEach(cb => {
    cb.addEventListener('change', () => {
      store.toggleGlobalDoc(cb.dataset.docCat);
    });
  });

  const nextBody = modal.querySelector('.modal-body');
  if (nextBody && prevScrollTop > 0) nextBody.scrollTop = prevScrollTop;
  restoreFocusKey(modal, focusKey, '#dm-close');
}

  Object.assign(window.CASNHub, { openDetailDrawer, closeDetailDrawer, refreshDrawerIfOpen, openDocsModal, closeDocsModal });
})();
