(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/explorer.js — Formasi Explorer, Filter Engine, Card/Table views, and Profil Saya modal

  const { store, PROVINCES, renderInstansiLogo, escapeHtml, fmtNum, fmtSalaryRange, fmtRpShort, fmtDateTimeID, getFilteredRows, showToast } = window.CASNHub;
  const { openDetailDrawer } = window.CASNHub;

let searchTimer = null;
let mobileFilterOpen = false;
let jurFilterQuery = '';

function renderExplorer() {
  const root = document.getElementById('view-jelajah');
  if (!root || !store.loaded) return;

  const filtered = getFilteredRows();
  const totalMatches = filtered.length;
  const totalSlots = filtered.reduce((acc, r) => acc + (r.n || 0), 0);

  const f = store.filters;
  const totalPages = Math.max(1, Math.ceil(totalMatches / f.pageSize));
  if (f.page > totalPages) f.page = totalPages;
  const start = (f.page - 1) * f.pageSize;
  const pageItems = filtered.slice(start, start + f.pageSize);

  const dict = store.dict;
  const activeProfile = store.profile;

  root.innerHTML = `
    <div class="hero-strip">
      <div>
        <h1 class="hero-title">Jelajah Formasi CASN 2026</h1>
        <p class="hero-sub">Cari cepat lintas instansi berdasarkan jurusan, usia, lokasi, dan rentang gaji.</p>
      </div>
      <div class="kpi-inline">
        <div class="kpi-chip">
          <span class="kpi-chip-val">${fmtNum(store.rows.length)}</span>
          <span class="kpi-chip-lbl">Total Formasi</span>
        </div>
        <div class="kpi-chip">
          <span class="kpi-chip-val">${fmtNum(store.totalKebutuhan)}</span>
          <span class="kpi-chip-lbl">Kebutuhan Kursi</span>
        </div>
        <div class="kpi-chip">
          <span class="kpi-chip-val">${dict.instansi.length}</span>
          <span class="kpi-chip-lbl">Instansi</span>
        </div>
        <div class="kpi-chip">
          <span class="kpi-chip-val" style="font-size:13px;padding-top:2px;">${fmtDateTimeID(store.fetchedAt).split(',')[0]}</span>
          <span class="kpi-chip-lbl">Sinkronisasi Data</span>
        </div>
      </div>
    </div>

    ${renderProfileBanner(activeProfile, dict)}

    <div class="explorer-layout">
      <aside class="filter-sidebar ${mobileFilterOpen ? 'mobile-open' : ''}" id="filter-sidebar" aria-label="Filter formasi">
        ${renderSidebarContent(dict, f)}
      </aside>

      <div class="explorer-main">
        <div class="search-bar-wrap">
          <div class="search-input-box">
            <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" id="exp-search" class="search-input" value="${escapeHtml(f.q)}" placeholder="Cari jabatan, instansi, kota, atau jurusan… (cth: penelaah teknis, Kemenkeu, S-1 Akuntansi)" autocomplete="off">
            ${f.q ? `<button type="button" class="search-clear" id="exp-search-clear" aria-label="Hapus pencarian">×</button>` : ''}
            <span class="kbd-hint">/</span>
          </div>
          <button type="button" class="btn-mobile-filter" id="btn-mobile-filter">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span>Filter</span>
          </button>
        </div>

        ${renderActiveChips(f, dict)}

        <div class="results-toolbar">
          <div class="results-count">
            Menampilkan <strong>${fmtNum(totalMatches)}</strong> formasi · <strong>${fmtNum(totalSlots)}</strong> kursi kebutuhan
          </div>
          <div class="toolbar-controls">
            <select id="exp-sort" class="sort-select" aria-label="Urutkan hasil">
              <option value="salary_desc" ${f.sort === 'salary_desc' ? 'selected' : ''}>Gaji tertinggi</option>
              <option value="salary_asc" ${f.sort === 'salary_asc' ? 'selected' : ''}>Gaji terendah</option>
              <option value="slots_desc" ${f.sort === 'slots_desc' ? 'selected' : ''}>Kebutuhan terbanyak</option>
              <option value="age_desc" ${f.sort === 'age_desc' ? 'selected' : ''}>Batas usia tertinggi</option>
              <option value="name_asc" ${f.sort === 'name_asc' ? 'selected' : ''}>Jabatan A–Z</option>
            </select>
            <div class="view-switcher" role="group" aria-label="Mode tampilan">
              <button type="button" data-view="cards" class="${f.viewMode === 'cards' ? 'active' : ''}" title="Tampilan Kartu">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              </button>
              <button type="button" data-view="table" class="${f.viewMode === 'table' ? 'active' : ''}" title="Tampilan Tabel Padat">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
              </button>
            </div>
          </div>
        </div>

        ${pageItems.length === 0
          ? `<div class="empty-state">
              <h3>Tidak ada formasi yang cocok</h3>
              <p>Coba longgarkan filter jurusan, usia, atau kata kunci pencarian.</p>
              <button type="button" class="btn-primary" id="btn-empty-reset">Reset semua filter</button>
            </div>`
          : (f.viewMode === 'cards' ? renderCards(pageItems, dict) : renderTable(pageItems, dict))
        }

        ${totalMatches > f.pageSize ? renderPagination(f.page, totalPages, start + 1, Math.min(start + f.pageSize, totalMatches), totalMatches) : ''}
      </div>
    </div>
  `;

  bindExplorerEvents(root);
}

function renderProfileBanner(p, dict) {
  const hasAny = (p.jurusan && p.jurusan.length > 0) || p.usia || p.minGaji;
  if (!hasAny) {
    return `
      <div class="profile-banner" style="background:var(--accent-soft);border-color:var(--accent-border);color:var(--accent-text);">
        <div>
          <strong>Pencocokan Otomatis:</strong> Atur jurusan, usia, dan target gaji sekali saja — CASNHub langsung menyaring formasi yang kamu memenuhi syarat.
        </div>
        <button type="button" class="btn-primary-sm" id="banner-set-profile">Atur Profil Saya</button>
      </div>
    `;
  }
  const parts = [];
  if (p.jurusan?.length) {
    const first = dict.jurusan[p.jurusan[0]];
    parts.push(`Jurusan: <strong>${escapeHtml(first)}${p.jurusan.length > 1 ? ` +${p.jurusan.length - 1}` : ''}</strong>`);
  }
  if (p.usia) parts.push(`Usia: <strong>${escapeHtml(p.usia)} th</strong>`);
  if (p.minGaji) parts.push(`Min. Gaji: <strong>${fmtRpShort(p.minGaji)}</strong>`);

  return `
    <div class="profile-banner" style="${p.active ? '' : 'background:var(--surface);border-color:var(--border-strong);color:var(--ink-2);'}">
      <div>
        <span>${p.active ? '✓ Filter Profil Aktif:' : 'Profil tersimpan (nonaktif):'}</span> ${parts.join(' · ')}
      </div>
      <div class="profile-banner-actions">
        <button type="button" class="btn-outline" style="height:30px;font-size:12px;" id="banner-toggle-profile">
          ${p.active ? 'Nonaktifkan' : 'Aktifkan Filter'}
        </button>
        <button type="button" class="btn-ghost" id="banner-set-profile">Ubah</button>
      </div>
    </div>
  `;
}

function renderSidebarContent(dict, f) {
  const instOpts = dict.instansi.map((n, i) => `<option value="${i}" ${f.instansi === String(i) ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('');
  const provOpts = PROVINCES.map((n, i) => `<option value="${i}" ${f.prov === String(i) ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('');
  const gpOpts = store.jenjangList.map(g => `<option value="${escapeHtml(g)}" ${f.gp === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('');
  const evOpts = dict.events.map((e, i) => `<option value="${i}" ${f.event === String(i) ? 'selected' : ''}>${escapeHtml(e.nama)}</option>`).join('');

  // Quick Jurusan lookup inside sidebar
  const qJur = jurFilterQuery.trim().toLowerCase();
  const matchedJur = qJur.length >= 2
    ? dict.jurusan
        .map((name, idx) => ({ name, idx }))
        .filter(x => x.name.toLowerCase().includes(qJur))
        .slice(0, 25)
    : [];

  return `
    <div class="filter-head">
      <h2>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
        Filter Formasi
      </h2>
      <div style="display:flex;gap:4px;align-items:center;">
        <button type="button" class="btn-ghost" id="btn-reset-filters" style="color:var(--accent-text);">Reset</button>
        <button type="button" class="btn-ghost" id="btn-close-mob-filter" style="display:${mobileFilterOpen ? 'inline-flex' : 'none'};">Tutup</button>
      </div>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-pengadaan">Jenis Pengadaan</label>
      <div class="pill-toggle-group" id="flt-pengadaan">
        <button type="button" class="pill-opt ${f.pengadaan === '' ? 'active' : ''}" data-p="">Semua</button>
        ${dict.pengadaan.map((p, i) => `
          <button type="button" class="pill-opt ${f.pengadaan === String(i) ? 'active' : ''}" data-p="${i}">${escapeHtml(p)}</button>
        `).join('')}
      </div>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-instansi">Instansi</label>
      <select id="flt-instansi" class="select-control">
        <option value="">Semua instansi (${dict.instansi.length})</option>
        ${instOpts}
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-jur-search">Jurusan / Prodi ${f.jurusan.length ? `(${f.jurusan.length})` : ''}</label>
      <input type="text" id="flt-jur-search" class="input-control" value="${escapeHtml(jurFilterQuery)}" placeholder="Ketik min. 2 huruf (cth: Informatika)">
      ${f.jurusan.length ? `
        <div class="tag-row" style="margin-top:6px;">
          ${f.jurusan.map(jIdx => `
            <span class="tag tag-blue" style="cursor:pointer;" data-rem-jur="${jIdx}">${escapeHtml(dict.jurusan[jIdx])} ×</span>
          `).join('')}
        </div>
      ` : ''}
      ${matchedJur.length ? `
        <div class="jur-picker-results">
          ${matchedJur.map(x => `
            <button type="button" class="jur-picker-item ${f.jurusan.includes(x.idx) ? 'selected' : ''}" data-pick-jur="${x.idx}">
              <span>${escapeHtml(x.name)}</span>
              <span>${f.jurusan.includes(x.idx) ? '✓' : '+'}</span>
            </button>
          `).join('')}
        </div>
      ` : (qJur.length >= 2 ? `<div style="font-size:12px;color:var(--ink-3);margin-top:5px;">Jurusan tidak ditemukan.</div>` : '')}
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-prov">Provinsi Penempatan</label>
      <select id="flt-prov" class="select-control">
        <option value="">Semua provinsi (38)</option>
        ${provOpts}
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-gp">Jenjang Pendidikan</label>
      <select id="flt-gp" class="select-control">
        <option value="">Semua jenjang</option>
        ${gpOpts}
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label">Jenis Formasi</label>
      <select id="flt-jenis" class="select-control">
        <option value="">Semua jenis</option>
        ${dict.jenis.map((j, i) => `<option value="${i}" ${f.jenis === String(i) ? 'selected' : ''}>${escapeHtml(j)}</option>`).join('')}
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-event">Seleksi / Event</label>
      <select id="flt-event" class="select-control">
        <option value="">Semua seleksi (${dict.events.length})</option>
        ${evOpts}
      </select>
    </div>

    <div class="filter-group">
      <div class="input-pair">
        <div>
          <label class="filter-label" for="flt-usia">Usia (th)</label>
          <input type="number" id="flt-usia" class="input-control mono" min="17" max="60" placeholder="cth: 25" value="${escapeHtml(f.usia)}">
        </div>
        <div>
          <label class="filter-label" for="flt-gaji">Min. Gaji (jt)</label>
          <input type="number" id="flt-gaji" class="input-control mono" min="0" step="0.5" placeholder="cth: 5" value="${f.minGaji ? (Number(f.minGaji) / 1_000_000) : ''}">
        </div>
      </div>
    </div>

    <div class="filter-group">
      <label class="filter-label">Syarat STR</label>
      <div class="pill-toggle-group" id="flt-str">
        <button type="button" class="pill-opt ${f.strMode === 'all' ? 'active' : ''}" data-str="all">Semua</button>
        <button type="button" class="pill-opt ${f.strMode === 'no' ? 'active' : ''}" data-str="no">Tanpa STR</button>
        <button type="button" class="pill-opt ${f.strMode === 'yes' ? 'active' : ''}" data-str="yes">Wajib STR</button>
      </div>
    </div>

    <div class="filter-group" style="margin-bottom:0;">
      <label class="check-row">
        <input type="checkbox" id="flt-only-sal" ${f.onlyWithSalary ? 'checked' : ''}>
        <span>Hanya tampilkan yang ada info gaji</span>
      </label>
    </div>
  `;
}

function renderActiveChips(f, dict) {
  const chips = [];
  if (f.pengadaan !== '') chips.push({ key: 'pengadaan', label: dict.pengadaan[Number(f.pengadaan)] });
  if (f.instansi !== '') chips.push({ key: 'instansi', label: dict.instansi[Number(f.instansi)] });
  if (f.prov !== '') chips.push({ key: 'prov', label: 'Prov: ' + PROVINCES[Number(f.prov)] });
  if (f.gp !== '') chips.push({ key: 'gp', label: f.gp });
  if (f.jenis !== '') chips.push({ key: 'jenis', label: dict.jenis[Number(f.jenis)] });
  if (f.event !== '') chips.push({ key: 'event', label: dict.events[Number(f.event)].nama });
  if (f.usia !== '') chips.push({ key: 'usia', label: `Usia ${f.usia} th` });
  if (f.minGaji !== '') chips.push({ key: 'minGaji', label: `Gaji ≥ ${fmtRpShort(f.minGaji)}` });
  if (f.strMode === 'no') chips.push({ key: 'strMode', label: 'Tanpa STR' });
  if (f.strMode === 'yes') chips.push({ key: 'strMode', label: 'Wajib STR' });
  if (f.onlyWithSalary) chips.push({ key: 'onlyWithSalary', label: 'Ada info gaji' });
  f.jurusan.forEach(jIdx => chips.push({ key: 'jur:' + jIdx, label: dict.jurusan[jIdx] }));

  if (!chips.length) return '';
  return `
    <div class="active-chips">
      ${chips.map(c => `
        <span class="filter-chip">
          <span>${escapeHtml(c.label)}</span>
          <button type="button" data-clear-chip="${escapeHtml(c.key)}" aria-label="Hapus filter">×</button>
        </span>
      `).join('')}
      <button type="button" class="btn-ghost" id="btn-clear-all-chips" style="color:var(--rose-text);">Hapus semua</button>
    </div>
  `;
}

function renderCards(items, dict) {
  return `
    <div class="cards-grid">
      ${items.map(r => {
        const inst = dict.instansi[r.i] || '—';
        const jab = dict.jabatan[r.j] || '—';
        const loc = dict.lokasi[r.l] || '—';
        const peng = dict.pengadaan[r.p] || '';
        const jen = dict.jenis[r.jf] || '';
        const sal = fmtSalaryRange(r.g);
        const isFav = store.favorites.has(r.id);
        const isCmp = store.compareIds.includes(r.id);

        return `
          <article class="f-card" data-open-id="${r.id}">
            <div class="f-card-top">
              <div class="inst-badge-wrap">
                ${renderInstansiLogo(r.i, 36)}
                <span class="inst-name" title="${escapeHtml(inst)}">${escapeHtml(inst)}</span>
              </div>
              <div class="f-card-actions">
                <button type="button" class="mini-act ${isCmp ? 'cmp-on' : ''}" data-cmp-id="${r.id}" title="${isCmp ? 'Hapus dari Bandingkan' : 'Tambah ke Bandingkan'}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/></svg>
                </button>
                <button type="button" class="mini-act ${isFav ? 'fav-on' : ''}" data-fav-id="${r.id}" title="${isFav ? 'Hapus Favorit' : 'Simpan Favorit'}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </button>
              </div>
            </div>

            <h3 class="f-title">${escapeHtml(jab)}</h3>

            <div class="f-loc" title="${escapeHtml(loc)}">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>${escapeHtml(loc)}</span>
            </div>

            <div class="tag-row">
              <span class="tag ${peng === 'CPNS' ? 'tag-blue' : 'tag-violet'}">${escapeHtml(peng)}</span>
              ${jen !== 'Umum' ? `<span class="tag tag-amber">${escapeHtml(jen)}</span>` : ''}
              ${r.gp ? `<span class="tag">${escapeHtml(r.gp.split(' | ')[0])}${r.gp.includes('|') ? '+' : ''}</span>` : ''}
              ${r.u ? `<span class="tag mono">${r.u[0]}–${r.u[1]} th</span>` : ''}
              ${r.str ? `<span class="tag tag-rose">Wajib STR</span>` : ''}
            </div>

            <div class="f-card-foot">
              ${sal
                ? `<span class="salary-val">${sal}</span>`
                : `<span class="salary-muted">Gaji belum dicantumkan</span>`}
              <span class="slot-pill">${fmtNum(r.n)} kursi</span>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

function renderTable(items, dict) {
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Jabatan &amp; Instansi</th>
            <th>Lokasi</th>
            <th>Pengadaan / Jenjang</th>
            <th>Usia</th>
            <th>Gaji</th>
            <th>Kursi</th>
            <th style="width:74px;">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(r => {
            const inst = dict.instansi[r.i] || '—';
            const jab = dict.jabatan[r.j] || '—';
            const loc = dict.lokasi[r.l] || '—';
            const sal = fmtSalaryRange(r.g);
            const isFav = store.favorites.has(r.id);
            const isCmp = store.compareIds.includes(r.id);
            return `
              <tr data-open-id="${r.id}">
                <td>
                  <div style="display:flex;align-items:flex-start;gap:9px;">
                    ${renderInstansiLogo(r.i, 28)}
                    <div style="min-width:0;">
                      <div style="font-weight:700;color:var(--ink);">${escapeHtml(jab)}</div>
                      <div style="font-size:12px;color:var(--ink-3);margin-top:2px;">${escapeHtml(inst)}</div>
                    </div>
                  </div>
                </td>
                <td style="max-width:240px;font-size:12.5px;color:var(--ink-2);">${escapeHtml(loc)}</td>
                <td>
                  <span class="tag ${dict.pengadaan[r.p] === 'CPNS' ? 'tag-blue' : 'tag-violet'}">${escapeHtml(dict.pengadaan[r.p])}</span>
                  <div style="font-size:11.5px;color:var(--ink-3);margin-top:3px;">${escapeHtml(r.gp || '—')}</div>
                </td>
                <td class="mono" style="white-space:nowrap;">${r.u ? `${r.u[0]}–${r.u[1]}` : '—'}</td>
                <td class="mono" style="white-space:nowrap;color:var(--emerald-text);font-weight:600;">${sal || '<span style="color:var(--ink-3);font-weight:400;">—</span>'}</td>
                <td class="mono" style="font-weight:700;">${fmtNum(r.n)}</td>
                <td>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="mini-act ${isCmp ? 'cmp-on' : ''}" data-cmp-id="${r.id}" title="Bandingkan">⇄</button>
                    <button type="button" class="mini-act ${isFav ? 'fav-on' : ''}" data-fav-id="${r.id}" title="Favorit">★</button>
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderPagination(page, totalPages, from, to, total) {
  const nums = [];
  const win = 2;
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || (p >= page - win && p <= page + win)) {
      nums.push(p);
    } else if (nums[nums.length - 1] !== '…') {
      nums.push('…');
    }
  }
  return `
    <div class="pagination-bar">
      <span class="results-count">Baris <strong>${fmtNum(from)}–${fmtNum(to)}</strong> dari <strong>${fmtNum(total)}</strong></span>
      <div class="page-btns">
        <button type="button" class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>←</button>
        ${nums.map(n => n === '…'
          ? `<span style="padding:0 4px;color:var(--ink-3);">…</span>`
          : `<button type="button" class="page-btn ${n === page ? 'active' : ''}" data-page="${n}">${n}</button>`
        ).join('')}
        <button type="button" class="page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>→</button>
      </div>
    </div>
  `;
}

function bindExplorerEvents(root) {
  const f = store.filters;

  // Search input (debounced)
  const searchEl = root.querySelector('#exp-search');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      const val = e.target.value;
      searchTimer = setTimeout(() => {
        f.q = val;
        f.page = 1;
        renderExplorer();
        const nextInput = document.getElementById('exp-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(val.length, val.length);
        }
      }, 180);
    });
  }
  root.querySelector('#exp-search-clear')?.addEventListener('click', () => {
    f.q = '';
    f.page = 1;
    renderExplorer();
  });

  // Profile banner buttons
  root.querySelector('#banner-set-profile')?.addEventListener('click', openProfileModal);
  root.querySelector('#banner-toggle-profile')?.addEventListener('click', () => {
    store.saveProfile({ active: !store.profile.active });
  });

  // Mobile filter toggle
  root.querySelector('#btn-mobile-filter')?.addEventListener('click', () => {
    mobileFilterOpen = true;
    root.querySelector('#filter-sidebar')?.classList.add('mobile-open');
    const closeBtn = root.querySelector('#btn-close-mob-filter');
    if (closeBtn) closeBtn.style.display = 'inline-flex';
  });
  root.querySelector('#btn-close-mob-filter')?.addEventListener('click', () => {
    mobileFilterOpen = false;
    root.querySelector('#filter-sidebar')?.classList.remove('mobile-open');
  });

  // Sidebar controls
  root.querySelectorAll('#flt-pengadaan button').forEach(btn => {
    btn.addEventListener('click', () => {
      f.pengadaan = btn.dataset.p;
      f.page = 1;
      renderExplorer();
    });
  });

  root.querySelector('#flt-instansi')?.addEventListener('change', (e) => {
    f.instansi = e.target.value; f.page = 1; renderExplorer();
  });
  root.querySelector('#flt-prov')?.addEventListener('change', (e) => {
    f.prov = e.target.value; f.page = 1; renderExplorer();
  });
  root.querySelector('#flt-gp')?.addEventListener('change', (e) => {
    f.gp = e.target.value; f.page = 1; renderExplorer();
  });
  root.querySelector('#flt-jenis')?.addEventListener('change', (e) => {
    f.jenis = e.target.value; f.page = 1; renderExplorer();
  });
  root.querySelector('#flt-event')?.addEventListener('change', (e) => {
    f.event = e.target.value; f.page = 1; renderExplorer();
  });

  // Jurusan live search in sidebar
  const jurInput = root.querySelector('#flt-jur-search');
  if (jurInput) {
    jurInput.addEventListener('input', (e) => {
      jurFilterQuery = e.target.value;
      renderExplorer();
      const el = document.getElementById('flt-jur-search');
      if (el) { el.focus(); el.setSelectionRange(jurFilterQuery.length, jurFilterQuery.length); }
    });
  }
  root.querySelectorAll('[data-pick-jur]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.pickJur);
      const pos = f.jurusan.indexOf(idx);
      if (pos >= 0) f.jurusan.splice(pos, 1);
      else f.jurusan.push(idx);
      f.page = 1;
      renderExplorer();
    });
  });
  root.querySelectorAll('[data-rem-jur]').forEach(el => {
    el.addEventListener('click', () => {
      const idx = Number(el.dataset.remJur);
      f.jurusan = f.jurusan.filter(x => x !== idx);
      f.page = 1;
      renderExplorer();
    });
  });

  root.querySelector('#flt-usia')?.addEventListener('change', (e) => {
    f.usia = e.target.value.trim(); f.page = 1; renderExplorer();
  });
  root.querySelector('#flt-gaji')?.addEventListener('change', (e) => {
    const v = parseFloat(e.target.value);
    f.minGaji = !Number.isNaN(v) && v > 0 ? String(Math.round(v * 1_000_000)) : '';
    f.page = 1;
    renderExplorer();
  });
  root.querySelectorAll('#flt-str button').forEach(btn => {
    btn.addEventListener('click', () => {
      f.strMode = btn.dataset.str; f.page = 1; renderExplorer();
    });
  });
  root.querySelector('#flt-only-sal')?.addEventListener('change', (e) => {
    f.onlyWithSalary = e.target.checked; f.page = 1; renderExplorer();
  });

  // Reset filters
  const doReset = () => { jurFilterQuery = ''; store.resetFilters(); };
  root.querySelector('#btn-reset-filters')?.addEventListener('click', doReset);
  root.querySelector('#btn-clear-all-chips')?.addEventListener('click', doReset);
  root.querySelector('#btn-empty-reset')?.addEventListener('click', doReset);

  // Chip clear
  root.querySelectorAll('[data-clear-chip]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.clearChip;
      if (k.startsWith('jur:')) {
        const jIdx = Number(k.slice(4));
        f.jurusan = f.jurusan.filter(x => x !== jIdx);
      } else if (k === 'strMode') {
        f.strMode = 'all';
      } else if (k === 'onlyWithSalary') {
        f.onlyWithSalary = false;
      } else {
        f[k] = '';
      }
      f.page = 1;
      renderExplorer();
    });
  });

  // Sort & view mode
  root.querySelector('#exp-sort')?.addEventListener('change', (e) => {
    f.sort = e.target.value; f.page = 1; renderExplorer();
  });
  root.querySelectorAll('.view-switcher button').forEach(btn => {
    btn.addEventListener('click', () => {
      f.viewMode = btn.dataset.view;
      renderExplorer();
    });
  });

  // Pagination
  root.querySelectorAll('.page-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      f.page = Number(btn.dataset.page);
      renderExplorer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Card/Row actions & open drawer
  root.querySelectorAll('[data-fav-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.toggleFavorite(btn.dataset.favId);
    });
  });
  root.querySelectorAll('[data-cmp-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.toggleCompare(btn.dataset.cmpId);
    });
  });
  root.querySelectorAll('[data-open-id]').forEach(el => {
    el.addEventListener('click', () => {
      openDetailDrawer(el.dataset.openId);
    });
  });
}

