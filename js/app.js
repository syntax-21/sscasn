(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/app.js — Entry point, Hash Router, Theme Controller, Global Shortcuts, PWA Registration

  const { store, DOC_CATEGORIES, loadAllData, escapeHtml, fmtDateTimeID, applyHashToState, getJelajahHash } = window.CASNHub;
  const { renderExplorer, openProfileModal, closeProfileModal, setMobileFilterOpen } = window.CASNHub;
  const { renderInstansiView } = window.CASNHub;
  const { openDetailDrawer, closeDetailDrawer, refreshDrawerIfOpen, openDocsModal, closeDocsModal } = window.CASNHub;
  const { renderAnalitik } = window.CASNHub;
  const { renderLinimasa } = window.CASNHub;
  const { renderCompareView, renderFavoritesView, renderCompareDock } = window.CASNHub;

const ROUTES = ['jelajah', 'instansi', 'analitik', 'linimasa', 'bandingkan', 'favorit'];
let pendingScrollId = null;

function updateTopbarUI() {
  document.querySelectorAll('[data-route]').forEach(el => {
    const isActive = el.dataset.route === store.route;
    el.classList.toggle('active', isActive);
    if (isActive) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });

  const favCount = store.loaded
    ? [...store.favorites].filter(id => store.rowMap.has(id)).length
    : store.favorites.size;
  const cmpCount = store.loaded
    ? store.compareIds.filter(id => store.rowMap.has(id)).length
    : store.compareIds.length;
  for (const id of ['badge-fav', 'mob-badge-fav']) {
    const el = document.getElementById(id);
    if (el) { el.textContent = favCount; el.hidden = favCount === 0; }
  }
  for (const id of ['badge-compare', 'mob-badge-compare']) {
    const el = document.getElementById(id);
    if (el) { el.textContent = cmpCount; el.hidden = cmpCount === 0; }
  }

  const profBtn = document.getElementById('btn-open-profile');
  const profLbl = document.getElementById('profile-btn-label');
  if (profBtn && profLbl) {
    const p = store.profile;
    const hasAny = (p.jurusan?.length > 0) || p.usia || p.minGaji || p.noToefl || (p.metode && p.metode !== 'all');
    profBtn.classList.toggle('has-profile', Boolean(hasAny && p.active));
    if (hasAny && p.active) {
      profLbl.textContent = p.jurusan?.length ? `Profil (${p.jurusan.length} jur)` : 'Profil Aktif';
    } else {
      profLbl.textContent = 'Profil Saya';
    }
  }

  const docsBtn = document.getElementById('btn-open-docs');
  const docsLbl = document.getElementById('docs-btn-label');
  if (docsBtn && docsLbl) {
    const cnt = store.globalDocs?.size || 0;
    docsBtn.classList.toggle('has-profile', cnt > 0);
    docsLbl.textContent = cnt > 0 ? `Berkas (${cnt}/${DOC_CATEGORIES.length})` : 'Berkas';
  }

  renderCompareDock();
}

function renderActiveRoute() {
  if (!store.loaded) return;
  if (!ROUTES.includes(store.route)) store.route = 'jelajah';

  ROUTES.forEach(r => {
    const sec = document.getElementById('view-' + r);
    if (sec) sec.hidden = r !== store.route;
  });

  updateTopbarUI();

  switch (store.route) {
    case 'jelajah': renderExplorer(); break;
    case 'instansi': renderInstansiView(); break;
    case 'analitik': renderAnalitik(); break;
    case 'linimasa': renderLinimasa(); break;
    case 'bandingkan': renderCompareView(); break;
    case 'favorit': renderFavoritesView(); break;
  }
}

function syncDrawerFromHash() {
  if (store.drawerId && store.rowMap.has(store.drawerId)) {
    openDetailDrawer(store.drawerId, { updateHash: false });
  } else {
    closeDetailDrawer({ updateHash: false });
  }
}

function initChromeEvents() {
  // Theme switcher (disable transient transitions during swap to avoid white button flash)
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const root = document.documentElement;
    const isDark = root.dataset.theme === 'dark';
    const next = isDark ? 'light' : 'dark';
    root.classList.add('theme-switching');
    root.dataset.theme = next;
    void root.offsetHeight;
    root.classList.remove('theme-switching');
    try { localStorage.setItem('casnhub:theme', next); } catch {}
  });

  // Profile & Docs modal buttons & backdrops
  document.getElementById('btn-open-profile')?.addEventListener('click', openProfileModal);
  document.getElementById('profile-backdrop')?.addEventListener('click', closeProfileModal);
  document.getElementById('btn-open-docs')?.addEventListener('click', openDocsModal);
  document.getElementById('docs-backdrop')?.addEventListener('click', closeDocsModal);

  // Detail drawer backdrop
  document.getElementById('detail-backdrop')?.addEventListener('click', () => closeDetailDrawer());

  // Footer history jump
  document.getElementById('footer-history-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (store.route === 'analitik') {
      document.getElementById('riwayat')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      pendingScrollId = 'riwayat';
      window.location.hash = '#analitik';
    }
  });

  // Preserve current Jelajah filters when clicking nav/brand links to #jelajah
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = typeof e.target?.closest === 'function' ? e.target.closest('a[href="#jelajah"]') : null;
    if (!link) return;
    e.preventDefault();
    const targetHash = getJelajahHash();
    if (window.location.hash === targetHash) {
      if (store.route !== 'jelajah') {
        store.route = 'jelajah';
      }
      renderActiveRoute();
    } else {
      window.location.hash = targetHash;
    }
  });

  // Global keyboard shortcuts (Escape closes topmost overlay only)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const docsModal = document.getElementById('docs-modal');
      if (docsModal && !docsModal.hidden) { closeDocsModal(); return; }
      const profileModal = document.getElementById('profile-modal');
      if (profileModal && !profileModal.hidden) { closeProfileModal(); return; }
      const sidebar = document.getElementById('filter-sidebar');
      if (sidebar && sidebar.classList.contains('mobile-open')) { setMobileFilterOpen(false); return; }
      const detailDrawer = document.getElementById('detail-drawer');
      if (detailDrawer && !detailDrawer.hidden) { closeDetailDrawer(); return; }
      return;
    }
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      if (store.route !== 'jelajah') window.location.hash = getJelajahHash();
      setTimeout(() => document.getElementById('exp-search')?.focus(), 40);
    }
  });

  window.addEventListener('hashchange', () => {
    const prevRoute = store.route;
    applyHashToState(window.location.hash);
    if (prevRoute !== store.route) {
      setMobileFilterOpen(false);
    }
    renderActiveRoute();
    syncDrawerFromHash();
    if (pendingScrollId) {
      const targetId = pendingScrollId;
      pendingScrollId = null;
      requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else if (prevRoute !== store.route) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  });

  store.subscribe(() => {
    renderActiveRoute();
    refreshDrawerIfOpen();
  });
}

function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const proto = window.location?.protocol || '';
  if (proto !== 'https:' && window.location?.hostname !== 'localhost' && window.location?.hostname !== '127.0.0.1') {
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

async function boot() {
  initChromeEvents();
  registerServiceWorker();
  try {
    applyHashToState(window.location.hash);
    await loadAllData();
    const loader = document.getElementById('global-loading');
    if (loader) loader.hidden = true;

    const footUpd = document.getElementById('footer-updated');
    if (footUpd) footUpd.textContent = 'Pembaruan: ' + fmtDateTimeID(store.fetchedAt);

    renderActiveRoute();
    syncDrawerFromHash();
  } catch (err) {
    const loader = document.getElementById('global-loading');
    if (loader) {
      loader.innerHTML = `
        <div class="empty-state" style="max-width:460px;">
          <h3>Gagal memuat data formasi</h3>
          <p>${escapeHtml(err.message)}. Pastikan file di folder <code>data/</code> tersedia.</p>
        </div>
      `;
    }
  }
}

boot();
})();
