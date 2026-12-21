(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/explorer.js — Formasi Explorer, Filter Engine, Card/Table views, and Profil Saya modal

  const {
    store, PROVINCES, METODE_META, AKREDITASI_META, getRowMetode, getRowAkreditasi, getInstansiBadge, getInstansiStats,
    getInstansiPortal, renderInstansiLogo, escapeHtml, fmtNum, fmtPct, fmtRatio,
    fmtSalaryRange, fmtRpShort, fmtDateTimeID, getFilteredRowsWithMeta, getGroupedRows,
    getEffectiveFilters, getPendaftaranStatus, syncHashFromState, syncBodyScrollLock, showToast,
    captureFocusKey, restoreFocusKey, activateFocusTrap, releaseFocusTrap, bindActivate
  } = window.CASNHub;
  const { openDetailDrawer } = window.CASNHub;

let searchTimer = null;
let jurSearchTimer = null;
let numInputTimer = null;
let mobileFilterOpen = false;
let jurFilterQuery = '';

function setMobileFilterOpen(open) {
  mobileFilterOpen = open;
  const sidebar = document.getElementById('filter-sidebar');
  const backdrop = document.getElementById('filter-backdrop');
  const closeBtn = document.getElementById('btn-close-mob-filter');
  if (sidebar) sidebar.classList.toggle('mobile-open', open);
  if (backdrop) backdrop.hidden = !open;
  if (closeBtn) closeBtn.style.display = open ? 'inline-flex' : 'none';
  syncBodyScrollLock();
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mql = window.matchMedia('(min-width: 1025px)');
  const onMediaChange = (e) => { if (e.matches && mobileFilterOpen) setMobileFilterOpen(false); };
  if (mql && typeof mql.addEventListener === 'function') mql.addEventListener('change', onMediaChange);
  else if (mql && typeof mql.addListener === 'function') mql.addListener(onMediaChange);
}

function renderExplorer() {
  const root = document.getElementById('view-jelajah');
  if (!root || !store.loaded) return;

  const dict = store.dict;
  const f = store.filters;

  if (!root.querySelector('#explorer-shell')) {
    mountExplorerShell(root, dict, f);
  } else {
    syncShellControls(root, dict, f);
  }

  renderExplorerDynamicParts(root, dict, f);
}

function renderStatusStripHtml() {
  const st = store.instansiResmiStats || { total: store.activeInstansiIdx.length, aktif: store.activeInstansiIdx.length, menunggu: [] };
  const reg = getPendaftaranStatus();
  const pills = [];
  if (reg.code === 'live') {
    const cd = reg.countdown || '';
    const m = cd.match(/(\d+)/);
    const daysLeft = m ? Number(m[1]) : null;
    const isUrgent = cd === 'Berakhir hari ini' || (daysLeft != null && daysLeft <= 3);
    pills.push(`<span class="status-pill ${isUrgent ? 'tone-rose' : 'tone-amber'}">Pendaftaran SSCASN ditutup ${escapeHtml(reg.akhirLabel)}${cd ? ` · ${escapeHtml(cd)}` : ''}</span>`);
  } else if (reg.code === 'upcoming') {
    pills.push(`<span class="status-pill tone-blue">Pendaftaran dibuka ${escapeHtml(reg.mulaiLabel)}${reg.countdown ? ` · ${escapeHtml(reg.countdown)}` : ''}</span>`);
  } else {
    pills.push(`<span class="status-pill tone-muted">Pendaftaran SSCASN telah ditutup (${escapeHtml(reg.akhirLabel)})</span>`);
  }
  if (st.menunggu && st.menunggu.length > 0) {
    const totalResmi = store.instansiResmi?.totalFormasiResmi;
    const resmiNote = totalResmi ? ` · total resmi BKN ${fmtNum(totalResmi)} formasi` : '';
    pills.push(`<span class="status-pill tone-muted">Formasi ${escapeHtml(st.menunggu.join(', '))} belum tersedia di SSCASN${resmiNote} · <a href="#instansi">Lihat instansi →</a></span>`);
  }
  return `<div class="status-strip" id="exp-status-strip">${pills.join('')}</div>`;
}

function mountExplorerShell(root, dict, f) {
  const st = store.instansiResmiStats || { total: store.activeInstansiIdx.length, aktif: store.activeInstansiIdx.length, menunggu: [] };
  root.innerHTML = `
    <div id="explorer-shell">
      <div class="hero-strip">
        <div>
          <h1 class="hero-title">Jelajah Formasi CPNS 2026</h1>
          <p class="hero-meta">${fmtNum(store.totalKebutuhan)} kursi · ${fmtNum(store.rows.length)} lowongan penempatan · ${st.aktif} dari ${st.total} instansi resmi · diperbarui ${escapeHtml(fmtDateTimeID(store.fetchedAt).split(',')[0])}</p>
        </div>
      </div>

      ${renderStatusStripHtml()}

      <div id="exp-profile-banner"></div>
      <div id="exp-instansi-bar"></div>

      <div class="explorer-layout">
        <div class="filter-backdrop" id="filter-backdrop" hidden></div>
        <aside class="filter-sidebar" id="filter-sidebar" aria-label="Filter formasi">
          ${renderSidebarMarkup(dict, f)}
        </aside>

        <div class="explorer-main">
          <div class="search-bar-wrap">
            <div class="search-input-box">
              <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="search" id="exp-search" class="search-input" value="${escapeHtml(f.q)}" placeholder="Cari jabatan, instansi, kota, atau jurusan… (cth: penelaah teknis, Kemenkeu, S-1 Akuntansi)" autocomplete="off">
              <button type="button" class="search-clear" id="exp-search-clear" aria-label="Hapus pencarian" ${f.q ? '' : 'hidden'}>×</button>
              <span class="kbd-hint">/</span>
            </div>
            <button type="button" class="btn-mobile-filter" id="btn-mobile-filter">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
              <span id="mob-filter-label">Filter</span>
            </button>
          </div>

          <div id="exp-instansi-summary"></div>
          <div id="exp-chips-region"></div>
          <div id="exp-results-region"></div>
        </div>
      </div>
    </div>
  `;

  bindShellStaticEvents(root);
}

function buildKabOptionsHtml(provVal, selectedKab) {
  if (provVal === '-1') {
    return `<option value="">Tidak tersedia untuk unit pusat</option>`;
  }
  const kabs = provVal !== ''
    ? store.kabList.filter(k => k.prov === Number(provVal))
    : store.kabList;
  return [
    `<option value="">Semua kab/kota</option>`,
    ...kabs.map(k => `<option value="${k.id}" ${selectedKab === String(k.id) ? 'selected' : ''}>${escapeHtml(k.name)}</option>`)
  ].join('');
}

function countAdvancedFilters(f) {
  let n = 0;
  if (f.jenis !== '') n++;
  if (f.event !== '') n++;
  if (f.minGaji !== '') n++;
  if (f.maxGaji !== '') n++;
  if (f.akreditasi && f.akreditasi !== 'all') n++;
  if (f.strMode !== 'all') n++;
  if (f.onlyDisabilitas) n++;
  if (f.onlyWithSalary) n++;
  if (f.onlyLatestUpdate) n++;
  return n;
}

function renderSidebarMarkup(dict, f) {
  const instIds = Array.isArray(store.activeInstansiIdx) && store.activeInstansiIdx.length
    ? store.activeInstansiIdx
    : dict.instansi.map((_, i) => i);
  const evIds = Array.isArray(store.activeEventIdx) && store.activeEventIdx.length
    ? store.activeEventIdx
    : dict.events.map((_, i) => i);
  const instOpts = instIds.map(i => `<option value="${i}" ${f.instansi === String(i) ? 'selected' : ''}>${escapeHtml(dict.instansi[i])}</option>`).join('');
  const provOpts = PROVINCES.map((n, i) => `<option value="${i}" ${f.prov === String(i) ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('');
  const gpOpts = store.jenjangList.map(g => `<option value="${escapeHtml(g)}" ${f.gp === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('');
  const evOpts = evIds.map(i => `<option value="${i}" ${f.event === String(i) ? 'selected' : ''}>${escapeHtml(dict.events[i]?.nama || '')}</option>`).join('');
  const advCount = countAdvancedFilters(f);

  return `
    <div class="filter-head">
      <h2>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
        Filter Formasi
      </h2>
      <div style="display:flex;gap:6px;align-items:center;">
        <button type="button" class="btn-ghost" id="btn-reset-filters" style="color:var(--accent-text);">Reset</button>
        <button type="button" class="btn-primary-sm" id="btn-close-mob-filter" style="display:none;height:30px;padding:0 10px;font-size:12px;">Selesai</button>
      </div>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-instansi">Instansi</label>
      <select id="flt-instansi" class="select-control">
        <option value="">Semua instansi</option>
        ${instOpts}
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-jur-search">Jurusan / Prodi <span id="flt-jur-count"></span></label>
      <input type="text" id="flt-jur-search" class="input-control" value="${escapeHtml(jurFilterQuery)}" placeholder="Ketik min. 2 huruf (cth: Informatika)">
      <div id="flt-jur-selected"></div>
      <div id="flt-jur-results"></div>
      <label class="check-row" style="margin-top:6px;" title="Tampilkan juga formasi yang belum mencantumkan daftar jurusan spesifik">
        <input type="checkbox" id="flt-include-nojur" ${f.includeNoJur ? 'checked' : ''}>
        <span>Sertakan formasi tanpa rincian jurusan</span>
      </label>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-prov">Provinsi / Wilayah</label>
      <select id="flt-prov" class="select-control">
        <option value="">Semua wilayah</option>
        <option value="-1" ${f.prov === '-1' ? 'selected' : ''}>Pusat / Nasional / Lainnya</option>
        ${provOpts}
      </select>
      <label class="check-row" id="flt-include-pusat-wrap" style="margin-top:6px;${f.prov !== '' && f.prov !== '-1' ? '' : 'opacity:0.62;'}" title="Saat memilih provinsi tertentu, tetap sertakan formasi unit pusat / nasional">
        <input type="checkbox" id="flt-include-pusat" ${f.includePusat ? 'checked' : ''} ${f.prov !== '' && f.prov !== '-1' ? '' : 'disabled'}>
        <span>Sertakan unit pusat/nasional</span>
      </label>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-kab">Kabupaten / Kota</label>
      <select id="flt-kab" class="select-control" ${f.prov === '-1' ? 'disabled' : ''}>
        ${buildKabOptionsHtml(f.prov, f.kab)}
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
      <label class="filter-label" for="flt-usia">Usia Pelamar (tahun)</label>
      <input type="number" id="flt-usia" class="input-control mono" min="17" max="60" placeholder="cth: 25" value="${escapeHtml(f.usia)}">
    </div>

    <div class="filter-group">
      <label class="filter-label" for="flt-metode">Metode Seleksi</label>
      <select id="flt-metode" class="select-control">
        <option value="all" ${f.metode === 'all' ? 'selected' : ''}>Semua metode</option>
        ${['full_cat', 'non_cat', 'mixed', 'unknown']
          .filter(m => (store.metodeCounts?.[m] || 0) > 0 || f.metode === m)
          .map(m => `<option value="${m}" ${f.metode === m ? 'selected' : ''}>${escapeHtml(METODE_META[m]?.label || m)}</option>`)
          .join('')}
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label" title="Berdasarkan persyaratan unggah SSCASN (mencakup TOEFL, IELTS, TOEIC, atau bahasa asing lain). Beberapa instansi seperti MA RI hanya mencantumkan syarat TOEFL di PDF pengumuman — tetap cek PDF instansi.">Syarat TOEFL</label>
      <div class="pill-toggle-group" id="flt-toefl">
        <button type="button" class="pill-opt ${f.toeflMode === 'all' ? 'active' : ''}" data-toefl="all">Semua</button>
        <button type="button" class="pill-opt ${f.toeflMode === 'no' ? 'active' : ''}" data-toefl="no">Tanpa TOEFL</button>
        <button type="button" class="pill-opt ${f.toeflMode === 'yes' ? 'active' : ''}" data-toefl="yes">Wajib TOEFL</button>
      </div>
      <div style="font-size:11px;color:var(--ink-3);margin-top:5px;line-height:1.35;">Berdasarkan data unggah SSCASN — tetap cek PDF instansi (mis. MA RI).</div>
    </div>

    <details class="filter-more" id="flt-more" ${advCount > 0 ? 'open' : ''}>
      <summary>Filter lanjutan <span id="flt-more-count">${advCount > 0 ? `(${advCount} aktif)` : ''}</span></summary>
      <div class="filter-more-body">
        <div class="filter-group">
          <label class="filter-label" for="flt-jenis">Jenis Formasi</label>
          <select id="flt-jenis" class="select-control">
            <option value="">Semua jenis</option>
            ${dict.jenis.map((j, i) => `<option value="${i}" ${f.jenis === String(i) ? 'selected' : ''}>${escapeHtml(j)}</option>`).join('')}
          </select>
        </div>

        <div class="filter-group">
          <label class="filter-label" for="flt-event">Seleksi / Event</label>
          <select id="flt-event" class="select-control">
            <option value="">Semua seleksi</option>
            ${evOpts}
          </select>
        </div>

        <div class="filter-group">
          <div class="input-pair">
            <div>
              <label class="filter-label" for="flt-gaji">Min. Gaji (jt)</label>
              <input type="number" id="flt-gaji" class="input-control mono" min="0" step="0.5" placeholder="cth: 5" value="${f.minGaji ? (Number(f.minGaji) / 1_000_000) : ''}">
            </div>
            <div>
              <label class="filter-label" for="flt-max-gaji">Max. Gaji (jt)</label>
              <input type="number" id="flt-max-gaji" class="input-control mono" min="0" step="0.5" placeholder="cth: 12" value="${f.maxGaji ? (Number(f.maxGaji) / 1_000_000) : ''}">
            </div>
          </div>
        </div>

        <div class="filter-group">
          <label class="filter-label" for="flt-akreditasi">Syarat Akreditasi PT <span style="font-weight:500;color:var(--ink-3);">(Valid 2026)</span></label>
          <select id="flt-akreditasi" class="select-control">
            <option value="all" ${f.akreditasi === 'all' ? 'selected' : ''}>Semua syarat akreditasi</option>
            <option value="tanpa_akreditasi" ${f.akreditasi === 'tanpa_akreditasi' ? 'selected' : ''}>Tidak butuh akreditasi PT / SLTA</option>
            <option value="terakreditasi" ${f.akreditasi === 'terakreditasi' ? 'selected' : ''}>Hanya terakreditasi BAN-PT/LAM</option>
            <option value="bebas_peringkat" ${f.akreditasi === 'bebas_peringkat' ? 'selected' : ''}>Tanpa akreditasi PT + Terakreditasi BAN-PT</option>
            <option value="min_b" ${f.akreditasi === 'min_b' ? 'selected' : ''}>Wajib Min. B / Baik Sekali</option>
            <option value="min_a" ${f.akreditasi === 'min_a' ? 'selected' : ''}>Wajib A / Unggul — Cum Laude</option>
            <option value="unknown" ${f.akreditasi === 'unknown' ? 'selected' : ''}>Cek pengumuman resmi</option>
          </select>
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
          <label class="check-row" title="Tampilkan khusus formasi jalur Penyandang Disabilitas (${fmtNum(store.disabilitasStats?.kebutuhan || 0)} kursi)">
            <input type="checkbox" id="flt-only-dis" ${f.onlyDisabilitas ? 'checked' : ''}>
            <span>Terbuka untuk disabilitas</span>
          </label>
          <label class="check-row">
            <input type="checkbox" id="flt-only-sal" ${f.onlyWithSalary ? 'checked' : ''}>
            <span>Hanya tampilkan yang ada info gaji</span>
          </label>
          ${store.latestUpdatedInstansi.size > 0 ? `
            <label class="check-row" title="${escapeHtml((store.latestUpdateMeta ? fmtDateTimeID(store.latestUpdateMeta.at) + ': ' + store.latestUpdateMeta.instansiNames.join(', ') : 'Instansi baru di update terakhir'))}">
              <input type="checkbox" id="flt-latest-upd" ${f.onlyLatestUpdate ? 'checked' : ''}>
              <span>Baru di update terakhir</span>
            </label>
          ` : ''}
        </div>
      </div>
    </details>
  `;
}

function syncShellControls(root, dict, f) {
  const searchEl = root.querySelector('#exp-search');
  if (searchEl && document.activeElement !== searchEl && searchEl.value !== f.q) {
    searchEl.value = f.q;
  }
  const clearBtn = root.querySelector('#exp-search-clear');
  if (clearBtn) clearBtn.hidden = !f.q;

  const advCountEl = root.querySelector('#flt-more-count');
  if (advCountEl) {
    const advCount = countAdvancedFilters(f);
    advCountEl.textContent = advCount > 0 ? `(${advCount} aktif)` : '';
  }

  const setVal = (sel, val) => {
    const el = root.querySelector(sel);
    if (el && el.value !== val) el.value = val;
  };
  setVal('#flt-instansi', f.instansi);
  setVal('#flt-prov', f.prov);

  const kabEl = root.querySelector('#flt-kab');
  if (kabEl) {
    kabEl.disabled = f.prov === '-1';
    kabEl.innerHTML = buildKabOptionsHtml(f.prov, f.kab);
  }
  const incPusatEl = root.querySelector('#flt-include-pusat');
  const incPusatWrap = root.querySelector('#flt-include-pusat-wrap');
  const hasSpecificProv = f.prov !== '' && f.prov !== '-1';
  if (incPusatEl) {
    incPusatEl.disabled = !hasSpecificProv;
    incPusatEl.checked = hasSpecificProv && Boolean(f.includePusat);
  }
  if (incPusatWrap) {
    incPusatWrap.style.opacity = hasSpecificProv ? '' : '0.62';
  }

  setVal('#flt-gp', f.gp);
  setVal('#flt-jenis', f.jenis);
  setVal('#flt-event', f.event);
  setVal('#flt-metode', f.metode || 'all');
  setVal('#flt-akreditasi', f.akreditasi || 'all');

  const usiaEl = root.querySelector('#flt-usia');
  if (usiaEl && document.activeElement !== usiaEl) usiaEl.value = f.usia;
  const gajiEl = root.querySelector('#flt-gaji');
  if (gajiEl && document.activeElement !== gajiEl) {
    gajiEl.value = f.minGaji ? String(Number(f.minGaji) / 1_000_000) : '';
  }
  const maxGajiEl = root.querySelector('#flt-max-gaji');
  if (maxGajiEl && document.activeElement !== maxGajiEl) {
    maxGajiEl.value = f.maxGaji ? String(Number(f.maxGaji) / 1_000_000) : '';
  }

  const jurEl = root.querySelector('#flt-jur-search');
  if (jurEl && document.activeElement !== jurEl && jurEl.value !== jurFilterQuery) {
    jurEl.value = jurFilterQuery;
  }

  const incNoJur = root.querySelector('#flt-include-nojur');
  if (incNoJur) incNoJur.checked = Boolean(f.includeNoJur);

  root.querySelectorAll('#flt-str button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.str === f.strMode);
  });
  root.querySelectorAll('#flt-toefl button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.toefl === f.toeflMode);
  });

  const onlyDis = root.querySelector('#flt-only-dis');
  if (onlyDis) onlyDis.checked = Boolean(f.onlyDisabilitas);
  const onlySal = root.querySelector('#flt-only-sal');
  if (onlySal) onlySal.checked = Boolean(f.onlyWithSalary);
  const latestUpd = root.querySelector('#flt-latest-upd');
  if (latestUpd) latestUpd.checked = Boolean(f.onlyLatestUpdate);

  renderSidebarJurusanRegion(root, dict, f);
}

function renderSidebarJurusanRegion(root, dict, f) {
  const fk = captureFocusKey(root);
  const countEl = root.querySelector('#flt-jur-count');
  if (countEl) countEl.textContent = f.jurusan.length ? `(${f.jurusan.length})` : '';

  const selBox = root.querySelector('#flt-jur-selected');
  if (selBox) {
    selBox.innerHTML = f.jurusan.length ? `
      <div class="tag-row selected-jur-scroll" style="margin-top:6px;">
        ${f.jurusan.map(jIdx => `
          <button type="button" class="tag tag-blue" style="cursor:pointer;" data-rem-jur="${jIdx}">${escapeHtml(dict.jurusan[jIdx])} ×</button>
        `).join('')}
      </div>
    ` : '';
    selBox.querySelectorAll('[data-rem-jur]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.remJur);
        f.jurusan = f.jurusan.filter(x => x !== idx);
        f.page = 1;
        applyFilterChange(root);
      });
    });
  }

  const resBox = root.querySelector('#flt-jur-results');
  if (resBox) {
    const qJur = jurFilterQuery.trim().toLowerCase();
    const matchedJur = qJur.length >= 2
      ? dict.jurusan
          .map((name, idx) => ({ name, idx }))
          .filter(x => x.name.toLowerCase().includes(qJur))
          .slice(0, 25)
      : [];

    resBox.innerHTML = matchedJur.length ? `
      <div class="jur-picker-results">
        ${matchedJur.length > 1 ? `
          <button type="button" class="jur-picker-item" id="flt-pick-all-jur" style="font-weight:700;color:var(--accent-text);">
            <span>+ Pilih semua ${matchedJur.length} jurusan yang cocok</span>
            <span>✓</span>
          </button>
        ` : ''}
        ${matchedJur.map(x => `
          <button type="button" class="jur-picker-item ${f.jurusan.includes(x.idx) ? 'selected' : ''}" data-pick-jur="${x.idx}">
            <span>${escapeHtml(x.name)}</span>
            <span>${f.jurusan.includes(x.idx) ? '✓' : '+'}</span>
          </button>
        `).join('')}
      </div>
    ` : (qJur.length >= 2 ? `<div style="font-size:12px;color:var(--ink-3);margin-top:5px;">Jurusan tidak ditemukan.</div>` : '');

    resBox.querySelector('#flt-pick-all-jur')?.addEventListener('click', () => {
      const merged = new Set(f.jurusan);
      matchedJur.forEach(x => merged.add(x.idx));
      f.jurusan = [...merged];
      f.page = 1;
      applyFilterChange(root);
    });
    resBox.querySelectorAll('[data-pick-jur]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pickJur);
        const pos = f.jurusan.indexOf(idx);
        if (pos >= 0) f.jurusan.splice(pos, 1);
        else f.jurusan.push(idx);
        f.page = 1;
        applyFilterChange(root);
      });
    });
  }
  restoreFocusKey(root, fk, '#flt-jur-search');
}

