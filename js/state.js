(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/state.js — Central state, data loader, formatters, and localStorage persistence

const PROVINCES = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi',
  'Sumatera Selatan', 'Bengkulu', 'Lampung', 'Kep. Bangka Belitung', 'Kepulauan Riau',
  'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur',
  'Banten', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat',
  'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara',
  'Sulawesi Tengah', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Gorontalo', 'Sulawesi Barat',
  'Maluku', 'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Selatan',
  'Papua Tengah', 'Papua Pegunungan', 'Papua Barat Daya'
];

const BADGE_PALETTE = [
  '#2563eb', '#059669', '#7c3aed', '#d97706', '#0891b2',
  '#db2777', '#4f46e5', '#0d9488', '#ea580c', '#16a34a',
  '#9333ea', '#0284c7', '#be123c', '#0f766e', '#ca8a04',
  '#1d4ed8', '#15803d', '#6d28d9', '#b45309'
];

const INSTANSI_SHORT = {
  'Kementerian Sosial': 'KMS',
  'Badan Gizi Nasional': 'BGN',
  'Badan Pemeriksa Keuangan': 'BPK',
  'Badan Pengawasan Keuangan dan Pembangunan': 'BPKP',
  'Badan Pusat Statistik': 'BPS',
  'Badan Siber dan Sandi Negara': 'BSSN',
  'Kejaksaan Republik Indonesia': 'KJG',
  'Kementerian Agama': 'KMA',
  'Kementerian Hak Asasi Manusia': 'KHAM',
  'Kementerian Hukum': 'KMH',
  'Kementerian Kehutanan': 'KHT',
  'Kementerian Kelautan dan Perikanan': 'KKP',
  'Kementerian Keuangan': 'KMK',
  'Kementerian Koperasi': 'KOP',
  'Kementerian Luar Negeri': 'KML',
  'Kementerian Pertanian': 'KMT',
  'Kepolisian Negara': 'POL',
  'Mahkamah Agung RI': 'MA'
};

function getInstansiBadge(idx, name) {
  const color = BADGE_PALETTE[Math.abs(idx) % BADGE_PALETTE.length];
  let abbr = INSTANSI_SHORT[name];
  if (!abbr) {
    if (name.includes('BKKBN') || name.includes('Kependudukan')) {
      abbr = 'BKK';
    } else {
      const words = name.replace(/[^A-Za-z\s]/g, '').split(/\s+/).filter(w => w.length > 2);
      abbr = words.slice(0, 3).map(w => w[0]).join('').toUpperCase() || 'ASN';
    }
  }
  return { color, abbr };
}

function renderInstansiLogo(idxOrName, size = 34) {
  const dict = store.dict;
  let idx = -1;
  let name = '';
  if (typeof idxOrName === 'number') {
    idx = idxOrName;
    name = dict?.instansi?.[idx] || 'Instansi';
  } else {
    name = String(idxOrName || 'Instansi');
    idx = dict?.instansi ? dict.instansi.indexOf(name) : -1;
  }

  const badge = getInstansiBadge(idx >= 0 ? idx : name.length, name);
  const rawPath = idx >= 0 && dict?.instansiLogo ? dict.instansiLogo[idx] : null;
  const fontSize = Math.max(9, Math.round(size * 0.32));
  const radius = Math.max(6, Math.round(size * 0.26));

  if (rawPath) {
    const fname = rawPath.split('/').pop();
    return `<span class="inst-logo-tile" style="width:${size}px;height:${size}px;border-radius:${radius}px;"><img src="./assets/logo/${escapeHtml(fname)}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.hidden=false;"><span class="inst-mono" hidden style="width:100%;height:100%;font-size:${fontSize}px;border-radius:${radius - 2}px;background:${badge.color}">${escapeHtml(badge.abbr)}</span></span>`;
  }

  return `<span class="inst-mono" style="width:${size}px;height:${size}px;font-size:${fontSize}px;border-radius:${radius}px;background:${badge.color}">${escapeHtml(badge.abbr)}</span>`;
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const numFmt = new Intl.NumberFormat('id-ID');
function fmtNum(n) {
  return numFmt.format(Number(n) || 0);
}

function fmtRp(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return 'Rp ' + numFmt.format(Math.round(Number(n)));
}

function fmtRpShort(n) {
  if (n == null) return '—';
  const v = Number(n);
  if (v >= 1_000_000) {
    const jt = v / 1_000_000;
    return 'Rp ' + (Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')) + ' jt';
  }
  if (v >= 1_000) return 'Rp ' + Math.round(v / 1_000) + ' rb';
  return 'Rp ' + v;
}

function fmtSalaryRange(g) {
  if (!g || !Array.isArray(g)) return null;
  const [min, max] = g;
  if (min && max && min !== max) return `${fmtRpShort(min)} – ${fmtRpShort(max)}`;
  return fmtRpShort(min || max);
}

function fmtSalaryFull(g) {
  if (!g || !Array.isArray(g)) return 'Tidak dicantumkan di portal';
  const [min, max] = g;
  if (min && max && min !== max) return `${fmtRp(min)} – ${fmtRp(max)}`;
  return fmtRp(min || max);
}

function fmtDateTimeID(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }) + ' WIB';
}

