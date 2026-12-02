(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/linimasa.js — Procurement Timeline, Live Status/Countdowns, and .ICS Calendar Export

  const {
    store, renderInstansiLogo, escapeHtml, normalizeExternalUrl, getRekMetode, getInstansiPortal,
    fmtDateID, parseDT, getStageStatus, syncHashFromState, showToast
  } = window.CASNHub;

let tlSearchTimer = null;

function formatIcsDate(str) {
  const d = parseDT(str);
  if (!d) return '';
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function slugifyId(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
}

function buildICS(events) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CASNHub//Linimasa CASN 2026//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  events.forEach((ev, i) => {
    const dtStart = formatIcsDate(ev.mulai);
    const dtEnd = formatIcsDate(ev.akhir);
    if (!dtStart || !dtEnd) return;

    const uidKey = ev.rekrutmenId ? `${ev.rekrutmenId}-${i}-${dtStart}` : `${slugifyId(ev.instansi)}-${i}-${dtStart}`;
    const summary = escapeIcsText(`${ev.nama} — ${ev.instansi}`);
    const linkUrl = normalizeExternalUrl(ev.link);
    const descParts = [`${ev.event || ''} (${ev.pengadaan || ''})`.trim()];
    if (linkUrl) descParts.push(`Pengumuman: ${linkUrl}`);
    const desc = escapeIcsText(descParts.join('\n'));

    lines.push(
      'BEGIN:VEVENT',
      `UID:casnhub-${uidKey}@casnhub`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      ...(linkUrl ? [`URL:${linkUrl}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      `DESCRIPTION:${escapeIcsText('Pengingat besok: ' + ev.nama + ' (' + ev.instansi + ')')}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function downloadICS(filename, events) {
  const icsContent = buildICS(events);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`File kalender ${filename} diunduh ✓`);
}

function getFilteredLinimasa(list, f, now) {
  return list.filter(rek => {
    if (f.event && rek.event !== f.event) return false;
    if (f.pengadaan && rek.pengadaan !== f.pengadaan) return false;
    if (f.instansi && rek.instansi !== f.instansi) return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      const hay = `${rek.instansi} ${rek.event} ${rek.pengadaan} ${rek.tahapan.map(t => t.nama).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.status !== 'all') {
      const hasMatch = rek.tahapan.some(t => getStageStatus(t.mulai, t.akhir, now).code === f.status);
      if (!hasMatch) return false;
    }
    return true;
  });
}

function renderLinimasa() {
  const root = document.getElementById('view-linimasa');
  if (!root || !store.loaded) return;

  const list = store.tahapan || [];
  const f = store.linimasa;

  if (!root.querySelector('#tl-shell')) {
    const events = [...new Set(list.map(x => x.event))].sort();
    const pengs = [...new Set(list.map(x => x.pengadaan))].sort();
    const insts = [...new Set(list.map(x => x.instansi))].sort();

    root.innerHTML = `
      <div id="tl-shell">
        <div class="section-header">
          <div>
            <h1>Linimasa Pengadaan CASN 2026</h1>
            <p>Pantau jadwal tahapan per seleksi &amp; instansi. Unduh langsung ke kalender HP/laptop (.ics) dengan pengingat H-1.</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-outline" id="tl-export-all-ics" style="height:36px;">
              📅 Export Semua Terfilter (.ics)
            </button>
            <div class="kpi-chip" style="min-width:auto;">
              <span class="kpi-chip-val" id="tl-count-val">0</span>
              <span class="kpi-chip-lbl">Jadwal Rekrutmen</span>
            </div>
          </div>
        </div>

        <div class="timeline-controls">
          <input type="search" id="tl-q" class="input-control" value="${escapeHtml(f.q)}" placeholder="Cari instansi atau tahapan…">
          <select id="tl-event" class="select-control">
            <option value="">Semua seleksi (${events.length})</option>
            ${events.map(e => `<option value="${escapeHtml(e)}" ${f.event === e ? 'selected' : ''}>${escapeHtml(e)}</option>`).join('')}
          </select>
          <select id="tl-peng" class="select-control">
            <option value="">Semua pengadaan (${pengs.length})</option>
            ${pengs.map(p => `<option value="${escapeHtml(p)}" ${f.pengadaan === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
          </select>
          <select id="tl-inst" class="select-control">
            <option value="">Semua instansi (${insts.length})</option>
            ${insts.map(i => `<option value="${escapeHtml(i)}" ${f.instansi === i ? 'selected' : ''}>${escapeHtml(i)}</option>`).join('')}
          </select>
          <select id="tl-status" class="select-control">
            <option value="all" ${f.status === 'all' ? 'selected' : ''}>Semua status</option>
            <option value="live" ${f.status === 'live' ? 'selected' : ''}>Sedang berlangsung</option>
            <option value="upcoming" ${f.status === 'upcoming' ? 'selected' : ''}>Akan datang</option>
            <option value="done" ${f.status === 'done' ? 'selected' : ''}>Selesai</option>
          </select>
        </div>

        <div id="tl-results-region"></div>
      </div>
    `;
    bindLinimasaShellEvents(root);
  } else {
    syncLinimasaControls(root, f);
  }

  renderLinimasaResults(root);
}

function syncLinimasaControls(root, f) {
  const qEl = root.querySelector('#tl-q');
  if (qEl && document.activeElement !== qEl && qEl.value !== f.q) qEl.value = f.q;
  const setVal = (sel, v) => { const el = root.querySelector(sel); if (el && el.value !== v) el.value = v; };
  setVal('#tl-event', f.event);
  setVal('#tl-peng', f.pengadaan);
  setVal('#tl-inst', f.instansi);
  setVal('#tl-status', f.status);
}

function renderLinimasaResults(root) {
  const list = store.tahapan || [];
  const f = store.linimasa;
  const now = new Date();
  const filtered = getFilteredLinimasa(list, f, now);

  const cntEl = root.querySelector('#tl-count-val');
  if (cntEl) cntEl.textContent = filtered.length;

  const expAllBtn = root.querySelector('#tl-export-all-ics');
  if (expAllBtn) expAllBtn.disabled = filtered.length === 0;

  const box = root.querySelector('#tl-results-region');
  if (!box) return;

  if (filtered.length === 0) {
    box.innerHTML = `
      <div class="empty-state">
        <h3>Jadwal tidak ditemukan</h3>
        <p>Ubah filter instansi, jenis pengadaan, atau status tahapan.</p>
        <button type="button" class="btn-primary" id="tl-reset">Reset Filter Linimasa</button>
      </div>
    `;
    box.querySelector('#tl-reset')?.addEventListener('click', () => {
      store.linimasa = { event: '', pengadaan: '', instansi: '', status: 'all', q: '' };
      syncHashFromState();
      renderLinimasa();
    });
    return;
  }

  box.innerHTML = `
    <div class="timeline-cards">
      ${filtered.map((rek, idx) => {
        const steps = rek.tahapan.map(t => ({ ...t, st: getStageStatus(t.mulai, t.akhir, now) }));
        const doneCount = steps.filter(s => s.st.code === 'done').length;
        const liveStep = steps.find(s => s.st.code === 'live');
        const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
        const instIdx = store.dict.instansi.indexOf(rek.instansi);
        const met = getRekMetode(rek);
        const portal = getInstansiPortal(instIdx >= 0 ? instIdx : rek.instansi);

        const visibleSteps = f.status === 'all'
          ? steps
          : steps.filter(s => s.st.code === f.status);

        return `
          <article class="tl-card">
            <div class="tl-card-head">
              <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                ${renderInstansiLogo(rek.instansi, 40)}
                <div style="min-width:0;">
                  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:4px;">
                    <span class="tag tag-blue">${escapeHtml(rek.pengadaan)}</span>
                    <span class="tag">${escapeHtml(rek.event)}</span>
                    <span class="tag ${met.tagClass}" title="${escapeHtml(met.catatan)}">${escapeHtml(met.label)}</span>
                    ${liveStep ? `<span class="tag tag-emerald">● Sedang: ${escapeHtml(liveStep.nama)}</span>` : ''}
                    ${instIdx < 0 ? `<span class="tag" title="Instansi ini belum memiliki lowongan di daftar formasi saat ini">Jadwal saja</span>` : ''}
                  </div>
                  <h2 style="margin:0;font-size:16px;font-weight:800;">${escapeHtml(rek.instansi)}</h2>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="mono" style="font-size:12px;color:var(--ink-3);">${doneCount}/${steps.length} selesai (${pct}%)</span>
                ${portal?.pdfs?.[0] ? `
                  <a href="${escapeHtml(portal.pdfs[0].downloadUrl || portal.pdfs[0].url)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:32px;font-size:12px;" title="${escapeHtml(portal.pdfs[0].title)}">
                    ${portal.pdfs[0].kind === 'drive_folder' ? '📁 Folder PDF ↗' : '↓ PDF'}
                  </a>
                ` : (portal?.casnUrl || portal?.portalUrl ? `
                  <a href="${escapeHtml(portal.casnUrl || portal.portalUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:32px;font-size:12px;">
                    🌐 Portal ↗
                  </a>
                ` : '')}
                ${instIdx >= 0 ? `
                  <button type="button" class="btn-outline" style="height:32px;font-size:12px;" data-tl-jump-inst="${instIdx}">
                    Lihat Formasi →
                  </button>
                ` : ''}
                <button type="button" class="btn-outline" style="height:32px;font-size:12px;" data-ics-rek="${idx}">
                  📅 Export (.ics)
                </button>
              </div>
            </div>
            <div class="tl-progress-bar">
              <div class="tl-progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="tl-steps">
              ${visibleSteps.map(s => {
                const linkUrl = normalizeExternalUrl(s.link);
                return `
                <div class="tl-step status-${s.st.code}">
                  <div class="tl-dot">${s.st.code === 'done' ? '<span style="font-size:10px;">✓</span>' : ''}</div>
                  <div>
                    <div class="tl-step-name">${escapeHtml(s.nama)}</div>
                    <div class="tl-step-date">${fmtDateID(s.mulai)} — ${fmtDateID(s.akhir)}</div>
                  </div>
                  <div class="tl-step-right">
                    ${s.st.code === 'live' ? `<span class="tag tag-blue">${escapeHtml(s.st.countdown)}</span>` : ''}
                    ${s.st.code === 'upcoming' ? `<span class="tag tag-amber">${escapeHtml(s.st.countdown)}</span>` : ''}
                    ${s.st.code === 'done' ? `<span class="tag">Selesai</span>` : ''}
                    ${linkUrl ? `<a href="${escapeHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:26px;padding:0 9px;font-size:11.5px;">Pengumuman ↗</a>` : ''}
                  </div>
                </div>
              `; }).join('')}
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;

  box.querySelectorAll('[data-tl-jump-inst]').forEach(btn => {
    btn.onclick = () => store.jumpToExplorer({ instansi: btn.dataset.tlJumpInst });
  });

  box.querySelectorAll('[data-ics-rek]').forEach(btn => {
    btn.onclick = () => {
      const rek = filtered[Number(btn.dataset.icsRek)];
      if (!rek) return;
      const slug = slugifyId(rek.instansi);
      downloadICS(`jadwal-${slug}-2026.ics`, rek.tahapan.map(t => ({
        ...t,
        rekrutmenId: rek.rekrutmenId,
        instansi: rek.instansi,
        event: rek.event,
        pengadaan: rek.pengadaan
      })));
    };
  });
}

function bindLinimasaShellEvents(root) {
  const f = () => store.linimasa;
  const qEl = root.querySelector('#tl-q');
  if (qEl) {
    qEl.addEventListener('input', (e) => {
      const val = e.target.value;
      clearTimeout(tlSearchTimer);
      tlSearchTimer = setTimeout(() => {
        f().q = val;
        syncHashFromState();
        renderLinimasaResults(root);
      }, 120);
    });
  }
  root.querySelector('#tl-event')?.addEventListener('change', (e) => {
    f().event = e.target.value; syncHashFromState(); renderLinimasaResults(root);
  });
  root.querySelector('#tl-peng')?.addEventListener('change', (e) => {
    f().pengadaan = e.target.value; syncHashFromState(); renderLinimasaResults(root);
  });
  root.querySelector('#tl-inst')?.addEventListener('change', (e) => {
    f().instansi = e.target.value; syncHashFromState(); renderLinimasaResults(root);
  });
  root.querySelector('#tl-status')?.addEventListener('change', (e) => {
    f().status = e.target.value; syncHashFromState(); renderLinimasaResults(root);
  });

  root.querySelector('#tl-export-all-ics')?.addEventListener('click', () => {
    const filtered = getFilteredLinimasa(store.tahapan || [], f(), new Date());
    if (!filtered.length) return;
    const allEvents = [];
    for (const rek of filtered) {
      for (const t of rek.tahapan) {
        allEvents.push({
          ...t,
          rekrutmenId: rek.rekrutmenId,
          instansi: rek.instansi,
          event: rek.event,
          pengadaan: rek.pengadaan
        });
      }
    }
    downloadICS('jadwal-casn-terfilter-2026.ics', allEvents);
  });
}

  Object.assign(window.CASNHub, { buildICS, escapeIcsText, renderLinimasa });
})();
