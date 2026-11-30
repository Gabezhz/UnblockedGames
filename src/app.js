const FAVORITES_KEY = 'playdeck_favorites_v1';
const RECENT_KEY = 'playdeck_recent_v1';
const PLAYKOVO_API = 'https://playkovo.com/api/embed-games?format=json';
const PAGE_SIZE = 36;
const EMBED_TIMEOUT_MS = 10000;

const CATEGORY_ALIASES = {
  racing: ['racing', 'driving', 'car', 'drift', 'parking'],
  sports: ['sports', 'sport', 'football', 'soccer', 'golf', 'boxing'],
  arcade: ['arcade'],
  casual: ['casual', 'hypercasual', 'card'],
  action: ['action', 'shooting', 'shooter'],
  adventure: ['adventure', 'obby', 'escape', 'open world'],
  multiplayer: ['multiplayer', 'io', '2-player', 'board'],
  puzzle: ['puzzle', 'brain', 'logic', 'word'],
  simulation: ['simulation', 'simulator', 'lifestyle', 'flight'],
  strategy: ['strategy', 'tower-defense', 'board', 'cards'],
  stickman: ['stickman', 'platformer'],
  horror: ['horror'],
  skiing: ['skiing', 'ski', 'snowboard'],
};

const state = {
  games: [],
  activeCategory: 'all',
  searchQuery: '',
  sortOrder: 'default',
  visibleLimit: PAGE_SIZE,
  currentGameId: null,
  favorites: new Set(),
  recentIds: [],
  isLoading: true,
  errorMessage: '',
  publicPrefix: './',
  initialized: false,
  embedTimeoutId: null,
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
  iframeMount: document.getElementById('iframe-mount'),
  stageLoading: document.getElementById('stage-loading'),
  stageLoadingTitle: document.getElementById('stage-loading-title'),
  stageError: document.getElementById('stage-error'),
  stageErrorMsg: document.getElementById('stage-error-msg'),
  stageRetryBtn: document.getElementById('stage-retry-btn'),
  stageBackBtn: document.getElementById('stage-back-btn'),
  backToLibraryBtn: document.getElementById('back-to-library-btn'),
  favoriteTheaterBtn: document.getElementById('favorite-theater-btn'),
  favoriteTheaterLabel: document.getElementById('favorite-theater-label'),
  reloadGameBtn: document.getElementById('reload-game-btn'),
  fullscreenBtn: document.getElementById('fullscreen-btn'),
  recentSection: document.getElementById('recent-section'),
  recentGrid: document.getElementById('recent-grid'),
  clearRecentBtn: document.getElementById('clear-recent-btn'),
  popularSection: document.getElementById('popular-section'),
  popularGrid: document.getElementById('popular-grid'),
  searchInput: document.getElementById('search-input'),
  sortSelect: document.getElementById('sort-select'),
  catalogStatus: document.getElementById('catalog-status'),
  gamesGrid: document.getElementById('games-grid'),
  loadMoreWrap: document.getElementById('load-more-wrap'),
  loadMoreBtn: document.getElementById('load-more-btn'),
  toolbarControls: document.querySelector('.toolbar-controls'),
  creditsSection: document.getElementById('credits-section'),
  creditsBrowseBtn: document.getElementById('credits-browse-btn'),
  creditsSearchBtn: document.getElementById('credits-search-btn'),
  footerGameCount: document.getElementById('footer-game-count'),
  clearDataBtn: document.getElementById('clear-data-btn'),
};

function loadStoredLists() {
  try {
    const rawFav = localStorage.getItem(FAVORITES_KEY);
    if (rawFav) {
      const parsed = JSON.parse(rawFav);
      if (Array.isArray(parsed)) state.favorites = new Set(parsed);
    }
  } catch {
    state.favorites = new Set();
  }

  try {
    const rawRecent = localStorage.getItem(RECENT_KEY);
    if (rawRecent) {
      const parsed = JSON.parse(rawRecent);
      if (Array.isArray(parsed)) state.recentIds = parsed.slice(0, 8);
    }
  } catch {
    state.recentIds = [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(state.favorites)));
  } catch {
    // Ignore quota errors
  }
}