function fmtDateID(str) {
  if (!str) return '—';
  const d = new Date(str.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// LocalStorage helpers
function loadLS(key, fallback) {
  try {
    const raw = localStorage.getItem('casnhub:' + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function saveLS(key, val) {
  try {
    localStorage.setItem('casnhub:' + key, JSON.stringify(val));
  } catch {}
}

const defaultFilters = () => ({
  q: '',
  event: '',
  pengadaan: '',
  jenis: '',
  instansi: '',
  prov: '',
  gp: '',
  jurusan: [],
  usia: '',
  minGaji: '',
  onlyWithSalary: false,
  strMode: 'all', // all | no | yes
  sort: 'salary_desc',
  viewMode: 'cards', // cards | table
  page: 1,
  pageSize: 30
});

const store = {
  loaded: false,
  fetchedAt: null,
  dict: null,
  lokasiInfo: [],
  rows: [],
  rowMap: new Map(),
  tahapan: [],
  updates: null,
  meta: null,
  totalKebutuhan: 0,
  jenjangList: [],

  // Persisted user data
  favorites: new Set(loadLS('favorites', [])),
  compareIds: loadLS('compareIds', []),
  profile: loadLS('profile', { active: false, usia: '', jurusan: [], minGaji: '' }),
  checklists: loadLS('checklists', {}),
  notes: loadLS('notes', {}),

  // UI state
  route: 'jelajah',
  filters: defaultFilters(),
  analitik: {
    metric: 'kebutuhan', // kebutuhan | formasi
    jurusanIdx: ''
  },
  linimasa: {
    event: '',
    pengadaan: '',
    instansi: '',
    status: 'all', // all | live | upcoming | done
    q: ''
  },
  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },
  notify(reason = 'update') {
    for (const fn of this.listeners) fn(reason);
  },

  toggleFavorite(id) {
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      showToast('Dihapus dari Favorit');
    } else {
      this.favorites.add(id);
      showToast('Disimpan ke Favorit ★');
    }
    saveLS('favorites', [...this.favorites]);
    this.notify('fav');
  },

  toggleCompare(id) {
    const idx = this.compareIds.indexOf(id);
    if (idx >= 0) {
      this.compareIds.splice(idx, 1);
      showToast('Dihapus dari daftar Bandingkan');
    } else {
      if (this.compareIds.length >= 4) {
        showToast('Maksimal 4 formasi untuk dibandingkan sekaligus');
        return;
      }
      this.compareIds.push(id);
      showToast(`Ditambahkan ke Bandingkan (${this.compareIds.length}/4)`);
    }
    saveLS('compareIds', this.compareIds);
    this.notify('compare');
  },

  clearCompare() {
    this.compareIds = [];
    saveLS('compareIds', []);
    this.notify('compare');
  },

  saveProfile(next) {
    this.profile = { ...this.profile, ...next };
    saveLS('profile', this.profile);
    this.filters.page = 1;
    this.notify('profile');
  },

  toggleChecklist(rowId, reqIdx) {
    const cur = new Set(this.checklists[rowId] || []);
    if (cur.has(reqIdx)) cur.delete(reqIdx);
    else cur.add(reqIdx);
    this.checklists[rowId] = [...cur];
    saveLS('checklists', this.checklists);
    this.notify('checklist');
  },

  setNote(rowId, text) {
    if (text && text.trim()) this.notes[rowId] = text;
    else delete this.notes[rowId];
    saveLS('notes', this.notes);
  },

  resetFilters() {
    const viewMode = this.filters.viewMode;
    this.filters = { ...defaultFilters(), viewMode };
    this.notify('filters');
  },

  jumpToExplorer(patch) {
    const viewMode = this.filters.viewMode;
    this.filters = { ...defaultFilters(), viewMode, ...patch, page: 1 };
    window.location.hash = '#jelajah';
    this.notify('filters');
  }
};

function showToast(msg) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s';
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

function loadDataScript(src, required = true) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => required ? reject(new Error('Gagal memuat ' + src)) : resolve(false);
    document.head.appendChild(s);
  });
}

