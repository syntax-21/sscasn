(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/analitik.js — Interactive Analytics Dashboard & Data Update History

  const {
    store, PROVINCES, METODE_META, AKREDITASI_META, renderInstansiLogo, escapeHtml, fmtNum, fmtPct,
    fmtRatio, getRatioTone, fmtRpShort, fmtDateTimeID, syncHashFromState, bindActivate
  } = window.CASNHub;

const SALARY_BUCKETS = [
  { label: '≤ Rp 3 jt', min: 0, max: 3_000_000 },
  { label: 'Rp 3 – 5 jt', min: 3_000_001, max: 5_000_000 },
  { label: 'Rp 5 – 7 jt', min: 5_000_001, max: 7_000_000 },
  { label: 'Rp 7 – 10 jt', min: 7_000_001, max: 10_000_000 },
  { label: 'Rp 10 – 15 jt', min: 10_000_001, max: 15_000_000 },
  { label: '> Rp 15 jt', min: 15_000_001, max: Infinity }
];

let jurPickerQuery = '';
let jurPickerTimer = null;
let pelamarSortMode = 'pelamar_desc'; // pelamar_desc | ratio_desc | ratio_asc

function computeMedianSalary(samples, isSlot) {
  if (!samples.length) return 0;
  const sorted = [...samples].sort((a, b) => a.g - b.g);
  if (!isSlot) {
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
      ? sorted[mid].g
      : Math.round((sorted[mid - 1].g + sorted[mid].g) / 2);
  }
  const totalW = sorted.reduce((acc, x) => acc + x.w, 0);
  if (!totalW) return 0;
  const target = totalW / 2;
  let cum = 0;
  for (const s of sorted) {
    cum += s.w;
    if (cum >= target) return s.g;
  }
  return sorted[sorted.length - 1].g;
}

function computeAnalitikSummary(rows, metric = 'kebutuhan', includeJur = true) {
  const isSlot = metric === 'kebutuhan';
  const totalFormasi = rows.length;
  let totalKebutuhan = 0;
  let salFormasiCount = 0;
  let salWeightSum = 0;
  let salWeightedValSum = 0;
  const salSamples = [];
  const instSet = new Set();

  const byInst = new Map();
  const byPeng = new Map();
  const byJenis = new Map();
  const byMetode = new Map();
  const byAkreditasi = new Map();
  const byGP = new Map();
  const byJab = new Map();
  const byJur = new Map();
  const byProv = new Map();
  const salaryBuckets = SALARY_BUCKETS.map(b => ({ ...b, val: 0 }));

  const add = (map, key, w) => map.set(key, (map.get(key) || 0) + w);

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const w = isSlot ? (r.n || 0) : 1;
    totalKebutuhan += r.n || 0;
    instSet.add(r.i);

    add(byInst, r.i, w);
    add(byPeng, r.p, w);
    add(byJenis, r.jf, w);
    add(byMetode, r._metode || 'unknown', w);
    add(byAkreditasi, r._akreditasi || 'unknown', w);
    add(byProv, r._prov, w);
    add(byJab, r.j, w);

    const gpTokens = r._gpTokens?.length ? r._gpTokens : (r.gp ? [r.gp] : ['Tidak dicantumkan']);
    for (const tok of gpTokens) {
      add(byGP, tok, w);
    }

    if (r._gMax > 0) {
      salFormasiCount++;
      salWeightSum += w;
      salWeightedValSum += r._gMax * w;
      salSamples.push({ g: r._gMax, w });
      for (const b of salaryBuckets) {
        if (r._gMax >= b.min && r._gMax <= b.max) {
          b.val += w;
          break;
        }
      }
    }

    if (includeJur && r.jur) {
      for (let k = 0; k < r.jur.length; k++) {
        add(byJur, r.jur[k], w);
      }
    }
  }

  const avgMaxSalary = salWeightSum ? Math.round(salWeightedValSum / salWeightSum) : 0;
  const medianMaxSalary = computeMedianSalary(salSamples, isSlot);
  const sortDesc = (entries) => entries.sort((a, b) => b[1] - a[1]);

  return {
    totalFormasi,
    totalKebutuhan,
    salFormasiCount,
    avgMaxSalary,
    medianMaxSalary,
    instCount: instSet.size,
    topInst: sortDesc([...byInst.entries()]),
    topPeng: sortDesc([...byPeng.entries()]),
    topJenis: sortDesc([...byJenis.entries()]),
    topMetode: sortDesc([...byMetode.entries()]),
    topAkreditasi: sortDesc([...byAkreditasi.entries()]),
    topProv: sortDesc([...byProv.entries()]).slice(0, 12),
    topGP: sortDesc([...byGP.entries()]).slice(0, 10),
    topJab: sortDesc([...byJab.entries()]).slice(0, 12),
    topJur: sortDesc([...byJur.entries()]).slice(0, 12),
    salaryBuckets
  };
}

