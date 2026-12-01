import { EMBEDDED_GAMES } from './gamesData.js';

const FAVORITES_KEY = 'playdeck_favorites_v1';
const RECENT_KEY = 'playdeck_recent_v1';
const LOCAL_PROGRESS_KEY = 'studyexams_progress_v1';
const PAGE_SIZE = 36;
const EMBED_TIMEOUT_MS = 10000;

let firebaseModulePromise = null;
function getFirebase() {
  if (firebaseModulePromise) return firebaseModulePromise;

  const tryResolve = async () => {
    if (typeof window !== 'undefined' && typeof window.__PLAYDECK_GET_FIREBASE__ === 'function') {
      return window.__PLAYDECK_GET_FIREBASE__();
    }
    // Wait briefly for module script main.js to register window.__PLAYDECK_GET_FIREBASE__
    if (typeof window !== 'undefined') {
      await new Promise((resolve) => {
        if (typeof window.__PLAYDECK_GET_FIREBASE__ === 'function') {
          resolve();
          return;
        }
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          window.removeEventListener('playdeck:firebase-ready', finish);
          resolve();
        };
        window.addEventListener('playdeck:firebase-ready', finish);
        setTimeout(finish, 1200);
      });
      if (typeof window.__PLAYDECK_GET_FIREBASE__ === 'function') {
        return window.__PLAYDECK_GET_FIREBASE__();
      }
    }
    const devFbPath = '/src/firebase.js';
    return import(/* @vite-ignore */ devFbPath);
  };

  firebaseModulePromise = tryResolve().catch((err) => {
    console.error('Firebase module load warning:', err);
    firebaseModulePromise = null;
    return null;
  });

  return firebaseModulePromise;
}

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

const STATUS_LABELS = {
  playing: 'Playing',
  completed: 'Completed',
  paused: 'Paused',
  wishlist: 'Want to Play',
};

const THEMES = [
  { id: 'amber', name: 'Obsidian Amber', sub: 'Study Focus', canvas: '#0b111e', surface: '#131c2e', color: '#f59e0b' },
  { id: 'emerald', name: 'Forest Terminal', sub: 'Deep Spruce', canvas: '#07130f', surface: '#0f221b', color: '#10b981' },
  { id: 'cyan', name: 'Arctic Cyan', sub: 'Oceanic Slate', canvas: '#071219', surface: '#0e1f2b', color: '#06b6d4' },
  { id: 'rose', name: 'Dusk Velvet', sub: 'Warm Charcoal', canvas: '#140c13', surface: '#211420', color: '#fb7185' },
  { id: 'violet', name: 'Midnight Indigo', sub: 'Deep Twilight', canvas: '#0c0a1c', surface: '#161330', color: '#8b5cf6' },
  { id: 'sapphire', name: 'Executive Cobalt', sub: 'Steel Midnight', canvas: '#081020', surface: '#111d35', color: '#3b82f6' },
  { id: 'crimson', name: 'Carbon Crimson', sub: 'Dark Graphite', canvas: '#130b0d', surface: '#201316', color: '#ef4444' },
  { id: 'slate', name: 'Stealth Mono', sub: 'Pure Graphite', canvas: '#0c0e12', surface: '#171a21', color: '#cbd5e1' },
];

const CLOAK_PRESETS = {
  docs: {
    name: 'Google Docs',
    title: 'Untitled document - Google Docs',
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%232196F3' d='M37 45H11c-2.2 0-4-1.8-4-4V7c0-2.2 1.8-4 4-4h18l12 12v26c0 2.2-1.8 4-4 4z'/%3E%3Cpath fill='%23E1F5FE' d='M30 15V3l12 12z'/%3E%3Cpath fill='%23FFF' d='M15 23h18v2H15zm0 6h18v2H15zm0 6h12v2H15z'/%3E%3C/svg%3E",
  },
  classroom: {
    name: 'Google Classroom',
    title: 'Classes - Google Classroom',
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%2343A047' d='M42 39c0 1.7-1.3 3-3 3H9c-1.7 0-3-1.3-3-3V9c0-1.7 1.3-3 3-3h30c1.7 0 3 1.3 3 3v30z'/%3E%3Cpath fill='%23FFF' d='M24 16c2.8 0 5 2.2 5 5s-2.2 5-5 5-5-2.2-5-5 2.2-5 5-5zm-9 16c0-3 6-4.5 9-4.5s9 1.5 9 4.5v2H15v-2z'/%3E%3C/svg%3E",
  },
  canvas: {
    name: 'Canvas LMS',
    title: 'Dashboard - Canvas',
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Ccircle cx='24' cy='24' r='20' fill='%23E03A3E'/%3E%3Ccircle cx='24' cy='24' r='8' fill='%23FFF'/%3E%3C/svg%3E",
  },
  desmos: {
    name: 'Desmos Calculator',
    title: 'Desmos | Graphing Calculator',
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='8' fill='%232E7D32'/%3E%3Cpath d='M14 24c4-10 8-10 12 0s8 10 12 0' stroke='%23FFF' stroke-width='4' fill='none'/%3E%3C/svg%3E",
  },
  drive: {
    name: 'Google Drive',
    title: 'My Drive - Google Drive',
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%23FFC107' d='M17 6h14l11 19H28z'/%3E%3Cpath fill='%232196F3' d='M6 38l7-12 15-26L21 6z'/%3E%3Cpath fill='%234CAF50' d='M28 25l7 13H13l-7-13z'/%3E%3C/svg%3E",
  },
  default: {
    name: 'StudyExams',
    title: 'StudyExams — Practice Quizzes & Study Breaks',
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23f59e0b'%3E%3Cpath d='M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm0 15.5l-7-3.82V18l7 3.82 7-3.82v-3.32l-7 3.82z'/%3E%3C/svg%3E",
  },
};

const panicState = {
  key: '`',
  url: 'https://www.google.com',
  isRecording: false,
};

const state = {
  games: [],
  activeCategory: 'all',
  progressFilter: 'all',
  searchQuery: '',
  creditsSearchQuery: '',
  sortOrder: 'default',
  visibleLimit: PAGE_SIZE,
  currentGameId: null,
  heroIndex: 0,
  cinemaWide: false,
  stageFullscreen: false,
  favorites: new Set(),
  recentIds: [],
  progressMap: new Map(),
  friends: [],
  chats: [],
  activeChatId: null,
  messages: [],
  unsubFriends: null,
  unsubChats: null,
  unsubMessages: null,
  user: null,
  userProfile: null,
  unsubProfile: null,
  unsubProgress: null,
  isLoading: false,
  errorMessage: '',
  publicPrefix: './',
  initialized: false,
  authSyncStarted: false,
  embedTimeoutId: null,
  sessionStartMs: null,
  sessionTimerId: null,
};

