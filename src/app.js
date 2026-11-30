const FAVORITES_KEY = 'playdeck_favorites_v1';

const state = {
  games: [],
  activeCategory: 'all',
  searchQuery: '',
  currentGameId: null,
  favorites: new Set(),
  isLoading: true,
  errorMessage: '',
  publicPrefix: './',
  initialized: false,
};

const els = {
  navLinks: document.querySelectorAll('[data-nav-category]'),
  filterTabs: document.querySelectorAll('[data-category]'),
  randomBtn: document.getElementById('random-game-btn'),
  brandLink: document.getElementById('brand-link'),
  heroSection: document.getElementById('hero-section'),
  heroTitle: document.getElementById('hero-title'),
  heroDescription: document.getElementById('hero-description'),
  heroPlayBtn: document.getElementById('hero-play-btn'),
  heroControlsHint: document.getElementById('hero-controls-hint'),
  heroMediaTrigger: document.getElementById('hero-media-trigger'),
  heroImage: document.getElementById('hero-image'),
  theaterSection: document.getElementById('theater-section'),
  theaterTitle: document.getElementById('theater-title'),
  theaterSubtitle: document.getElementById('theater-subtitle'),
  theaterDescription: document.getElementById('theater-description'),
  iframeStage: document.getElementById('iframe-stage'),
  backToLibraryBtn: document.getElementById('back-to-library-btn'),
  favoriteTheaterBtn: document.getElementById('favorite-theater-btn'),
  favoriteTheaterLabel: document.getElementById('favorite-theater-label'),
  reloadGameBtn: document.getElementById('reload-game-btn'),
  fullscreenBtn: document.getElementById('fullscreen-btn'),
  searchInput: document.getElementById('search-input'),
  catalogStatus: document.getElementById('catalog-status'),
  gamesGrid: document.getElementById('games-grid'),
  footerGameCount: document.getElementById('footer-game-count'),
  clearDataBtn: document.getElementById('clear-data-btn'),
};

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.favorites = new Set(parsed);
      }
    }
  } catch {
    state.favorites = new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(state.favorites)));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Safely parses the <iframe> markup stored in games.json and builds a clean iframe element.
 */
function createIframeFromJsonString(iframeHtml, fallbackTitle) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(iframeHtml || '', 'text/html');
  const parsedIframe = doc.querySelector('iframe');

  if (!parsedIframe) {
    return null;
  }

  let src = (parsedIframe.getAttribute('src') || '').trim();
  if (!src || src.toLowerCase().startsWith('javascript:')) {
    return null;
  }

  if (src.startsWith('/games/')) {
    src = `.${src}`;
  }
  if (state.publicPrefix === './public/' && src.startsWith('./games/')) {
    src = `./public/${src.slice(2)}`;
  }

  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.title = parsedIframe.getAttribute('title') || fallbackTitle || 'Game Frame';
  iframe.setAttribute('allowfullscreen', '');
  iframe.setAttribute('allow', parsedIframe.getAttribute('allow') || 'fullscreen');
  const referrerPolicy = parsedIframe.getAttribute('referrerpolicy');
  if (referrerPolicy) {
    iframe.setAttribute('referrerpolicy', referrerPolicy);
  }
  const loading = parsedIframe.getAttribute('loading');
  if (loading) {
    iframe.setAttribute('loading', loading);
  }
  return iframe;
}

