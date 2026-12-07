(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/compare.js — Side-by-Side Comparison Matrix, Floating Compare Dock, Favorites with Backup & CSV Export

  const {
    store, PROVINCES, DOC_CATEGORIES, renderInstansiLogo, escapeHtml, sanitizeCsvCell,
    normalizeExternalUrl, getRowMetode, getRowAkreditasi,
    fmtNum, fmtSalaryFull, fmtSalaryRange, fmtDateID, getStageStatus,
    getRelatedTahapan, showToast
  } = window.CASNHub;
  const { openDetailDrawer, openDocsModal } = window.CASNHub;

let favSearchQuery = '';
let favSortMode = 'saved';

function renderCompareDock() {
  const dock = document.getElementById('compare-dock');
  if (!dock) return;
  const count = store.loaded
    ? store.compareIds.filter(id => store.rowMap.has(id)).length
    : store.compareIds.length;
  if (count === 0 || store.route === 'bandingkan') {
    dock.hidden = true;
    return;
  }
  dock.hidden = false;
  dock.innerHTML = `
    <span class="dock-label">${count}/4 siap dibandingkan</span>
    <div class="dock-actions">
      <a href="#bandingkan" class="dock-go">Bandingkan →</a>
      <button type="button" class="dock-clear" id="dock-clear-btn">Hapus</button>
    </div>
  `;
  dock.querySelector('#dock-clear-btn').onclick = () => store.clearCompare();
}

function getProfileMatchBadges(r) {
  const p = store.profile;
  const hasAny = (p.jurusan && p.jurusan.length > 0) || p.usia || p.minGaji || p.noToefl || (p.metode && p.metode !== 'all');
  if (!hasAny) return `<span style="color:var(--ink-3);font-size:12px;">Profil belum diatur</span>`;

  const badges = [];
  if (p.jurusan?.length) {
    const hit = (r.jur || []).some(j => p.jurusan.includes(j));
    if (!r.jur || !r.jur.length) badges.push(`<span class="tag">Jurusan tidak dirinci</span>`);
    else badges.push(hit ? `<span class="tag tag-emerald">✓ Jurusan cocok</span>` : `<span class="tag tag-rose">× Jurusan beda</span>`);
  }
  if (p.usia && r.u) {
    const age = Number(p.usia);
    const ok = age >= r.u[0] && age <= r.u[1];
    badges.push(ok ? `<span class="tag tag-emerald">✓ Usia (${age} th)</span>` : `<span class="tag tag-rose">× Usia (${age} th)</span>`);
  }
  if (p.minGaji && r.g) {
    const ok = r._gMax >= Number(p.minGaji);
    badges.push(ok ? `<span class="tag tag-emerald">✓ Target gaji</span>` : `<span class="tag tag-amber">Gaji di bawah target</span>`);
  }
  if (p.noToefl) {
    badges.push(r._hasToefl ? `<span class="tag tag-rose">× Wajib TOEFL</span>` : `<span class="tag tag-emerald">✓ Tanpa TOEFL</span>`);
  }
  if (p.metode && p.metode !== 'all') {
    const ok = r._metode === p.metode;
    badges.push(ok ? `<span class="tag tag-emerald">✓ Metode cocok</span>` : `<span class="tag tag-amber">Metode beda</span>`);
  }
  return `<div class="tag-row">${badges.join('')}</div>`;
}

function getRecruitmentSummaryHtml(r) {
  const rek = getRelatedTahapan(r);
  if (!rek || !rek.tahapan?.length) return `<span style="color:var(--ink-3);font-size:12px;">Belum ada jadwal</span>`;
  const now = new Date();
  const steps = rek.tahapan.map(t => ({ ...t, st: getStageStatus(t.mulai, t.akhir, now) }));
  const focus = steps.find(s => s.st.code === 'live') || steps.find(s => s.st.code === 'upcoming') || steps[steps.length - 1];
  const tagCls = focus.st.code === 'live' ? 'tag-blue' : (focus.st.code === 'upcoming' ? 'tag-amber' : '');
  const linkUrl = normalizeExternalUrl(focus.link);
  return `
    <div style="font-size:12.5px;font-weight:600;color:var(--ink);">${escapeHtml(focus.nama)}</div>
    <div class="mono" style="font-size:11.5px;color:var(--ink-3);margin-top:2px;">${fmtDateID(focus.mulai)} – ${fmtDateID(focus.akhir)}</div>
    <div class="tag-row" style="margin-top:5px;">
      <span class="tag ${tagCls}">${escapeHtml(focus.st.countdown || focus.st.label)}</span>
      ${linkUrl ? `<a href="${escapeHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" class="tag tag-blue">Pengumuman ↗</a>` : ''}
    </div>
  `;
}

function renderCompareView() {
  const root = document.getElementById('view-bandingkan');
  if (!root || !store.loaded) return;

  const items = store.compareIds.map(id => store.rowMap.get(id)).filter(Boolean);
  const dict = store.dict;

  if (!items.length) {
    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Bandingkan Formasi</h1>
          <p>Pilih hingga 4 formasi dari halaman Jelajah untuk membandingkan gaji, kursi, usia, syarat STR, jadwal, dan berkas secara berdampingan.</p>
        </div>
      </div>
      <div class="empty-state">
        <h3>Belum ada formasi untuk dibandingkan</h3>
        <p>Klik tombol <strong>⇄</strong> pada kartu formasi di halaman Jelajah untuk menambahkannya ke sini.</p>
        <a href="#jelajah" class="btn-primary">Jelajahi Formasi</a>
      </div>
    `;
    return;
  }

  const maxSalary = Math.max(0, ...items.map(r => r._gMax || 0));
  const maxSlots = Math.max(0, ...items.map(r => r.n || 0));

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1>Bandingkan Formasi (${items.length}/4)</h1>
        <p>Nilai gaji tertinggi dan kuota kursi terbanyak otomatis ditandai hijau.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn-outline" id="cmp-print">Cetak / PDF</button>
        <a href="#jelajah" class="btn-outline">+ Tambah Formasi</a>
        <button type="button" class="btn-outline" id="cmp-clear-all" style="color:var(--rose-text);">Kosongkan</button>
      </div>
    </div>

    <p class="mobile-scroll-hint">← Geser tabel ke samping untuk melihat semua formasi →</p>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th class="cmp-row-lbl">Aspek</th>
            ${items.map(r => {
              const inst = dict.instansi[r.i];
              return `
                <th style="text-align:left;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
                    ${renderInstansiLogo(r.i, 34)}
                    <button type="button" class="btn-ghost" data-cmp-rm="${escapeHtml(r.id)}" style="color:var(--rose-text);padding:2px 6px;">Hapus ×</button>
                  </div>
                  <div style="font-size:14px;font-weight:800;line-height:1.35;">${escapeHtml(dict.jabatan[r.j])}</div>
                  <div style="font-size:12px;font-weight:500;color:var(--ink-2);margin-top:2px;">${escapeHtml(inst)}</div>
                </th>
              `;
            }).join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="cmp-row-lbl">Kecocokan Profil</td>
            ${items.map(r => `<td>${getProfileMatchBadges(r)}</td>`).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Rentang Gaji</td>
            ${items.map(r => {
              const best = maxSalary > 0 && r._gMax === maxSalary;
              return `<td class="mono ${best ? 'cmp-highlight' : ''}">${fmtSalaryFull(r.g)}</td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Kebutuhan Kursi</td>
            ${items.map(r => {
              const best = maxSlots > 0 && r.n === maxSlots && items.length > 1;
              return `<td class="mono ${best ? 'cmp-highlight' : ''}">${fmtNum(r.n)} kursi</td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Lokasi Penempatan</td>
            ${items.map(r => `
              <td>
                <div style="font-size:13px;">${escapeHtml(dict.lokasi[r.l])}</div>
                <div style="font-size:11.5px;color:var(--ink-3);margin-top:2px;">${escapeHtml(r._prov >= 0 ? PROVINCES[r._prov] : 'Pusat / Nasional')}</div>
              </td>
            `).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Jenis Formasi</td>
            ${items.map(r => `
              <td>
                <span class="tag">${escapeHtml(dict.jenis[r.jf])}</span>
              </td>
            `).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Jenjang Pendidikan</td>
            ${items.map(r => `<td>${escapeHtml(r.gp || '—')}</td>`).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Batas Usia</td>
            ${items.map(r => `<td class="mono">${r.u ? `${r.u[0]} – ${r.u[1]} tahun` : '—'}</td>`).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Syarat STR</td>
            ${items.map(r => `<td>${r.str ? '<span class="tag tag-rose">Wajib STR</span>' : '<span class="tag tag-emerald">Tidak Wajib</span>'}</td>`).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Syarat Akreditasi PT</td>
            ${items.map(r => {
              const akr = getRowAkreditasi(r);
              const friendly = akr.mode === 'tanpa_akreditasi' || akr.mode === 'terakreditasi';
              return `
                <td class="${friendly ? 'cmp-highlight' : ''}">
                  <div><span class="tag ${akr.tagClass}">${escapeHtml(akr.label)}</span></div>
                  <div style="font-size:11.5px;color:var(--ink-2);margin-top:4px;font-weight:400;">${escapeHtml(akr.catatan)}</div>
                  ${akr.rujukan ? `<div style="font-size:11px;color:var(--ink-3);margin-top:3px;">${escapeHtml(akr.rujukan)}</div>` : ''}
                </td>
              `;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Syarat TOEFL</td>
            ${items.map(r => `<td>${r._hasToefl ? '<span class="tag tag-amber">Wajib TOEFL</span>' : '<span class="tag tag-emerald">Tanpa TOEFL</span>'}</td>`).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Metode Seleksi</td>
            ${items.map(r => {
              const met = getRowMetode(r);
              return `
                <td class="${met.mode === 'full_cat' ? 'cmp-highlight' : ''}">
                  <div><span class="tag ${met.tagClass}">${escapeHtml(met.label)}</span></div>
                  <div style="font-size:11.5px;color:var(--ink-2);margin-top:4px;font-weight:400;">${escapeHtml(met.catatan)}</div>
                  ${met.sumber ? `<div style="margin-top:4px;"><a href="${escapeHtml(met.sumber)}" target="_blank" rel="noopener noreferrer" class="tag tag-blue">Pengumuman ↗</a></div>` : ''}
                </td>
              `;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Tahapan Terdekat</td>
            ${items.map(r => `<td>${getRecruitmentSummaryHtml(r)}</td>`).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Persyaratan Berkas</td>
            ${items.map(r => {
              const total = r.req?.length || 0;
              const wajib = r.req ? r.req.filter(x => x[1]).length : 0;
              return `<td class="mono">${wajib} wajib / ${total} total berkas</td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Uraian Tugas</td>
            ${items.map(r => {
              const jd = r.jd >= 0 ? dict.jobdesc[r.jd] : '';
              return `<td style="font-size:12.5px;color:var(--ink-2);line-height:1.5;">${jd ? escapeHtml(jd.length > 220 ? jd.slice(0, 220) + '…' : jd) : '<span style="color:var(--ink-3);">—</span>'}</td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Jurusan Terbuka</td>
            ${items.map(r => {
              const list = (r.jur || []).slice(0, 6).map(idx => dict.jurusan[idx]);
              const more = (r.jur?.length || 0) - list.length;
              return `
                <td>
                  <div class="tag-row">
                    ${list.map(n => `<span class="tag">${escapeHtml(n)}</span>`).join('')}
                    ${more > 0 ? `<span class="tag tag-blue">+${more} lainnya</span>` : ''}
                    ${!list.length ? '<span style="color:var(--ink-3);font-size:12px;">Cek pengumuman resmi</span>' : ''}
                  </div>
                </td>
              `;
            }).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Aksi</td>
            ${items.map(r => `
              <td>
                <button type="button" class="btn-outline" style="height:32px;font-size:12px;" data-cmp-open="${escapeHtml(r.id)}">Lihat Detail &amp; Berkas</button>
              </td>
            `).join('')}
          </tr>
        </tbody>
      </table>
    </div>
  `;

  root.querySelector('#cmp-print')?.addEventListener('click', () => window.print());
  root.querySelector('#cmp-clear-all')?.addEventListener('click', () => store.clearCompare());
  root.querySelectorAll('[data-cmp-rm]').forEach(btn => {
    btn.onclick = () => store.toggleCompare(btn.dataset.cmpRm);
  });
  root.querySelectorAll('[data-cmp-open]').forEach(btn => {
    btn.onclick = () => openDetailDrawer(btn.dataset.cmpOpen);
  });
}

function getChecklistDoneCount(r) {
  return store.getRowChecklistProgress(r).done;
}

function renderFavoritesView() {
  const root = document.getElementById('view-favorit');
  if (!root || !store.loaded) return;

  const dict = store.dict;
  const allItems = [...store.favorites].map(id => store.rowMap.get(id)).filter(Boolean);
  const hiddenFav = [...store.favorites].filter(id => !store.rowMap.has(id)).length;
  const hiddenNoticeHtml = hiddenFav > 0 ? `
    <div class="info-notice" id="fav-hidden-notice">
      <span><strong>${hiddenFav}</strong> formasi favorit disembunyikan karena bukan CPNS atau sudah tidak tersedia di SSCASN.</span>
      <button type="button" class="btn-outline" id="fav-prune-btn" style="height:28px;font-size:12px;">Bersihkan</button>
    </div>
  ` : '';
  const bindPruneBtn = () => {
    root.querySelector('#fav-prune-btn')?.addEventListener('click', () => {
      const n = store.pruneMissingFavorites();
      showToast(`${n} favorit dibersihkan`);
      renderFavoritesView();
    });
  };

  if (!allItems.length) {
    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Formasi Favorit &amp; Catatan</h1>
          <p>Simpan formasi incaranmu, tulis catatan pribadi, pantau kelengkapan berkas, dan ekspor/backup data.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-outline" id="fav-import-btn">↑ Pulihkan Backup JSON</button>
          <input type="file" id="fav-import-file" accept=".json,application/json" hidden>
        </div>
      </div>
      ${hiddenNoticeHtml}
      <div class="empty-state">
        <h3>Belum ada formasi favorit</h3>
        <p>Tekan ikon bintang <strong>★</strong> pada formasi yang menarik perhatianmu saat menjelajah.</p>
        <a href="#jelajah" class="btn-primary">Mulai Jelajah Formasi</a>
      </div>
    `;
    bindBackupImportEvents(root);
    bindPruneBtn();
    return;
  }

  let items = allItems;
  if (favSearchQuery.trim()) {
    const q = favSearchQuery.trim().toLowerCase();
    items = items.filter(r => r._search.includes(q) || (store.notes[r.id] || '').toLowerCase().includes(q));
  }
  if (favSortMode === 'checklist') {
    items = [...items].sort((a, b) => {
      const ra = a.req?.length ? getChecklistDoneCount(a) / a.req.length : 0;
      const rb = b.req?.length ? getChecklistDoneCount(b) / b.req.length : 0;
      return rb - ra;
    });
  } else if (favSortMode === 'salary_desc') {
    items = [...items].sort((a, b) => (b._gMax - a._gMax) || (b.n - a.n));
  } else if (favSortMode === 'name_asc') {
    items = [...items].sort((a, b) => (dict.jabatan[a.j] || '').localeCompare(dict.jabatan[b.j] || '', 'id'));
  }

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1>Formasi Favorit (${allItems.length})</h1>
        <p>Semua favorit, catatan pribadi, profil, dan checklist berkas tersimpan di browser — bisa dibackup ke JSON/CSV kapan saja.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn-outline" id="fav-open-docs" title="Centang dokumen umum sekali untuk semua formasi">📁 Dompet Berkas (${store.globalDocs.size}/${DOC_CATEGORIES.length})</button>
        <button type="button" class="btn-outline" id="fav-backup-json" title="Unduh semua favorit, catatan, checklist & profil sebagai JSON">↓ Backup JSON</button>
        <button type="button" class="btn-outline" id="fav-import-btn" title="Pulihkan data dari file backup JSON">↑ Pulihkan JSON</button>
        <input type="file" id="fav-import-file" accept=".json,application/json" hidden>
        <button type="button" class="btn-primary-sm" id="fav-export-csv">↓ Ekspor ke CSV</button>
      </div>
    </div>

    ${hiddenNoticeHtml}

    <div class="timeline-controls" style="margin-bottom:14px;">
      <input type="search" id="fav-q" class="input-control" value="${escapeHtml(favSearchQuery)}" placeholder="Cari di favorit atau catatan pribadi…">
      <select id="fav-sort" class="select-control fav-sort-sel">
        <option value="saved" ${favSortMode === 'saved' ? 'selected' : ''}>Urutan disimpan</option>
        <option value="checklist" ${favSortMode === 'checklist' ? 'selected' : ''}>Kesiapan berkas tertinggi</option>
        <option value="salary_desc" ${favSortMode === 'salary_desc' ? 'selected' : ''}>Gaji tertinggi</option>
        <option value="name_asc" ${favSortMode === 'name_asc' ? 'selected' : ''}>Jabatan A–Z</option>
      </select>
      <button type="button" class="btn-outline fav-clear-btn" id="fav-clear-all" style="color:var(--rose-text);">Hapus Semua</button>
    </div>

    ${items.length === 0 ? `
      <div class="empty-state">
        <h3>Tidak ada favorit yang cocok dengan "${escapeHtml(favSearchQuery)}"</h3>
        <button type="button" class="btn-outline" id="fav-q-clear">Tampilkan semua favorit</button>
      </div>
    ` : `
      <div class="cards-grid">
        ${items.map(r => {
          const inst = dict.instansi[r.i];
          const jab = dict.jabatan[r.j];
          const loc = dict.lokasi[r.l];
          const sal = fmtSalaryRange(r.g);
          const totalReq = r.req?.length || 0;
          const doneReq = getChecklistDoneCount(r);
          const note = store.notes[r.id] || '';
          const isCmp = store.compareIds.includes(r.id);

          return `
            <article class="f-card" style="cursor:default;">
              <div class="f-card-top">
                <div class="inst-badge-wrap">
                  ${renderInstansiLogo(r.i, 36)}
                  <span class="inst-name">${escapeHtml(inst)}</span>
                </div>
                <div class="f-card-actions">
                  <button type="button" class="mini-act ${isCmp ? 'cmp-on' : ''}" data-fav-cmp="${escapeHtml(r.id)}" title="Bandingkan" aria-label="Bandingkan">⇄</button>
                  <button type="button" class="mini-act fav-on" data-fav-rm="${escapeHtml(r.id)}" title="Hapus dari Favorit" aria-label="Hapus dari Favorit">★</button>
                </div>
              </div>

              <h3 class="f-title" style="cursor:pointer;" data-fav-open="${escapeHtml(r.id)}" tabindex="0" role="button">${escapeHtml(jab)}</h3>
              <div class="f-loc">
                <span>${escapeHtml(loc)}</span>
              </div>

              <div class="tag-row">
                <span class="tag mono">${fmtNum(r.n)} kursi</span>
                ${sal ? `<span class="tag tag-emerald mono">${sal}</span>` : ''}
                <span class="tag ${doneReq === totalReq && totalReq > 0 ? 'tag-emerald' : 'tag-amber'} mono">Berkas ${doneReq}/${totalReq}</span>
              </div>

              <div>
                <textarea class="fav-note-input" data-fav-note="${escapeHtml(r.id)}" placeholder="Tambahkan catatan pribadi (cth: syarat TOEFL, jarak rumah, prioritas #1)…">${escapeHtml(note)}</textarea>
              </div>

              <div class="f-card-foot">
                <button type="button" class="btn-outline" style="height:30px;font-size:12px;" data-fav-open="${escapeHtml(r.id)}">Detail &amp; Checklist Berkas</button>
                <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener noreferrer" class="btn-ghost" style="color:var(--accent-text);">SSCASN ↗</a>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;

  bindBackupImportEvents(root);
  bindPruneBtn();

  const favQ = root.querySelector('#fav-q');
  if (favQ) {
    favQ.addEventListener('input', (e) => {
      const posStart = e.target.selectionStart ?? e.target.value.length;
      const posEnd = e.target.selectionEnd ?? e.target.value.length;
      favSearchQuery = e.target.value;
      renderFavoritesView();
      const next = document.getElementById('fav-q');
      if (next) {
        next.focus();
        next.setSelectionRange(posStart, posEnd);
      }
    });
  }
  root.querySelector('#fav-q-clear')?.addEventListener('click', () => {
    favSearchQuery = '';
    renderFavoritesView();
  });
  root.querySelector('#fav-sort')?.addEventListener('change', (e) => {
    favSortMode = e.target.value;
    renderFavoritesView();
  });
  root.querySelector('#fav-clear-all')?.addEventListener('click', () => {
    if (window.confirm(`Hapus semua ${allItems.length} formasi dari daftar Favorit?`)) {
      store.clearFavorites();
      showToast('Semua favorit dihapus');
    }
  });

  root.querySelectorAll('[data-fav-open]').forEach(el => {
    el.onclick = () => openDetailDrawer(el.dataset.favOpen);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetailDrawer(el.dataset.favOpen); }
    });
  });
  root.querySelectorAll('[data-fav-rm]').forEach(el => {
    el.onclick = () => store.toggleFavorite(el.dataset.favRm);
  });
  root.querySelectorAll('[data-fav-cmp]').forEach(el => {
    el.onclick = () => store.toggleCompare(el.dataset.favCmp);
  });
  root.querySelectorAll('[data-fav-note]').forEach(ta => {
    ta.addEventListener('input', (e) => store.setNote(ta.dataset.favNote, e.target.value));
  });
  root.querySelector('#fav-open-docs')?.addEventListener('click', openDocsModal);
  root.querySelector('#fav-export-csv')?.addEventListener('click', () => exportFavCSV(items, dict));
  root.querySelector('#fav-backup-json')?.addEventListener('click', exportBackupJSON);
}

function bindBackupImportEvents(root) {
  const btn = root.querySelector('#fav-import-btn');
  const inp = root.querySelector('#fav-import-file');
  if (!btn || !inp) return;
  btn.onclick = () => inp.click();
  inp.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      store.importUserBackup(json);
      showToast('Backup data berhasil dipulihkan ✓');
    } catch (err) {
      showToast('Gagal memulihkan backup: ' + err.message);
    } finally {
      inp.value = '';
    }
  };
}

function exportBackupJSON() {
  const data = store.exportUserBackup();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const wibDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  a.download = `casnhub-backup-${wibDate}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('File backup JSON diunduh ✓');
}

function buildFavCSV(items, dict) {
  const header = [
    'Instansi', 'Jabatan', 'Lokasi', 'Provinsi', 'Seleksi',
    'Pengadaan', 'Jenis', 'Metode Seleksi', 'Jenjang', 'Kursi', 'Gaji Min', 'Gaji Max',
    'Usia Min', 'Usia Max', 'STR', 'Berkas Siap', 'Catatan'
  ];
  const rows = items.map(r => {
    const totalReq = r.req?.length || 0;
    const doneReq = getChecklistDoneCount(r);
    const met = getRowMetode(r);
    return [
      dict.instansi[r.i],
      dict.jabatan[r.j],
      dict.lokasi[r.l],
      r._prov >= 0 ? PROVINCES[r._prov] : 'Pusat / Nasional',
      dict.events[r.e]?.nama || '',
      dict.pengadaan[r.p],
      dict.jenis[r.jf],
      met.label,
      r.gp || '',
      r.n,
      r.g ? r.g[0] : '',
      r.g ? r.g[1] : '',
      r.u ? r.u[0] : '',
      r.u ? r.u[1] : '',
      r.str ? 'Ya' : 'Tidak',
      `${doneReq}/${totalReq}`,
      store.notes[r.id] || ''
    ].map(sanitizeCsvCell).join(',');
  });

  return '\uFEFF' + [header.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
}

function exportFavCSV(items, dict) {
  const csv = buildFavCSV(items, dict);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'favorit-formasi-casn-2026.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Daftar favorit diekspor ke CSV ✓');
}

  Object.assign(window.CASNHub, { buildFavCSV, renderCompareDock, renderCompareView, renderFavoritesView });
})();
