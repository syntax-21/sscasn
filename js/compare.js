(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/compare.js — Side-by-Side Comparison Matrix, Floating Compare Dock, and Favorites with Notes + CSV Export

  const { store, PROVINCES, renderInstansiLogo, escapeHtml, fmtNum, fmtSalaryFull, fmtSalaryRange, showToast } = window.CASNHub;
  const { openDetailDrawer } = window.CASNHub;

function renderCompareDock() {
  const dock = document.getElementById('compare-dock');
  if (!dock) return;
  const count = store.compareIds.length;
  if (count === 0 || store.route === 'bandingkan') {
    dock.hidden = true;
    return;
  }
  dock.hidden = false;
  dock.innerHTML = `
    <span>${count}/4 formasi siap dibandingkan</span>
    <a href="#bandingkan" class="dock-go">Bandingkan sekarang →</a>
    <button type="button" class="dock-clear" id="dock-clear-btn">Hapus</button>
  `;
  dock.querySelector('#dock-clear-btn').onclick = () => store.clearCompare();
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
          <p>Pilih hingga 4 formasi dari halaman Jelajah untuk membandingkan gaji, kursi, usia, syarat STR, dan berkas secara berdampingan.</p>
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
      <div style="display:flex;gap:8px;">
        <a href="#jelajah" class="btn-outline">+ Tambah Formasi</a>
        <button type="button" class="btn-outline" id="cmp-clear-all" style="color:var(--rose-text);">Kosongkan</button>
      </div>
    </div>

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
                    <button type="button" class="btn-ghost" data-cmp-rm="${r.id}" style="color:var(--rose-text);padding:2px 6px;">Hapus ×</button>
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
                ${r._prov >= 0 ? `<div style="font-size:11.5px;color:var(--ink-3);margin-top:2px;">${escapeHtml(PROVINCES[r._prov])}</div>` : ''}
              </td>
            `).join('')}
          </tr>
          <tr>
            <td class="cmp-row-lbl">Pengadaan &amp; Jenis</td>
            ${items.map(r => `
              <td>
                <span class="tag tag-blue">${escapeHtml(dict.pengadaan[r.p])}</span>
                <span class="tag" style="margin-left:4px;">${escapeHtml(dict.jenis[r.jf])}</span>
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
            <td class="cmp-row-lbl">Persyaratan Berkas</td>
            ${items.map(r => {
              const total = r.req?.length || 0;
              const wajib = r.req ? r.req.filter(x => x[1]).length : 0;
              return `<td class="mono">${wajib} wajib / ${total} total berkas</td>`;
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
                <button type="button" class="btn-outline" style="height:32px;font-size:12px;" data-cmp-open="${r.id}">Lihat Detail &amp; Berkas</button>
              </td>
            `).join('')}
          </tr>
        </tbody>
      </table>
    </div>
  `;

  root.querySelector('#cmp-clear-all')?.addEventListener('click', () => store.clearCompare());
  root.querySelectorAll('[data-cmp-rm]').forEach(btn => {
    btn.onclick = () => store.toggleCompare(btn.dataset.cmpRm);
  });
  root.querySelectorAll('[data-cmp-open]').forEach(btn => {
    btn.onclick = () => openDetailDrawer(btn.dataset.cmpOpen);
  });
}

function renderFavoritesView() {
  const root = document.getElementById('view-favorit');
  if (!root || !store.loaded) return;

  const dict = store.dict;
  const items = [...store.favorites].map(id => store.rowMap.get(id)).filter(Boolean);

  if (!items.length) {
    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Formasi Favorit &amp; Catatan</h1>
          <p>Simpan formasi incaranmu, tulis catatan pribadi, pantau kelengkapan berkas, dan ekspor ke CSV.</p>
        </div>
      </div>
      <div class="empty-state">
        <h3>Belum ada formasi favorit</h3>
        <p>Tekan ikon bintang <strong>★</strong> pada formasi yang menarik perhatianmu saat menjelajah.</p>
        <a href="#jelajah" class="btn-primary">Mulai Jelajah Formasi</a>
      </div>
    `;
    return;
  }

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1>Formasi Favorit (${items.length})</h1>
        <p>Semua favorit, catatan pribadi, dan checklist berkas tersimpan aman di browser kamu.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn-primary-sm" id="fav-export-csv">↓ Ekspor ke CSV</button>
      </div>
    </div>

    <div class="cards-grid">
      ${items.map(r => {
        const inst = dict.instansi[r.i];
        const jab = dict.jabatan[r.j];
        const loc = dict.lokasi[r.l];
        const sal = fmtSalaryRange(r.g);
        const totalReq = r.req?.length || 0;
        const checkedSet = new Set(store.checklists[r.id] || []);
        const doneReq = r.req ? r.req.filter(([idx]) => checkedSet.has(idx)).length : 0;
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
                <button type="button" class="mini-act ${isCmp ? 'cmp-on' : ''}" data-fav-cmp="${r.id}" title="Bandingkan">⇄</button>
                <button type="button" class="mini-act fav-on" data-fav-rm="${r.id}" title="Hapus dari Favorit">★</button>
              </div>
            </div>

            <h3 class="f-title" style="cursor:pointer;" data-fav-open="${r.id}">${escapeHtml(jab)}</h3>
            <div class="f-loc">
              <span>${escapeHtml(loc)}</span>
            </div>

            <div class="tag-row">
              <span class="tag tag-blue">${escapeHtml(dict.pengadaan[r.p])}</span>
              <span class="tag mono">${fmtNum(r.n)} kursi</span>
              ${sal ? `<span class="tag tag-emerald mono">${sal}</span>` : ''}
              <span class="tag ${doneReq === totalReq && totalReq > 0 ? 'tag-emerald' : 'tag-amber'} mono">Berkas ${doneReq}/${totalReq}</span>
            </div>

            <div>
              <textarea class="fav-note-input" data-fav-note="${r.id}" placeholder="Tambahkan catatan pribadi (cth: syarat TOEFL, jarak rumah, prioritas #1)…">${escapeHtml(note)}</textarea>
            </div>

            <div class="f-card-foot">
              <button type="button" class="btn-outline" style="height:30px;font-size:12px;" data-fav-open="${r.id}">Detail &amp; Checklist Berkas</button>
              <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener noreferrer" class="btn-ghost" style="color:var(--accent-text);">SSCASN ↗</a>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;

  root.querySelectorAll('[data-fav-open]').forEach(el => {
    el.onclick = () => openDetailDrawer(el.dataset.favOpen);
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
  root.querySelector('#fav-export-csv')?.addEventListener('click', () => exportFavCSV(items, dict));
}

function exportFavCSV(items, dict) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = ['Instansi', 'Jabatan', 'Lokasi', 'Pengadaan', 'Jenis', 'Jenjang', 'Kursi', 'Gaji Min', 'Gaji Max', 'Usia Min', 'Usia Max', 'STR', 'Catatan'];
  const rows = items.map(r => [
    dict.instansi[r.i],
    dict.jabatan[r.j],
    dict.lokasi[r.l],
    dict.pengadaan[r.p],
    dict.jenis[r.jf],
    r.gp || '',
    r.n,
    r.g ? r.g[0] : '',
    r.g ? r.g[1] : '',
    r.u ? r.u[0] : '',
    r.u ? r.u[1] : '',
    r.str ? 'Ya' : 'Tidak',
    store.notes[r.id] || ''
  ].map(esc).join(','));

  const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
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

  Object.assign(window.CASNHub, { renderCompareDock, renderCompareView, renderFavoritesView });
})();