function getSvgFallbackMarkup(svgType, title) {
  if (svgType === 'skiing') {
    return `
      <div class="game-thumb-fallback">
        <svg width="84" height="64" viewBox="0 0 84 64" fill="none" aria-hidden="true">
          <path d="M8 52 L34 20 L48 34 L60 18 L76 52 Z" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
          <path d="M12 52 Q36 40 72 48" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="42" cy="24" r="5" fill="#F8FAFC"/>
          <path d="M34 32 L46 28 L52 36" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${escapeHtml(title)}</span>
      </div>
    `;
  }

  if (svgType === 'hopper') {
    return `
      <div class="game-thumb-fallback">
        <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
          <rect x="6" y="4" width="12" height="20" rx="2" fill="#334155"/>
          <rect x="6" y="36" width="12" height="16" rx="2" fill="#334155"/>
          <rect x="50" y="4" width="12" height="12" rx="2" fill="#334155"/>
          <rect x="50" y="28" width="12" height="24" rx="2" fill="#334155"/>
          <circle cx="32" cy="26" r="8" fill="#F59E0B"/>
          <path d="M20 26H24" stroke="#FBBF24" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
        <span>${escapeHtml(title)}</span>
      </div>
    `;
  }

  if (svgType === 'mines') {
    return `
      <div class="game-thumb-fallback">
        <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
          <rect x="10" y="4" width="14" height="14" rx="2" fill="#1E293B" stroke="#475569"/>
          <rect x="29" y="4" width="14" height="14" rx="2" fill="#1E293B" stroke="#475569"/>
          <rect x="48" y="4" width="14" height="14" rx="2" fill="#334155" stroke="#64748B"/>
          <rect x="10" y="21" width="14" height="14" rx="2" fill="#334155" stroke="#64748B"/>
          <rect x="29" y="21" width="14" height="14" rx="2" fill="#F59E0B" fill-opacity="0.2" stroke="#F59E0B"/>
          <circle cx="36" cy="28" r="3.5" fill="#F59E0B"/>
          <rect x="48" y="21" width="14" height="14" rx="2" fill="#1E293B" stroke="#475569"/>
          <rect x="10" y="38" width="14" height="14" rx="2" fill="#1E293B" stroke="#475569"/>
          <rect x="29" y="38" width="14" height="14" rx="2" fill="#1E293B" stroke="#475569"/>
          <rect x="48" y="38" width="14" height="14" rx="2" fill="#334155" stroke="#64748B"/>
        </svg>
        <span>${escapeHtml(title)}</span>
      </div>
    `;
  }

  return `
    <div class="game-thumb-fallback">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="2"/>
        <path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>
      </svg>
      <span>${escapeHtml(title)}</span>
    </div>
  `;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function getFilteredGames() {
  const query = state.searchQuery.trim().toLowerCase();

  return state.games.filter((game) => {
    const matchesCategory =
      state.activeCategory === 'all'
        ? true
        : state.activeCategory === 'Favorites'
          ? state.favorites.has(game.id)
          : game.category === state.activeCategory;

    if (!matchesCategory) {
      return false;
    }

    if (!query) {
      return true;
    }

    return (
      game.title.toLowerCase().includes(query) ||
      game.category.toLowerCase().includes(query) ||
      game.controls.toLowerCase().includes(query) ||
      game.description.toLowerCase().includes(query)
    );
  });
}

function syncCategoryControls() {
  els.filterTabs.forEach((tab) => {
    const isActive = tab.dataset.category === state.activeCategory;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });

  els.navLinks.forEach((link) => {
    const isActive = link.dataset.navCategory === state.activeCategory;
    link.classList.toggle('is-active', isActive);
  });
}

function setCategory(category) {
  state.activeCategory = category;
  syncCategoryControls();
  renderCatalog();
}

function toggleFavorite(gameId) {
  if (state.favorites.has(gameId)) {
    state.favorites.delete(gameId);
  } else {
    state.favorites.add(gameId);
  }
  saveFavorites();
  updateTheaterFavoriteButton();
  renderCatalog();
}

function updateTheaterFavoriteButton() {
  if (!state.currentGameId) return;
  const isFav = state.favorites.has(state.currentGameId);
  els.favoriteTheaterBtn.classList.toggle('is-favorited', isFav);
  els.favoriteTheaterBtn.setAttribute('aria-pressed', String(isFav));
  els.favoriteTheaterLabel.textContent = isFav ? 'Saved' : 'Save';
}

function launchGame(gameId) {
  const game = state.games.find((g) => g.id === gameId);
  if (!game) return;

  state.currentGameId = game.id;
  els.heroSection.classList.add('is-hidden');
  els.theaterSection.classList.remove('is-hidden');

  els.theaterTitle.textContent = game.title;
  els.theaterSubtitle.textContent = `${game.category} · ${game.controls}`;
  els.theaterDescription.textContent = game.description;

  updateTheaterFavoriteButton();
  mountGameIframe(game);
  renderCatalog();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function mountGameIframe(game) {
  els.iframeStage.innerHTML = '';
  const iframe = createIframeFromJsonString(game.iframe, game.title);

  if (!iframe) {
    els.iframeStage.innerHTML = `
      <div class="empty-state" style="height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;border:none;">
        <h2>Unable to load game frame</h2>
        <p>The iframe configuration for ${escapeHtml(game.title)} is invalid.</p>
      </div>
    `;
    return;
  }

  els.iframeStage.appendChild(iframe);
  iframe.addEventListener('load', () => {
    try {
      iframe.contentWindow?.focus();
    } catch {
      // Ignore cross-origin focus restrictions if external URLs are added later
    }
  });
}

function closeTheater() {
  state.currentGameId = null;
  els.iframeStage.innerHTML = '';
  els.theaterSection.classList.add('is-hidden');
  els.heroSection.classList.remove('is-hidden');
  renderCatalog();
}

function launchRandomGame() {
  if (!state.games.length) return;
  const pool =
    state.games.length > 1 && state.currentGameId
      ? state.games.filter((g) => g.id !== state.currentGameId)
      : state.games;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (picked) {
    launchGame(picked.id);
  }
}

function renderHero() {
  const featured = state.games.find((g) => g.featured) || state.games[0];
  if (!featured) {
    els.heroSection.classList.add('is-hidden');
    return;
  }

  if (!state.currentGameId) {
    els.heroSection.classList.remove('is-hidden');
  }

  els.heroTitle.textContent = featured.title;
  els.heroDescription.textContent = featured.description || '';
  els.heroPlayBtn.textContent = `Play ${featured.title}`;
  els.heroControlsHint.textContent = [featured.category, featured.controls].filter(Boolean).join(' · ');

  if (featured.thumbnail) {
    els.heroMediaTrigger.innerHTML = '';
    els.heroImage.src = featured.thumbnail;
    els.heroImage.alt = `${featured.title} cover artwork`;
    els.heroImage.classList.remove('is-hidden');
    els.heroMediaTrigger.appendChild(els.heroImage);
  } else {
    els.heroImage.removeAttribute('src');
    els.heroImage.classList.add('is-hidden');
    els.heroMediaTrigger.innerHTML = getSvgFallbackMarkup(featured.svgType, featured.title);
  }

  const triggerPlay = () => launchGame(featured.id);
  els.heroPlayBtn.onclick = triggerPlay;
  els.heroMediaTrigger.onclick = triggerPlay;
}

function renderCatalog() {
  if (state.isLoading) {
    els.catalogStatus.textContent = 'Loading games from games.json...';
    els.gamesGrid.innerHTML = '';
    return;
  }

  if (state.errorMessage) {
    els.catalogStatus.textContent = '';
    els.gamesGrid.innerHTML = `
      <div class="empty-state">
        <h2>Could not load games.json</h2>
        <p>${escapeHtml(state.errorMessage)}</p>
        <button type="button" class="btn-primary" id="retry-load-btn">Retry</button>
      </div>
    `;
    document.getElementById('retry-load-btn')?.addEventListener('click', initCatalog);
    return;
  }

  const filtered = getFilteredGames();
  els.footerGameCount.textContent = String(state.games.length);
  els.randomBtn.disabled = state.games.length === 0;

  if (state.games.length === 0) {
    els.catalogStatus.textContent = '0 games in catalog';
    els.gamesGrid.innerHTML = `
      <div class="empty-state">
        <h2>No games added yet</h2>
        <p>Add game objects with an iframe tag to games.json to display them here.</p>
      </div>
    `;
    return;
  }

  if (state.activeCategory === 'all' && !state.searchQuery.trim()) {
    els.catalogStatus.textContent = `Showing all ${filtered.length} games`;
  } else {
    els.catalogStatus.textContent = `Showing ${filtered.length} of ${state.games.length} games`;
  }

  if (filtered.length === 0) {
    const isFavEmpty = state.activeCategory === 'Favorites' && !state.searchQuery.trim();
    els.gamesGrid.innerHTML = `
      <div class="empty-state">
        <h2>${isFavEmpty ? 'No saved favorites yet' : 'No matching games found'}</h2>
        <p>${
          isFavEmpty
            ? 'Click the heart icon on any game card to save it here for quick access.'
            : 'Try clearing your search term or switching back to All Games.'
        }</p>
        <button type="button" class="btn-secondary" id="reset-filters-btn">Show All Games</button>
      </div>
    `;
    document.getElementById('reset-filters-btn')?.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      setCategory('all');
    });
    return;
  }

  els.gamesGrid.innerHTML = filtered
    .map((game) => {
      const isFav = state.favorites.has(game.id);
      const isPlaying = state.currentGameId === game.id;
      const thumbMarkup = game.thumbnail
        ? `<img src="${escapeHtml(game.thumbnail)}" alt="${escapeHtml(game.title)} cover art" referrerpolicy="no-referrer" loading="lazy" />`
        : getSvgFallbackMarkup(game.svgType, game.title);

      return `
        <article class="game-card${isPlaying ? ' is-playing' : ''}" data-game-id="${escapeHtml(game.id)}">
          <div class="game-thumb-wrap" data-launch-id="${escapeHtml(game.id)}" role="button" tabindex="0" aria-label="Play ${escapeHtml(game.title)}">
            ${thumbMarkup}
          </div>
          <div class="game-card-body">
            <div class="game-card-header">
              <h2 class="game-card-title">${escapeHtml(game.title)}</h2>
              <button
                type="button"
                class="game-fav-icon-btn${isFav ? ' is-favorited' : ''}"
                data-fav-id="${escapeHtml(game.id)}"
                aria-label="${isFav ? 'Remove from favorites' : 'Save to favorites'}"
                aria-pressed="${String(isFav)}"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </button>
            </div>
            <p class="game-card-meta">${escapeHtml(game.category)} · ${escapeHtml(game.controls)}</p>
            <p class="game-card-desc">${escapeHtml(game.description)}</p>
            <div class="game-card-footer">
              <button type="button" class="btn-primary game-play-btn" data-launch-id="${escapeHtml(game.id)}">
                ${isPlaying ? 'Playing Now' : 'Play Game'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  // Wire image fallback on load errors
  els.gamesGrid.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      const card = img.closest('.game-card');
      const id = card?.dataset.gameId;
      const game = state.games.find((g) => g.id === id);
      const wrap = img.parentElement;
      if (wrap && game) {
        wrap.innerHTML = getSvgFallbackMarkup(game.svgType, game.title);
      }
    });
  });
}

async function fetchJsonArray(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('games.json must contain an array of game entries.');
  }
  return data;
}

async function initCatalog() {
  state.isLoading = true;
  state.errorMessage = '';
  renderCatalog();

  try {
    let data;
    try {
      data = await fetchJsonArray('./games.json');
      state.publicPrefix = './';
    } catch {
      data = await fetchJsonArray('./public/games.json');
      state.publicPrefix = './public/';
    }
    state.games = data;
    state.isLoading = false;
    renderHero();
    renderCatalog();
  } catch (err) {
    state.isLoading = false;
    state.errorMessage = err instanceof Error ? err.message : 'Failed to fetch games.json';
    renderCatalog();
  }
}

function bindEvents() {
  els.navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const category = link.dataset.navCategory || 'all';
      if (state.currentGameId) {
        closeTheater();
      }
      setCategory(category);
    });
  });

  els.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setCategory(tab.dataset.category || 'all');
    });
  });

  els.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderCatalog();
  });

  els.gamesGrid.addEventListener('click', (e) => {
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      toggleFavorite(favBtn.dataset.favId);
      return;
    }

    const launchEl = e.target.closest('[data-launch-id]');
    if (launchEl) {
      launchGame(launchEl.dataset.launchId);
    }
  });

  els.gamesGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const thumb = e.target.closest('.game-thumb-wrap[data-launch-id]');
      if (thumb) {
        e.preventDefault();
        launchGame(thumb.dataset.launchId);
      }
    }
  });

  els.randomBtn.addEventListener('click', launchRandomGame);
  els.brandLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (state.currentGameId) {
      closeTheater();
    }
    setCategory('all');
  });

  els.backToLibraryBtn.addEventListener('click', closeTheater);

  els.favoriteTheaterBtn.addEventListener('click', () => {
    if (state.currentGameId) {
      toggleFavorite(state.currentGameId);
    }
  });

  els.reloadGameBtn.addEventListener('click', () => {
    const game = state.games.find((g) => g.id === state.currentGameId);
    if (game) {
      mountGameIframe(game);
    }
  });

  els.fullscreenBtn.addEventListener('click', () => {
    const target = els.iframeStage;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  });

  els.clearDataBtn.addEventListener('click', () => {
    state.favorites.clear();
    saveFavorites();
    updateTheaterFavoriteButton();
    renderCatalog();
  });
}

export function initApp() {
  if (state.initialized) return;
  state.initialized = true;
  loadFavorites();
  syncCategoryControls();
  bindEvents();
  initCatalog();
}
