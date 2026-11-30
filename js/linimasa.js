(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/linimasa.js — Procurement Timeline, Live Status/Countdowns, and .ICS Calendar Export

  const { store, renderInstansiLogo, escapeHtml, fmtDateID, showToast } = window.CASNHub;

function parseDT(str) {
  if (!str) return null;
  const d = new Date(str.replace(' ', 'T') + '+07:00');
  return Number.isNaN(d.getTime()) ? null : d;
}

function getStageStatus(mulaiStr, akhirStr, now = new Date()) {
  const start = parseDT(mulaiStr);
  const end = parseDT(akhirStr);
  if (!start || !end) return { code: 'upcoming', label: 'Terjadwal', countdown: '' };

  const dayMs = 86_400_000;
  if (now > end) {
    return { code: 'done', label: 'Selesai', countdown: '' };
  }
  if (now >= start && now <= end) {
    const daysLeft = Math.max(0, Math.ceil((end - now) / dayMs));
    return {
      code: 'live',
      label: 'Berlangsung',
      countdown: daysLeft === 0 ? 'Berakhir hari ini' : `Sisa ${daysLeft} hari`
    };
  }
  const daysTo = Math.max(1, Math.ceil((start - now) / dayMs));
  return {
    code: 'upcoming',
    label: 'Akan Datang',
    countdown: `H-${daysTo}`
  };
}

function formatIcsDate(str) {
  const d = parseDT(str);
  if (!d) return '';
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function downloadICS(filename, events) {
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
    const summary = `${ev.nama} — ${ev.instansi}`.replace(/[,;]/g, ' ');
    const desc = `${ev.event} (${ev.pengadaan})${ev.link ? '\\nPengumuman: ' + ev.link : ''}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:casnhub-${Date.now()}-${i}@casnhub`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT'
    );
  });
  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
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

function renderLinimasa() {
  const root = document.getElementById('view-linimasa');
  if (!root || !store.loaded) return;

  const list = store.tahapan || [];
  const f = store.linimasa;
  const now = new Date();

  const events = [...new Set(list.map(x => x.event))].sort();
  const pengs = [...new Set(list.map(x => x.pengadaan))].sort();
  const insts = [...new Set(list.map(x => x.instansi))].sort();

  const filtered = list.filter(rek => {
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

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h1>Linimasa Pengadaan CASN 2026</h1>
        <p>Pantau jadwal tahapan per seleksi &amp; instansi. Unduh langsung ke kalender HP/laptop (.ics) agar tidak terlewat.</p>
      </div>
      <div class="kpi-chip" style="min-width:auto;">
        <span class="kpi-chip-val">${filtered.length}</span>
        <span class="kpi-chip-lbl">Jadwal Rekrutmen</span>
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

    ${filtered.length === 0 ? `
      <div class="empty-state">
        <h3>Jadwal tidak ditemukan</h3>
        <p>Ubah filter instansi, jenis pengadaan, atau status tahapan.</p>
        <button type="button" class="btn-primary" id="tl-reset">Reset Filter Linimasa</button>
      </div>
    ` : `
      <div class="timeline-cards">
        ${filtered.map((rek, idx) => {
          const steps = rek.tahapan.map(t => ({ ...t, st: getStageStatus(t.mulai, t.akhir, now) }));
          const doneCount = steps.filter(s => s.st.code === 'done').length;
          const liveStep = steps.find(s => s.st.code === 'live');
          const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;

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
                      ${liveStep ? `<span class="tag tag-emerald">● Sedang: ${escapeHtml(liveStep.nama)}</span>` : ''}
                    </div>
                    <h2 style="margin:0;font-size:16px;font-weight:800;">${escapeHtml(rek.instansi)}</h2>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="mono" style="font-size:12px;color:var(--ink-3);">${doneCount}/${steps.length} selesai (${pct}%)</span>
                  <button type="button" class="btn-outline" style="height:32px;font-size:12px;" data-ics-rek="${idx}">
                    📅 Export Kalender (.ics)
                  </button>
                </div>
              </div>
              <div class="tl-progress-bar">
                <div class="tl-progress-fill" style="width:${pct}%"></div>
              </div>
              <div class="tl-steps">
                ${visibleSteps.map(s => `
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
                      ${s.link ? `<a href="${escapeHtml(s.link)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:26px;padding:0 9px;font-size:11.5px;">Pengumuman ↗</a>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;

  // Bind controls
  const qEl = root.querySelector('#tl-q');
  if (qEl) {
    qEl.addEventListener('input', (e) => {
      f.q = e.target.value;
      renderLinimasa();
      const next = document.getElementById('tl-q');
      if (next) { next.focus(); next.setSelectionRange(f.q.length, f.q.length); }
    });
  }
  root.querySelector('#tl-event')?.addEventListener('change', (e) => { f.event = e.target.value; renderLinimasa(); });
  root.querySelector('#tl-peng')?.addEventListener('change', (e) => { f.pengadaan = e.target.value; renderLinimasa(); });
  root.querySelector('#tl-inst')?.addEventListener('change', (e) => { f.instansi = e.target.value; renderLinimasa(); });
  root.querySelector('#tl-status')?.addEventListener('change', (e) => { f.status = e.target.value; renderLinimasa(); });
  root.querySelector('#tl-reset')?.addEventListener('click', () => {
    store.linimasa = { event: '', pengadaan: '', instansi: '', status: 'all', q: '' };
    renderLinimasa();
  });

  root.querySelectorAll('[data-ics-rek]').forEach(btn => {
    btn.onclick = () => {
      const rek = filtered[Number(btn.dataset.icsRek)];
      if (!rek) return;
      const slug = rek.instansi.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 35);
      downloadICS(`jadwal-${slug}-2026.ics`, rek.tahapan.map(t => ({
        ...t,
        instansi: rek.instansi,
        event: rek.event,
        pengadaan: rek.pengadaan
      })));
    };
  });
}

  Object.assign(window.CASNHub, { renderLinimasa });
})();