function renderAnalitik() {
  const root = document.getElementById('view-analitik');
  if (!root || !store.loaded) return;

  if (!root.querySelector('#an-shell')) {
    root.innerHTML = `
      <div id="an-shell">
        <div id="an-head"></div>
        <div class="chart-card" style="margin-bottom:16px;padding:14px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between;">
            <div style="flex:1;min-width:min(240px,100%);">
              <label class="filter-label" for="an-jur-search" style="margin-bottom:4px;">Analisis khusus jurusanmu (opsional)</label>
              <input type="text" id="an-jur-search" class="input-control" value="${escapeHtml(jurPickerQuery)}" placeholder="Ketik jurusan (cth: S-1 Akuntansi, S-1 Teknik Informatika)…">
            </div>
            <div id="an-jur-actions"></div>
          </div>
          <div id="an-jur-suggestions"></div>
        </div>
        <div id="an-body"></div>
      </div>
    `;
    bindAnalitikShellEvents(root);
  }

  renderAnalitikDynamic(root);
}

function renderJurSuggestions(root, dict) {
  const box = root.querySelector('#an-jur-suggestions');
  if (!box) return;
  const jq = jurPickerQuery.trim().toLowerCase();
  const jurSuggestions = jq.length >= 2
    ? dict.jurusan.map((name, idx) => ({ name, idx })).filter(x => x.name.toLowerCase().includes(jq)).slice(0, 20)
    : [];

  box.innerHTML = jurSuggestions.length ? `
    <div class="jur-picker-results" style="margin-top:8px;">
      ${jurSuggestions.map(x => `
        <button type="button" class="jur-picker-item" data-an-jur="${x.idx}">
          <span>${escapeHtml(x.name)}</span>
          <span>Analisis →</span>
        </button>
      `).join('')}
    </div>
  ` : (jq.length >= 2 ? `<div style="font-size:12px;color:var(--ink-3);margin-top:6px;">Jurusan "${escapeHtml(jurPickerQuery)}" tidak ditemukan.</div>` : '');

  box.querySelectorAll('[data-an-jur]').forEach(btn => {
    btn.onclick = () => {
      store.analitik.jurusanIdx = btn.dataset.anJur;
      jurPickerQuery = '';
      const inp = root.querySelector('#an-jur-search');
      if (inp) inp.value = '';
      syncHashFromState();
      renderAnalitikDynamic(root);
    };
  });
}