function countActiveSidebarFilters(f) {
  let n = 0;
  if (f.instCat && f.instCat !== 'all') n++;
  if (f.instansi !== '') n++;
  if (f.jab !== '') n++;
  if (f.prov !== '') n++;
  if (f.includePusat && f.prov !== '' && f.prov !== '-1') n++;
  if (f.kab !== '') n++;
  if (f.gp !== '') n++;
  if (f.jenis !== '') n++;
  if (f.event !== '') n++;
  if (f.usia !== '') n++;
  if (f.minGaji !== '') n++;
  if (f.maxGaji !== '') n++;
  if (f.strMode !== 'all') n++;
  if (f.toeflMode !== 'all') n++;
  if (f.akreditasi && f.akreditasi !== 'all') n++;
  if (f.onlyDisabilitas) n++;
  if (f.onlyWithSalary) n++;
  if (f.onlyLatestUpdate) n++;
  if (f.includeNoJur) n++;
  if (f.metode && f.metode !== 'all') n++;
  n += (f.jurusan?.length || 0);
  return n;
}

function renderInstansiCarouselBar(root, dict, f) {
  const box = root.querySelector('#exp-instansi-bar');
  if (!box) return;
  const allStats = [...(store.instansiStatsByIdx?.values() || [])]
    .sort((a, b) => (b.kebutuhan - a.kebutuhan) || a.name.localeCompare(b.name, 'id'));
  if (!allStats.length) {
    box.innerHTML = '';
    return;
  }

  const visible = f.instCat === 'kementerian'
    ? allStats.filter(s => s.category === 'kementerian')
    : (f.instCat === 'lembaga' ? allStats.filter(s => s.category === 'lembaga') : allStats);

  box.innerHTML = `
    <section class="inst-carousel-card" aria-label="Pilih cepat instansi">
      <div class="inst-carousel-head">
        <div class="inst-cat-tabs" role="tablist" aria-label="Kategori instansi">
          <button type="button" class="inst-cat-tab ${f.instCat === 'all' ? 'active' : ''}" data-inst-cat="all" role="tab" aria-selected="${f.instCat === 'all'}">Semua</button>
          <button type="button" class="inst-cat-tab ${f.instCat === 'kementerian' ? 'active' : ''}" data-inst-cat="kementerian" role="tab" aria-selected="${f.instCat === 'kementerian'}">Kementerian</button>
          <button type="button" class="inst-cat-tab ${f.instCat === 'lembaga' ? 'active' : ''}" data-inst-cat="lembaga" role="tab" aria-selected="${f.instCat === 'lembaga'}">Lembaga &amp; Badan</button>
        </div>
        <div class="inst-carousel-nav">
          ${f.instansi !== '' ? `<button type="button" class="btn-ghost" id="btn-clear-inst-carousel" style="font-size:12px;color:var(--accent-text);">Semua Instansi</button>` : ''}
          <button type="button" class="carousel-arrow" id="btn-car-prev" aria-label="Geser kiri">‹</button>
          <button type="button" class="carousel-arrow" id="btn-car-next" aria-label="Geser kanan">›</button>
        </div>
      </div>
      <div class="inst-carousel-track" id="inst-carousel-track">
        ${visible.map(st => {
          const portal = getInstansiPortal(st.instIdx);
          const shortLbl = portal?.short || getInstansiBadge(st.instIdx, st.name).abbr;
          const active = f.instansi === String(st.instIdx);
          const ratioLbl = st.pelamar?.rasio != null ? fmtRatio(st.pelamar.rasio) : '';
          return `
            <button type="button" class="inst-carousel-item ${active ? 'active' : ''}" data-car-inst="${st.instIdx}" title="${escapeHtml(st.name)} — ${fmtNum(st.formasi)} formasi · ${fmtNum(st.kebutuhan)} kursi${ratioLbl ? ` · Rasio ${ratioLbl}` : ''}">
              ${renderInstansiLogo(st.instIdx, 34)}
              <span class="inst-car-meta">
                <span class="inst-car-name">${escapeHtml(shortLbl)}</span>
                <span class="inst-car-sub mono">${fmtNum(st.formasi)} · ${fmtNum(st.kebutuhan)} kursi${ratioLbl ? ` · ${escapeHtml(ratioLbl)}` : ''}</span>
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `;

  box.querySelectorAll('[data-inst-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextCat = btn.dataset.instCat;
      if (f.instCat === nextCat) return;
      f.instCat = nextCat;
      if (f.instansi !== '') {
        const curSt = store.instansiStatsByIdx.get(Number(f.instansi));
        if (nextCat !== 'all' && curSt && curSt.category !== nextCat) f.instansi = '';
      }
      f.page = 1;
      applyFilterChange(root);
    });
  });

  box.querySelector('#btn-clear-inst-carousel')?.addEventListener('click', () => {
    f.instansi = '';
    f.page = 1;
    applyFilterChange(root);
  });

  box.querySelectorAll('[data-car-inst]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idxStr = btn.dataset.carInst;
      f.instansi = f.instansi === idxStr ? '' : idxStr;
      f.page = 1;
      applyFilterChange(root);
    });
  });

  const track = box.querySelector('#inst-carousel-track');
  box.querySelector('#btn-car-prev')?.addEventListener('click', () => {
    track?.scrollBy({ left: -320, behavior: 'smooth' });
  });
  box.querySelector('#btn-car-next')?.addEventListener('click', () => {
    track?.scrollBy({ left: 320, behavior: 'smooth' });
  });
}

function renderSkbItemsMarkup(metode) {
  if (metode.skbGroups && metode.skbGroups.length) {
    return `
      <div class="skb-groups">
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
      <div class="skb-pill-list">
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
}

