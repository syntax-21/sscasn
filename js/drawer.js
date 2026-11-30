(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/drawer.js — Detail Slide-Over Drawer with Interactive Document Checklist & Related Timeline

  const { store, PROVINCES, renderInstansiLogo, escapeHtml, fmtNum, fmtSalaryFull, fmtDateID, showToast } = window.CASNHub;

let currentDrawerId = null;

function openDetailDrawer(id) {
  const row = store.rowMap.get(id);
  if (!row) return;
  currentDrawerId = id;
  document.getElementById('detail-backdrop').hidden = false;
  document.getElementById('detail-drawer').hidden = false;
  document.body.style.overflow = 'hidden';
  renderDetailDrawer();
}

function closeDetailDrawer() {
  currentDrawerId = null;
  document.getElementById('detail-backdrop').hidden = true;
  document.getElementById('detail-drawer').hidden = true;
  document.body.style.overflow = '';
}

function refreshDrawerIfOpen() {
  if (currentDrawerId) renderDetailDrawer();
}

function renderDetailDrawer() {
  const drawer = document.getElementById('detail-drawer');
  const r = store.rowMap.get(currentDrawerId);
  if (!drawer || !r) return;

  const dict = store.dict;
  const inst = dict.instansi[r.i] || '—';
  const jab = dict.jabatan[r.j] || '—';
  const loc = dict.lokasi[r.l] || '—';
  const prov = r._prov >= 0 ? PROVINCES[r._prov] : '';
  const eventName = dict.events[r.e]?.nama || 'Seleksi CASN 2026';
  const peng = dict.pengadaan[r.p] || '—';
  const jenis = dict.jenis[r.jf] || '—';
  const jobdesc = r.jd >= 0 ? dict.jobdesc[r.jd] : null;

  const isFav = store.favorites.has(r.id);
  const isCmp = store.compareIds.includes(r.id);

  // User matched jurusan & age check
  const matchedJurSet = new Set([
    ...(store.filters.jurusan || []),
    ...(store.profile.jurusan || [])
  ]);
  const userAge = store.profile.usia ? Number(store.profile.usia) : (store.filters.usia ? Number(store.filters.usia) : null);
  let ageBadge = '';
  if (userAge && r.u) {
    const ok = userAge >= r.u[0] && userAge <= r.u[1];
    ageBadge = ok
      ? `<span class="tag tag-emerald" style="margin-left:6px;">✓ Cocok (${userAge} th)</span>`
      : `<span class="tag tag-rose" style="margin-left:6px;">Di luar rentang (${userAge} th)</span>`;
  }

  // Interactive document checklist
  const reqs = Array.isArray(r.req) ? r.req : [];
  const checkedSet = new Set(store.checklists[r.id] || []);
  const checkedCount = reqs.filter(([reqIdx]) => checkedSet.has(reqIdx)).length;

  // Related jadwal tahapan
  const relatedRek = store.tahapan.find(t => t.rekrutmenId === r.r)
    || store.tahapan.find(t => t.instansi === inst && t.pengadaan === peng)
    || store.tahapan.find(t => t.instansi === inst);

  drawer.innerHTML = `
    <div class="drawer-header">
      <div style="min-width:0;">
        <div style="display:flex;align-items:center;gap:9px;margin-bottom:7px;">
          ${renderInstansiLogo(r.i, 36)}
          <span style="font-size:13px;font-weight:600;color:var(--ink-2);">${escapeHtml(inst)}</span>
        </div>
        <h2 id="drawer-title" style="margin:0;font-size:17px;font-weight:800;line-height:1.3;">${escapeHtml(jab)}</h2>
        <div style="margin-top:6px;font-size:12.5px;color:var(--ink-2);">${escapeHtml(loc)}${prov ? ` · <strong>${escapeHtml(prov)}</strong>` : ''}</div>
        <div class="tag-row" style="margin-top:8px;">
          <span class="tag tag-blue">${escapeHtml(peng)}</span>
          <span class="tag">${escapeHtml(jenis)}</span>
          <span class="tag">${escapeHtml(eventName)}</span>
          ${r.str ? `<span class="tag tag-rose">Wajib STR</span>` : `<span class="tag tag-emerald">Tanpa STR</span>`}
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
          <div class="drawer-kpi-val mono" style="color:${r.g ? 'var(--emerald-text)' : 'var(--ink-3)'};font-size:13.5px;">${fmtSalaryFull(r.g)}</div>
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

      ${jobdesc ? `
        <div class="drawer-section">
          <h3>Uraian Tugas</h3>
          <div class="jobdesc-box">${escapeHtml(jobdesc)}</div>
        </div>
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

      <div class="drawer-section">
        <h3>
          <span>Checklist Berkas Persyaratan</span>
          <span class="mono" style="color:var(--emerald-text);">${checkedCount}/${reqs.length} siap</span>
        </h3>
        ${reqs.length ? `
          <div class="req-list">
            ${reqs.map(([reqIdx, wajib]) => {
              const isChecked = checkedSet.has(reqIdx);
              const text = dict.persyaratan[reqIdx] || 'Persyaratan dokumen';
              return `
                <label class="req-item ${isChecked ? 'checked' : ''}">
                  <input type="checkbox" data-req-idx="${reqIdx}" ${isChecked ? 'checked' : ''}>
                  <div style="flex:1;">
                    <div style="margin-bottom:3px;">
                      <span class="tag ${wajib ? 'tag-rose' : 'tag-amber'}" style="font-size:10px;padding:1px 6px;">${wajib ? 'Wajib' : 'Kondisional / Opsional'}</span>
                    </div>
                    <div class="req-text">${escapeHtml(text)}</div>
                  </div>
                </label>
              `;
            }).join('')}
          </div>
        ` : `<div class="jobdesc-box" style="color:var(--ink-3);">Belum ada rincian berkas persyaratan di data ini.</div>`}
      </div>

      ${relatedRek ? `
        <div class="drawer-section">
          <h3>
            <span>Jadwal Terkait (${escapeHtml(relatedRek.instansi)})</span>
            <a href="#linimasa" id="drawer-go-tl" style="color:var(--accent-text);font-size:11.5px;text-transform:none;">Lihat semua →</a>
          </h3>
          <div class="jobdesc-box" style="display:flex;flex-direction:column;gap:7px;">
            ${relatedRek.tahapan.slice(0, 5).map(t => `
              <div style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;">
                <span style="font-weight:600;color:var(--ink);">${escapeHtml(t.nama)}</span>
                <span class="mono" style="color:var(--ink-3);white-space:nowrap;">${fmtDateID(t.mulai)} – ${fmtDateID(t.akhir)}</span>
              </div>
            `).join('')}
            ${relatedRek.tahapan.length > 5 ? `<div style="font-size:12px;color:var(--ink-3);">+${relatedRek.tahapan.length - 5} tahapan lainnya di menu Linimasa</div>` : ''}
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
      </div>
      <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener noreferrer" class="btn-primary-sm">
        Daftar SSCASN ↗
      </a>
    </div>
  `;

  drawer.querySelector('#drawer-close').onclick = closeDetailDrawer;
  drawer.querySelector('#drw-fav').onclick = () => store.toggleFavorite(r.id);
  drawer.querySelector('#drw-cmp').onclick = () => store.toggleCompare(r.id);
  drawer.querySelector('#drawer-go-tl')?.addEventListener('click', () => {
    store.linimasa.instansi = relatedRek.instansi;
    closeDetailDrawer();
  });
  drawer.querySelector('#drw-copy').onclick = async () => {
    const summary = [
      `Formasi CASN 2026 — ${jab}`,
      `Instansi: ${inst}`,
      `Lokasi: ${loc}`,
      `Pengadaan: ${peng} (${jenis})`,
      `Kebutuhan: ${r.n} kursi | Usia: ${r.u ? r.u[0] + '-' + r.u[1] + ' th' : '-'}`,
      `Gaji: ${fmtSalaryFull(r.g)}`,
      `Jenjang: ${r.gp || '-'}`,
      `Portal Resmi: https://sscasn.bkn.go.id/`
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      showToast('Ringkasan formasi disalin ke clipboard ✓');
    } catch {
      showToast('Gagal menyalin otomatis');
    }
  };
  drawer.querySelectorAll('input[data-req-idx]').forEach(cb => {
    cb.addEventListener('change', () => {
      store.toggleChecklist(r.id, Number(cb.dataset.reqIdx));
    });
  });
}

  Object.assign(window.CASNHub, { openDetailDrawer, closeDetailDrawer, refreshDrawerIfOpen });
})();