function queryEls() {
  return {
    navLinks: document.querySelectorAll('[data-nav-category]'),
    filterTabs: document.querySelectorAll('[data-category]'),
    progressFilterTabs: document.querySelectorAll('[data-progress-filter]'),
    authModalOpenBtn: document.getElementById('auth-modal-open-btn'),
    topbarUserAvatar: document.getElementById('topbar-user-avatar'),
    authBtnLabel: document.getElementById('auth-btn-label'),
    authModal: document.getElementById('auth-modal'),
    authModalCloseBtn: document.getElementById('auth-modal-close-btn'),
    modalGoogleSigninBtn: document.getElementById('modal-google-signin-btn'),
    modalGoogleSigninLabel: document.getElementById('modal-google-signin-label'),
    authNewtabWrap: document.getElementById('auth-newtab-wrap'),
    authOpenNewtabLink: document.getElementById('auth-open-newtab-link'),
    authContinueLocalBtn: document.getElementById('auth-continue-local-btn'),
    modalAuthError: document.getElementById('modal-auth-error'),
    accountModal: document.getElementById('account-modal'),
    openProgressBtn: document.getElementById('open-progress-btn'),
    accountModalCloseBtn: document.getElementById('account-modal-close-btn'),
    socialModal: document.getElementById('social-modal'),
    openSocialBtn: document.getElementById('open-social-btn'),
    socialModalCloseBtn: document.getElementById('social-modal-close-btn'),
    socialMyUidBar: document.getElementById('social-my-uid-bar'),
    socialUidCode: document.getElementById('social-uid-code'),
    socialCopyUidBtn: document.getElementById('social-copy-uid-btn'),
    settingsModal: document.getElementById('settings-modal'),
    openSettingsModalBtn: document.getElementById('open-settings-modal-btn'),
    openSettingsFooterBtn: document.getElementById('open-settings-footer-btn'),
    settingsModalCloseBtn: document.getElementById('settings-modal-close-btn'),
    settingsTabBtns: document.querySelectorAll('[data-settings-tab]'),
    settingsPanes: document.querySelectorAll('[data-settings-pane]'),
    settingsForm: document.getElementById('settings-form'),
    settingsTitleInput: document.getElementById('settings-title-input'),
    settingsIconInput: document.getElementById('settings-icon-input'),
    resetCloakBtn: document.getElementById('reset-cloak-btn'),
    settingsCloakFeedback: document.getElementById('settings-cloak-feedback'),
    cloakPreviewFavicon: document.getElementById('cloak-preview-favicon'),
    cloakPreviewTitle: document.getElementById('cloak-preview-title'),
    cloakPresetsContainer: document.getElementById('cloak-presets-container'),
    themeSwatchesGrid: document.getElementById('theme-swatches-grid'),
    settingsPanicKeyDisplay: document.getElementById('settings-panic-key-display'),
    recordPanicKeyBtn: document.getElementById('record-panic-key-btn'),
    recordKeyStatus: document.getElementById('record-key-status'),
    settingsPanicUrlInput: document.getElementById('settings-panic-url-input'),
    savePanicUrlBtn: document.getElementById('save-panic-url-btn'),
    panicUrlFeedback: document.getElementById('panic-url-feedback'),
    testPanicBtn: document.getElementById('test-panic-btn'),
    creditsModal: document.getElementById('credits-modal'),
    openCreditsBtn: document.getElementById('open-credits-btn'),
    openCreditsFooterBtn: document.getElementById('open-credits-footer-btn'),
    creditsModalCloseBtn: document.getElementById('credits-modal-close-btn'),
    creditsCatalogCount: document.getElementById('credits-catalog-count'),
    creditsSearchInput: document.getElementById('credits-search-input'),
    modalCreditsGamesList: document.getElementById('modal-credits-games-list'),
    randomBtn: document.getElementById('random-game-btn'),
    heroRandomBtn: document.getElementById('hero-random-btn'),
    heroFavBtn: document.getElementById('hero-fav-btn'),
    heroPrevBtn: document.getElementById('hero-prev-btn'),
    heroNextBtn: document.getElementById('hero-next-btn'),
    heroDots: document.getElementById('hero-dots'),
    heroCounter: document.getElementById('hero-counter'),
    brandLink: document.getElementById('brand-link'),
    brandNameText: document.getElementById('brand-name-text'),
    heroSection: document.getElementById('hero-section'),
    heroKicker: document.getElementById('hero-kicker'),
    heroTitle: document.getElementById('hero-title'),
    heroDescription: document.getElementById('hero-description'),
    heroPlayBtn: document.getElementById('hero-play-btn'),
    heroControlsHint: document.getElementById('hero-controls-hint'),
    heroMediaTrigger: document.getElementById('hero-media-trigger'),
    heroImage: document.getElementById('hero-image'),
    snapshotBar: document.getElementById('snapshot-bar'),
    statTotalGames: document.getElementById('stat-total-games'),
    statSavedCount: document.getElementById('stat-saved-count'),
    statCompletedCount: document.getElementById('stat-completed-count'),
    statFriendsCount: document.getElementById('stat-friends-count'),
    snapshotTriggers: document.querySelectorAll('[data-open-account]'),
    snapshotSocialTriggers: document.querySelectorAll('[data-open-social]'),
    theaterSection: document.getElementById('theater-section'),
    theaterTitle: document.getElementById('theater-title'),
    theaterSubtitle: document.getElementById('theater-subtitle'),
    theaterDescription: document.getElementById('theater-description'),
    iframeStage: document.getElementById('iframe-stage'),
    stageExitFullscreenBtn: document.getElementById('stage-exit-fullscreen-btn'),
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
    theaterWideBtn: document.getElementById('theater-wide-btn'),
    theaterWideLabel: document.getElementById('theater-wide-label'),
    fullscreenBtn: document.getElementById('fullscreen-btn'),
    theaterProgressForm: document.getElementById('theater-progress-form'),
    progressSyncHint: document.getElementById('progress-sync-hint'),
    sessionTimerReadout: document.getElementById('session-timer-readout'),
    progressSigninInlineBtn: document.getElementById('progress-signin-inline-btn'),
    progressStatusInput: document.getElementById('progress-status-input'),
    progressLevelInput: document.getElementById('progress-level-input'),
    progressScoreInput: document.getElementById('progress-score-input'),
    progressNoteInput: document.getElementById('progress-note-input'),
    progressSaveBtn: document.getElementById('progress-save-btn'),
    progressFeedback: document.getElementById('progress-feedback'),
    recentSection: document.getElementById('recent-section'),
    recentGrid: document.getElementById('recent-grid'),
    clearRecentBtn: document.getElementById('clear-recent-btn'),
    popularSection: document.getElementById('popular-section'),
    popularGrid: document.getElementById('popular-grid'),
    searchInput: document.getElementById('search-input'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    sortSelect: document.getElementById('sort-select'),
    catalogStatus: document.getElementById('catalog-status'),
    gamesGrid: document.getElementById('games-grid'),
    loadMoreWrap: document.getElementById('load-more-wrap'),
    loadMoreBtn: document.getElementById('load-more-btn'),
    toolbarControls: document.querySelector('.toolbar-controls'),
    accountHeading: document.getElementById('account-heading'),
    accountSubtitle: document.getElementById('account-subtitle'),
    accountSignedOutBox: document.getElementById('account-signed-out-box'),
    accountSigninModalBtn: document.getElementById('account-signin-modal-btn'),
    accountProfileForm: document.getElementById('account-profile-form'),
    profileAvatarCircle: document.getElementById('profile-avatar-circle'),
    profileEmailText: document.getElementById('profile-email-text'),
    profileStatsText: document.getElementById('profile-stats-text'),
    profileUidCode: document.getElementById('profile-uid-code'),
    copyUidBtn: document.getElementById('copy-uid-btn'),
    copyUidFeedback: document.getElementById('copy-uid-feedback'),
    signoutBtn: document.getElementById('signout-btn'),
    profileNameInput: document.getElementById('profile-name-input'),
    profileGoalInput: document.getElementById('profile-goal-input'),
    profileSaveBtn: document.getElementById('profile-save-btn'),
    profileFeedback: document.getElementById('profile-feedback'),
    accountProgressList: document.getElementById('account-progress-list'),
    openAddFriendBtn: document.getElementById('open-add-friend-btn'),
    addFriendFormWrap: document.getElementById('add-friend-form-wrap'),
    addFriendForm: document.getElementById('add-friend-form'),
    friendUidInput: document.getElementById('friend-uid-input'),
    friendNameInput: document.getElementById('friend-name-input'),
    friendAddFeedback: document.getElementById('friend-add-feedback'),
    friendsListContainer: document.getElementById('friends-list-container'),
    activeChatTitle: document.getElementById('active-chat-title'),
    newGroupBtn: document.getElementById('new-group-btn'),
    newGroupFormWrap: document.getElementById('new-group-form-wrap'),
    newGroupForm: document.getElementById('new-group-form'),
    groupNameInput: document.getElementById('group-name-input'),
    groupCreateFeedback: document.getElementById('group-create-feedback'),
    chatRoomsSidebar: document.getElementById('chat-rooms-sidebar'),
    chatMessagesScroll: document.getElementById('chat-messages-scroll'),
    chatMessageForm: document.getElementById('chat-message-form'),
    chatInputText: document.getElementById('chat-input-text'),
    friendProgressModal: document.getElementById('friend-progress-modal'),
    friendModalTitle: document.getElementById('friend-modal-title'),
    closeFriendModalBtn: document.getElementById('close-friend-modal-btn'),
    friendModalContent: document.getElementById('friend-modal-content'),
    clearDataBtn: document.getElementById('clear-data-btn'),
    footerGameCount: document.getElementById('footer-game-count'),
  };
}

let els = queryEls();

function refreshEls() {
  els = queryEls();
}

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

  try {
    const rawProgress = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (rawProgress) {
      const parsed = JSON.parse(rawProgress);
      if (parsed && typeof parsed === 'object') {
        state.progressMap = new Map(Object.entries(parsed));
      }
    }
  } catch {
    state.progressMap = new Map();
  }
}

function saveFavorites() {
  const favArr = Array.from(state.favorites);
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favArr));
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
  if (state.user?.uid) {
    getFirebase()
      .then((fb) => fb?.syncUserLibraryLists(state.user.uid, favArr, state.recentIds))
      .catch(() => {});
  }
}

function saveLocalProgressMap() {
  try {
    const obj = Object.fromEntries(state.progressMap.entries());
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota restrictions
  }
}

function recordRecent(gameId) {
  state.recentIds = [gameId, ...state.recentIds.filter((id) => id !== gameId)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(state.recentIds));
  } catch {
    // Ignore quota restrictions
  }
  if (state.user?.uid) {
    getFirebase()
      .then((fb) => fb?.syncUserLibraryLists(state.user.uid, Array.from(state.favorites), state.recentIds))
      .catch(() => {});
  }
}

function clearEmbedTimer() {
  if (state.embedTimeoutId) {
    clearTimeout(state.embedTimeoutId);
    state.embedTimeoutId = null;
  }
}

function stopSessionTimer() {
  if (state.sessionTimerId) {
    clearInterval(state.sessionTimerId);
    state.sessionTimerId = null;
  }
  state.sessionStartMs = null;
  if (els.sessionTimerReadout) {
    els.sessionTimerReadout.textContent = 'Session 00:00';
  }
}

function startSessionTimer() {
  stopSessionTimer();
  state.sessionStartMs = Date.now();
  const updateDisplay = () => {
    if (!state.sessionStartMs || !els.sessionTimerReadout) return;
    const totalSec = Math.max(0, Math.floor((Date.now() - state.sessionStartMs) / 1000));
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    els.sessionTimerReadout.textContent = `Session ${mins}:${secs}`;
  };
  updateDisplay();
  state.sessionTimerId = setInterval(updateDisplay, 1000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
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
  iframe.setAttribute('allowfullscreen', 'true');
  iframe.setAttribute('webkitallowfullscreen', 'true');
  iframe.setAttribute('mozallowfullscreen', 'true');
  iframe.setAttribute(
    'allow',
    'fullscreen *; autoplay *; gamepad *; clipboard-write; accelerometer; gyroscope'
  );

  const referrerPolicy = parsedIframe.getAttribute('referrerpolicy');
  if (referrerPolicy) iframe.setAttribute('referrerpolicy', referrerPolicy);
  iframe.setAttribute('loading', 'eager');
  return iframe;
}

function getSvgFallbackMarkup(svgType, title, category = '') {
  const safeTitle = escapeHtml(title);
  const kind = String(svgType || category || '').toLowerCase();
  const safeCat = escapeHtml(category || svgType || 'Activity');
  let art = `
    <svg width="64" height="48" viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <rect x="8" y="12" width="48" height="24" rx="10" fill="rgba(255,255,255,0.04)"/>
      <path d="M18 24h8M22 20v8M41 21h.01M46 26h.01" stroke-linecap="round"/>
    </svg>`;

  if (kind.includes('ski') || kind.includes('snow')) {
    art = `
      <svg width="80" height="56" viewBox="0 0 84 64" fill="none" aria-hidden="true">
        <path d="M8 52 L34 20 L48 34 L60 18 L76 52 Z" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <path d="M12 52 Q36 40 72 48" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="42" cy="24" r="5" fill="#F8FAFC"/>
        <path d="M34 32 L46 28 L52 36" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
  } else if (kind.includes('rac') || kind.includes('driv') || kind.includes('car') || kind.includes('drift')) {
    art = `
      <svg width="78" height="54" viewBox="0 0 80 56" fill="none" aria-hidden="true">
        <path d="M10 42 L26 14 H54 L70 42" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <path d="M40 16 V42" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/>
        <rect x="26" y="24" width="28" height="14" rx="5" fill="rgba(255,255,255,0.08)" stroke="currentColor" stroke-width="2"/>
        <circle cx="31" cy="39" r="3.5" fill="currentColor"/><circle cx="49" cy="39" r="3.5" fill="currentColor"/>
      </svg>`;
  } else if (kind.includes('sport') || kind.includes('foot') || kind.includes('golf') || kind.includes('soc')) {
    art = `
      <svg width="76" height="54" viewBox="0 0 76 54" fill="none" aria-hidden="true">
        <rect x="10" y="10" width="56" height="34" rx="4" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
        <line x1="38" y1="10" x2="38" y2="44" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
        <circle cx="38" cy="27" r="9" stroke="currentColor" stroke-width="2"/>
        <circle cx="38" cy="27" r="3" fill="currentColor"/>
      </svg>`;
  } else if (kind.includes('action') || kind.includes('shoot')) {
    art = `
      <svg width="72" height="54" viewBox="0 0 72 54" fill="none" aria-hidden="true">
        <circle cx="36" cy="27" r="16" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <circle cx="36" cy="27" r="8" stroke="currentColor" stroke-width="2"/>
        <path d="M36 6v9M36 39v9M15 27h9M48 27h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
  } else if (kind.includes('horror')) {
    art = `
      <svg width="72" height="54" viewBox="0 0 72 54" fill="none" aria-hidden="true">
        <path d="M44 12a15 15 0 1 0 14 20 12 12 0 1 1-14-20Z" fill="rgba(255,255,255,0.08)" stroke="currentColor" stroke-width="2"/>
        <circle cx="29" cy="28" r="2" fill="currentColor"/><circle cx="36" cy="28" r="2" fill="currentColor"/>
      </svg>`;
  } else if (kind.includes('puzzle') || kind.includes('word') || kind.includes('logic')) {
    art = `
      <svg width="72" height="54" viewBox="0 0 72 56" fill="none" aria-hidden="true">
        <rect x="12" y="8" width="20" height="20" rx="4" fill="rgba(255,255,255,0.06)" stroke="currentColor" stroke-width="1.5"/>
        <rect x="40" y="8" width="20" height="20" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <rect x="12" y="34" width="20" height="16" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <rect x="40" y="34" width="20" height="16" rx="4" fill="currentColor"/>
      </svg>`;
  } else if (kind.includes('strategy') || kind.includes('board')) {
    art = `
      <svg width="72" height="54" viewBox="0 0 72 56" fill="none" aria-hidden="true">
        <polygon points="36,8 58,20 58,40 36,52 14,40 14,20" fill="rgba(255,255,255,0.06)" stroke="currentColor" stroke-width="1.8"/>
        <circle cx="36" cy="30" r="7" fill="currentColor"/>
      </svg>`;
  } else if (kind.includes('stickman') || kind.includes('platform')) {
    art = `
      <svg width="72" height="54" viewBox="0 0 72 56" fill="none" aria-hidden="true">
        <line x1="36" y1="6" x2="48" y2="20" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/>
        <circle cx="28" cy="18" r="5" fill="#F8FAFC"/>
        <path d="M28 23 L32 34 L24 46 M32 34 L42 42 M26 27 L44 21" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
  } else if (kind.includes('adv') || kind.includes('sim')) {
    art = `
      <svg width="72" height="54" viewBox="0 0 72 54" fill="none" aria-hidden="true">
        <circle cx="36" cy="27" r="17" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <polygon points="36,14 41,27 36,40 31,27" fill="currentColor"/>
      </svg>`;
  }

  return `
    <div class="game-thumb-fallback">
      <div class="game-thumb-fallback-art">${art}</div>
      <span class="game-thumb-fallback-title">${safeTitle}</span>
      <span class="game-thumb-fallback-cat">${safeCat}</span>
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
      game.category,
      game.provider,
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
  } else if (state.sortOrder === 'saved') {
    list.sort((a, b) => {
      const aSaved = state.progressMap.has(a.id) ? 1 : 0;
      const bSaved = state.progressMap.has(b.id) ? 1 : 0;
      if (aSaved !== bSaved) return bSaved - aSaved;
      return a.title.localeCompare(b.title);
    });
  }

  return list;
}

function getHeroPool() {
  if (!state.games.length) return [];
  const featured = state.games.filter((g) => g.featured);
  const popular = state.games.filter((g) => g.popular && !g.featured);
  const combined = [...featured, ...popular];
  if (combined.length > 0) return combined.slice(0, 6);
  return state.games.slice(0, 6);
}

function getActiveHeroGame() {
  const pool = getHeroPool();
  if (!pool.length) return null;
  const idx = ((state.heroIndex % pool.length) + pool.length) % pool.length;
  return { game: pool[idx], idx, pool };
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

  els.progressFilterTabs.forEach((tab) => {
    const isActive = tab.dataset.progressFilter === state.progressFilter;
    tab.classList.toggle('is-active', isActive);
  });
}

function syncCategoryCounts() {
  if (!state.games.length) return;
  els.filterTabs.forEach((tab) => {
    const cat = tab.dataset.category;
    if (!cat) return;
    const count = state.games.filter((g) => matchesCategoryFilter(g, cat)).length;
    let badge = tab.querySelector('.filter-tab-count');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'filter-tab-count tabular-nums';
      tab.appendChild(badge);
    }
    badge.textContent = String(count);
  });
}