function renderInstansiSummaryPanel(root, f) {
  const box = root.querySelector('#exp-instansi-summary');
  if (!box) return;
  if (f.instansi === '') {
    box.innerHTML = '';
    return;
  }
  const st = getInstansiStats(Number(f.instansi));
  if (!st) {
    box.innerHTML = '';
    return;
  }

  const portal = st.portal;
  const met = st.metode;
  const akr = st.akreditasi;
  const pel = st.pelamar;
  const primaryPdf = portal?.pdfs?.[0] || null;
  const extraPdfs = portal?.pdfs?.slice(1, 3) || [];
  const officialUrl = portal?.casnUrl || portal?.portalUrl || portal?.announcementUrl || met.sumber;

  box.innerHTML = `
    <section class="inst-summary-panel" id="inst-summary-panel" aria-label="Ringkasan instansi ${escapeHtml(st.name)}">
      <div class="inst-sum-head">
        <div class="inst-sum-id">
          ${renderInstansiLogo(st.instIdx, 48)}
          <div style="min-width:0;">
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-bottom:4px;">
              <span class="tag tag-blue">${st.category === 'kementerian' ? 'Kementerian' : 'Lembaga & Badan'}</span>
              <span class="tag ${met.tagClass}">${escapeHtml(met.label)}</span>
              ${akr ? `<span class="tag ${akr.tagClass}" title="${escapeHtml(akr.catatan)}">${escapeHtml(akr.shortLabel)}</span>` : ''}
              ${met.nomorPengumuman ? `<span class="tag mono" title="Nomor Pengumuman Resmi 2026">No. ${escapeHtml(met.nomorPengumuman)}</span>` : ''}
            </div>
            <h2 class="inst-sum-title">${escapeHtml(st.name)}</h2>
          </div>
        </div>
        <div class="inst-sum-actions">
          ${primaryPdf ? `
            <a href="${escapeHtml(primaryPdf.url)}" target="_blank" rel="noopener noreferrer" class="btn-primary-sm" title="${escapeHtml(primaryPdf.title)}">
              ${primaryPdf.kind === 'drive_folder' ? '📁 Folder PDF ↗' : '📄 PDF Pengumuman ↗'}
            </a>
          ` : (officialUrl ? `
            <a href="${escapeHtml(officialUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary-sm">
              🌐 Pengumuman Resmi ↗
            </a>
          ` : '')}
          <button type="button" class="btn-outline" id="btn-print-inst-summary" style="height:32px;font-size:12px;" title="Cetak atau simpan ringkasan instansi ke PDF">
            🖨️ PDF Ringkasan
          </button>
          <button type="button" class="icon-btn" id="btn-close-inst-summary" style="width:32px;height:32px;" aria-label="Hapus filter instansi" title="Tutup filter instansi">×</button>
        </div>
      </div>

      <div class="inst-sum-kpis">
        <div class="inst-sum-kpi">
          <span class="inst-sum-kpi-val mono">${fmtNum(st.formasi)}</span>
          <span class="inst-sum-kpi-lbl">Formasi</span>
        </div>
        <div class="inst-sum-kpi">
          <span class="inst-sum-kpi-val mono" style="color:var(--accent-text);">${fmtNum(st.kebutuhan)}</span>
          <span class="inst-sum-kpi-lbl">Kebutuhan Kursi</span>
        </div>
        <div class="inst-sum-kpi">
          <span class="inst-sum-kpi-val mono">${fmtNum(st.jabatanCount)}</span>
          <span class="inst-sum-kpi-lbl">Jabatan Unik</span>
        </div>
        <div class="inst-sum-kpi">
          <span class="inst-sum-kpi-val mono">${fmtNum(st.lokasiCount)}</span>
          <span class="inst-sum-kpi-lbl">Unit Penempatan</span>
        </div>
      </div>

      ${pel ? `
        <div class="inst-pelamar-strip">
          <div class="inst-pelamar-metrics">
            <span><strong>${fmtNum(pel.pelamar)}</strong> pelamar</span>
            <span>·</span>
            <span><strong>${fmtNum(pel.submit)}</strong> submit (${fmtPct(pel.submitPct)}%)</span>
            ${pel.rasio != null ? `<span>·</span><span title="1 kursi berbanding rata-rata ${pel.rasio.toFixed(2).replace('.', ',')} pelamar">Rasio <strong>${escapeHtml(fmtRatio(pel.rasio))}</strong> (${pel.rasio.toFixed(2).replace('.', ',')} pelamar/kursi)</span>` : ''}
          </div>
          <span class="inst-pelamar-src">Sumber: ${escapeHtml(pel.source)} · ${escapeHtml(pel.asOfLabel)}</span>
        </div>
      ` : `
        <div class="inst-pelamar-strip is-muted">
          <span>Statistik pelamar CPNS 2026 BKN belum tersedia untuk instansi ini.</span>
        </div>
      `}

      <div class="inst-sum-details">
        <div class="inst-sum-block">
          <div class="inst-sum-block-head">
            <span>Tahapan SKB &amp; Pembobotan</span>
            ${met.sumber ? `<a href="${escapeHtml(met.sumber)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;color:var(--accent-text);">Sumber PDF/Portal ↗</a>` : ''}
          </div>
          <p class="inst-sum-note">${escapeHtml(met.catatan)}</p>
          ${renderSkbItemsMarkup(met)}
        </div>

        ${(met.syaratKhusus?.length || st.topReqBadges?.length || extraPdfs.length) ? `
          <div class="inst-sum-block">
            <div class="inst-sum-block-head">
              <span>Syarat Penting &amp; Dokumen</span>
              ${st.disFormasi > 0 ? `<span class="tag tag-emerald" style="font-size:10.5px;">Disabilitas: ${fmtNum(st.disFormasi)} formasi (${fmtNum(st.disKebutuhan)} kursi)</span>` : ''}
            </div>
            ${akr ? `
              <div style="font-size:12px;color:var(--ink-2);margin-bottom:7px;padding:7px 9px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border);">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px;">
                  <strong>Syarat Akreditasi PT:</strong>
                  <span class="tag ${akr.tagClass}" style="font-size:10.5px;">${escapeHtml(akr.label)}</span>
                </div>
                <div>${escapeHtml(akr.catatan)}</div>
                ${akr.rujukan ? `<div style="font-size:11px;color:var(--ink-3);margin-top:2px;">Rujukan: ${escapeHtml(akr.rujukan)}</div>` : ''}
              </div>
            ` : ''}
            ${met.syaratKhusus?.length ? `
              <ul class="inst-syarat-list">
                ${met.syaratKhusus.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
              </ul>
            ` : ''}
            ${st.topReqBadges?.length ? `
              <div class="tag-row" style="margin-top:6px;">
                ${st.topReqBadges.map(bd => `<span class="tag tag-${escapeHtml(bd.tone)}">${escapeHtml(bd.label)} (${fmtNum(bd.count)})</span>`).join('')}
              </div>
            ` : ''}
            ${extraPdfs.length ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                ${extraPdfs.map(doc => `
                  <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" class="inst-portal-chip" title="${escapeHtml(doc.title)}">
                    📄 ${escapeHtml(doc.title.length > 48 ? doc.title.slice(0, 45) + '…' : doc.title)} ↗
                  </a>
                `).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    </section>
  `;

  box.querySelector('#btn-close-inst-summary')?.addEventListener('click', () => {
    f.instansi = '';
    f.page = 1;
    applyFilterChange(root);
  });
  box.querySelector('#btn-print-inst-summary')?.addEventListener('click', () => {
    const cleanup = () => document.body?.classList?.remove('printing-instansi-summary');
    window.addEventListener('afterprint', cleanup, { once: true });
    document.body?.classList?.add('printing-instansi-summary');
    try { window.print(); } catch { cleanup(); }
  });
}

function renderExplorerDynamicParts(root, dict, f) {
  renderSidebarJurusanRegion(root, dict, f);

  const mobLbl = root.querySelector('#mob-filter-label');
  if (mobLbl) {
    const activeCnt = countActiveSidebarFilters(f);
    mobLbl.textContent = activeCnt > 0 ? `Filter (${activeCnt})` : 'Filter';
  }

  const bannerBox = root.querySelector('#exp-profile-banner');
  if (bannerBox) {
    bannerBox.innerHTML = renderProfileBanner(store.profile, dict);
    bannerBox.querySelector('#banner-set-profile')?.addEventListener('click', openProfileModal);
    bannerBox.querySelector('#banner-toggle-profile')?.addEventListener('click', () => {
      store.saveProfile({ active: !store.profile.active });
    });
  }

  renderInstansiCarouselBar(root, dict, f);
  renderInstansiSummaryPanel(root, f);

  const chipsBox = root.querySelector('#exp-chips-region');
  if (chipsBox) {
    chipsBox.innerHTML = renderActiveChips(f, dict);
    bindChipEvents(root, chipsBox, f);
  }

  const resultsBox = root.querySelector('#exp-results-region');
  if (resultsBox) {
    const resFocusKey = captureFocusKey(resultsBox);
    const { rows: filtered, hiddenNoJurCount } = getFilteredRowsWithMeta();
    const isGrouped = f.viewMode === 'grouped';
    const groupedItems = isGrouped ? getGroupedRows(filtered, f.sort) : [];
    const totalListCount = isGrouped ? groupedItems.length : filtered.length;
    const totalMatches = filtered.length;
    const totalSlots = filtered.reduce((acc, r) => acc + (r.n || 0), 0);
    const totalPages = Math.max(1, Math.ceil(totalListCount / f.pageSize));
    if (f.page > totalPages) f.page = totalPages;
    const start = (f.page - 1) * f.pageSize;
    const pageItems = (isGrouped ? groupedItems : filtered).slice(start, start + f.pageSize);
    const { effJur } = getEffectiveFilters();

    resultsBox.innerHTML = `
      <div class="results-toolbar">
        <div class="results-count">
          ${isGrouped
            ? `Menampilkan <strong>${fmtNum(totalListCount)}</strong> jabatan unik (dari <strong>${fmtNum(totalMatches)}</strong> lokasi) · <strong>${fmtNum(totalSlots)}</strong> kursi`
            : `Menampilkan <strong>${fmtNum(totalMatches)}</strong> formasi · <strong>${fmtNum(totalSlots)}</strong> kursi kebutuhan`}
        </div>
        <div class="toolbar-controls">
          <select id="exp-pagesize" class="sort-select" aria-label="Jumlah per halaman">
            <option value="30" ${f.pageSize === 30 ? 'selected' : ''}>30 / hal</option>
            <option value="60" ${f.pageSize === 60 ? 'selected' : ''}>60 / hal</option>
            <option value="100" ${f.pageSize === 100 ? 'selected' : ''}>100 / hal</option>
          </select>
          <select id="exp-sort" class="sort-select" aria-label="Urutkan hasil">
            <option value="salary_desc" ${f.sort === 'salary_desc' ? 'selected' : ''}>Gaji tertinggi</option>
            <option value="salary_asc" ${f.sort === 'salary_asc' ? 'selected' : ''}>Gaji terendah</option>
            <option value="slots_desc" ${f.sort === 'slots_desc' ? 'selected' : ''}>Kebutuhan terbanyak</option>
            <option value="age_desc" ${f.sort === 'age_desc' ? 'selected' : ''}>Batas usia tertinggi</option>
            <option value="name_asc" ${f.sort === 'name_asc' ? 'selected' : ''}>Jabatan A–Z</option>
          </select>
          <div class="view-switcher" role="group" aria-label="Mode tampilan">
            <button type="button" data-view="cards" class="${f.viewMode === 'cards' ? 'active' : ''}" title="Tampilan Kartu" aria-pressed="${f.viewMode === 'cards'}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            </button>
            <button type="button" data-view="table" class="${f.viewMode === 'table' ? 'active' : ''}" title="Tampilan Tabel Padat" aria-pressed="${f.viewMode === 'table'}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            </button>
            <button type="button" data-view="grouped" class="${f.viewMode === 'grouped' ? 'active' : ''}" title="Gabung per Jabatan &amp; Instansi" aria-pressed="${f.viewMode === 'grouped'}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>
            </button>
          </div>
        </div>
      </div>

      ${effJur.size > 0 && hiddenNoJurCount > 0 ? `
        <div class="info-notice">
          <span><strong>${fmtNum(hiddenNoJurCount)}</strong> formasi belum merinci daftar jurusan sehingga disembunyikan oleh filter jurusan.</span>
          <button type="button" class="btn-outline" style="height:28px;font-size:12px;" id="btn-show-nojur">Tampilkan juga</button>
        </div>
      ` : ''}

      ${pageItems.length === 0
        ? `<div class="empty-state">
            <h3>Tidak ada formasi yang cocok</h3>
            <p>Coba longgarkan filter jurusan, usia, atau kata kunci pencarian.</p>
            <button type="button" class="btn-primary" id="btn-empty-reset">Reset semua filter</button>
          </div>`
        : (isGrouped
            ? renderGroupedCards(pageItems, dict)
            : (f.viewMode === 'cards' ? renderCards(pageItems, dict) : renderTable(pageItems, dict)))
      }

      ${totalListCount > f.pageSize ? renderPagination(f.page, totalPages, start + 1, Math.min(start + f.pageSize, totalListCount), totalListCount) : ''}
    `;

    bindResultsEvents(root, resultsBox, f);
    restoreFocusKey(resultsBox, resFocusKey);
  }
}

function applyFilterChange(root) {
  syncHashFromState();
  syncShellControls(root, store.dict, store.filters);
  renderExplorerDynamicParts(root, store.dict, store.filters);
}

function renderProfileBanner(p, dict) {
  const hasAny = (p.jurusan && p.jurusan.length > 0) || p.usia || p.minGaji || p.noToefl || (p.metode && p.metode !== 'all');
  if (!hasAny) {
    return `
      <div class="profile-banner" style="background:var(--accent-soft);border-color:var(--accent-border);color:var(--accent-text);">
        <div>
          <strong>Pencocokan Otomatis:</strong> Atur jurusan, usia, target gaji, TOEFL, &amp; metode sekali saja — sistem langsung menyaring formasi yang kamu memenuhi syarat.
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
  if (p.noToefl) parts.push(`<strong>Tanpa TOEFL</strong>`);
  if (p.metode && p.metode !== 'all') parts.push(`Metode: <strong>${escapeHtml(METODE_META[p.metode]?.label || p.metode)}</strong>`);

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

function renderActiveChips(f, dict) {
  const chips = [];
  if (f.instCat && f.instCat !== 'all') {
    chips.push({ key: 'instCat', label: f.instCat === 'kementerian' ? 'Kategori: Kementerian' : 'Kategori: Lembaga & Badan' });
  }
  if (f.instansi !== '') chips.push({ key: 'instansi', label: dict.instansi[Number(f.instansi)] || ('Instansi #' + f.instansi) });
  if (f.jab !== '') chips.push({ key: 'jab', label: 'Jabatan: ' + (dict.jabatan[Number(f.jab)] || '') });
  if (f.prov !== '') {
    const provLbl = f.prov === '-1' ? 'Pusat / Nasional' : (PROVINCES[Number(f.prov)] || 'Wilayah');
    chips.push({ key: 'prov', label: 'Wilayah: ' + provLbl });
    if (f.prov !== '-1' && f.includePusat) {
      chips.push({ key: 'includePusat', label: '+ Unit Pusat/Nasional' });
    }
  }
  if (f.kab !== '') {
    const kObj = store.kabMap.get(Number(f.kab));
    chips.push({ key: 'kab', label: kObj ? kObj.name : 'Kab/Kota #' + f.kab });
  }
  if (f.gp !== '') chips.push({ key: 'gp', label: f.gp });
  if (f.jenis !== '') chips.push({ key: 'jenis', label: dict.jenis[Number(f.jenis)] });
  if (f.onlyDisabilitas) chips.push({ key: 'onlyDisabilitas', label: 'Terbuka Disabilitas' });
  if (f.event !== '') chips.push({ key: 'event', label: dict.events[Number(f.event)]?.nama || 'Event' });
  if (f.usia !== '') chips.push({ key: 'usia', label: `Usia ${f.usia} th` });
  if (f.minGaji !== '') chips.push({ key: 'minGaji', label: `Gaji ≥ ${fmtRpShort(f.minGaji)}` });
  if (f.maxGaji !== '') chips.push({ key: 'maxGaji', label: `Gaji ≤ ${fmtRpShort(f.maxGaji)}` });
  if (f.strMode === 'no') chips.push({ key: 'strMode', label: 'Tanpa STR' });
  if (f.strMode === 'yes') chips.push({ key: 'strMode', label: 'Wajib STR' });
  if (f.toeflMode === 'no') chips.push({ key: 'toeflMode', label: 'Tanpa TOEFL' });
  if (f.toeflMode === 'yes') chips.push({ key: 'toeflMode', label: 'Wajib TOEFL' });
  if (f.akreditasi && f.akreditasi !== 'all') {
    const akrLbl = f.akreditasi === 'bebas_peringkat'
      ? 'Tanpa Akreditasi PT + Terakreditasi BAN-PT'
      : (AKREDITASI_META[f.akreditasi]?.label || f.akreditasi);
    chips.push({ key: 'akreditasi', label: 'Akreditasi: ' + akrLbl });
  }
  if (f.onlyLatestUpdate) chips.push({ key: 'onlyLatestUpdate', label: 'Baru di update terakhir' });
  if (f.metode && f.metode !== 'all') {
    chips.push({ key: 'metode', label: 'Metode: ' + (METODE_META[f.metode]?.label || f.metode) });
  }
  if (f.onlyWithSalary) chips.push({ key: 'onlyWithSalary', label: 'Ada info gaji' });
  if (f.includeNoJur) chips.push({ key: 'includeNoJur', label: 'Termasuk tanpa rincian jurusan' });
  f.jurusan.forEach(jIdx => chips.push({ key: 'jur:' + jIdx, label: dict.jurusan[jIdx] }));

  if (!chips.length) return '';
  return `
    <div class="active-chips">
      ${chips.map(c => `
        <span class="filter-chip">
          <span>${escapeHtml(c.label)}</span>
          <button type="button" data-clear-chip="${escapeHtml(c.key)}" aria-label="Hapus filter ${escapeHtml(c.label)}">×</button>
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
        const jen = dict.jenis[r.jf] || '';
        const sal = fmtSalaryRange(r.g);
        const isFav = store.favorites.has(r.id);
        const isCmp = store.compareIds.includes(r.id);

        return `
          <article class="f-card" data-open-id="${r.id}" tabindex="0" role="button" aria-label="Lihat detail ${escapeHtml(jab)} di ${escapeHtml(inst)}">
            <div class="f-card-top">
              <div class="inst-badge-wrap">
                ${renderInstansiLogo(r.i, 36)}
                <span class="inst-name" title="${escapeHtml(inst)}">${escapeHtml(inst)}</span>
              </div>
              <div class="f-card-actions">
                <button type="button" class="mini-act ${isCmp ? 'cmp-on' : ''}" data-cmp-id="${r.id}" title="${isCmp ? 'Hapus dari Bandingkan' : 'Tambah ke Bandingkan'}" aria-label="${isCmp ? 'Hapus dari Bandingkan' : 'Tambah ke Bandingkan'}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/></svg>
                </button>
                <button type="button" class="mini-act ${isFav ? 'fav-on' : ''}" data-fav-id="${r.id}" title="${isFav ? 'Hapus Favorit' : 'Simpan Favorit'}" aria-label="${isFav ? 'Hapus Favorit' : 'Simpan Favorit'}">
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
              ${(() => {
                const met = getRowMetode(r);
                const akr = getRowAkreditasi(r);
                return `<span class="tag ${met.tagClass}" title="${escapeHtml(met.catatan)}">${escapeHtml(met.shortLabel)}</span><span class="tag ${akr.tagClass}" title="${escapeHtml(akr.catatan)}${akr.rujukan ? ' — ' + escapeHtml(akr.rujukan) : ''}">${escapeHtml(akr.shortLabel)}</span>`;
              })()}
              ${jen !== 'Umum' ? `<span class="tag tag-amber">${escapeHtml(jen)}</span>` : ''}
              ${r.gp ? `<span class="tag">${escapeHtml(r.gp.split(' | ')[0])}${r.gp.includes('|') ? '+' : ''}</span>` : ''}
              ${r.u ? `<span class="tag mono">${r.u[0]}–${r.u[1]} th</span>` : ''}
              ${store.latestUpdatedInstansi.has(r.i) ? `<span class="tag tag-emerald">Update Baru</span>` : ''}
            </div>

            ${r._reqBadges && r._reqBadges.length ? `
              <div class="req-badge-strip" title="Syarat penting terdeteksi otomatis dari persyaratan SSCASN">
                <span class="req-badge-lbl">Syarat:</span>
                ${r._reqBadges.slice(0, 3).map(bd => `<span class="tag tag-${escapeHtml(bd.tone)} req-pill">${escapeHtml(bd.label)}</span>`).join('')}
                ${r._reqBadges.length > 3 ? `<span class="tag req-pill">+${r._reqBadges.length - 3}</span>` : ''}
              </div>
            ` : ''}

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
            <th>Jenjang &amp; Seleksi</th>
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
            const jen = dict.jenis[r.jf] || '';
            const sal = fmtSalaryRange(r.g);
            const isFav = store.favorites.has(r.id);
            const isCmp = store.compareIds.includes(r.id);
            return `
              <tr data-open-id="${r.id}" tabindex="0" role="button" aria-label="Lihat detail ${escapeHtml(jab)} di ${escapeHtml(inst)}">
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
                  <div style="display:flex;flex-wrap:wrap;gap:4px;">
                    ${(() => {
                      const met = getRowMetode(r);
                      const akr = getRowAkreditasi(r);
                      return `<span class="tag ${met.tagClass}">${escapeHtml(met.shortLabel)}</span><span class="tag ${akr.tagClass}" title="${escapeHtml(akr.catatan)}">${escapeHtml(akr.shortLabel)}</span>`;
                    })()}
                    ${jen && jen !== 'Umum' ? `<span class="tag tag-amber">${escapeHtml(jen)}</span>` : ''}
                    ${r.str ? `<span class="tag tag-rose">STR</span>` : ''}
                    ${r._hasToefl ? `<span class="tag tag-amber">TOEFL</span>` : ''}
                  </div>
                  <div style="font-size:11.5px;color:var(--ink-3);margin-top:3px;">${escapeHtml(r.gp || '—')}</div>
                </td>
                <td class="mono" style="white-space:nowrap;">${r.u ? `${r.u[0]}–${r.u[1]}` : '—'}</td>
                <td class="mono" style="white-space:nowrap;color:var(--emerald-text);font-weight:600;">${sal || '<span style="color:var(--ink-3);font-weight:400;">—</span>'}</td>
                <td class="mono" style="font-weight:700;">${fmtNum(r.n)}</td>
                <td>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="mini-act ${isCmp ? 'cmp-on' : ''}" data-cmp-id="${r.id}" title="Bandingkan" aria-label="Bandingkan">⇄</button>
                    <button type="button" class="mini-act ${isFav ? 'fav-on' : ''}" data-fav-id="${r.id}" title="Favorit" aria-label="Favorit">★</button>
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

function renderGroupedCards(groups, dict) {
  return `
    <div class="cards-grid">
      ${groups.map(grp => {
        const inst = dict.instansi[grp.i] || '—';
        const jab = dict.jabatan[grp.j] || '—';
        const sal = fmtSalaryRange(grp.gMin || grp.gMax ? [grp.gMin, grp.gMax] : null);
        const provCount = grp.provSet.size;
        const firstLoc = dict.lokasi[grp.sampleRow.l] || '—';

        return `
          <article class="f-card" data-open-id="${grp.sampleRow.id}" tabindex="0" role="button" aria-label="Lihat ringkasan ${escapeHtml(jab)} di ${escapeHtml(inst)}">
            <div class="f-card-top">
              <div class="inst-badge-wrap">
                ${renderInstansiLogo(grp.i, 36)}
                <span class="inst-name" title="${escapeHtml(inst)}">${escapeHtml(inst)}</span>
              </div>
              <span class="tag tag-blue mono">${fmtNum(grp.rows.length)} lokasi</span>
            </div>

            <h3 class="f-title">${escapeHtml(jab)}</h3>

            <div class="f-loc" title="${escapeHtml(firstLoc)}">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>${grp.rows.length > 1 ? `Tersebar di ${fmtNum(grp.rows.length)} lokasi (${provCount} wilayah), cth: ${escapeHtml(firstLoc)}` : escapeHtml(firstLoc)}</span>
            </div>

            <div class="tag-row">
              ${grp.uMax ? `<span class="tag mono">${grp.uMin}–${grp.uMax} th</span>` : ''}
              ${grp.hasStr ? `<span class="tag tag-rose">Ada syarat STR</span>` : ''}
              ${grp.hasToefl ? `<span class="tag tag-amber">Ada syarat TOEFL</span>` : ''}
              ${store.latestUpdatedInstansi.has(grp.i) ? `<span class="tag tag-emerald">Update Baru</span>` : ''}
            </div>

            <div class="f-card-foot">
              ${sal ? `<span class="salary-val">${sal}</span>` : `<span class="salary-muted">Gaji belum dicantumkan</span>`}
              <div style="display:flex;align-items:center;gap:6px;">
                <button type="button" class="btn-outline" style="height:28px;padding:0 9px;font-size:11.5px;" data-expand-inst="${grp.i}" data-expand-jab="${grp.j}">
                  Lihat ${fmtNum(grp.rows.length)} lokasi →
                </button>
                <span class="slot-pill">${fmtNum(grp.totalSlots)} kursi</span>
              </div>
            </div>
          </article>
        `;
      }).join('')}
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
        <button type="button" class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Halaman sebelumnya">←</button>
        ${nums.map(n => n === '…'
          ? `<span style="padding:0 4px;color:var(--ink-3);">…</span>`
          : `<button type="button" class="page-btn ${n === page ? 'active' : ''}" data-page="${n}">${n}</button>`
        ).join('')}
        <button type="button" class="page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="Halaman berikutnya">→</button>
      </div>
    </div>
  `;
}

function bindShellStaticEvents(root) {
  const f = () => store.filters;

  const searchEl = root.querySelector('#exp-search');
  const clearBtn = root.querySelector('#exp-search-clear');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      const val = e.target.value;
      if (clearBtn) clearBtn.hidden = !val;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        f().q = val;
        f().page = 1;
        syncHashFromState();
        renderExplorerDynamicParts(root, store.dict, f());
      }, 150);
    });
  }
  clearBtn?.addEventListener('click', () => {
    clearTimeout(searchTimer);
    if (searchEl) {
      searchEl.value = '';
      searchEl.focus();
    }
    clearBtn.hidden = true;
    f().q = '';
    f().page = 1;
    syncHashFromState();
    renderExplorerDynamicParts(root, store.dict, f());
  });

  // Mobile filter drawer + backdrop
  root.querySelector('#btn-mobile-filter')?.addEventListener('click', () => setMobileFilterOpen(true));
  root.querySelector('#btn-close-mob-filter')?.addEventListener('click', () => setMobileFilterOpen(false));
  root.querySelector('#filter-backdrop')?.addEventListener('click', () => setMobileFilterOpen(false));

  // Sidebar controls
  root.querySelector('#flt-instansi')?.addEventListener('change', (e) => {
    const val = e.target.value;
    f().instansi = val;
    if (val !== '' && f().instCat !== 'all') {
      const st = store.instansiStatsByIdx.get(Number(val));
      if (st && st.category !== f().instCat) f().instCat = 'all';
    }
    f().page = 1;
    applyFilterChange(root);
  });
  root.querySelector('#flt-prov')?.addEventListener('change', (e) => {
    f().prov = e.target.value;
    if (f().prov === '' || f().prov === '-1') {
      f().includePusat = false;
    }
    if (f().prov === '-1') {
      f().kab = '';
    } else if (f().kab !== '') {
      const kabObj = store.kabMap.get(Number(f().kab));
      if (f().prov !== '' && (!kabObj || kabObj.prov !== Number(f().prov))) {
        f().kab = '';
      }
    }
    f().page = 1;
    applyFilterChange(root);
  });
  root.querySelector('#flt-include-pusat')?.addEventListener('change', (e) => {
    f().includePusat = e.target.checked; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-kab')?.addEventListener('change', (e) => {
    f().kab = e.target.value; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-gp')?.addEventListener('change', (e) => {
    f().gp = e.target.value; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-jenis')?.addEventListener('change', (e) => {
    f().jenis = e.target.value; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-event')?.addEventListener('change', (e) => {
    f().event = e.target.value; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-metode')?.addEventListener('change', (e) => {
    f().metode = e.target.value; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-akreditasi')?.addEventListener('change', (e) => {
    f().akreditasi = e.target.value; f().page = 1; applyFilterChange(root);
  });

  // Jurusan live search (does not destroy #flt-jur-search DOM node)
  root.querySelector('#flt-jur-search')?.addEventListener('input', (e) => {
    jurFilterQuery = e.target.value;
    clearTimeout(jurSearchTimer);
    jurSearchTimer = setTimeout(() => {
      renderSidebarJurusanRegion(root, store.dict, f());
    }, 100);
  });

  root.querySelector('#flt-include-nojur')?.addEventListener('change', (e) => {
    f().includeNoJur = e.target.checked; f().page = 1; applyFilterChange(root);
  });

  const applyUsia = (raw) => {
    f().usia = raw.trim(); f().page = 1; applyFilterChange(root);
  };
  const applyMinGaji = (raw) => {
    const v = parseFloat(raw);
    f().minGaji = !Number.isNaN(v) && v > 0 ? String(Math.round(v * 1_000_000)) : '';
    f().page = 1;
    applyFilterChange(root);
  };
  const applyMaxGaji = (raw) => {
    const v = parseFloat(raw);
    f().maxGaji = !Number.isNaN(v) && v > 0 ? String(Math.round(v * 1_000_000)) : '';
    f().page = 1;
    applyFilterChange(root);
  };

  root.querySelector('#flt-usia')?.addEventListener('change', (e) => {
    clearTimeout(numInputTimer);
    applyUsia(e.target.value);
  });
  root.querySelector('#flt-usia')?.addEventListener('input', (e) => {
    const val = e.target.value;
    clearTimeout(numInputTimer);
    numInputTimer = setTimeout(() => applyUsia(val), 280);
  });
  root.querySelector('#flt-gaji')?.addEventListener('change', (e) => {
    clearTimeout(numInputTimer);
    applyMinGaji(e.target.value);
  });
  root.querySelector('#flt-gaji')?.addEventListener('input', (e) => {
    const val = e.target.value;
    clearTimeout(numInputTimer);
    numInputTimer = setTimeout(() => applyMinGaji(val), 280);
  });
  root.querySelector('#flt-max-gaji')?.addEventListener('change', (e) => {
    clearTimeout(numInputTimer);
    applyMaxGaji(e.target.value);
  });
  root.querySelector('#flt-max-gaji')?.addEventListener('input', (e) => {
    const val = e.target.value;
    clearTimeout(numInputTimer);
    numInputTimer = setTimeout(() => applyMaxGaji(val), 280);
  });
  root.querySelectorAll('#flt-str button').forEach(btn => {
    btn.addEventListener('click', () => {
      f().strMode = btn.dataset.str; f().page = 1; applyFilterChange(root);
    });
  });
  root.querySelectorAll('#flt-toefl button').forEach(btn => {
    btn.addEventListener('click', () => {
      f().toeflMode = btn.dataset.toefl; f().page = 1; applyFilterChange(root);
    });
  });
  root.querySelector('#flt-only-dis')?.addEventListener('change', (e) => {
    f().onlyDisabilitas = e.target.checked; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-only-sal')?.addEventListener('change', (e) => {
    f().onlyWithSalary = e.target.checked; f().page = 1; applyFilterChange(root);
  });
  root.querySelector('#flt-latest-upd')?.addEventListener('change', (e) => {
    f().onlyLatestUpdate = e.target.checked; f().page = 1; applyFilterChange(root);
  });

  root.querySelector('#btn-reset-filters')?.addEventListener('click', () => {
    jurFilterQuery = '';
    store.resetFilters();
  });
}