/* =========================================================
   Profil Saya Modal
   ========================================================= */
let modalJurQuery = '';
let draftProfile = null;

function openProfileModal() {
  draftProfile = {
    active: true,
    usia: store.profile.usia || '',
    minGaji: store.profile.minGaji || '',
    jurusan: [...(store.profile.jurusan || [])]
  };
  modalJurQuery = '';
  document.getElementById('profile-backdrop').hidden = false;
  document.getElementById('profile-modal').hidden = false;
  renderProfileModal();
}

function closeProfileModal() {
  document.getElementById('profile-backdrop').hidden = true;
  document.getElementById('profile-modal').hidden = true;
}

function renderProfileModal() {
  const modal = document.getElementById('profile-modal');
  if (!modal || !draftProfile) return;
  const dict = store.dict;

  const q = modalJurQuery.trim().toLowerCase();
  const list = q.length >= 1
    ? dict.jurusan.map((name, idx) => ({ name, idx })).filter(x => x.name.toLowerCase().includes(q)).slice(0, 40)
    : dict.jurusan.slice(0, 25).map((name, idx) => ({ name, idx }));

  modal.innerHTML = `
    <div class="modal-head">
      <h2 id="profile-modal-title">Profil Pencocokan Saya</h2>
      <button type="button" class="icon-btn" id="pm-close" aria-label="Tutup">×</button>
    </div>
    <div class="modal-body">
      <p style="margin:0;font-size:13px;color:var(--ink-2);">
        Simpan kualifikasi pendidikan, usia, dan target gaji di browser kamu. CASNHub akan otomatis menandai jurusan cocok dan menyaring formasi yang sesuai.
      </p>

      <div>
        <label class="filter-label" for="pm-jur-q">Jurusan / Kualifikasi Pendidikan (bisa pilih lebih dari 1)</label>
        <input type="text" id="pm-jur-q" class="input-control" value="${escapeHtml(modalJurQuery)}" placeholder="Ketik jurusanmu (cth: S-1 Teknik Informatika, D-III Akuntansi, SLTA)">
        ${draftProfile.jurusan.length ? `
          <div class="tag-row" style="margin-top:8px;">
            ${draftProfile.jurusan.map(idx => `
              <span class="tag tag-emerald" style="cursor:pointer;" data-pm-rem="${idx}">${escapeHtml(dict.jurusan[idx])} ×</span>
            `).join('')}
          </div>
        ` : ''}
        <div class="jur-picker-results">
          ${list.length ? list.map(x => `
            <button type="button" class="jur-picker-item ${draftProfile.jurusan.includes(x.idx) ? 'selected' : ''}" data-pm-pick="${x.idx}">
              <span>${escapeHtml(x.name)}</span>
              <span>${draftProfile.jurusan.includes(x.idx) ? '✓ Dipilih' : '+ Pilih'}</span>
            </button>
          `).join('') : `<div style="padding:10px;font-size:12.5px;color:var(--ink-3);">Tidak ditemukan jurusan "${escapeHtml(modalJurQuery)}"</div>`}
        </div>
      </div>

      <div class="input-pair">
        <div>
          <label class="filter-label" for="pm-usia">Usia Saat Ini (tahun)</label>
          <input type="number" id="pm-usia" class="input-control mono" min="17" max="60" value="${escapeHtml(draftProfile.usia)}" placeholder="cth: 24">
        </div>
        <div>
          <label class="filter-label" for="pm-gaji">Target Gaji Minimum (juta)</label>
          <input type="number" id="pm-gaji" class="input-control mono" min="0" step="0.5" value="${draftProfile.minGaji ? (Number(draftProfile.minGaji) / 1_000_000) : ''}" placeholder="cth: 6">
        </div>
      </div>

      <label class="check-row">
        <input type="checkbox" id="pm-active" ${draftProfile.active ? 'checked' : ''}>
        <span>Langsung aktifkan filter profil di halaman Jelajah</span>
      </label>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn-ghost" id="pm-clear" style="color:var(--rose-text);">Hapus Profil</button>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn-outline" id="pm-cancel">Batal</button>
        <button type="button" class="btn-primary" id="pm-save">Simpan Profil</button>
      </div>
    </div>
  `;

  modal.querySelector('#pm-close').onclick = closeProfileModal;
  modal.querySelector('#pm-cancel').onclick = closeProfileModal;
  modal.querySelector('#pm-clear').onclick = () => {
    store.saveProfile({ active: false, usia: '', minGaji: '', jurusan: [] });
    closeProfileModal();
    showToast('Profil dikosongkan');
  };
  modal.querySelector('#pm-jur-q').addEventListener('input', (e) => {
    modalJurQuery = e.target.value;
    renderProfileModal();
    const el = document.getElementById('pm-jur-q');
    if (el) { el.focus(); el.setSelectionRange(modalJurQuery.length, modalJurQuery.length); }
  });
  modal.querySelectorAll('[data-pm-pick]').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.pmPick);
      const pos = draftProfile.jurusan.indexOf(idx);
      if (pos >= 0) draftProfile.jurusan.splice(pos, 1);
      else draftProfile.jurusan.push(idx);
      renderProfileModal();
    };
  });
  modal.querySelectorAll('[data-pm-rem]').forEach(el => {
    el.onclick = () => {
      const idx = Number(el.dataset.pmRem);
      draftProfile.jurusan = draftProfile.jurusan.filter(x => x !== idx);
      renderProfileModal();
    };
  });
  modal.querySelector('#pm-usia').onchange = (e) => { draftProfile.usia = e.target.value.trim(); };
  modal.querySelector('#pm-gaji').onchange = (e) => {
    const v = parseFloat(e.target.value);
    draftProfile.minGaji = !Number.isNaN(v) && v > 0 ? String(Math.round(v * 1_000_000)) : '';
  };
  modal.querySelector('#pm-active').onchange = (e) => { draftProfile.active = e.target.checked; };
  modal.querySelector('#pm-save').onclick = () => {
    const usiaVal = modal.querySelector('#pm-usia').value.trim();
    const gajiNum = parseFloat(modal.querySelector('#pm-gaji').value);
    draftProfile.usia = usiaVal;
    draftProfile.minGaji = !Number.isNaN(gajiNum) && gajiNum > 0 ? String(Math.round(gajiNum * 1_000_000)) : '';
    const hasAny = draftProfile.jurusan.length > 0 || draftProfile.usia || draftProfile.minGaji;
    store.saveProfile({ ...draftProfile, active: hasAny ? draftProfile.active : false });
    closeProfileModal();
    showToast('Profil pencocokan disimpan ✓');
  };
}

  Object.assign(window.CASNHub, { renderExplorer, openProfileModal, closeProfileModal });
})();