function setCategory(category) {
  state.activeCategory = category;
  state.visibleLimit = PAGE_SIZE;
  syncCategoryControls();
  const activeTab = Array.from(els.filterTabs).find((t) => t.dataset.category === category);
  if (activeTab) {
    try {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    } catch {}
  }
  renderHero();
  renderSnapshotBar();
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
  updateHeroFavoriteButton();
  syncCategoryCounts();
  renderShelves();
  renderCatalog();
}

function updateHeroFavoriteButton() {
  if (!els.heroFavBtn) return;
  const active = getActiveHeroGame();
  const featured = active?.game;
  if (!featured) return;
  const isFav = state.favorites.has(featured.id);
  els.heroFavBtn.classList.toggle('is-favorited', isFav);
  els.heroFavBtn.setAttribute('aria-pressed', String(isFav));
  els.heroFavBtn.textContent = isFav ? 'Saved' : 'Save';
}

function updateTheaterFavoriteButton() {
  if (!state.currentGameId || !els.favoriteTheaterBtn || !els.favoriteTheaterLabel) return;
  const isFav = state.favorites.has(state.currentGameId);
  els.favoriteTheaterBtn.classList.toggle('is-favorited', isFav);
  els.favoriteTheaterBtn.setAttribute('aria-pressed', String(isFav));
  els.favoriteTheaterLabel.textContent = isFav ? 'Saved' : 'Save';
}

function populateTheaterProgressForm(game) {
  const existing = state.progressMap.get(game.id);
  if (els.progressStatusInput) els.progressStatusInput.value = existing?.status || 'playing';
  if (els.progressLevelInput) els.progressLevelInput.value = existing?.level || '';
  if (els.progressScoreInput) els.progressScoreInput.value = existing?.bestScore || '';
  if (els.progressNoteInput) els.progressNoteInput.value = existing?.checkpointNote || '';
  els.progressFeedback?.classList.add('is-hidden');
  els.progressFeedback?.classList.remove('is-error');

  if (state.user) {
    if (els.progressSyncHint) {
      els.progressSyncHint.textContent = `Cloud save enabled for ${
        state.userProfile?.displayName || state.user.displayName || 'your account'
      }.`;
    }
    els.progressSigninInlineBtn?.classList.add('is-hidden');
  } else {
    if (els.progressSyncHint) {
      els.progressSyncHint.textContent =
        'Saving locally on this browser. Sign in to sync progress across devices.';
    }
    els.progressSigninInlineBtn?.classList.remove('is-hidden');
  }
}