function bindChipEvents(root, chipsBox, f) {
  chipsBox.querySelector('#btn-clear-all-chips')?.addEventListener('click', () => {
    jurFilterQuery = '';
    store.resetFilters();
  });

  chipsBox.querySelectorAll('[data-clear-chip]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.clearChip;
      if (k.startsWith('jur:')) {
        const jIdx = Number(k.slice(4));
        f.jurusan = f.jurusan.filter(x => x !== jIdx);
      } else if (k === 'strMode' || k === 'toeflMode' || k === 'metode' || k === 'instCat' || k === 'akreditasi') {
        f[k] = 'all';
      } else if (k === 'onlyWithSalary' || k === 'includeNoJur' || k === 'onlyLatestUpdate' || k === 'onlyDisabilitas' || k === 'includePusat') {
        f[k] = false;
      } else if (k === 'prov') {
        f.prov = '';
        f.includePusat = false;
      } else {
        f[k] = '';
      }
      f.page = 1;
      applyFilterChange(root);
    });
  });
}

function bindResultsEvents(root, resultsBox, f) {
  resultsBox.querySelector('#btn-empty-reset')?.addEventListener('click', () => {
    jurFilterQuery = '';
    store.resetFilters();
  });
  resultsBox.querySelector('#btn-show-nojur')?.addEventListener('click', () => {
    f.includeNoJur = true;
    f.page = 1;
    applyFilterChange(root);
  });

  resultsBox.querySelector('#exp-pagesize')?.addEventListener('change', (e) => {
    f.pageSize = Number(e.target.value) || 30;
    f.page = 1;
    applyFilterChange(root);
  });
  resultsBox.querySelector('#exp-sort')?.addEventListener('change', (e) => {
    f.sort = e.target.value; f.page = 1; applyFilterChange(root);
  });
  resultsBox.querySelectorAll('.view-switcher button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (f.viewMode === btn.dataset.view) return;
      f.viewMode = btn.dataset.view;
      f.page = 1;
      applyFilterChange(root);
    });
  });

  resultsBox.querySelectorAll('.page-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      f.page = Number(btn.dataset.page);
      applyFilterChange(root);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  resultsBox.querySelectorAll('[data-fav-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.toggleFavorite(btn.dataset.favId);
    });
  });
  resultsBox.querySelectorAll('[data-cmp-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.toggleCompare(btn.dataset.cmpId);
    });
  });
  resultsBox.querySelectorAll('[data-expand-inst]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      f.instansi = btn.dataset.expandInst;
      f.jab = btn.dataset.expandJab;
      f.q = '';
      f.viewMode = 'cards';
      f.page = 1;
      applyFilterChange(root);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  bindActivate(resultsBox, '[data-open-id]', (el) => {
    openDetailDrawer(el.dataset.openId);
  });
}