async function loadAllData() {
  await Promise.all([
    window.__CASN_FORMASI__ ? Promise.resolve(true) : loadDataScript('./data/formasi.js', true),
    window.__CASN_TAHAPAN__ ? Promise.resolve(true) : loadDataScript('./data/tahapan.js', false),
    window.__CASN_UPDATES__ ? Promise.resolve(true) : loadDataScript('./data/updates.js', false)
  ]);

  const data = window.__CASN_FORMASI__;
  if (!data || !Array.isArray(data.rows)) throw new Error('Data formasi tidak ditemukan di ./data/formasi.js');

  store.fetchedAt = data.fetchedAt;
  store.dict = data.dict;
  store.lokasiInfo = data.lokasiInfo || [];

  const gpSet = new Set();
  let totalKeb = 0;

  const { instansi, jabatan, lokasi, pengadaan, jenis, events } = data.dict;

  store.rows = data.rows.map((r) => {
    totalKeb += r.n || 0;
    if (r.gp) gpSet.add(r.gp);
    const lInfo = store.lokasiInfo[r.l];
    const prov = lInfo && typeof lInfo.prov === 'number' && lInfo.prov >= 0 ? lInfo.prov : -1;
    const provName = prov >= 0 ? PROVINCES[prov] : '';
    const gMin = r.g ? (r.g[0] || 0) : 0;
    const gMax = r.g ? (r.g[1] || r.g[0] || 0) : 0;

    // Precompute lowercase searchable string for instant client filtering
    const searchStr = [
      jabatan[r.j] || '',
      instansi[r.i] || '',
      lokasi[r.l] || '',
      provName,
      pengadaan[r.p] || '',
      jenis[r.jf] || '',
      r.gp || '',
      events[r.e]?.nama || ''
    ].join(' ').toLowerCase();

    const enriched = {
      ...r,
      _prov: prov,
      _gMin: gMin,
      _gMax: gMax,
      _search: searchStr
    };
    store.rowMap.set(r.id, enriched);
    return enriched;
  });

  store.totalKebutuhan = totalKeb;
  store.jenjangList = [...gpSet].sort((a, b) => a.localeCompare(b, 'id'));

  if (window.__CASN_TAHAPAN__ && Array.isArray(window.__CASN_TAHAPAN__.rekrutmen)) {
    store.tahapan = window.__CASN_TAHAPAN__.rekrutmen;
  }
  if (window.__CASN_UPDATES__) {
    store.updates = window.__CASN_UPDATES__;
  }

  store.loaded = true;
}