function launchGame(gameId) {
  const game = state.games.find((g) => g.id === gameId);
  if (!game) return;

  state.currentGameId = game.id;
  recordRecent(game.id);

  els.heroSection?.classList.add('is-hidden');
  els.snapshotBar?.classList.add('is-hidden');
  els.theaterSection?.classList.remove('is-hidden');

  if (els.theaterTitle) els.theaterTitle.textContent = game.title;
  if (els.theaterSubtitle) {
    els.theaterSubtitle.textContent = [game.category, game.controls, game.provider].filter(Boolean).join(' · ');
  }
  if (els.theaterDescription) els.theaterDescription.textContent = game.description || '';

  updateTheaterFavoriteButton();
  populateTheaterProgressForm(game);
  startSessionTimer();
  mountGameIframe(game);
  renderShelves();
  renderCatalog();

  try {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch {
    window.scrollTo(0, 0);
  }
}

function showStageError(message) {
  clearEmbedTimer();
  els.stageLoading?.classList.add('is-hidden');
  if (els.stageErrorMsg) els.stageErrorMsg.textContent = message;
  els.stageError?.classList.remove('is-hidden');
}

function mountGameIframe(game) {
  clearEmbedTimer();
  if (els.iframeMount) els.iframeMount.innerHTML = '';
  els.stageError?.classList.add('is-hidden');

  const iframe = createIframeFromJsonString(game.iframe, game.title);
  if (!iframe) {
    showStageError(`The iframe configuration for ${game.title} is invalid.`);
    return;
  }

  if (els.stageLoadingTitle) els.stageLoadingTitle.textContent = `Loading ${game.title}...`;
  els.stageLoading?.classList.remove('is-hidden');

  const startMs = Date.now();

  state.embedTimeoutId = setTimeout(() => {
    showStageError(
      `${game.title} timed out after 10 seconds. The game host may be blocked by your network or refusing to load inside an iframe.`
    );
  }, EMBED_TIMEOUT_MS);

  iframe.addEventListener('load', () => {
    clearEmbedTimer();
    els.stageLoading?.classList.add('is-hidden');

    const elapsed = Date.now() - startMs;
    try {
      const doc = iframe.contentDocument;
      if (
        doc &&
        doc.body &&
        doc.body.innerText &&
        /404|refused to connect|blocked/i.test(doc.body.innerText) &&
        elapsed < 1500
      ) {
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

  els.iframeMount?.appendChild(iframe);
}

function setStageFullscreen(active) {
  state.stageFullscreen = Boolean(active);
  els.theaterSection?.classList.toggle('is-stage-fullscreen', state.stageFullscreen);
  els.stageExitFullscreenBtn?.classList.toggle('is-hidden', !state.stageFullscreen);
  try {
    document.body.style.overflow = state.stageFullscreen ? 'hidden' : '';
  } catch {}
}

function exitAnyFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
  setStageFullscreen(false);
}

function closeTheater() {
  exitAnyFullscreen();
  clearEmbedTimer();
  stopSessionTimer();
  state.currentGameId = null;
  if (els.iframeMount) els.iframeMount.innerHTML = '';
  els.stageLoading?.classList.add('is-hidden');
  els.stageError?.classList.add('is-hidden');
  els.theaterSection?.classList.add('is-hidden');
  renderHero();
  renderSnapshotBar();
  renderShelves();
  renderCatalog();
}

function launchRandomGame() {
  if (!state.games.length) return;
  const pool =
    state.games.length > 1 && state.currentGameId
      ? state.games.filter((g) => g.id !== state.currentGameId)
      : state.games;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (picked) launchGame(picked.id);
}

function renderHero() {
  if (!els.heroSection) return;
  const active = getActiveHeroGame();

  if (!active || state.currentGameId) {
    els.heroSection.classList.add('is-hidden');
    return;
  }

  const { game: featured, idx, pool } = active;
  els.heroSection.classList.remove('is-hidden');
  if (els.heroKicker) {
    els.heroKicker.textContent = `Featured Activity · ${featured.category || 'Study Break'}`;
  }
  if (els.heroTitle) els.heroTitle.textContent = featured.title;
  if (els.heroDescription) els.heroDescription.textContent = featured.description || '';
  if (els.heroPlayBtn) els.heroPlayBtn.textContent = `Play ${featured.title}`;
  if (els.heroControlsHint) {
    els.heroControlsHint.textContent = [featured.controls, featured.provider].filter(Boolean).join(' · ');
  }
  if (els.heroCounter) {
    els.heroCounter.textContent = `${idx + 1} / ${pool.length}`;
  }

  if (els.heroDots) {
    els.heroDots.innerHTML = pool
      .map(
        (g, i) => `
          <button
            type="button"
            class="hero-dot-btn${i === idx ? ' is-active' : ''}"
            data-hero-idx="${i}"
            aria-label="Show featured game ${escapeHtml(g.title)}"
            aria-pressed="${String(i === idx)}"
          ></button>
        `
      )
      .join('');
  }

  updateHeroFavoriteButton();

  if (els.heroMediaTrigger && els.heroImage) {
    const existingFallback = els.heroMediaTrigger.querySelector('.hero-fallback-wrap');
    if (existingFallback) existingFallback.remove();

    if (featured.thumbnail) {
      els.heroImage.src = featured.thumbnail;
      els.heroImage.alt = `${featured.title} cover artwork`;
      els.heroImage.classList.remove('is-hidden');
      els.heroImage.onerror = () => {
        els.heroImage.classList.add('is-hidden');
        if (!els.heroMediaTrigger.querySelector('.hero-fallback-wrap')) {
          els.heroMediaTrigger.insertAdjacentHTML(
            'afterbegin',
            `<div class="hero-fallback-wrap">${getSvgFallbackMarkup(featured.svgType, featured.title, featured.category)}</div>`
          );
        }
      };
    } else {
      els.heroImage.removeAttribute('src');
      els.heroImage.classList.add('is-hidden');
      els.heroMediaTrigger.insertAdjacentHTML(
        'afterbegin',
        `<div class="hero-fallback-wrap">${getSvgFallbackMarkup(featured.svgType, featured.title, featured.category)}</div>`
      );
    }
  }

  const triggerPlay = () => launchGame(featured.id);
  if (els.heroPlayBtn) els.heroPlayBtn.onclick = triggerPlay;
  if (els.heroMediaTrigger) els.heroMediaTrigger.onclick = triggerPlay;
  if (els.heroFavBtn) {
    els.heroFavBtn.onclick = () => toggleFavorite(featured.id);
  }
}

function renderSnapshotBar() {
  if (!els.snapshotBar) return;

  if (state.isLoading || state.games.length === 0 || state.currentGameId) {
    els.snapshotBar.classList.add('is-hidden');
    return;
  }

  const entries = Array.from(state.progressMap.values());
  const completedCount = entries.filter((item) => item.status === 'completed').length;

  els.snapshotBar.classList.remove('is-hidden');
  if (els.statTotalGames) els.statTotalGames.textContent = String(state.games.length);
  if (els.statSavedCount) els.statSavedCount.textContent = String(entries.length);
  if (els.statCompletedCount) els.statCompletedCount.textContent = String(completedCount);
  if (els.statFriendsCount) els.statFriendsCount.textContent = String(state.friends.length);
}

function renderCardMarkup(game) {
  const isFav = state.favorites.has(game.id);
  const isPlaying = state.currentGameId === game.id;
  const saved = state.progressMap.get(game.id);
  const thumbMarkup = game.thumbnail
    ? `<img src="${escapeHtml(game.thumbnail)}" alt="${escapeHtml(game.title)} cover art" referrerpolicy="no-referrer" loading="lazy" />`
    : getSvgFallbackMarkup(game.svgType, game.title, game.category);

  const metaParts = [game.category || game.provider].filter(Boolean);
  if (saved) {
    if (saved.level) metaParts.push(saved.level);
    else if (saved.bestScore) metaParts.push(`Best ${saved.bestScore}`);
    else metaParts.push(STATUS_LABELS[saved.status] || 'Saved');
  } else if (game.provider) {
    metaParts.push(game.provider);
  }

  let playLabel = 'Play';
  if (isPlaying) playLabel = 'Playing Now';
  else if (saved) playLabel = 'Resume';

  return `
    <article class="game-card${isPlaying ? ' is-playing' : ''}" data-game-id="${escapeHtml(game.id)}">
      <div class="game-thumb-wrap" data-launch-id="${escapeHtml(game.id)}" role="button" tabindex="0" aria-label="Play ${escapeHtml(game.title)}">
        ${thumbMarkup}
        <span class="game-thumb-hover" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
        </span>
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
            <svg width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
          </button>
        </div>
        <p class="game-card-meta">
          ${metaParts
            .map((part, idx) => {
              const isProgressPart = saved && idx === 1;
              return `${idx > 0 ? '<span aria-hidden="true"> · </span>' : ''}<span${
                isProgressPart
                  ? ` class="game-card-progress-line${saved?.status === 'completed' ? ' is-completed' : ''}"`
                  : ''
              }>${escapeHtml(part)}</span>`;
            })
            .join('')}
        </p>
        <p class="game-card-desc">${escapeHtml(game.description)}</p>
        <div class="game-card-footer">
          <button type="button" class="btn-primary game-play-btn" data-launch-id="${escapeHtml(game.id)}">
            ${escapeHtml(playLabel)}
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
        wrap.innerHTML = getSvgFallbackMarkup(game.svgType, game.title, game.category);
      }
    });
  });
}

function renderShelves() {
  if (!els.recentSection || !els.popularSection) return;

  if (state.isLoading || state.games.length === 0) {
    els.recentSection.classList.add('is-hidden');
    els.popularSection.classList.add('is-hidden');
    return;
  }

  const recentGames = state.recentIds
    .map((id) => state.games.find((g) => g.id === id))
    .filter(Boolean)
    .slice(0, 4);

  if (recentGames.length > 0 && !state.searchQuery.trim() && els.recentGrid) {
    els.recentSection.classList.remove('is-hidden');
    els.recentGrid.innerHTML = recentGames.map(renderCardMarkup).join('');
    attachImageFallbacks(els.recentGrid);
  } else {
    els.recentSection.classList.add('is-hidden');
  }

  const showPopular = state.activeCategory === 'all' && !state.searchQuery.trim() && !state.currentGameId;
  if (showPopular && els.popularGrid) {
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

function renderAccountUI() {
  const user = state.user;
  const profile = state.userProfile;

  if (user) {
    const displayName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Student';
    if (els.authBtnLabel) els.authBtnLabel.textContent = displayName.slice(0, 14);
    if (els.topbarUserAvatar) {
      els.topbarUserAvatar.textContent = displayName.charAt(0).toUpperCase() || 'S';
      els.topbarUserAvatar.classList.remove('is-hidden');
    }

    if (els.accountHeading) {
      els.accountHeading.textContent = `Welcome back, ${displayName}`;
    }
    if (els.accountSubtitle) {
      els.accountSubtitle.textContent =
        profile?.studyGoal || 'Your saved levels, high scores, and checkpoint codes are synced to your account.';
    }
    els.accountSignedOutBox?.classList.add('is-hidden');
    els.accountProfileForm?.classList.remove('is-hidden');

    if (els.profileAvatarCircle) els.profileAvatarCircle.textContent = displayName.charAt(0).toUpperCase() || 'S';
    if (els.profileEmailText) els.profileEmailText.textContent = user.email || 'Signed in';
    if (els.profileUidCode) els.profileUidCode.textContent = user.uid;
    if (els.socialUidCode) els.socialUidCode.textContent = user.uid;
    els.socialMyUidBar?.classList.remove('is-hidden');

    const entries = Array.from(state.progressMap.values());
    const totalMins = entries.reduce((sum, item) => sum + (Number(item.playMinutes) || 0), 0);
    const completed = entries.filter((item) => item.status === 'completed').length;
    if (els.profileStatsText) {
      els.profileStatsText.textContent = `${entries.length} games tracked · ${completed} completed · ${formatDuration(
        totalMins
      )} played`;
    }

    if (els.profileNameInput && document.activeElement !== els.profileNameInput) {
      els.profileNameInput.value = displayName;
    }
    if (els.profileGoalInput && document.activeElement !== els.profileGoalInput) {
      els.profileGoalInput.value = profile?.studyGoal || '';
    }
  } else {
    if (els.authBtnLabel) els.authBtnLabel.textContent = 'Sign In';
    els.topbarUserAvatar?.classList.add('is-hidden');
    if (els.accountHeading) {
      els.accountHeading.textContent = 'My Progress & Cloud Save';
    }
    if (els.accountSubtitle) {
      els.accountSubtitle.textContent =
        'Sign in with Google to keep your levels, high scores, favorites, and checkpoint codes synced across devices.';
    }
    els.accountSignedOutBox?.classList.remove('is-hidden');
    els.accountProfileForm?.classList.add('is-hidden');
    els.socialMyUidBar?.classList.add('is-hidden');
  }

  renderAccountProgressList();
  renderSnapshotBar();

  if (state.currentGameId) {
    if (state.user) {
      if (els.progressSyncHint) {
        els.progressSyncHint.textContent = `Cloud save enabled for ${
          state.userProfile?.displayName || state.user.displayName || 'your account'
        }.`;
      }
      els.progressSigninInlineBtn?.classList.add('is-hidden');
    } else {
      if (els.progressSyncHint) {
        els.progressSyncHint.textContent =
          'Saving locally on this browser. Sign in to sync progress across devices.';
      }
      els.progressSigninInlineBtn?.classList.remove('is-hidden');
    }
  }
}

function renderAccountProgressList() {
  if (!els.accountProgressList) return;

  const entries = Array.from(state.progressMap.values()).filter((entry) => {
    if (state.progressFilter === 'all') return true;
    return entry.status === state.progressFilter;
  });

  entries.sort((a, b) => {
    const aMs = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : Number(a.localUpdatedAt || 0);
    const bMs = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : Number(b.localUpdatedAt || 0);
    return bMs - aMs;
  });

  if (entries.length === 0) {
    els.accountProgressList.innerHTML = `
      <div class="empty-state">
        <h2>${state.progressFilter === 'all' ? 'No saved progress yet' : 'No games in this status'}</h2>
        <p>Launch any game and use the Save Game Progress bar below the screen to record your level, high score, or save code.</p>
        <button type="button" class="btn-primary" id="progress-empty-browse-btn">Browse Games</button>
      </div>
    `;
    document.getElementById('progress-empty-browse-btn')?.addEventListener('click', () => {
      els.accountModal?.classList.add('is-hidden');
      setCategory('all');
    });
    return;
  }

  els.accountProgressList.innerHTML = entries
    .map((entry) => {
      const game = state.games.find((g) => g.id === entry.gameId);
      const title = game?.title || entry.gameTitle || entry.gameId;
      const thumbMarkup = game?.thumbnail
        ? `<img src="${escapeHtml(game.thumbnail)}" alt="${escapeHtml(title)} cover" referrerpolicy="no-referrer" loading="lazy" />`
        : getSvgFallbackMarkup(game?.svgType || 'arcade', title);

      const metaItems = [];
      if (entry.level) metaItems.push(entry.level);
      if (entry.bestScore) metaItems.push(`Best ${entry.bestScore}`);
      if (entry.playMinutes > 0) metaItems.push(`${formatDuration(entry.playMinutes)} played`);
      const metaTail = metaItems.length ? ` · ${metaItems.join(' · ')}` : '';

      return `
        <article class="progress-entry-card" data-progress-game-id="${escapeHtml(entry.gameId)}">
          <div class="progress-entry-thumb">${thumbMarkup}</div>
          <div class="progress-entry-body">
            <h3 class="progress-entry-title">${escapeHtml(title)}</h3>
            <p class="progress-entry-meta tabular-nums">
              <span class="progress-entry-status${entry.status === 'completed' ? ' is-completed' : ''}">
                ${escapeHtml(STATUS_LABELS[entry.status] || 'Playing')}
              </span>${escapeHtml(metaTail)}
            </p>
            ${
              entry.checkpointNote
                ? `<p class="progress-entry-note" title="${escapeHtml(entry.checkpointNote)}">${escapeHtml(
                    entry.checkpointNote
                  )}</p>`
                : ''
            }
            <div class="progress-entry-actions">
              <button type="button" class="btn-primary btn-sm" data-resume-game-id="${escapeHtml(entry.gameId)}">Resume</button>
              <button type="button" class="btn-ghost btn-sm" data-delete-progress-id="${escapeHtml(entry.gameId)}">Remove</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  els.accountProgressList.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      const card = img.closest('.progress-entry-card');
      const id = card?.dataset.progressGameId;
      const game = state.games.find((g) => g.id === id);
      const wrap = img.parentElement;
      if (wrap) wrap.innerHTML = getSvgFallbackMarkup(game?.svgType || 'arcade', game?.title || 'Game');
    });
  });
}