function recordRecent(gameId) {
  state.recentIds = [gameId, ...state.recentIds.filter((id) => id !== gameId)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(state.recentIds));
  } catch {
    // Ignore quota errors
  }
}

function clearEmbedTimer() {
  if (state.embedTimeoutId) {
    clearTimeout(state.embedTimeoutId);
    state.embedTimeoutId = null;
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

function createIframeFromJsonString(iframeHtml, fallbackTitle) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(iframeHtml || '', 'text/html');
  const parsedIframe = doc.querySelector('iframe');
  if (!parsedIframe) return null;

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
  iframe.setAttribute('allow', parsedIframe.getAttribute('allow') || 'fullscreen; autoplay; gamepad');

  const referrerPolicy = parsedIframe.getAttribute('referrerpolicy');
  if (referrerPolicy) iframe.setAttribute('referrerpolicy', referrerPolicy);
  iframe.setAttribute('loading', 'eager');
  return iframe;
}

function getSvgFallbackMarkup(svgType, title) {
  const safeTitle = escapeHtml(title);
  if (svgType === 'skiing') {
    return `
      <div class="game-thumb-fallback">
        <svg width="84" height="64" viewBox="0 0 84 64" fill="none" aria-hidden="true">
          <path d="M8 52 L34 20 L48 34 L60 18 L76 52 Z" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>
          <path d="M12 52 Q36 40 72 48" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="42" cy="24" r="5" fill="#F8FAFC"/>
          <path d="M34 32 L46 28 L52 36" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${safeTitle}</span>
      </div>
    `;
  }
  if (svgType === 'puzzle') {
    return `
      <div class="game-thumb-fallback">
        <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
          <rect x="12" y="8" width="20" height="20" rx="4" fill="#1E293B" stroke="#F59E0B" stroke-width="1.5"/>
          <rect x="40" y="8" width="20" height="20" rx="4" fill="#334155" stroke="#64748B" stroke-width="1.5"/>
          <rect x="12" y="34" width="20" height="16" rx="4" fill="#334155" stroke="#64748B" stroke-width="1.5"/>
          <rect x="40" y="34" width="20" height="16" rx="4" fill="#F59E0B"/>
        </svg>
        <span>${safeTitle}</span>
      </div>
    `;
  }
  if (svgType === 'strategy') {
    return `
      <div class="game-thumb-fallback">
        <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
          <polygon points="36,8 58,20 58,40 36,52 14,40 14,20" fill="#1E293B" stroke="#F59E0B" stroke-width="1.8"/>
          <circle cx="36" cy="30" r="7" fill="#F59E0B"/>
        </svg>
        <span>${safeTitle}</span>
      </div>
    `;
  }
  if (svgType === 'stickman') {
    return `
      <div class="game-thumb-fallback">
        <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
          <line x1="36" y1="6" x2="48" y2="20" stroke="#F59E0B" stroke-width="2" stroke-dasharray="3 2"/>
          <circle cx="28" cy="18" r="5" fill="#F8FAFC"/>
          <path d="M28 23 L32 34 L24 46 M32 34 L42 42 M26 27 L44 21" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${safeTitle}</span>
      </div>
    `;
  }
  return `
    <div class="game-thumb-fallback">
      <svg width="56" height="48" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="1.5" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="3"/>
        <path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>
      </svg>
      <span>${safeTitle}</span>
    </div>
  `;
}

function matchesCategoryFilter(game, category) {
  if (category === 'all') return true;
  if (category === 'favorites') return state.favorites.has(game.id);

  const cats = (game.categories || [game.category]).filter(Boolean).map((x) => String(x).toLowerCase());
  const tags = (game.tags || []).filter(Boolean).map((x) => String(x).toLowerCase());
  const values = [...cats, ...tags];
  const targetAliases = CATEGORY_ALIASES[category] || [category];
  return targetAliases.some((alias) => values.some((v) => v === alias || v.includes(alias)));
}

function getFilteredGames() {
  const query = state.searchQuery.trim().toLowerCase();

  const list = state.games.filter((game) => {
    if (!matchesCategoryFilter(game, state.activeCategory)) {
      return false;
    }
    if (!query) return true;

    const searchable = [
      game.title,
      game.provider,
      game.category,
      game.controls,
      game.description,
      ...(game.categories || []),
      ...(game.tags || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchable.includes(query);
  });

  if (state.sortOrder === 'az') {
    list.sort((a, b) => a.title.localeCompare(b.title));
  } else if (state.sortOrder === 'za') {
    list.sort((a, b) => b.title.localeCompare(a.title));
  }

  return list;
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
  state.visibleLimit = PAGE_SIZE;
  syncCategoryControls();
  renderHero();
  renderShelves();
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
  renderShelves();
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
  recordRecent(game.id);

  els.heroSection.classList.add('is-hidden');
  els.theaterSection.classList.remove('is-hidden');

  els.theaterTitle.textContent = game.title;
  els.theaterSubtitle.textContent = [game.category, game.provider, game.controls].filter(Boolean).join(' · ');
  els.theaterDescription.textContent = game.description || '';

  updateTheaterFavoriteButton();
  mountGameIframe(game);
  renderShelves();
  renderCatalog();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showStageError(message) {
  clearEmbedTimer();
  els.stageLoading.classList.add('is-hidden');
  els.stageErrorMsg.textContent = message;
  els.stageError.classList.remove('is-hidden');
}

function mountGameIframe(game) {
  clearEmbedTimer();
  els.iframeMount.innerHTML = '';
  els.stageError.classList.add('is-hidden');

  const iframe = createIframeFromJsonString(game.iframe, game.title);
  if (!iframe) {
    showStageError(`The iframe configuration for ${game.title} is invalid.`);
    return;
  }

  els.stageLoadingTitle.textContent = `Loading ${game.title}...`;
  els.stageLoading.classList.remove('is-hidden');

  const startMs = Date.now();

  state.embedTimeoutId = setTimeout(() => {
    showStageError(
      `${game.title} timed out after 10 seconds. The game host may be blocked by your network or refusing to load inside an iframe.`
    );
  }, EMBED_TIMEOUT_MS);

  iframe.addEventListener('load', () => {
    clearEmbedTimer();
    els.stageLoading.classList.add('is-hidden');

    // Detect instant same-origin / blocked error pages if accessible
    const elapsed = Date.now() - startMs;
    try {
      const doc = iframe.contentDocument;
      if (doc && doc.body && doc.body.innerText && /404|refused to connect|blocked/i.test(doc.body.innerText) && elapsed < 1500) {
        showStageError(`${game.title} returned an error page or blocked embedding.`);
        return;
      }
    } catch {
      // Cross-origin frame loaded normally
    }

    try {
      iframe.contentWindow?.focus();
    } catch {
      // Ignore cross-origin focus restriction
    }
  });

  iframe.addEventListener('error', () => {
    showStageError(`${game.title} could not be loaded. Its server or your network may block embedding.`);
  });

  els.iframeMount.appendChild(iframe);
}

function closeTheater() {
  clearEmbedTimer();
  state.currentGameId = null;
  els.iframeMount.innerHTML = '';
  els.stageLoading.classList.add('is-hidden');
  els.stageError.classList.add('is-hidden');
  els.theaterSection.classList.add('is-hidden');
  renderHero();
  renderShelves();
  renderCatalog();
}

function launchRandomGame() {
  if (!state.games.length) return;
  if (state.activeCategory === 'credits') {
    setCategory('all');
  }
  const pool =
    state.games.length > 1 && state.currentGameId
      ? state.games.filter((g) => g.id !== state.currentGameId)
      : state.games;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (picked) launchGame(picked.id);
}

function renderHero() {
  const featured = state.games.find((g) => g.featured) || state.games[0];
  if (!featured || state.currentGameId || state.activeCategory === 'credits') {
    els.heroSection.classList.add('is-hidden');
    return;
  }

  els.heroSection.classList.remove('is-hidden');
  els.heroTitle.textContent = featured.title;
  els.heroDescription.textContent = featured.description || '';
  els.heroPlayBtn.textContent = `Play ${featured.title}`;
  els.heroControlsHint.textContent = [featured.category, featured.provider, featured.controls].filter(Boolean).join(' · ');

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

function renderCardMarkup(game) {
  const isFav = state.favorites.has(game.id);
  const isPlaying = state.currentGameId === game.id;
  const thumbMarkup = game.thumbnail
    ? `<img src="${escapeHtml(game.thumbnail)}" alt="${escapeHtml(game.title)} cover art" referrerpolicy="no-referrer" loading="lazy" />`
    : getSvgFallbackMarkup(game.svgType, game.title);

  const metaLine = [game.category, game.provider].filter(Boolean).join(' · ');

  return `
    <article class="game-card${isPlaying ? ' is-playing' : ''}" data-game-id="${escapeHtml(game.id)}">
      <div class="game-thumb-wrap" data-launch-id="${escapeHtml(game.id)}" role="button" tabindex="0" aria-label="Play ${escapeHtml(game.title)}">
        ${thumbMarkup}
      </div>
      <div class="game-card-body">
        <div class="game-card-header">
          <h3 class="game-card-title">${escapeHtml(game.title)}</h3>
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
        <p class="game-card-meta">${escapeHtml(metaLine)}</p>
        <p class="game-card-desc">${escapeHtml(game.description)}</p>
        <div class="game-card-footer">
          <button type="button" class="btn-primary game-play-btn" data-launch-id="${escapeHtml(game.id)}">
            ${isPlaying ? 'Playing Now' : 'Play Game'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function attachImageFallbacks(container) {
  container.querySelectorAll('img').forEach((img) => {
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

function renderShelves() {
  if (state.isLoading || state.games.length === 0 || state.activeCategory === 'credits') {
    els.recentSection.classList.add('is-hidden');
    els.popularSection.classList.add('is-hidden');
    return;
  }

  const recentGames = state.recentIds
    .map((id) => state.games.find((g) => g.id === id))
    .filter(Boolean)
    .slice(0, 4);

  if (recentGames.length > 0 && !state.searchQuery.trim()) {
    els.recentSection.classList.remove('is-hidden');
    els.recentGrid.innerHTML = recentGames.map(renderCardMarkup).join('');
    attachImageFallbacks(els.recentGrid);
  } else {
    els.recentSection.classList.add('is-hidden');
  }

  const showPopular = state.activeCategory === 'all' && !state.searchQuery.trim() && !state.currentGameId;
  if (showPopular) {
    const popularGames = state.games.filter((g) => g.popular).slice(0, 8);
    if (popularGames.length > 0) {
      els.popularSection.classList.remove('is-hidden');
      els.popularGrid.innerHTML = popularGames.map(renderCardMarkup).join('');
      attachImageFallbacks(els.popularGrid);
      return;
    }
  }
  els.popularSection.classList.add('is-hidden');
}

function renderCatalog() {
  const isCredits = state.activeCategory === 'credits';
  els.creditsSection.classList.toggle('is-hidden', !isCredits);
  els.toolbarControls.classList.toggle('is-hidden', isCredits);
  els.catalogStatus.classList.toggle('is-hidden', isCredits);
  els.gamesGrid.classList.toggle('is-hidden', isCredits);

  if (isCredits) {
    els.loadMoreWrap.classList.add('is-hidden');
    els.footerGameCount.textContent = String(state.games.length);
    els.randomBtn.disabled = state.games.length === 0;
    return;
  }

  if (state.isLoading) {
    els.catalogStatus.textContent = 'Loading game library...';
    els.gamesGrid.innerHTML = '';
    els.loadMoreWrap.classList.add('is-hidden');
    return;
  }

  if (state.errorMessage) {
    els.catalogStatus.textContent = '';
    els.loadMoreWrap.classList.add('is-hidden');
    els.gamesGrid.innerHTML = `
      <div class="empty-state">
        <h2>Could not load games</h2>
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
    els.loadMoreWrap.classList.add('is-hidden');
    els.gamesGrid.innerHTML = `
      <div class="empty-state">
        <h2>No games added yet</h2>
        <p>Add game objects with an iframe tag to games.json to display them here.</p>
      </div>
    `;
    return;
  }

  if (filtered.length === 0) {
    els.loadMoreWrap.classList.add('is-hidden');
    const isFavEmpty = state.activeCategory === 'favorites' && !state.searchQuery.trim();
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

  const visibleSlice = filtered.slice(0, state.visibleLimit);
  const remaining = filtered.length - visibleSlice.length;

  els.catalogStatus.textContent = `Showing ${visibleSlice.length} of ${filtered.length} games (${state.games.length} total in library)`;
  els.gamesGrid.innerHTML = visibleSlice.map(renderCardMarkup).join('');
  attachImageFallbacks(els.gamesGrid);

  if (remaining > 0) {
    els.loadMoreWrap.classList.remove('is-hidden');
    els.loadMoreBtn.textContent = `Show More Games (${remaining} remaining)`;
  } else {
    els.loadMoreWrap.classList.add('is-hidden');
  }
}

async function fetchJsonArray(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('games.json must contain an array.');
  return data;
}

function formatCategoryLabel(raw) {
  if (!raw) return 'Arcade';
  const s = String(raw).trim().toLowerCase();
  if (s === 'racing' || s === 'driving' || s === 'drift') return 'Racing & Driving';
  if (s === 'sports' || s === 'football' || s === 'soccer') return 'Sports & Football';
  if (s === 'skiing') return 'Skiing';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function normalizePlayKovoGame(raw) {
  if (!raw || !raw.title || !raw.embedUrl) return null;
  let url;
  try {
    url = new URL(raw.embedUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || (url.hostname !== 'playkovo.com' && !url.hostname.endsWith('.playkovo.com'))) {
    return null;
  }

  const cats = Array.isArray(raw.categories) ? raw.categories : [];
  const tags = Array.isArray(raw.tags) ? raw.tags : [];
  const primaryCat = formatCategoryLabel(cats[0] || 'arcade');
  const firstControlLine = raw.controls ? String(raw.controls).split(/\r?\n/)[0].trim() : 'Keyboard / Mouse';

  return {
    id: `playkovo-${raw.slug || raw.id}`,
    title: String(raw.title),
    provider: 'PlayKovo',
    category: primaryCat,
    categories: cats,
    tags,
    controls: firstControlLine.length > 36 ? 'Keyboard / Mouse / Touch' : firstControlLine,
    description: String(raw.shortDescription || raw.description || ''),
    thumbnail: String(raw.thumbnailUrl || raw.coverUrl || ''),
    featured: false,
    popular: raw.slug === 'kingdom-realms-tower-defense' || raw.slug === 'drift-hunters-pro',
    iframe: `<iframe src="${escapeHtml(url.href)}" title="${escapeHtml(raw.title)}" loading="lazy" allow="fullscreen; autoplay; gamepad; pointer-lock" allowfullscreen></iframe>`,
  };
}

function extractCanonicalUrl(iframeHtml) {
  const m = String(iframeHtml || '').match(/src=["']([^"']+)["']/i);
  return m ? m[1].replace(/\/+$/, '').toLowerCase() : '';
}

function deduplicateGames(list) {
  const seenUrls = new Set();
  const seenIds = new Set();
  const out = [];

  for (const game of list) {
    if (!game || !game.id) continue;
    const url = extractCanonicalUrl(game.iframe);
    if (url && seenUrls.has(url)) continue;
    if (seenIds.has(game.id)) continue;
    if (url) seenUrls.add(url);
    seenIds.add(game.id);
    out.push(game);
  }
  return out;
}

async function fetchLocalGames() {
  try {
    const data = await fetchJsonArray('./games.json');
    state.publicPrefix = './';
    return data;
  } catch {
    const data = await fetchJsonArray('./public/games.json');
    state.publicPrefix = './public/';
    return data;
  }
}

async function fetchPlayKovoGames() {
  const response = await fetch(PLAYKOVO_API);
  if (!response.ok) throw new Error(`Feed unavailable (${response.status})`);
  const data = await response.json();
  const list = Array.isArray(data?.games) ? data.games : [];
  return list.map(normalizePlayKovoGame).filter(Boolean);
}

async function initCatalog() {
  state.isLoading = true;
  state.errorMessage = '';
  renderShelves();
  renderCatalog();

  const [localResult, playKovoResult] = await Promise.allSettled([
    fetchLocalGames(),
    fetchPlayKovoGames(),
  ]);

  const localGames = localResult.status === 'fulfilled' ? localResult.value : [];
  const playKovoGames = playKovoResult.status === 'fulfilled' ? playKovoResult.value : [];

  if (localResult.status === 'rejected' && playKovoResult.status === 'rejected') {
    state.isLoading = false;
    state.errorMessage = 'Could not load games.json or the PlayKovo game feed.';
    renderShelves();
    renderCatalog();
    return;
  }

  state.games = deduplicateGames([...localGames, ...playKovoGames]);
  state.isLoading = false;
  renderHero();
  renderShelves();
  renderCatalog();
}

function handleGridInteraction(container) {
  container.addEventListener('click', (e) => {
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

  container.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const thumb = e.target.closest('.game-thumb-wrap[data-launch-id]');
      if (thumb) {
        e.preventDefault();
        launchGame(thumb.dataset.launchId);
      }
    }
  });
}

function bindEvents() {
  els.navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const category = link.dataset.navCategory || 'all';
      if (state.currentGameId) closeTheater();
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
    state.visibleLimit = PAGE_SIZE;
    renderShelves();
    renderCatalog();
  });

  els.sortSelect.addEventListener('change', (e) => {
    state.sortOrder = e.target.value;
    state.visibleLimit = PAGE_SIZE;
    renderCatalog();
  });

  els.loadMoreBtn.addEventListener('click', () => {
    state.visibleLimit += PAGE_SIZE;
    renderCatalog();
  });

  handleGridInteraction(els.gamesGrid);
  handleGridInteraction(els.recentGrid);
  handleGridInteraction(els.popularGrid);

  els.randomBtn.addEventListener('click', launchRandomGame);
  els.brandLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (state.currentGameId) closeTheater();
    setCategory('all');
  });

  els.backToLibraryBtn.addEventListener('click', closeTheater);
  els.stageBackBtn.addEventListener('click', closeTheater);

  els.stageRetryBtn.addEventListener('click', () => {
    const game = state.games.find((g) => g.id === state.currentGameId);
    if (game) mountGameIframe(game);
  });

  els.favoriteTheaterBtn.addEventListener('click', () => {
    if (state.currentGameId) toggleFavorite(state.currentGameId);
  });

  els.reloadGameBtn.addEventListener('click', () => {
    const game = state.games.find((g) => g.id === state.currentGameId);
    if (game) mountGameIframe(game);
  });

  els.fullscreenBtn.addEventListener('click', () => {
    const target = els.iframeStage;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  });

  els.clearRecentBtn.addEventListener('click', () => {
    state.recentIds = [];
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // Ignore
    }
    renderShelves();
  });

  els.clearDataBtn.addEventListener('click', () => {
    state.favorites.clear();
    saveFavorites();
    updateTheaterFavoriteButton();
    renderShelves();
    renderCatalog();
  });

  els.creditsBrowseBtn.addEventListener('click', () => {
    setCategory('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.creditsSearchBtn.addEventListener('click', () => {
    setCategory('all');
    els.searchInput.focus();
  });
}

export function initApp() {
  if (state.initialized) return;
  state.initialized = true;
  loadStoredLists();
  syncCategoryControls();
  bindEvents();
  initCatalog();
}