function renderAnalitikDynamic(root) {
  const dict = store.dict;
  const metric = store.analitik.metric;
  const jurIdx = store.analitik.jurusanIdx;
  const isSlot = metric === 'kebutuhan';
  const unitLabel = isSlot ? 'kursi' : 'formasi';

  const rows = jurIdx !== ''
    ? store.rows.filter(r => r.jur && r.jur.includes(Number(jurIdx)))
    : store.rows;

  const summary = computeAnalitikSummary(rows, metric, jurIdx === '');

  const headBox = root.querySelector('#an-head');
  if (headBox) {
    headBox.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Analitik Formasi CPNS 2026</h1>
          <p>${jurIdx !== '' ? `Fokus jurusan: <strong>${escapeHtml(dict.jurusan[Number(jurIdx)] || '')}</strong>` : 'Ringkasan distribusi kursi, instansi, wilayah, jenjang, dan rentang gaji CPNS.'}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <div class="pill-toggle-group" role="group" aria-label="Basis perhitungan">
            <button type="button" class="pill-opt ${isSlot ? 'active' : ''}" data-metric="kebutuhan">Hitung Kebutuhan Kursi</button>
            <button type="button" class="pill-opt ${!isSlot ? 'active' : ''}" data-metric="formasi">Hitung Jumlah Formasi</button>
          </div>
        </div>
      </div>
    `;
    headBox.querySelectorAll('[data-metric]').forEach(btn => {
      btn.onclick = () => {
        store.analitik.metric = btn.dataset.metric;
        syncHashFromState();
        renderAnalitikDynamic(root);
      };
    });
  }

  const jurInp = root.querySelector('#an-jur-search');
  if (jurInp && document.activeElement !== jurInp && jurInp.value !== jurPickerQuery) {
    jurInp.value = jurPickerQuery;
  }

  const actBox = root.querySelector('#an-jur-actions');
  if (actBox) {
    actBox.innerHTML = jurIdx !== '' ? `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="tag tag-emerald">${escapeHtml(dict.jurusan[Number(jurIdx)] || '')}</span>
        <button type="button" class="btn-outline" style="height:32px;font-size:12px;" id="an-clear-jur">Reset Jurusan</button>
        <button type="button" class="btn-primary-sm" id="an-open-jur-exp">Lihat di Jelajah →</button>
      </div>
    ` : '';
    actBox.querySelector('#an-clear-jur')?.addEventListener('click', () => {
      store.analitik.jurusanIdx = '';
      syncHashFromState();
      renderAnalitikDynamic(root);
    });
    actBox.querySelector('#an-open-jur-exp')?.addEventListener('click', () => {
      store.jumpToExplorer({ jurusan: [Number(store.analitik.jurusanIdx)] });
    });
  }

  renderJurSuggestions(root, dict);

  const bodyBox = root.querySelector('#an-body');
  if (!bodyBox) return;

  bodyBox.innerHTML = `
    <div class="kpi-grid-4">
      <div class="kpi-card">
        <div class="kpi-card-label">Lowongan Penempatan</div>
        <div class="kpi-card-value">${fmtNum(summary.totalFormasi)}</div>
        <div class="kpi-card-sub">Baris lowongan per penempatan</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card-label">Total Kebutuhan</div>
        <div class="kpi-card-value" style="color:var(--accent-text);">${fmtNum(summary.totalKebutuhan)}</div>
        <div class="kpi-card-sub">Total kuota kursi pelamar</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card-label">Gaji Maksimal (${isSlot ? 'Bobot Kursi' : 'Per Formasi'})</div>
        <div class="kpi-card-value" style="color:var(--emerald-text);">${summary.avgMaxSalary ? fmtRpShort(summary.avgMaxSalary) : '—'}</div>
        <div class="kpi-card-sub">Median: <strong>${summary.medianMaxSalary ? fmtRpShort(summary.medianMaxSalary) : '—'}</strong> · ${fmtNum(summary.salFormasiCount)} formasi bergaji</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card-label">Instansi Membuka</div>
        <div class="kpi-card-value">${summary.instCount}</div>
        <div class="kpi-card-sub">Kementerian &amp; lembaga</div>
      </div>
    </div>

    <div class="charts-grid">
      ${jurIdx === '' ? renderPelamarCompetitionCard(dict) : ''}

      <div class="chart-card span-2">
        <div class="chart-card-head">
          <h2>Distribusi per Instansi</h2>
          <span>Klik baris untuk langsung memfilter di Jelajah</span>
        </div>
        ${renderBars(
          summary.topInst.map(([idx, val]) => ({
            label: dict.instansi[idx],
            logoHtml: renderInstansiLogo(idx, 24),
            val,
            attr: `data-jump-inst="${idx}"`
          })),
          unitLabel,
          ''
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Jenis Formasi</h2>
          <span>Berdasarkan ${unitLabel}</span>
        </div>
        <div style="font-size:12px;font-weight:700;color:var(--ink-3);margin-bottom:8px;text-transform:uppercase;">Kategori Formasi</div>
        ${renderBars(
          summary.topJenis.map(([idx, val]) => ({
            label: dict.jenis[idx],
            val,
            attr: `data-jump-jenis="${idx}"`
          })),
          unitLabel,
          'violet'
        )}
        <div style="height:16px;"></div>
        <div style="font-size:12px;font-weight:700;color:var(--ink-3);margin-bottom:8px;text-transform:uppercase;">Metode Seleksi (CAT / Non-CAT)</div>
        ${renderBars(
          summary.topMetode.map(([mode, val]) => ({
            label: METODE_META[mode]?.label || mode,
            val,
            attr: `data-jump-metode="${mode}"`
          })),
          unitLabel,
          'amber'
        )}
        <div style="height:16px;"></div>
        <div style="font-size:12px;font-weight:700;color:var(--ink-3);margin-bottom:8px;text-transform:uppercase;">Syarat Akreditasi PT (Terverifikasi 2026)</div>
        ${renderBars(
          summary.topAkreditasi.map(([mode, val]) => ({
            label: AKREDITASI_META[mode]?.label || mode,
            val,
            attr: `data-jump-akr="${mode}"`
          })),
          unitLabel,
          'emerald'
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Sebaran Gaji Maksimal</h2>
          <span>Klik rentang gaji untuk filter (${fmtNum(summary.salFormasiCount)} formasi)</span>
        </div>
        ${renderBars(
          summary.salaryBuckets.map(b => ({
            label: b.label,
            val: b.val,
            attr: `data-jump-sal-min="${b.min || ''}" data-jump-sal-max="${Number.isFinite(b.max) ? b.max : ''}"`
          })),
          unitLabel,
          'amber'
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Top 12 Wilayah Penempatan</h2>
          <span>Klik wilayah untuk jelajah</span>
        </div>
        ${renderBars(
          summary.topProv.map(([provCode, val]) => ({
            label: provCode >= 0 ? PROVINCES[provCode] : 'Pusat / Nasional / Lainnya',
            val,
            attr: `data-jump-prov="${provCode}"`
          })),
          unitLabel,
          ''
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Jenjang Pendidikan</h2>
          <span>Klik untuk jelajah</span>
        </div>
        ${renderBars(
          summary.topGP.map(([gp, val]) => ({
            label: gp,
            val,
            attr: gp !== 'Tidak dicantumkan' ? `data-jump-gp="${escapeHtml(gp)}"` : ''
          })),
          unitLabel,
          'violet'
        )}
      </div>

      <div class="chart-card span-2">
        <div class="chart-card-head">
          <h2>Top 12 Jabatan Terbanyak</h2>
          <span>Klik untuk lihat formasi jabatan</span>
        </div>
        ${renderBars(
          summary.topJab.map(([idx, val]) => ({
            label: dict.jabatan[idx],
            val,
            attr: `data-jump-jab="${idx}"`
          })),
          unitLabel,
          'emerald'
        )}
      </div>

      ${jurIdx === '' ? `
        <div class="chart-card span-2">
          <div class="chart-card-head">
            <h2>Top 12 Jurusan Paling Banyak Dibuka</h2>
            <span>Klik jurusan untuk langsung melihat formasinya</span>
          </div>
          ${renderBars(
            summary.topJur.map(([idx, val]) => ({
              label: dict.jurusan[idx],
              val,
              attr: `data-jump-jur="${idx}"`
            })),
            unitLabel,
            'violet'
          )}
        </div>
      ` : ''}
    </div>

    ${renderUpdateHistory(store.updates)}
  `;

  bindAnalitikBodyEvents(bodyBox);
}

function renderPelamarCompetitionCard(dict) {
  const pelData = store.pelamarData;
  if (!pelData || !store.instansiStatsByIdx?.size) return '';

  const rows = [];
  for (const st of store.instansiStatsByIdx.values()) {
    if (!st.pelamar) continue;
    rows.push({
      instIdx: st.instIdx,
      name: st.name,
      kebutuhan: st.kebutuhan,
      pelamar: st.pelamar.pelamar,
      submit: st.pelamar.submit,
      submitPct: st.pelamar.submitPct,
      rasio: st.pelamar.rasio
    });
  }
  if (!rows.length) return '';

  if (pelamarSortMode === 'ratio_desc') {
    rows.sort((a, b) => (b.rasio || 0) - (a.rasio || 0));
  } else if (pelamarSortMode === 'ratio_asc') {
    rows.sort((a, b) => (a.rasio || 0) - (b.rasio || 0));
  } else {
    rows.sort((a, b) => b.pelamar - a.pelamar);
  }

  const maxBarVal = pelamarSortMode === 'pelamar_desc'
    ? Math.max(1, ...rows.map(x => x.pelamar))
    : Math.max(1, ...rows.map(x => x.rasio || 0));
  const totalSubmitPct = pelData.totalPelamar > 0
    ? ((pelData.totalSubmit / pelData.totalPelamar) * 100).toFixed(1).replace('.', ',')
    : '0';
  const totalAsOfLabel = pelData.totalAsOfLabel || pelData.asOfLabel;
  const hasSeparateInstansiDate = Boolean(pelData.totalAsOfLabel && pelData.asOfLabel && pelData.totalAsOfLabel !== pelData.asOfLabel);

  return `
    <div class="chart-card span-2" id="an-pelamar-card">
      <div class="chart-card-head" style="align-items:center;">
        <div>
          <h2>Pelamar, Submit &amp; Rasio Persaingan CPNS 2026</h2>
          <span style="display:block;margin-top:2px;">
            Total <strong>${fmtNum(pelData.totalPelamar)}</strong> pelamar · <strong>${fmtNum(pelData.totalSubmit)}</strong> submit (${totalSubmitPct}%) · ${rows.length} instansi CPNS — <em>${escapeHtml(pelData.source)} (${escapeHtml(totalAsOfLabel)}${hasSeparateInstansiDate ? `; rincian instansi per ${escapeHtml(pelData.asOfLabel)}` : ''})</em>
          </span>
        </div>
        <div class="pill-toggle-group" role="group" aria-label="Urutkan statistik pelamar">
          <button type="button" class="pill-opt ${pelamarSortMode === 'pelamar_desc' ? 'active' : ''}" data-pel-sort="pelamar_desc">Pelamar Terbanyak</button>
          <button type="button" class="pill-opt ${pelamarSortMode === 'ratio_desc' ? 'active' : ''}" data-pel-sort="ratio_desc">Rasio Terketat</button>
          <button type="button" class="pill-opt ${pelamarSortMode === 'ratio_asc' ? 'active' : ''}" data-pel-sort="ratio_asc">Rasio Longgar</button>
        </div>
      </div>

      <div class="pelamar-comp-list">
        ${rows.map(r => {
          const valForBar = pelamarSortMode === 'pelamar_desc' ? r.pelamar : (r.rasio || 0);
          const pct = Math.max(1.5, (valForBar / maxBarVal) * 100);
          const ratioTone = getRatioTone(r.rasio);
          const ratioLbl = r.rasio != null ? fmtRatio(r.rasio) : '';
          return `
            <div class="bar-row clickable pelamar-comp-row" tabindex="0" role="button" data-jump-inst="${r.instIdx}" title="Lihat formasi ${escapeHtml(r.name)} di Jelajah">
              <div class="bar-meta pelamar-comp-meta">
                <span class="bar-name-with-logo">
                  ${renderInstansiLogo(r.instIdx, 24)}
                  <span class="bar-name" title="${escapeHtml(r.name)}">${escapeHtml(r.name)}</span>
                </span>
                <span class="pelamar-comp-nums mono">
                  <span><strong>${fmtNum(r.pelamar)}</strong> pelamar</span>
                  <span class="pelamar-sub-muted">· ${fmtNum(r.submit)} submit (${fmtPct(r.submitPct)}%)</span>
                  <span class="pelamar-sub-muted">· ${fmtNum(r.kebutuhan)} kursi</span>
                  ${ratioLbl ? `<span class="tag ${ratioTone}" style="font-size:10.5px;padding:1px 6px;" title="Rasio persaingan rata-rata 1 kursi : ${r.rasio.toFixed(2).replace('.', ',')} pelamar">${escapeHtml(ratioLbl)}</span>` : ''}
                </span>
              </div>
              <div class="bar-track">
                <div class="bar-fill ${pelamarSortMode === 'ratio_desc' ? 'amber' : (pelamarSortMode === 'ratio_asc' ? 'emerald' : '')}" style="width:${pct.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div style="margin-top:10px;font-size:11.5px;color:var(--ink-3);">
        ${escapeHtml(pelData.sourceNote || '')} Rasio <strong>1:X</strong> menunjukkan 1 kursi berbanding rata-rata X pelamar. Klik baris instansi untuk langsung membuka daftar formasinya di Jelajah.
      </div>
    </div>
  `;
}

function renderBars(items, unit, colorClass) {
  if (!items.length) return `<p style="color:var(--ink-3);font-size:13px;">Tidak ada data untuk kombinasi ini.</p>`;
  const maxVal = Math.max(1, ...items.map(x => x.val));
  return `
    <div class="bar-list">
      ${items.map(item => {
        const pct = Math.max(1.5, (item.val / maxVal) * 100);
        const clickable = item.attr ? 'clickable' : '';
        const a11yAttrs = item.attr ? `tabindex="0" role="button"` : '';
        return `
          <div class="bar-row ${clickable}" ${a11yAttrs} ${item.attr || ''}>
            <div class="bar-meta">
              ${item.logoHtml
                ? `<span class="bar-name-with-logo">${item.logoHtml}<span class="bar-name" title="${escapeHtml(item.label)}">${escapeHtml(item.label)}</span></span>`
                : `<span class="bar-name" title="${escapeHtml(item.label)}">${escapeHtml(item.label)}</span>`}
              <span class="bar-num">${fmtNum(item.val)} ${unit}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill ${colorClass}" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function formatInstansiChangeBadge(ic) {
  const delta = ic.rowsDelta !== undefined ? ic.rowsDelta : ic.formasi;
  const sign = delta > 0 ? '+' : '';
  const prefix = ic.baru ? 'Baru ' : (ic.hilang ? 'Dihapus ' : '');
  const tagClass = ic.hilang ? 'tag-rose' : (ic.baru ? 'tag-emerald' : '');
  const kebInfo = ic.kebutuhan != null ? ` · ${ic.kebutuhan > 0 ? '+' : ''}${fmtNum(ic.kebutuhan)} kursi` : '';
  const instIdx = store.dict?.instansi ? store.dict.instansi.indexOf(ic.instansi) : -1;
  if (instIdx >= 0) {
    return `<button type="button" class="tag ${tagClass}" style="cursor:pointer;" data-jump-inst="${instIdx}" title="Lihat formasi ${escapeHtml(ic.instansi)}">${escapeHtml(ic.instansi)} (${prefix}${sign}${fmtNum(delta)}${kebInfo}) →</button>`;
  }
  return `<span class="tag ${tagClass}">${escapeHtml(ic.instansi)} (${prefix}${sign}${fmtNum(delta)}${kebInfo})</span>`;
}

function renderUpdateHistory(upd) {
  if (!upd || !Array.isArray(upd.updates) || !upd.updates.length) return '';

  const recent = upd.updates.slice(0, 10);
  return `
    <div class="chart-card" id="riwayat">
      <div class="chart-card-head">
        <h2>Riwayat Pembaruan Data</h2>
        <span>Total ${fmtNum(upd.total || recent.length)} catatan sinkronisasi portal SSCASN (CPNS + PPPK)</span>
      </div>
      <div class="history-list">
        ${recent.map(u => {
          if (u.status === 'failed') {
            return `
              <div class="history-item">
                <div>
                  <div style="font-weight:700;font-size:13px;">${fmtDateTimeID(u.at)}</div>
                  <div style="font-size:12px;color:var(--rose-text);margin-top:2px;">
                    Sinkronisasi gagal diambil dari portal sumber (data sebelumnya dipertahankan).
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <span class="tag tag-rose">Gagal</span>
                </div>
              </div>
            `;
          }

          const deltaRows = u.rowsDelta || 0;
          const deltaKeb = u.kebutuhanDelta || 0;
          const instChanges = Array.isArray(u.instansiChanges) ? u.instansiChanges.slice(0, 6) : [];
          return `
            <div class="history-item">
              <div>
                <div style="font-weight:700;font-size:13px;">${fmtDateTimeID(u.at)}</div>
                <div style="font-size:12px;color:var(--ink-2);margin-top:2px;">
                  Total ${fmtNum(u.rows)} formasi · ${fmtNum(u.kebutuhan)} kursi · ${fmtNum(u.instansi)} instansi
                </div>
                ${instChanges.length ? `
                  <div class="tag-row" style="margin-top:6px;">
                    ${instChanges.map(formatInstansiChangeBadge).join('')}
                  </div>
                ` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${u.status === 'initial' ? '<span class="tag tag-blue">Data Awal</span>' : ''}
                ${deltaRows !== 0 ? `<span class="tag ${deltaRows > 0 ? 'tag-emerald' : 'tag-rose'} mono">${deltaRows > 0 ? '+' : ''}${fmtNum(deltaRows)} formasi</span>` : (u.status !== 'initial' ? '<span class="tag">Stabil</span>' : '')}
                ${deltaKeb !== 0 ? `<span class="tag tag-blue mono">${deltaKeb > 0 ? '+' : ''}${fmtNum(deltaKeb)} kursi</span>` : ''}
                ${u.tahapanChanged ? `<span class="tag tag-amber">Jadwal diperbarui</span>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function bindAnalitikShellEvents(root) {
  const jurIn = root.querySelector('#an-jur-search');
  if (jurIn) {
    jurIn.addEventListener('input', (e) => {
      jurPickerQuery = e.target.value;
      clearTimeout(jurPickerTimer);
      jurPickerTimer = setTimeout(() => {
        renderJurSuggestions(root, store.dict);
      }, 100);
    });
  }
}

function bindAnalitikBodyEvents(bodyBox) {
  const jurFilter = store.analitik.jurusanIdx !== '' ? [Number(store.analitik.jurusanIdx)] : [];

  bodyBox.querySelectorAll('[data-pel-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.pelSort;
      if (pelamarSortMode === next) return;
      pelamarSortMode = next;
      const root = document.getElementById('view-analitik');
      if (root) renderAnalitikDynamic(root);
    });
  });

  bindActivate(bodyBox, '[data-jump-inst]', el => store.jumpToExplorer({ instansi: el.dataset.jumpInst, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-jenis]', el => store.jumpToExplorer({ jenis: el.dataset.jumpJenis, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-metode]', el => store.jumpToExplorer({ metode: el.dataset.jumpMetode, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-akr]', el => store.jumpToExplorer({ akreditasi: el.dataset.jumpAkr, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-prov]', el => store.jumpToExplorer({ prov: el.dataset.jumpProv, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-gp]', el => store.jumpToExplorer({ gp: el.dataset.jumpGp, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-jab]', el => store.jumpToExplorer({ jab: el.dataset.jumpJab, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-q]', el => store.jumpToExplorer({ q: el.dataset.jumpQ, jurusan: jurFilter }));
  bindActivate(bodyBox, '[data-jump-jur]', el => store.jumpToExplorer({ jurusan: [Number(el.dataset.jumpJur)] }));
  bindActivate(bodyBox, '[data-jump-sal-min]', el => store.jumpToExplorer({
    minGaji: el.dataset.jumpSalMin || '',
    maxGaji: el.dataset.jumpSalMax || '',
    onlyWithSalary: true,
    jurusan: jurFilter
  }));
}

  Object.assign(window.CASNHub, {
    SALARY_BUCKETS,
    computeAnalitikSummary,
    renderUpdateHistory,
    renderAnalitik
  });
})();