function renderFriendsList() {
  if (!els.friendsListContainer) return;
  if (!state.user) {
    els.friendsListContainer.innerHTML = `
      <div class="empty-state">
        <h2>Sign in required</h2>
        <p>Sign in with Google to add friends, compare scores, and chat.</p>
        <button type="button" class="btn-primary" id="friends-signin-btn">Sign In</button>
      </div>
    `;
    document.getElementById('friends-signin-btn')?.addEventListener('click', openAuthModal);
    return;
  }

  if (state.friends.length === 0) {
    els.friendsListContainer.innerHTML = `
      <div class="empty-state">
        <h2>No friends added yet</h2>
        <p>Share your UID above or click "Add Friend" to enter your friend's Account UID.</p>
      </div>
    `;
    return;
  }

  els.friendsListContainer.innerHTML = state.friends
    .map(
      (f) => `
        <div class="friend-row" data-friend-uid="${escapeHtml(f.friendUid)}">
          <div class="friend-info">
            <span class="friend-name">${escapeHtml(f.displayName)}</span>
            <span class="friend-meta tabular-nums">UID: ${escapeHtml(f.friendUid.slice(0, 10))}...</span>
          </div>
          <div class="friend-actions">
            <button type="button" class="btn-secondary btn-sm" data-view-friend-uid="${escapeHtml(f.friendUid)}" data-friend-name="${escapeHtml(f.displayName)}">Progress</button>
            <button type="button" class="btn-primary btn-sm" data-chat-friend-uid="${escapeHtml(f.friendUid)}" data-friend-name="${escapeHtml(f.displayName)}">Chat</button>
            <button type="button" class="btn-ghost btn-sm" data-remove-friend-uid="${escapeHtml(f.friendUid)}">Remove</button>
          </div>
        </div>
      `
    )
    .join('');
}

function renderChatsSidebar() {
  if (!els.chatRoomsSidebar) return;
  if (!state.user) {
    els.chatRoomsSidebar.innerHTML = '<div class="chat-welcome-msg">Sign in to view chats.</div>';
    return;
  }

  if (state.chats.length === 0) {
    els.chatRoomsSidebar.innerHTML = '<div class="chat-welcome-msg">No active chats yet.</div>';
    return;
  }

  els.chatRoomsSidebar.innerHTML = state.chats
    .map((c) => {
      const name = c.isGroup ? c.groupName || 'Group Chat' : 'Direct Message';
      const isActive = c.id === state.activeChatId;
      return `
        <button type="button" class="chat-room-tab${isActive ? ' is-active' : ''}" data-chat-id="${escapeHtml(c.id)}">
          ${escapeHtml(name)}
        </button>
      `;
    })
    .join('');
}

function renderMessages() {
  if (!els.chatMessagesScroll) return;
  if (!state.activeChatId) {
    els.chatMessagesScroll.innerHTML = '<div class="chat-welcome-msg">Select a chat or click Chat on a friend.</div>';
    return;
  }

  if (state.messages.length === 0) {
    els.chatMessagesScroll.innerHTML = '<div class="chat-welcome-msg">No messages yet. Say hello!</div>';
    return;
  }

  const myUid = state.user?.uid;
  els.chatMessagesScroll.innerHTML = state.messages
    .map((m) => {
      const isMine = m.senderUid === myUid;
      const timeStr = m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      return `
        <div class="chat-bubble${isMine ? ' is-mine' : ''}">
          <span class="chat-bubble-sender">${escapeHtml(m.senderName)}</span>
          <span class="chat-bubble-text">${escapeHtml(m.text)}</span>
          ${timeStr ? `<span class="chat-bubble-time tabular-nums">${escapeHtml(timeStr)}</span>` : ''}
        </div>
      `;
    })
    .join('');

  els.chatMessagesScroll.scrollTop = els.chatMessagesScroll.scrollHeight;
}

