(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/analitik.js — Interactive Analytics Dashboard & Data Update History

  const { store, renderInstansiLogo, escapeHtml, fmtNum, fmtRpShort, fmtDateTimeID } = window.CASNHub;

let jurPickerQuery = '';

function renderAnalitik() {
  const root = document.getElementById('view-analitik');
  if (!root || !store.loaded) return;

  const dict = store.dict;
  const metric = store.analitik.metric; // 'kebutuhan' | 'formasi'
  const jurIdx = store.analitik.jurusanIdx;
  const isSlot = metric === 'kebutuhan';

  // Filter rows by chosen jurusan if selected
  const rows = jurIdx !== ''
    ? store.rows.filter(r => r.jur && r.jur.includes(Number(jurIdx)))
    : store.rows;

  const totalFormasi = rows.length;
  let totalKebutuhan = 0;
  let salCount = 0;
  let salSumMax = 0;
  const instSet = new Set();

  // Aggregations
  const byInst = new Map();
  const byPeng = new Map();
  const byJenis = new Map();
  const byGP = new Map();
  const byJab = new Map();
  const byJur = new Map();
  const salaryBuckets = [
    { label: '< Rp 3 jt', min: 0, max: 3_000_000, val: 0 },
    { label: 'Rp 3 – 5 jt', min: 3_000_000, max: 5_000_000, val: 0 },
    { label: 'Rp 5 – 7 jt', min: 5_000_000, max: 7_000_000, val: 0 },
    { label: 'Rp 7 – 10 jt', min: 7_000_000, max: 10_000_000, val: 0 },
    { label: 'Rp 10 – 15 jt', min: 10_000_000, max: 15_000_000, val: 0 },
    { label: '> Rp 15 jt', min: 15_000_000, max: Infinity, val: 0 }
  ];

  const add = (map, key, w) => map.set(key, (map.get(key) || 0) + w);

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const w = isSlot ? (r.n || 0) : 1;
    totalKebutuhan += r.n || 0;
    instSet.add(r.i);

    add(byInst, r.i, w);
    add(byPeng, r.p, w);
    add(byJenis, r.jf, w);
    add(byGP, r.gp || 'Tidak dicantumkan', w);
    add(byJab, r.j, w);

    if (r._gMax > 0) {
      salCount++;
      salSumMax += r._gMax;
      for (const b of salaryBuckets) {
        if (r._gMax >= b.min && r._gMax < b.max) {
          b.val += w;
          break;
        }
      }
    }

    if (jurIdx === '' && r.jur) {
      for (let k = 0; k < r.jur.length; k++) {
        add(byJur, r.jur[k], w);
      }
    }
  }

  const avgMaxSalary = salCount ? Math.round(salSumMax / salCount) : 0;
  const sortDesc = (entries) => entries.sort((a, b) => b[1] - a[1]);

  const topInst = sortDesc([...byInst.entries()]);
  const topPeng = sortDesc([...byPeng.entries()]);
  const topJenis = sortDesc([...byJenis.entries()]);
  const topGP = sortDesc([...byGP.entries()]).slice(0, 10);
  const topJab = sortDesc([...byJab.entries()]).slice(0, 12);
  const topJur = sortDesc([...byJur.entries()]).slice(0, 12);

  // Jurusan dropdown suggestions
  const jq = jurPickerQuery.trim().toLowerCase();
  const jurSuggestions = jq.length >= 2
    ? dict.jurusan.map((name, idx) => ({ name, idx })).filter(x => x.name.toLowerCase().includes(jq)).slice(0, 20)
    : [];

  const unitLabel = isSlot ? 'kursi' : 'formasi';

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1>Analitik Formasi CASN 2026</h1>
        <p>${jurIdx !== '' ? `Fokus jurusan: <strong>${escapeHtml(dict.jurusan[Number(jurIdx)])}</strong>` : 'Ringkasan distribusi kursi, instansi, jenjang, dan rentang gaji lintas pengadaan.'}</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <div class="pill-toggle-group" role="group" aria-label="Basis perhitungan">
          <button type="button" class="pill-opt ${isSlot ? 'active' : ''}" data-metric="kebutuhan">Hitung Kebutuhan Kursi</button>
          <button type="button" class="pill-opt ${!isSlot ? 'active' : ''}" data-metric="formasi">Hitung Jumlah Formasi</button>
        </div>
      </div>
    </div>

    <div class="chart-card" style="margin-bottom:16px;padding:14px 16px;">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
        <div style="flex:1;min-width:240px;">
          <label class="filter-label" for="an-jur-search" style="margin-bottom:4px;">Analisis khusus jurusanmu (opsional)</label>
          <input type="text" id="an-jur-search" class="input-control" value="${escapeHtml(jurPickerQuery)}" placeholder="Ketik jurusan (cth: S-1 Akuntansi, S-1 Teknik Informatika)…">
        </div>
        ${jurIdx !== '' ? `
          <div style="display:flex;align-items:center;gap:8px;padding-top:18px;">
            <span class="tag tag-emerald">${escapeHtml(dict.jurusan[Number(jurIdx)])}</span>
            <button type="button" class="btn-outline" style="height:32px;font-size:12px;" id="an-clear-jur">Reset Jurusan</button>
            <button type="button" class="btn-primary-sm" id="an-open-jur-exp">Lihat di Jelajah →</button>
          </div>
        ` : ''}
      </div>
      ${jurSuggestions.length ? `
        <div class="jur-picker-results" style="margin-top:8px;">
          ${jurSuggestions.map(x => `
            <button type="button" class="jur-picker-item" data-an-jur="${x.idx}">
              <span>${escapeHtml(x.name)}</span>
              <span>Analisis →</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
    </div>

    <div class="kpi-grid-4">
      <div class="kpi-card">
        <div class="kpi-card-label">Total Formasi</div>
        <div class="kpi-card-value">${fmtNum(totalFormasi)}</div>
        <div class="kpi-card-sub">Lowongan jabatan unik</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card-label">Total Kebutuhan</div>
        <div class="kpi-card-value" style="color:var(--accent-text);">${fmtNum(totalKebutuhan)}</div>
        <div class="kpi-card-sub">Total kuota kursi pelamar</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card-label">Rata-rata Gaji Maksimal</div>
        <div class="kpi-card-value" style="color:var(--emerald-text);">${avgMaxSalary ? fmtRpShort(avgMaxSalary) : '—'}</div>
        <div class="kpi-card-sub">Dari ${fmtNum(salCount)} formasi bergaji</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card-label">Instansi Membuka</div>
        <div class="kpi-card-value">${instSet.size}</div>
        <div class="kpi-card-sub">Kementerian &amp; lembaga</div>
      </div>
    </div>

    <div class="charts-grid">
      <div class="chart-card span-2">
        <div class="chart-card-head">
          <h2>Distribusi per Instansi</h2>
          <span>Klik baris untuk langsung memfilter di Jelajah</span>
        </div>
        ${renderBars(
          topInst.map(([idx, val]) => ({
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
          <h2>Jenis Pengadaan &amp; Formasi</h2>
          <span>Berdasarkan ${unitLabel}</span>
        </div>
        ${renderBars(
          topPeng.map(([idx, val]) => ({
            label: dict.pengadaan[idx],
            val,
            attr: `data-jump-peng="${idx}"`
          })),
          unitLabel,
          'emerald'
        )}
        <div style="height:16px;"></div>
        <div style="font-size:12px;font-weight:700;color:var(--ink-3);margin-bottom:8px;text-transform:uppercase;">Kategori Formasi</div>
        ${renderBars(
          topJenis.map(([idx, val]) => ({
            label: dict.jenis[idx],
            val,
            attr: `data-jump-jenis="${idx}"`
          })),
          unitLabel,
          'violet'
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Sebaran Gaji Maksimal</h2>
          <span>${fmtNum(salCount)} formasi dengan info gaji</span>
        </div>
        ${renderBars(
          salaryBuckets.map(b => ({ label: b.label, val: b.val })),
          unitLabel,
          'amber'
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Jenjang Pendidikan</h2>
          <span>Klik untuk jelajah</span>
        </div>
        ${renderBars(
          topGP.map(([gp, val]) => ({
            label: gp,
            val,
            attr: gp !== 'Tidak dicantumkan' ? `data-jump-gp="${escapeHtml(gp)}"` : ''
          })),
          unitLabel,
          ''
        )}
      </div>

      <div class="chart-card">
        <div class="chart-card-head">
          <h2>Top 12 Jabatan Terbanyak</h2>
          <span>Klik untuk cari jabatan</span>
        </div>
        ${renderBars(
          topJab.map(([idx, val]) => ({
            label: dict.jabatan[idx],
            val,
            attr: `data-jump-q="${escapeHtml(dict.jabatan[idx])}"`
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
            topJur.map(([idx, val]) => ({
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

    ${renderUpdateHistory()}
  `;

  bindAnalitikEvents(root);
}

function renderBars(items, unit, colorClass) {
  if (!items.length) return `<p style="color:var(--ink-3);font-size:13px;">Tidak ada data untuk kombinasi ini.</p>`;
  const maxVal = Math.max(1, ...items.map(x => x.val));
  return `
    <div class="bar-list">
      ${items.map(item => {
        const pct = Math.max(1.5, (item.val / maxVal) * 100);
        const clickable = item.attr ? 'clickable' : '';
        return `
          <div class="bar-row ${clickable}" ${item.attr || ''}>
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

function renderUpdateHistory() {
  const upd = store.updates;
  if (!upd || !Array.isArray(upd.updates) || !upd.updates.length) return '';

  const recent = upd.updates.slice(0, 10);
  return `
    <div class="chart-card" id="riwayat">
      <div class="chart-card-head">
        <h2>Riwayat Pembaruan Data</h2>
        <span>Total ${fmtNum(upd.total || recent.length)} catatan sinkronisasi</span>
      </div>
      <div class="history-list">
        ${recent.map(u => {
          const deltaRows = u.rowsDelta || 0;
          const deltaKeb = u.kebutuhanDelta || 0;
          const instChanges = Array.isArray(u.instansiChanges) ? u.instansiChanges.slice(0, 4) : [];
          return `
            <div class="history-item">
              <div>
                <div style="font-weight:700;font-size:13px;">${fmtDateTimeID(u.at)}</div>
                <div style="font-size:12px;color:var(--ink-2);margin-top:2px;">
                  Total ${fmtNum(u.rows)} formasi · ${fmtNum(u.kebutuhan)} kursi · ${u.instansi} instansi
                </div>
                ${instChanges.length ? `
                  <div class="tag-row" style="margin-top:6px;">
                    ${instChanges.map(ic => `
                      <span class="tag">${escapeHtml(ic.instansi)} (${ic.rowsDelta >= 0 ? '+' : ''}${fmtNum(ic.rowsDelta)})</span>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${deltaRows !== 0 ? `<span class="tag ${deltaRows > 0 ? 'tag-emerald' : 'tag-rose'} mono">${deltaRows > 0 ? '+' : ''}${fmtNum(deltaRows)} formasi</span>` : '<span class="tag">Stabil</span>'}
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

function bindAnalitikEvents(root) {
  root.querySelectorAll('[data-metric]').forEach(btn => {
    btn.onclick = () => {
      store.analitik.metric = btn.dataset.metric;
      renderAnalitik();
    };
  });

  const jurIn = root.querySelector('#an-jur-search');
  if (jurIn) {
    jurIn.addEventListener('input', (e) => {
      jurPickerQuery = e.target.value;
      renderAnalitik();
      const el = document.getElementById('an-jur-search');
      if (el) { el.focus(); el.setSelectionRange(jurPickerQuery.length, jurPickerQuery.length); }
    });
  }
  root.querySelectorAll('[data-an-jur]').forEach(btn => {
    btn.onclick = () => {
      store.analitik.jurusanIdx = btn.dataset.anJur;
      jurPickerQuery = '';
      renderAnalitik();
    };
  });
  root.querySelector('#an-clear-jur')?.addEventListener('click', () => {
    store.analitik.jurusanIdx = '';
    renderAnalitik();
  });
  root.querySelector('#an-open-jur-exp')?.addEventListener('click', () => {
    store.jumpToExplorer({ jurusan: [Number(store.analitik.jurusanIdx)] });
  });

  // Jump-to-explorer clicks
  root.querySelectorAll('[data-jump-inst]').forEach(el => {
    el.onclick = () => store.jumpToExplorer({ instansi: el.dataset.jumpInst });
  });
  root.querySelectorAll('[data-jump-peng]').forEach(el => {
    el.onclick = () => store.jumpToExplorer({ pengadaan: el.dataset.jumpPeng });
  });
  root.querySelectorAll('[data-jump-jenis]').forEach(el => {
    el.onclick = () => store.jumpToExplorer({ jenis: el.dataset.jumpJenis });
  });
  root.querySelectorAll('[data-jump-gp]').forEach(el => {
    el.onclick = () => store.jumpToExplorer({ gp: el.dataset.jumpGp });
  });
  root.querySelectorAll('[data-jump-q]').forEach(el => {
    el.onclick = () => store.jumpToExplorer({ q: el.dataset.jumpQ });
  });
  root.querySelectorAll('[data-jump-jur]').forEach(el => {
    el.onclick = () => store.jumpToExplorer({ jurusan: [Number(el.dataset.jumpJur)] });
  });
}

  Object.assign(window.CASNHub, { renderAnalitik });
})();