function getFilteredRows() {
  const f = store.filters;
  const p = store.profile;
  const dict = store.dict;

  // Combine explicit filters with active profile
  const effJur = new Set(f.jurusan || []);
  if (p.active && Array.isArray(p.jurusan)) {
    for (const j of p.jurusan) effJur.add(j);
  }
  const effUsia = f.usia !== '' ? Number(f.usia) : (p.active && p.usia !== '' ? Number(p.usia) : null);
  const effMinGaji = f.minGaji !== '' ? Number(f.minGaji) : (p.active && p.minGaji !== '' ? Number(p.minGaji) : null);

  const tokens = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hasJurFilter = effJur.size > 0;

  const out = [];
  for (let idx = 0; idx < store.rows.length; idx++) {
    const r = store.rows[idx];
    if (f.event !== '' && r.e !== Number(f.event)) continue;
    if (f.pengadaan !== '' && r.p !== Number(f.pengadaan)) continue;
    if (f.jenis !== '' && r.jf !== Number(f.jenis)) continue;
    if (f.instansi !== '' && r.i !== Number(f.instansi)) continue;
    if (f.prov !== '' && r._prov !== Number(f.prov)) continue;
    if (f.gp !== '' && r.gp !== f.gp) continue;
    if (f.strMode === 'no' && r.str) continue;
    if (f.strMode === 'yes' && !r.str) continue;
    if (f.onlyWithSalary && !r.g) continue;

    if (effMinGaji != null && !Number.isNaN(effMinGaji) && effMinGaji > 0) {
      if (!r.g || r._gMax < effMinGaji) continue;
    }

    if (effUsia != null && !Number.isNaN(effUsia) && effUsia > 0) {
      if (r.u && (effUsia < r.u[0] || effUsia > r.u[1])) continue;
    }

    if (hasJurFilter) {
      if (!r.jur || r.jur.length === 0) continue;
      let hit = false;
      for (let k = 0; k < r.jur.length; k++) {
        if (effJur.has(r.jur[k])) { hit = true; break; }
      }
      if (!hit) continue;
    }

    if (tokens.length > 0) {
      let match = true;
      for (let t = 0; t < tokens.length; t++) {
        const tok = tokens[t];
        if (r._search.includes(tok)) continue;
        // Fallback: check jurusan names if query didn't match basic fields
        let jurHit = false;
        if (r.jur && r.jur.length > 0) {
          for (let k = 0; k < r.jur.length; k++) {
            if (dict.jurusan[r.jur[k]].toLowerCase().includes(tok)) {
              jurHit = true;
              break;
            }
          }
        }
        if (!jurHit) { match = false; break; }
      }
      if (!match) continue;
    }

    out.push(r);
  }

  // Sort
  const jab = dict.jabatan;
  switch (f.sort) {
    case 'salary_desc':
      out.sort((a, b) => (b._gMax - a._gMax) || (b.n - a.n));
      break;
    case 'salary_asc':
      out.sort((a, b) => {
        if (!a._gMin && !b._gMin) return b.n - a.n;
        if (!a._gMin) return 1;
        if (!b._gMin) return -1;
        return a._gMin - b._gMin;
      });
      break;
    case 'slots_desc':
      out.sort((a, b) => (b.n - a.n) || (b._gMax - a._gMax));
      break;
    case 'age_desc':
      out.sort((a, b) => ((b.u?.[1] || 0) - (a.u?.[1] || 0)) || (b.n - a.n));
      break;
    case 'name_asc':
      out.sort((a, b) => (jab[a.j] || '').localeCompare(jab[b.j] || '', 'id'));
      break;
  }

  return out;
}

  Object.assign(window.CASNHub, { PROVINCES, getInstansiBadge, renderInstansiLogo, escapeHtml, fmtNum, fmtRp, fmtRpShort, fmtSalaryRange, fmtSalaryFull, fmtDateTimeID, fmtDateID, defaultFilters, store, showToast, loadAllData, getFilteredRows });
})();