function renderCreditsGamesModalList() {
  if (!els.modalCreditsGamesList) return;
  const q = state.creditsSearchQuery.trim().toLowerCase();
  const sorted = [...state.games]
    .filter((game) => {
      if (!q) return true;
      return (
        String(game.title || '').toLowerCase().includes(q) ||
        String(game.provider || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.title.localeCompare(b.title));

  if (els.creditsCatalogCount) {
    els.creditsCatalogCount.textContent = q
      ? `${sorted.length} of ${state.games.length} Activities`
      : `${state.games.length} Activities`;
  }

  if (sorted.length === 0) {
    els.modalCreditsGamesList.innerHTML = '<p class="credits-empty-msg">No matching studios or games found.</p>';
    return;
  }

  els.modalCreditsGamesList.innerHTML = sorted
    .map(
      (game) => `
        <div class="credits-directory-row">
          <span class="credits-directory-title">${escapeHtml(game.title)}</span>
          <span class="credits-directory-source">${escapeHtml(game.provider || 'Studio')}</span>
        </div>
      `
    )
    .join('');
}

function renderThemeSwatches(activeThemeId) {
  if (!els.themeSwatchesGrid) return;
  els.themeSwatchesGrid.innerHTML = THEMES.map(
    (t) => `
      <button
        type="button"
        class="theme-swatch-card${t.id === activeThemeId ? ' is-active' : ''}"
        data-theme-pick="${escapeHtml(t.id)}"
        style="--theme-color: ${t.color};"
        title="Apply ${escapeHtml(t.name)} theme"
      >
        <span class="theme-swatch-preview" aria-hidden="true">
          <span class="theme-chip-bg" style="background-color: ${t.canvas};"></span>
          <span class="theme-chip-surf" style="background-color: ${t.surface};"></span>
          <span class="theme-chip-accent" style="background-color: ${t.color};"></span>
        </span>
        <div class="theme-swatch-info">
          <span class="theme-swatch-name">${escapeHtml(t.name)}</span>
          <span class="theme-swatch-sub">${escapeHtml(t.sub)}</span>
        </div>
        <span class="theme-swatch-check" aria-hidden="true">✓</span>
      </button>
    `
  ).join('');
}

function applyTheme(themeId) {
  const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'amber';
  document.documentElement.setAttribute('data-theme', valid);
  try {
    localStorage.setItem('studyexams_theme_v1', valid);
  } catch {}
  renderThemeSwatches(valid);
}

function setTabCloak(title, iconUrl, presetId = '') {
  const cleanTitle = String(title || '').trim() || 'StudyExams — Practice Quizzes & Study Breaks';
  document.title = cleanTitle;

  const brandText =
    presetId && CLOAK_PRESETS[presetId]
      ? CLOAK_PRESETS[presetId].name
      : cleanTitle.split('—')[0].trim() || 'StudyExams';

  if (els.brandNameText) {
    els.brandNameText.textContent = brandText;
  } else if (els.brandLink) {
    els.brandLink.textContent = brandText;
  }
  const footerName = document.getElementById('footer-site-name');
  if (footerName) footerName.textContent = brandText;

  if (els.cloakPreviewTitle) {
    els.cloakPreviewTitle.textContent = cleanTitle;
  }

  const effectiveIcon = iconUrl || CLOAK_PRESETS.default.icon;
  let link = document.getElementById('site-favicon');
  if (!link) {
    link = document.createElement('link');
    link.id = 'site-favicon';
    link.rel = 'shortcut icon';
    document.head.appendChild(link);
  }
  link.href = effectiveIcon;
  if (els.cloakPreviewFavicon) {
    els.cloakPreviewFavicon.src = effectiveIcon;
  }

  try {
    localStorage.setItem('studyexams_title_v1', cleanTitle);
    localStorage.setItem('studyexams_icon_v1', iconUrl || '');
    localStorage.setItem('studyexams_cloak_preset_v1', presetId);
  } catch {}

  document.querySelectorAll('[data-cloak]').forEach((card) => {
    card.classList.toggle('is-active', Boolean(presetId) && card.dataset.cloak === presetId);
  });
}

function initPanicSystem() {
  try {
    const savedKey = localStorage.getItem('studyexams_panic_key_v1');
    if (savedKey && savedKey.trim()) panicState.key = savedKey;
    const savedUrl = localStorage.getItem('studyexams_panic_url_v1');
    if (savedUrl && savedUrl.trim()) panicState.url = normalizeHttpUrl(savedUrl);
  } catch {}

  updatePanicUI();

  window.addEventListener(
    'keydown',
    (e) => {
      if (panicState.isRecording) {
        e.preventDefault();
        e.stopPropagation();
        panicState.isRecording = false;
        const rawKey = e.key && e.key !== 'Unidentified' ? e.key : e.code || '`';
        panicState.key = rawKey.length === 1 ? rawKey.toLowerCase() : rawKey;
        try {
          localStorage.setItem('studyexams_panic_key_v1', panicState.key);
        } catch {}
        updatePanicUI();
        return;
      }

      const keyLower = e.key ? e.key.toLowerCase() : '';
      const panicKeyLower = String(panicState.key || '`').toLowerCase();
      const match = (keyLower && keyLower === panicKeyLower) || (e.code && e.code === panicState.key);

      if (match) {
        const isInput =
          e.target &&
          (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);
        if (isInput && panicState.key !== '`' && panicState.key !== 'Escape') {
          return;
        }

        e.preventDefault();
        e.stopPropagation();
        triggerPanic();
      }
    },
    true
  );
}

function triggerPanic() {
  const targetUrl = normalizeHttpUrl(panicState.url);
  try {
    document.body.innerHTML = '';
    window.location.replace(targetUrl);
  } catch {
    window.location.href = targetUrl;
  }
}

function updatePanicUI() {
  if (els.settingsPanicKeyDisplay) els.settingsPanicKeyDisplay.textContent = panicState.key;
  if (els.settingsPanicUrlInput) els.settingsPanicUrlInput.value = panicState.url;
  if (els.recordKeyStatus) {
    els.recordKeyStatus.classList.toggle('is-hidden', !panicState.isRecording);
  }
  if (els.recordPanicKeyBtn) {
    els.recordPanicKeyBtn.textContent = panicState.isRecording ? 'Listening...' : 'Bind Key';
  }
}

function setSettingsTab(tabId) {
  els.settingsTabBtns.forEach((btn) => {
    const isActive = btn.dataset.settingsTab === tabId;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  els.settingsPanes.forEach((pane) => {
    pane.classList.toggle('is-hidden', pane.dataset.settingsPane !== tabId);
  });
  if (tabId !== 'panic' && panicState.isRecording) {
    panicState.isRecording = false;
    updatePanicUI();
  }
}

function showInlineFeedback(el, message, isError = false) {
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('is-error', isError);
  el.classList.remove('is-hidden');
}

function normalizeHttpUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'https://www.google.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    return ok;
  } catch {
    return false;
  }
}

function renderCatalog() {
  if (els.toolbarControls) els.toolbarControls.classList.remove('is-hidden');
  if (els.catalogStatus) els.catalogStatus.classList.remove('is-hidden');
  if (els.gamesGrid) els.gamesGrid.classList.remove('is-hidden');

  if (!els.gamesGrid) return;

  if (state.isLoading) {
    if (els.catalogStatus) els.catalogStatus.textContent = 'Loading catalog...';
    els.gamesGrid.innerHTML = '';
    els.loadMoreWrap?.classList.add('is-hidden');
    return;
  }

  if (state.errorMessage && state.games.length === 0) {
    if (els.catalogStatus) els.catalogStatus.textContent = '';
    els.loadMoreWrap?.classList.add('is-hidden');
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
  if (els.footerGameCount) {
    els.footerGameCount.textContent = String(state.games.length);
  }
  if (els.randomBtn) els.randomBtn.disabled = state.games.length === 0;
  if (els.heroRandomBtn) els.heroRandomBtn.disabled = state.games.length === 0;

  if (state.games.length === 0) {
    if (els.catalogStatus) els.catalogStatus.textContent = '0 games in catalog';
    els.loadMoreWrap?.classList.add('is-hidden');
    els.gamesGrid.innerHTML = `
      <div class="empty-state">
        <h2>No games added yet</h2>
        <p>Add game objects with an iframe tag to games.json to display them here.</p>
      </div>
    `;
    return;
  }

  if (filtered.length === 0) {
    els.loadMoreWrap?.classList.add('is-hidden');
    const isFavEmpty = state.activeCategory === 'favorites' && !state.searchQuery.trim();
    if (els.catalogStatus) els.catalogStatus.textContent = `0 matching activities (${state.games.length} total)`;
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
      if (els.searchInput) els.searchInput.value = '';
      els.searchClearBtn?.classList.add('is-hidden');
      setCategory('all');
    });
    return;
  }

  const visibleSlice = filtered.slice(0, state.visibleLimit);
  const remaining = filtered.length - visibleSlice.length;

  if (els.catalogStatus) {
    els.catalogStatus.textContent = `Showing ${visibleSlice.length} of ${filtered.length} (${state.games.length} total)`;
  }
  els.gamesGrid.innerHTML = visibleSlice.map(renderCardMarkup).join('');
  attachImageFallbacks(els.gamesGrid);

  if (els.loadMoreWrap && els.loadMoreBtn) {
    if (remaining > 0) {
      els.loadMoreWrap.classList.remove('is-hidden');
      els.loadMoreBtn.textContent = `Load More (${remaining} remaining)`;
    } else {
      els.loadMoreWrap.classList.add('is-hidden');
    }
  }
}

async function fetchJsonArray(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('games.json must contain an array.');
  return data;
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
  const paths = ['./games.json', 'games.json', '/games.json', './public/games.json', '/public/games.json'];
  let lastErr = null;
  for (const p of paths) {
    try {
      const data = await fetchJsonArray(p);
      state.publicPrefix = p.includes('public') ? './public/' : './';
      return data;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not load games.json');
}

function initCatalog() {
  state.errorMessage = '';

  if (Array.isArray(EMBEDDED_GAMES) && EMBEDDED_GAMES.length > 0) {
    state.games = deduplicateGames(EMBEDDED_GAMES);
    state.isLoading = false;
    syncCategoryCounts();
    renderHero();
    renderSnapshotBar();
    renderShelves();
    renderCatalog();
    renderCreditsGamesModalList();
    return;
  }

  state.isLoading = true;
  renderSnapshotBar();
  renderShelves();
  renderCatalog();

  fetchLocalGames()
    .then((localGames) => {
      state.games = deduplicateGames(localGames);
      state.isLoading = false;
      syncCategoryCounts();
      renderHero();
      renderSnapshotBar();
      renderShelves();
      renderCatalog();
      renderCreditsGamesModalList();
    })
    .catch((err) => {
      state.isLoading = false;
      state.errorMessage = `Could not load games.json (${err instanceof Error ? err.message : 'network error'}).`;
      renderSnapshotBar();
      renderShelves();
      renderCatalog();
    });
}

function openAuthModal() {
  els.modalAuthError?.classList.add('is-hidden');
  els.authNewtabWrap?.classList.add('is-hidden');
  if (els.authOpenNewtabLink && typeof window !== 'undefined') {
    els.authOpenNewtabLink.href = window.location.href;
  }
  els.authModal?.classList.remove('is-hidden');
}

function friendlyAuthError(error) {
  const code = String(error?.code || '');
  const rawMsg = error instanceof Error ? error.message : String(error || '');
  const text = `${code} ${rawMsg}`.toLowerCase();

  if (text.includes('popup-closed-by-user')) {
    return { message: 'Sign-in was canceled before completion.', suggestNewTab: false };
  }
  if (text.includes('cancelled-popup-request')) {
    return { message: 'A sign-in popup is already open. Check your browser windows.', suggestNewTab: false };
  }
  if (text.includes('popup-blocked') || text.includes('operation-not-supported-in-this-environment')) {
    return {
      message: 'Your browser blocked the embedded sign-in popup. Open the app in a new tab below to sign in.',
      suggestNewTab: true,
    };
  }
  if (text.includes('unauthorized-domain')) {
    return {
      message: 'This host domain is not enabled for popup sign-in. Try opening in a new tab or continue locally.',
      suggestNewTab: true,
    };
  }
  if (text.includes('network-request-failed')) {
    return {
      message: 'Network error while reaching Google Sign-In. Check your connection and try again.',
      suggestNewTab: false,
    };
  }
  return {
    message: rawMsg || 'Could not sign in right now. You can still play and save locally.',
    suggestNewTab: text.includes('blocked') || text.includes('storage'),
  };
}

async function handleGoogleSignIn() {
  els.modalAuthError?.classList.add('is-hidden');
  els.authNewtabWrap?.classList.add('is-hidden');
  if (els.modalGoogleSigninBtn) els.modalGoogleSigninBtn.disabled = true;
  if (els.modalGoogleSigninLabel) els.modalGoogleSigninLabel.textContent = 'Signing in...';

  try {
    const fb = await getFirebase();
    if (!fb) {
      throw new Error('Cloud sign-in is blocked or unavailable in this browser.');
    }
    await fb.signInWithGoogle();
    els.authModal?.classList.add('is-hidden');
  } catch (error) {
    const { message, suggestNewTab } = friendlyAuthError(error);
    if (suggestNewTab && els.authNewtabWrap) {
      if (els.authOpenNewtabLink && typeof window !== 'undefined') {
        els.authOpenNewtabLink.href = window.location.href;
      }
      els.authNewtabWrap.classList.remove('is-hidden');
    }
    if (els.modalAuthError) {
      els.modalAuthError.textContent = message;
      els.modalAuthError.classList.remove('is-hidden');
    }
  } finally {
    if (els.modalGoogleSigninBtn) els.modalGoogleSigninBtn.disabled = false;
    if (els.modalGoogleSigninLabel) els.modalGoogleSigninLabel.textContent = 'Continue with Google';
  }
}

function teardownUserSubscriptions() {
  if (state.unsubProfile) {
    state.unsubProfile();
    state.unsubProfile = null;
  }
  if (state.unsubProgress) {
    state.unsubProgress();
    state.unsubProgress = null;
  }
  if (state.unsubFriends) {
    state.unsubFriends();
    state.unsubFriends = null;
  }
  if (state.unsubChats) {
    state.unsubChats();
    state.unsubChats = null;
  }
  if (state.unsubMessages) {
    state.unsubMessages();
    state.unsubMessages = null;
  }
}

async function initAuthSync() {
  const fb = await getFirebase();
  if (!fb) return;

  fb.subscribeAuth(async (user) => {
    teardownUserSubscriptions();
    state.user = user || null;
    state.userProfile = null;
    state.friends = [];
    state.chats = [];
    state.activeChatId = null;
    state.messages = [];

    if (!user) {
      loadStoredLists();
      renderAccountUI();
      renderShelves();
      renderCatalog();
      return;
    }

    const localFavorites = Array.from(state.favorites);
    const localRecent = [...state.recentIds];
    const localProgressSnapshot = new Map(state.progressMap);

    try {
      await fb.ensureUserProfile(user, localFavorites, localRecent);
    } catch {}

    state.unsubProfile = fb.subscribeUserProfile(user.uid, (profileData) => {
      if (!profileData) return;
      state.userProfile = profileData;

      const mergedFavs = new Set([...(profileData.favorites || []), ...state.favorites]);
      state.favorites = mergedFavs;
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(mergedFavs)));
      } catch {}

      if (Array.isArray(profileData.recentIds) && profileData.recentIds.length > 0) {
        state.recentIds = [...new Set([...state.recentIds, ...profileData.recentIds])].slice(0, 8);
      }

      renderAccountUI();
      updateTheaterFavoriteButton();
      updateHeroFavoriteButton();
      syncCategoryCounts();
      renderShelves();
      renderCatalog();
    });

    state.unsubProgress = fb.subscribeGameProgressList(user.uid, async (cloudItems) => {
      const cloudMap = new Map();
      for (const item of cloudItems) {
        cloudMap.set(item.gameId, item);
      }

      if (localProgressSnapshot.size > 0) {
        for (const [gameId, localEntry] of localProgressSnapshot.entries()) {
          if (!cloudMap.has(gameId)) {
            const gameObj = state.games.find((g) => g.id === gameId) || {
              id: gameId,
              title: localEntry.gameTitle || gameId,
            };
            fb.saveCloudGameProgress(user.uid, gameObj, localEntry, null).catch(() => {});
          }
        }
        localProgressSnapshot.clear();
      }

      state.progressMap = cloudMap;
      renderAccountUI();
      renderShelves();
      renderCatalog();
    });

    state.unsubFriends = fb.subscribeFriends(user.uid, (friendsList) => {
      state.friends = friendsList;
      renderFriendsList();
      renderSnapshotBar();
    });

    state.unsubChats = fb.subscribeChats(user.uid, (chatsList) => {
      state.chats = chatsList;
      if (!state.activeChatId && chatsList.length > 0) {
        setActiveChat(chatsList[0].id);
      } else {
        renderChatsSidebar();
      }
    });
  });
}

async function setActiveChat(chatId) {
  state.activeChatId = chatId;
  if (state.unsubMessages) {
    state.unsubMessages();
    state.unsubMessages = null;
  }
  renderChatsSidebar();
  if (chatId) {
    const fb = await getFirebase();
    if (!fb) return;
    state.unsubMessages = fb.subscribeMessages(chatId, (msgs) => {
      state.messages = msgs;
      renderMessages();
    });
  } else {
    state.messages = [];
    renderMessages();
  }
}

async function handleTheaterProgressSave(e) {
  e.preventDefault();
  if (!state.currentGameId) return;
  const game = state.games.find((g) => g.id === state.currentGameId);
  if (!game) return;

  const existing = state.progressMap.get(game.id) || null;
  const elapsedMinutes = state.sessionStartMs
    ? Math.max(1, Math.round((Date.now() - state.sessionStartMs) / 60000))
    : 1;

  const payload = {
    gameId: game.id,
    gameTitle: game.title,
    status: els.progressStatusInput?.value || 'playing',
    level: els.progressLevelInput?.value.trim() || '',
    bestScore: els.progressScoreInput?.value.trim() || '',
    checkpointNote: els.progressNoteInput?.value.trim() || '',
    playMinutes: (Number(existing?.playMinutes) || 0) + elapsedMinutes,
    sessionsCount: (Number(existing?.sessionsCount) || 0) + 1,
    localUpdatedAt: Date.now(),
  };

  if (els.progressSaveBtn) els.progressSaveBtn.disabled = true;
  els.progressFeedback?.classList.add('is-hidden');
  els.progressFeedback?.classList.remove('is-error');

  try {
    const fb = state.user?.uid ? await getFirebase() : null;
    if (fb && state.user?.uid) {
      await fb.saveCloudGameProgress(state.user.uid, game, payload, existing);
      showInlineFeedback(els.progressFeedback, `Saved "${game.title}" to your cloud account.`);
    } else {
      state.progressMap.set(game.id, payload);
      saveLocalProgressMap();
      renderSnapshotBar();
      renderShelves();
      renderCatalog();
      showInlineFeedback(els.progressFeedback, `Saved "${game.title}" locally. Sign in anytime to sync to the cloud.`);
    }
    startSessionTimer();
  } catch {
    showInlineFeedback(els.progressFeedback, 'Could not save progress right now. Please try again.', true);
  } finally {
    if (els.progressSaveBtn) els.progressSaveBtn.disabled = false;
  }
}

async function handleProfileSave(e) {
  e.preventDefault();
  if (!state.user?.uid) return;
  if (els.profileSaveBtn) els.profileSaveBtn.disabled = true;
  els.profileFeedback?.classList.add('is-hidden');
  els.profileFeedback?.classList.remove('is-error');

  try {
    const fb = await getFirebase();
    if (!fb) throw new Error('Unavailable');
    await fb.updateUserProfileInfo(state.user.uid, {
      displayName: els.profileNameInput?.value || '',
      studyGoal: els.profileGoalInput?.value || '',
    });
    showInlineFeedback(els.profileFeedback, 'Profile updated.');
  } catch {
    showInlineFeedback(els.profileFeedback, 'Could not update profile.', true);
  } finally {
    if (els.profileSaveBtn) els.profileSaveBtn.disabled = false;
  }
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

function closeTopModal() {
  const modals = [
    els.friendProgressModal,
    els.authModal,
    els.creditsModal,
    els.settingsModal,
    els.socialModal,
    els.accountModal,
  ];
  for (const modal of modals) {
    if (modal && !modal.classList.contains('is-hidden')) {
      modal.classList.add('is-hidden');
      return true;
    }
  }
  return false;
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
      if (state.currentGameId) closeTheater();
      setCategory(tab.dataset.category || 'all');
    });
  });

  els.progressFilterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.progressFilter = tab.dataset.progressFilter || 'all';
      syncCategoryControls();
      renderAccountProgressList();
    });
  });

  els.snapshotTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.openAccount || 'all';
      state.progressFilter = filter;
      syncCategoryControls();
      renderAccountProgressList();
      renderAccountUI();
      els.accountModal?.classList.remove('is-hidden');
    });
  });

  const handleOpenSocial = () => {
    renderAccountUI();
    renderFriendsList();
    renderChatsSidebar();
    els.socialModal?.classList.remove('is-hidden');
  };

  els.snapshotSocialTriggers.forEach((btn) => {
    btn.addEventListener('click', handleOpenSocial);
  });

  // Auth modal triggers
  els.authModalOpenBtn?.addEventListener('click', () => {
    if (state.user) {
      renderAccountUI();
      els.accountModal?.classList.remove('is-hidden');
    } else {
      openAuthModal();
    }
  });

  els.authModalCloseBtn?.addEventListener('click', () => {
    els.authModal?.classList.add('is-hidden');
  });

  els.authContinueLocalBtn?.addEventListener('click', () => {
    els.authModal?.classList.add('is-hidden');
  });

  els.modalGoogleSigninBtn?.addEventListener('click', handleGoogleSignIn);
  els.accountSigninModalBtn?.addEventListener('click', handleGoogleSignIn);
  els.progressSigninInlineBtn?.addEventListener('click', openAuthModal);

  // Copy UID helpers
  els.copyUidBtn?.addEventListener('click', async () => {
    if (!state.user?.uid) return;
    const ok = await copyTextToClipboard(state.user.uid);
    if (ok && els.copyUidFeedback) {
      els.copyUidFeedback.classList.remove('is-hidden');
      setTimeout(() => els.copyUidFeedback?.classList.add('is-hidden'), 1800);
    }
  });

  els.socialCopyUidBtn?.addEventListener('click', async () => {
    if (!state.user?.uid || !els.socialCopyUidBtn) return;
    const ok = await copyTextToClipboard(state.user.uid);
    if (ok) {
      els.socialCopyUidBtn.textContent = 'Copied';
      setTimeout(() => {
        if (els.socialCopyUidBtn) els.socialCopyUidBtn.textContent = 'Copy';
      }, 1800);
    }
  });

  // Modals & Settings events
  els.openProgressBtn?.addEventListener('click', () => {
    renderAccountUI();
    els.accountModal?.classList.remove('is-hidden');
  });
  els.accountModalCloseBtn?.addEventListener('click', () => {
    els.accountModal?.classList.add('is-hidden');
  });

  els.openSocialBtn?.addEventListener('click', handleOpenSocial);
  els.socialModalCloseBtn?.addEventListener('click', () => {
    els.socialModal?.classList.add('is-hidden');
  });

  // Credits modal events
  const handleOpenCredits = () => {
    renderCreditsGamesModalList();
    els.creditsModal?.classList.remove('is-hidden');
  };
  els.openCreditsBtn?.addEventListener('click', handleOpenCredits);
  els.openCreditsFooterBtn?.addEventListener('click', handleOpenCredits);
  els.creditsModalCloseBtn?.addEventListener('click', () => {
    els.creditsModal?.classList.add('is-hidden');
  });
  els.creditsSearchInput?.addEventListener('input', (e) => {
    state.creditsSearchQuery = e.target.value;
    renderCreditsGamesModalList();
  });

  // Settings modal events
  const handleOpenSettings = () => {
    let currentTheme = 'amber';
    try {
      currentTheme = localStorage.getItem('studyexams_theme_v1') || 'amber';
    } catch {}
    renderThemeSwatches(currentTheme);
    updatePanicUI();
    setSettingsTab('theme');
    els.panicUrlFeedback?.classList.add('is-hidden');
    els.settingsCloakFeedback?.classList.add('is-hidden');
    els.settingsModal?.classList.remove('is-hidden');
  };
  els.openSettingsModalBtn?.addEventListener('click', handleOpenSettings);
  els.openSettingsFooterBtn?.addEventListener('click', handleOpenSettings);
  els.settingsModalCloseBtn?.addEventListener('click', () => {
    panicState.isRecording = false;
    updatePanicUI();
    els.settingsModal?.classList.add('is-hidden');
  });

  els.settingsTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.settingsTab || 'theme';
      setSettingsTab(tabId);
    });
  });

  // Backdrop click-to-close for all modals
  [
    els.authModal,
    els.accountModal,
    els.socialModal,
    els.settingsModal,
    els.creditsModal,
    els.friendProgressModal,
  ].forEach((modal) => {
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) {
        if (modal === els.settingsModal) {
          panicState.isRecording = false;
          updatePanicUI();
        }
        modal.classList.add('is-hidden');
      }
    });
  });

  // Global keyboard helpers (/ search focus, Escape closes fullscreen/modal)
  window.addEventListener('keydown', (e) => {
    if (panicState.isRecording) return;
    if (e.key === 'Escape' && panicState.key !== 'Escape') {
      if (state.stageFullscreen) {
        setStageFullscreen(false);
        return;
      }
      closeTopModal();
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const target = e.target;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (!isInput && els.searchInput) {
        e.preventDefault();
        if (state.currentGameId) closeTheater();
        els.searchInput.focus();
      }
    }
  });

  // Panic Keybind handlers (Settings only)
  els.testPanicBtn?.addEventListener('click', triggerPanic);

  els.recordPanicKeyBtn?.addEventListener('click', () => {
    panicState.isRecording = !panicState.isRecording;
    updatePanicUI();
  });

  els.savePanicUrlBtn?.addEventListener('click', () => {
    const raw = els.settingsPanicUrlInput?.value.trim();
    const url = normalizeHttpUrl(raw);
    panicState.url = url;
    if (els.settingsPanicUrlInput) els.settingsPanicUrlInput.value = url;
    try {
      localStorage.setItem('studyexams_panic_url_v1', url);
    } catch {}
    showInlineFeedback(els.panicUrlFeedback, `Safe redirect URL saved: ${url}`);
  });

  // Tab Cloaking presets
  els.cloakPresetsContainer?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-cloak]');
    if (!card) return;
    const cloakId = card.dataset.cloak;
    const preset = CLOAK_PRESETS[cloakId];
    if (preset) {
      setTabCloak(preset.title, preset.icon, cloakId);
      if (els.settingsTitleInput) els.settingsTitleInput.value = preset.title;
      if (els.settingsIconInput) els.settingsIconInput.value = preset.icon.startsWith('data:') ? '' : preset.icon;
      showInlineFeedback(els.settingsCloakFeedback, `Applied ${preset.name} disguise.`);
    }
  });

  els.resetCloakBtn?.addEventListener('click', () => {
    const def = CLOAK_PRESETS.default;
    setTabCloak(def.title, def.icon, 'default');
    if (els.settingsTitleInput) els.settingsTitleInput.value = 'StudyExams';
    if (els.settingsIconInput) els.settingsIconInput.value = '';
    showInlineFeedback(els.settingsCloakFeedback, 'Reset to default tab name and icon.');
  });

  // Custom Cloaking & Website Name/URL submit
  els.settingsForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const customTitle = els.settingsTitleInput?.value.trim() || 'StudyExams';
    const rawIcon = els.settingsIconInput?.value.trim() || '';
    const customIcon = rawIcon ? normalizeHttpUrl(rawIcon) : CLOAK_PRESETS.default.icon;
    setTabCloak(customTitle, customIcon, '');
    showInlineFeedback(els.settingsCloakFeedback, 'Website name and icon URL applied.');
  });

  // Selectable Theme Swatches (One-click theme application)
  els.themeSwatchesGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-theme-pick]');
    if (!card) return;
    const themeId = card.dataset.themePick;
    if (themeId) {
      applyTheme(themeId);
    }
  });

  els.signoutBtn?.addEventListener('click', async () => {
    const fb = await getFirebase();
    fb?.signOutAccount().catch(() => {});
  });

  els.theaterProgressForm?.addEventListener('submit', handleTheaterProgressSave);
  els.accountProfileForm?.addEventListener('submit', handleProfileSave);

  els.accountProgressList?.addEventListener('click', async (e) => {
    const resumeBtn = e.target.closest('[data-resume-game-id]');
    if (resumeBtn) {
      els.accountModal?.classList.add('is-hidden');
      launchGame(resumeBtn.dataset.resumeGameId);
      return;
    }

    const delBtn = e.target.closest('[data-delete-progress-id]');
    if (delBtn) {
      const gameId = delBtn.dataset.deleteProgressId;
      if (state.user?.uid) {
        const fb = await getFirebase();
        await fb?.deleteCloudGameProgress(state.user.uid, gameId).catch(() => {});
      } else {
        state.progressMap.delete(gameId);
        saveLocalProgressMap();
        renderAccountUI();
        renderShelves();
        renderCatalog();
      }
    }
  });

  // Social & Friends events
  els.openAddFriendBtn?.addEventListener('click', () => {
    els.addFriendFormWrap?.classList.toggle('is-hidden');
  });

  els.addFriendForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user?.uid) {
      showInlineFeedback(els.friendAddFeedback, 'Please sign in first to add friends.', true);
      return;
    }
    const fUid = els.friendUidInput?.value.trim() || '';
    const fName = els.friendNameInput?.value.trim() || '';
    if (!fUid || !fName) return;

    els.friendAddFeedback?.classList.add('is-hidden');
    els.friendAddFeedback?.classList.remove('is-error');
    try {
      const fb = await getFirebase();
      if (!fb) throw new Error('Cloud database unavailable.');
      await fb.addFriend(state.user.uid, fUid, fName);
      if (els.friendUidInput) els.friendUidInput.value = '';
      if (els.friendNameInput) els.friendNameInput.value = '';
      els.addFriendFormWrap?.classList.add('is-hidden');
      showInlineFeedback(els.friendAddFeedback, 'Friend added successfully!');
    } catch (err) {
      showInlineFeedback(
        els.friendAddFeedback,
        err instanceof Error ? err.message : 'Could not add friend.',
        true
      );
    }
  });

  els.friendsListContainer?.addEventListener('click', async (e) => {
    const removeBtn = e.target.closest('[data-remove-friend-uid]');
    if (removeBtn) {
      const fUid = removeBtn.dataset.removeFriendUid;
      if (state.user?.uid) {
        const fb = await getFirebase();
        await fb?.removeFriend(state.user.uid, fUid).catch(() => {});
      }
      return;
    }

    const chatBtn = e.target.closest('[data-chat-friend-uid]');
    if (chatBtn) {
      if (!state.user?.uid) return;
      const fUid = chatBtn.dataset.chatFriendUid;
      const fName = chatBtn.dataset.friendName;
      const existingChat = state.chats.find((c) => !c.isGroup && c.members.includes(fUid));
      if (existingChat) {
        setActiveChat(existingChat.id);
      } else {
        const fb = await getFirebase();
        const chatId = await fb?.createChatRoom([state.user.uid, fUid], false, `Chat with ${fName}`).catch(() => null);
        if (chatId) setActiveChat(chatId);
      }
      return;
    }

    const progressBtn = e.target.closest('[data-view-friend-uid]');
    if (progressBtn) {
      const fUid = progressBtn.dataset.viewFriendUid;
      const fName = progressBtn.dataset.friendName;
      if (els.friendModalTitle) els.friendModalTitle.textContent = `${fName}'s Game Progress`;
      if (els.friendModalContent) {
        els.friendModalContent.innerHTML = '<div class="stage-spinner modal-center-spinner"></div>';
      }
      els.friendProgressModal?.classList.remove('is-hidden');

      try {
        const fb = await getFirebase();
        if (!fb) throw new Error('Unavailable');
        const progressItems = await fb.fetchFriendProgress(fUid);
        if (!els.friendModalContent) return;
        if (progressItems.length === 0) {
          els.friendModalContent.innerHTML =
            '<p class="friend-modal-empty">No saved game progress found for this friend yet.</p>';
        } else {
          els.friendModalContent.innerHTML = progressItems
            .map((item) => {
              const game = state.games.find((g) => g.id === item.gameId);
              const t = game?.title || item.gameTitle || item.gameId;
              const meta = [
                item.level,
                item.bestScore ? `Best ${item.bestScore}` : '',
                item.playMinutes ? `${item.playMinutes}m played` : '',
              ]
                .filter(Boolean)
                .join(' · ');
              return `
                <div class="progress-entry-card">
                  <div class="progress-entry-body">
                    <h4 class="progress-entry-title">${escapeHtml(t)}</h4>
                    <p class="progress-entry-meta tabular-nums">
                      <span class="progress-entry-status${item.status === 'completed' ? ' is-completed' : ''}">
                        ${escapeHtml(STATUS_LABELS[item.status] || 'Playing')}
                      </span>${meta ? ` · ${escapeHtml(meta)}` : ''}
                    </p>
                    ${item.checkpointNote ? `<p class="progress-entry-note">${escapeHtml(item.checkpointNote)}</p>` : ''}
                  </div>
                </div>
              `;
            })
            .join('');
        }
      } catch {
        if (els.friendModalContent) {
          els.friendModalContent.innerHTML =
            '<p class="friend-modal-error">Could not load friend progress.</p>';
        }
      }
    }
  });

  els.closeFriendModalBtn?.addEventListener('click', () => {
    els.friendProgressModal?.classList.add('is-hidden');
  });

  els.chatRoomsSidebar?.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-chat-id]');
    if (tab) {
      setActiveChat(tab.dataset.chatId);
    }
  });

  els.chatMessageForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user || !state.activeChatId) return;
    const text = els.chatInputText?.value.trim() || '';
    if (!text) return;
    const senderName = state.userProfile?.displayName || state.user.displayName || 'Student';

    if (els.chatInputText) els.chatInputText.value = '';
    const fb = await getFirebase();
    await fb?.sendMessage(state.activeChatId, state.user.uid, senderName, text).catch(() => {});
  });

  els.newGroupBtn?.addEventListener('click', () => {
    els.groupCreateFeedback?.classList.add('is-hidden');
    if (!state.user || state.friends.length === 0) {
      els.newGroupFormWrap?.classList.remove('is-hidden');
      showInlineFeedback(
        els.groupCreateFeedback,
        state.user ? 'Add at least one friend first to create a group chat.' : 'Sign in and add a friend first.',
        true
      );
      return;
    }
    els.newGroupFormWrap?.classList.toggle('is-hidden');
    if (els.newGroupFormWrap && !els.newGroupFormWrap.classList.contains('is-hidden')) {
      els.groupNameInput?.focus();
    }
  });

  els.newGroupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user || state.friends.length === 0) {
      showInlineFeedback(els.groupCreateFeedback, 'Add at least one friend first.', true);
      return;
    }
    const groupName = els.groupNameInput?.value.trim() || 'Study & Gaming Squad';
    const memberUids = [state.user.uid, ...state.friends.map((f) => f.friendUid)];
    try {
      const fb = await getFirebase();
      if (!fb) throw new Error('Unavailable');
      const chatId = await fb.createChatRoom(memberUids, true, groupName);
      if (els.groupNameInput) els.groupNameInput.value = '';
      els.newGroupFormWrap?.classList.add('is-hidden');
      if (chatId) setActiveChat(chatId);
    } catch {
      showInlineFeedback(els.groupCreateFeedback, 'Could not create group chat.', true);
    }
  });

  els.searchInput?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.visibleLimit = PAGE_SIZE;
    els.searchClearBtn?.classList.toggle('is-hidden', !state.searchQuery.trim());
    renderShelves();
    renderCatalog();
  });

  els.searchClearBtn?.addEventListener('click', () => {
    state.searchQuery = '';
    if (els.searchInput) {
      els.searchInput.value = '';
      els.searchInput.focus();
    }
    els.searchClearBtn?.classList.add('is-hidden');
    state.visibleLimit = PAGE_SIZE;
    renderShelves();
    renderCatalog();
  });

  els.sortSelect?.addEventListener('change', (e) => {
    state.sortOrder = e.target.value;
    state.visibleLimit = PAGE_SIZE;
    renderCatalog();
  });

  els.loadMoreBtn?.addEventListener('click', () => {
    state.visibleLimit += PAGE_SIZE;
    renderCatalog();
  });

  if (els.gamesGrid) handleGridInteraction(els.gamesGrid);
  if (els.recentGrid) handleGridInteraction(els.recentGrid);
  if (els.popularGrid) handleGridInteraction(els.popularGrid);

  els.randomBtn?.addEventListener('click', launchRandomGame);
  els.heroRandomBtn?.addEventListener('click', launchRandomGame);

  els.heroPrevBtn?.addEventListener('click', () => {
    state.heroIndex -= 1;
    renderHero();
  });
  els.heroNextBtn?.addEventListener('click', () => {
    state.heroIndex += 1;
    renderHero();
  });
  els.heroDots?.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-hero-idx]');
    if (!dot) return;
    const idx = Number(dot.dataset.heroIdx);
    if (!Number.isNaN(idx)) {
      state.heroIndex = idx;
      renderHero();
    }
  });

  els.brandLink?.addEventListener('click', (e) => {
    e.preventDefault();
    if (state.currentGameId) closeTheater();
    setCategory('all');
  });

  els.backToLibraryBtn?.addEventListener('click', closeTheater);
  els.stageBackBtn?.addEventListener('click', closeTheater);

  els.stageRetryBtn?.addEventListener('click', () => {
    const game = state.games.find((g) => g.id === state.currentGameId);
    if (game) mountGameIframe(game);
  });

  els.favoriteTheaterBtn?.addEventListener('click', () => {
    if (state.currentGameId) toggleFavorite(state.currentGameId);
  });

  els.reloadGameBtn?.addEventListener('click', () => {
    const game = state.games.find((g) => g.id === state.currentGameId);
    if (game) mountGameIframe(game);
  });

  els.theaterWideBtn?.addEventListener('click', () => {
    state.cinemaWide = !state.cinemaWide;
    els.theaterSection?.classList.toggle('is-cinema-wide', state.cinemaWide);
    els.theaterWideBtn?.setAttribute('aria-pressed', String(state.cinemaWide));
    if (els.theaterWideLabel) {
      els.theaterWideLabel.textContent = state.cinemaWide ? 'Standard Fit' : 'Cinema Fit';
    }
  });

  els.fullscreenBtn?.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => setStageFullscreen(false));
      return;
    }
    if (state.stageFullscreen) {
      setStageFullscreen(false);
      return;
    }
    const target = els.iframeStage;
    if (!target) return;
    const req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (typeof req === 'function') {
      Promise.resolve()
        .then(() => req.call(target))
        .catch(() => {
          setStageFullscreen(true);
        });
    } else {
      setStageFullscreen(true);
    }
  });

  els.stageExitFullscreenBtn?.addEventListener('click', exitAnyFullscreen);

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && state.stageFullscreen) {
      setStageFullscreen(false);
    }
  });

  els.clearRecentBtn?.addEventListener('click', () => {
    state.recentIds = [];
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {}
    if (state.user?.uid) {
      getFirebase()
        .then((fb) => fb?.syncUserLibraryLists(state.user.uid, Array.from(state.favorites), []))
        .catch(() => {});
    }
    renderShelves();
  });

  els.clearDataBtn?.addEventListener('click', () => {
    state.favorites.clear();
    saveFavorites();
    updateTheaterFavoriteButton();
    updateHeroFavoriteButton();
    syncCategoryCounts();
    renderShelves();
    renderCatalog();
  });
}

