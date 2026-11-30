(function () {
  'use strict';
  window.CASNHub = window.CASNHub || {};

// js/app.js — Entry point, Hash Router, Theme Controller, Global Shortcuts

  const { store, loadAllData, fmtDateTimeID } = window.CASNHub;
  const { renderExplorer, openProfileModal, closeProfileModal } = window.CASNHub;
  const { closeDetailDrawer, refreshDrawerIfOpen } = window.CASNHub;
  const { renderAnalitik } = window.CASNHub;
  const { renderLinimasa } = window.CASNHub;
  const { renderCompareView, renderFavoritesView, renderCompareDock } = window.CASNHub;

const ROUTES = ['jelajah', 'analitik', 'linimasa', 'bandingkan', 'favorit'];

function getHashRoute() {
  const clean = (window.location.hash || '#jelajah').replace(/^#/, '').split('?')[0].split('/')[0];
  return ROUTES.includes(clean) ? clean : 'jelajah';
}

function updateTopbarUI() {
  // Nav active states
  document.querySelectorAll('[data-route]').forEach(el => {
    el.classList.toggle('active', el.dataset.route === store.route);
  });

  // Badges
  const favCount = store.favorites.size;
  const cmpCount = store.compareIds.length;
  for (const id of ['badge-fav', 'mob-badge-fav']) {
    const el = document.getElementById(id);
    if (el) { el.textContent = favCount; el.hidden = favCount === 0; }
  }
  for (const id of ['badge-compare', 'mob-badge-compare']) {
    const el = document.getElementById(id);
    if (el) { el.textContent = cmpCount; el.hidden = cmpCount === 0; }
  }

  // Profile button pill state
  const profBtn = document.getElementById('btn-open-profile');
  const profLbl = document.getElementById('profile-btn-label');
  if (profBtn && profLbl) {
    const p = store.profile;
    const hasAny = (p.jurusan?.length > 0) || p.usia || p.minGaji;
    profBtn.classList.toggle('has-profile', Boolean(hasAny && p.active));
    if (hasAny && p.active) {
      profLbl.textContent = p.jurusan?.length ? `Profil (${p.jurusan.length} jur)` : 'Profil Aktif';
    } else {
      profLbl.textContent = 'Profil Saya';
    }
  }

  renderCompareDock();
}

function renderActiveRoute() {
  if (!store.loaded) return;
  store.route = getHashRoute();

  ROUTES.forEach(r => {
    const sec = document.getElementById('view-' + r);
    if (sec) sec.hidden = r !== store.route;
  });

  updateTopbarUI();

  switch (store.route) {
    case 'jelajah': renderExplorer(); break;
    case 'analitik': renderAnalitik(); break;
    case 'linimasa': renderLinimasa(); break;
    case 'bandingkan': renderCompareView(); break;
    case 'favorit': renderFavoritesView(); break;
  }
}

function initChromeEvents() {
  // Theme switcher
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    const next = isDark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('casnhub:theme', next); } catch {}
  });

  // Profile modal button & backdrop
  document.getElementById('btn-open-profile')?.addEventListener('click', openProfileModal);
  document.getElementById('profile-backdrop')?.addEventListener('click', closeProfileModal);

  // Detail drawer backdrop
  document.getElementById('detail-backdrop')?.addEventListener('click', closeDetailDrawer);

  // Footer history jump
  document.getElementById('footer-history-link')?.addEventListener('click', () => {
    setTimeout(() => {
      document.getElementById('riwayat')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDetailDrawer();
      closeProfileModal();
      return;
    }
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      if (store.route !== 'jelajah') window.location.hash = '#jelajah';
      setTimeout(() => document.getElementById('exp-search')?.focus(), 40);
    }
  });

  window.addEventListener('hashchange', () => {
    renderActiveRoute();
    window.scrollTo({ top: 0 });
  });

  store.subscribe(() => {
    renderActiveRoute();
    refreshDrawerIfOpen();
  });
}

async function boot() {
  initChromeEvents();
  try {
    await loadAllData();
    const loader = document.getElementById('global-loading');
    if (loader) loader.hidden = true;

    const footUpd = document.getElementById('footer-updated');
    if (footUpd) footUpd.textContent = 'Pembaruan: ' + fmtDateTimeID(store.fetchedAt);

    renderActiveRoute();
  } catch (err) {
    const loader = document.getElementById('global-loading');
    if (loader) {
      loader.innerHTML = `
        <div class="empty-state" style="max-width:460px;">
          <h3>Gagal memuat data formasi</h3>
          <p>${err.message}. Jika kamu membuka file langsung lewat <code>file://</code>, jalankan lewat server lokal atau deploy ke GitHub Pages.</p>
        </div>
      `;
    }
  }
}

boot();
})();