/* =========================================================
   Profil Saya Modal
   ========================================================= */
let modalJurQuery = '';
let draftProfile = null;

function openProfileModal() {
  const modal = document.getElementById('profile-modal');
  const backdrop = document.getElementById('profile-backdrop');
  if (!modal || !backdrop) return;

  draftProfile = {
    active: true,
    usia: store.profile.usia || '',
    minGaji: store.profile.minGaji || '',
    jurusan: [...(store.profile.jurusan || [])],
    noToefl: Boolean(store.profile.noToefl),
    metode: store.profile.metode || 'all'
  };
  modalJurQuery = '';
  backdrop.hidden = false;
  modal.hidden = false;
  syncBodyScrollLock();
  renderProfileModal();
  activateFocusTrap(modal);
}

function closeProfileModal() {
  const modal = document.getElementById('profile-modal');
  const backdrop = document.getElementById('profile-backdrop');
  if (backdrop) backdrop.hidden = true;
  if (modal && !modal.hidden) {
    modal.hidden = true;
    syncBodyScrollLock();
    releaseFocusTrap(modal);
  }
}

function renderProfileJurusanPart(modal, dict) {
  const fk = captureFocusKey(modal);
  const q = modalJurQuery.trim().toLowerCase();
  const list = q.length >= 1
    ? dict.jurusan.map((name, idx) => ({ name, idx })).filter(x => x.name.toLowerCase().includes(q)).slice(0, 40)
    : dict.jurusan.slice(0, 25).map((name, idx) => ({ name, idx }));

  const selWrap = modal.querySelector('#pm-jur-selected');
  if (selWrap) {
    selWrap.innerHTML = draftProfile.jurusan.length ? `
      <div class="tag-row selected-jur-scroll" style="margin-top:8px;align-items:center;">
        ${draftProfile.jurusan.map(idx => `
          <button type="button" class="tag tag-emerald" style="cursor:pointer;" data-pm-rem="${idx}">${escapeHtml(dict.jurusan[idx])} ×</button>
        `).join('')}
        ${draftProfile.jurusan.length > 1 ? `<button type="button" class="btn-ghost" id="pm-jur-clear-all" style="font-size:11.5px;color:var(--rose-text);padding:2px 6px;">Hapus semua</button>` : ''}
      </div>
    ` : '';
    selWrap.querySelector('#pm-jur-clear-all')?.addEventListener('click', () => {
      draftProfile.jurusan = [];
      renderProfileJurusanPart(modal, dict);
    });
    selWrap.querySelectorAll('[data-pm-rem]').forEach(el => {
      el.onclick = () => {
        const idx = Number(el.dataset.pmRem);
        draftProfile.jurusan = draftProfile.jurusan.filter(x => x !== idx);
        renderProfileJurusanPart(modal, dict);
      };
    });
  }

  const resWrap = modal.querySelector('#pm-jur-results');
  if (resWrap) {
    resWrap.innerHTML = `
      <div class="jur-picker-results">
        ${q.length >= 2 && list.length > 1 ? `
          <button type="button" class="jur-picker-item" id="pm-pick-all" style="font-weight:700;color:var(--accent-text);">
            <span>+ Pilih semua ${list.length} jurusan yang cocok "${escapeHtml(modalJurQuery)}"</span>
            <span>✓</span>
          </button>
        ` : ''}
        ${list.length ? list.map(x => `
          <button type="button" class="jur-picker-item ${draftProfile.jurusan.includes(x.idx) ? 'selected' : ''}" data-pm-pick="${x.idx}">
            <span>${escapeHtml(x.name)}</span>
            <span>${draftProfile.jurusan.includes(x.idx) ? '✓ Dipilih' : '+ Pilih'}</span>
          </button>
        `).join('') : `<div style="padding:10px;font-size:12.5px;color:var(--ink-3);">Tidak ditemukan jurusan "${escapeHtml(modalJurQuery)}"</div>`}
      </div>
    `;
    resWrap.querySelector('#pm-pick-all')?.addEventListener('click', () => {
      const merged = new Set(draftProfile.jurusan);
      list.forEach(x => merged.add(x.idx));
      draftProfile.jurusan = [...merged];
      renderProfileJurusanPart(modal, dict);
    });
    resWrap.querySelectorAll('[data-pm-pick]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.pmPick);
        const pos = draftProfile.jurusan.indexOf(idx);
        if (pos >= 0) draftProfile.jurusan.splice(pos, 1);
        else draftProfile.jurusan.push(idx);
        renderProfileJurusanPart(modal, dict);
      };
    });
  }
  restoreFocusKey(modal, fk, '#pm-jur-q');
}