export function startAuthSync() {
  if (state.authSyncStarted) return Promise.resolve();
  state.authSyncStarted = true;
  return initAuthSync().catch((err) => {
    console.error('Auth sync warning:', err);
  });
}

export function initApp() {
  if (state.initialized) return;
  state.initialized = true;
  refreshEls();

  try {
    loadStoredLists();
  } catch (err) {
    console.error('loadStoredLists warning:', err);
  }

  try {
    syncCategoryControls();
    bindEvents();
  } catch (err) {
    console.error('Event binding error:', err);
  }

  // Render catalog synchronously BEFORE async auth/network work
  initCatalog();

  try {
    initPanicSystem();
  } catch (err) {
    console.error('initPanicSystem warning:', err);
  }

  try {
    const savedTheme = localStorage.getItem('studyexams_theme_v1') || 'amber';
    applyTheme(savedTheme);

    const savedCloak = localStorage.getItem('studyexams_cloak_preset_v1') || 'default';
    const savedTitle = localStorage.getItem('studyexams_title_v1') || 'StudyExams — Practice Quizzes & Study Breaks';
    const savedIcon = localStorage.getItem('studyexams_icon_v1') || (CLOAK_PRESETS[savedCloak]?.icon || '');
    setTabCloak(savedTitle, savedIcon, savedCloak);
    if (els.settingsTitleInput) els.settingsTitleInput.value = savedTitle;
    if (els.settingsIconInput) els.settingsIconInput.value = savedIcon.startsWith('data:') ? '' : savedIcon;
  } catch (err) {
    console.error('Theme/cloak restore warning:', err);
  }

  if (typeof window !== 'undefined') {
    window.__PLAYDECK_UI_BOOTED__ = true;
    window.__PLAYDECK_START_AUTH__ = startAuthSync;
    if (typeof window.__PLAYDECK_GET_FIREBASE__ === 'function') {
      startAuthSync();
    }
  } else {
    startAuthSync();
  }
}