function renderProfileModal() {
  const modal = document.getElementById('profile-modal');
  if (!modal || !draftProfile) return;
  const dict = store.dict;

  modal.innerHTML = `
    <div class="modal-head">
      <h2 id="profile-modal-title">Profil Pencocokan Saya</h2>
      <button type="button" class="icon-btn" id="pm-close" aria-label="Tutup">×</button>
    </div>
    <div class="modal-body">
      <p style="margin:0;font-size:13px;color:var(--ink-2);">
        Simpan kualifikasi pendidikan, usia, dan target gaji di browser kamu. Sistem akan otomatis menandai jurusan cocok dan menyaring formasi yang sesuai.
      </p>

      <div>
        <label class="filter-label" for="pm-jur-q">Jurusan / Kualifikasi Pendidikan (bisa pilih lebih dari 1)</label>
        <input type="text" id="pm-jur-q" class="input-control" value="${escapeHtml(modalJurQuery)}" placeholder="Ketik jurusanmu (cth: S-1 Teknik Informatika, D-III Akuntansi, SLTA)">
        <div id="pm-jur-selected"></div>
        <div id="pm-jur-results"></div>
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

      <div>
        <label class="filter-label" for="pm-metode">Preferensi Metode Seleksi</label>
        <select id="pm-metode" class="select-control">
          <option value="all" ${draftProfile.metode === 'all' ? 'selected' : ''}>Semua metode</option>
          ${['full_cat', 'non_cat', 'mixed', 'unknown'].map(m => `
            <option value="${m}" ${draftProfile.metode === m ? 'selected' : ''}>${escapeHtml(METODE_META[m]?.label || m)}</option>
          `).join('')}
        </select>
      </div>

      <label class="check-row">
        <input type="checkbox" id="pm-no-toefl" ${draftProfile.noToefl ? 'checked' : ''}>
        <span>Saya belum punya sertifikat TOEFL (sembunyikan formasi wajib TOEFL)</span>
      </label>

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

  renderProfileJurusanPart(modal, dict);

  modal.querySelector('#pm-close').onclick = closeProfileModal;
  modal.querySelector('#pm-cancel').onclick = closeProfileModal;
  modal.querySelector('#pm-clear').onclick = () => {
    store.saveProfile({ active: false, usia: '', minGaji: '', jurusan: [], noToefl: false, metode: 'all' });
    closeProfileModal();
    showToast('Profil dikosongkan');
  };
  modal.querySelector('#pm-jur-q').addEventListener('input', (e) => {
    modalJurQuery = e.target.value;
    renderProfileJurusanPart(modal, dict);
  });
  modal.querySelector('#pm-usia').onchange = (e) => { draftProfile.usia = e.target.value.trim(); };
  modal.querySelector('#pm-gaji').onchange = (e) => {
    const v = parseFloat(e.target.value);
    draftProfile.minGaji = !Number.isNaN(v) && v > 0 ? String(Math.round(v * 1_000_000)) : '';
  };
  modal.querySelector('#pm-metode').onchange = (e) => { draftProfile.metode = e.target.value; };
  modal.querySelector('#pm-no-toefl').onchange = (e) => { draftProfile.noToefl = e.target.checked; };
  modal.querySelector('#pm-active').onchange = (e) => { draftProfile.active = e.target.checked; };
  modal.querySelector('#pm-save').onclick = () => {
    const usiaVal = modal.querySelector('#pm-usia').value.trim();
    const gajiNum = parseFloat(modal.querySelector('#pm-gaji').value);
    draftProfile.usia = usiaVal;
    draftProfile.minGaji = !Number.isNaN(gajiNum) && gajiNum > 0 ? String(Math.round(gajiNum * 1_000_000)) : '';
    draftProfile.metode = modal.querySelector('#pm-metode').value || 'all';
    draftProfile.noToefl = modal.querySelector('#pm-no-toefl').checked;
    const hasAny = draftProfile.jurusan.length > 0 || draftProfile.usia || draftProfile.minGaji || draftProfile.noToefl || (draftProfile.metode && draftProfile.metode !== 'all');
    store.saveProfile({ ...draftProfile, active: hasAny ? draftProfile.active : false });
    closeProfileModal();
    showToast('Profil pencocokan disimpan ✓');
  };
}

  Object.assign(window.CASNHub, { renderExplorer, openProfileModal, closeProfileModal, setMobileFilterOpen });
})();
