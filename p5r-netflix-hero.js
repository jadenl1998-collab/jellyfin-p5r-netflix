/* ==========================================================================
   Phantom Stream v8 — Modern Cinema × Persona 5 Royal Enhancer
   ES2019-compatible (safe for Windows Jellyfin Media Player Qt 5.15 /
   Chromium 83, official Android Jellyfin app, and modern web browsers).

   Features:
   - Desktop shell: persistent collapsible Left Rail, centered Pill Romaji
     Search Bar, and "I Feel Lucky" wildcard popup (no page navigation)
   - Romaji Search Engine (folder Romaji + kana-to-Romaji, zero Pinyin)
   - Dynamic minimal P5R Play-Emblem Brand Wordmark
   - Solo framed Cinema Billboard Hero with hover arrows & quick P5R wipe
   - Universal Card -> Quick-View Popup Modal + hardware Back closes overlays
   - In-video non-interrupting Episode Switcher Drawer + Session Play fallback
   - Uniform Continue Watching & Next Up cards with BIG episode titles,
     hover episode thumbnail preview, icon status pills & pixel mascot
   - Distinct Shows (portal burst) vs TV icons across rail, drawer & deck
   - Mobile Floating Pill Dock (Home, Search, Favorites, Category) & sheet
   - Snappy P5R blade page transition, mini loader & auto-hiding scrollbars
   ========================================================================== */

(function () {
    'use strict';

    if (window.__p5rNetflixLoaded) {
        return;
    }
    window.__p5rNetflixLoaded = true;

    var ROTATE_MS = 8000;
    var HERO_LIMIT = 8;
    var NEW_EP_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
    var CATALOG_TTL_MS = 5 * 60 * 1000;
    var ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

    var state = {
        views: {},
        viewsOrder: [],
        viewsLoaded: false,
        viewsPromise: null,
        catalog: null,
        catalogFetchedAt: 0,
        catalogPromise: null,
        luckyHistory: [],
        currentRouteKey: '',
        currentDetailId: '',
        currentDetailItem: null,
        heroTimer: null,
        heroPaused: false,
        slides: [],
        activeIndex: 0,
        heroEl: null,
        refreshTimer: null,
        observer: null,
        epSeriesCache: {},
        lastBouncedEpId: '',
        lastTransitionRoute: '',
        scrollHeaderBound: false,
        scrollIdleTimer: null,
        cardModalBound: false,
        touchGuardBound: false,
        modalKeyBound: false,
        historyBound: false,
        ignoreNextPop: false,
        overlayDepth: 0,
        slashTimer: null,
        loaderTimer: null,
        loaderDelayTimer: null,
        modalEl: null,
        modalSeriesId: '',
        catSheetOpen: false,
        mobileSearchOpen: false,
        osdDrawerOpen: false,
        osdSeriesId: '',
        osdCurrentEpId: '',
        homeBadgeCache: null,
        homeBadgesLoading: false,
        homeBadgesFetchedAt: 0,
        mobileNavEl: null,
        topSearchTimer: null,
        mobileSearchTimer: null,
        pageSearchTimer: null,
        railCollapsed: false
    };

    try {
        state.railCollapsed = window.localStorage && window.localStorage.getItem('p5RailCollapsed') === '1';
    } catch (e) {
        state.railCollapsed = false;
    }

    /* --- Unified P5R Faceted SVG Icons (explicit fill="currentColor") --- */
    var ICON_PLAY_SVG = '<svg class="p5-btn-svg p5-svg-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.5 4.2L20 12 6.5 19.8 9.2 12z"/></svg>';
    var ICON_INFO_SVG = '<svg class="p5-btn-svg p5-svg-info" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l9.2 5.2v9.6L12 22l-9.2-5.2V7.2L12 2zm0 2.3L4.8 8.3v7.4L12 19.7l7.2-4V8.3L12 4.3zm-1.1 5.9h2.2v6.2h-2.2v-6.2zm0-3.3h2.2v2.1h-2.2V6.9z"/></svg>';
    var ICON_HEART_OUTLINE_SVG = '<svg class="p5-btn-svg p5-svg-heart p5-heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>';
    var ICON_HEART_FILLED_SVG = '<svg class="p5-btn-svg p5-svg-heart p5-heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>';
    var ICON_EXT_SVG = '<svg class="p5-btn-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 3h7v7h-2.2V6.7l-9.1 9.1-1.5-1.5 9.1-9.1H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>';
    var ICON_HOME_SVG = '<svg class="p5-bnav-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l9.5 8.2-1.4 1.6-1.6-1.4V20h-5v-5.5h-3V20h-5v-8.8L3.9 12.6 2.5 11 12 2.8z"/></svg>';
    var ICON_SEARCH_SVG = '<svg class="p5-bnav-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10.5 3a7.5 7.5 0 015.9 12.1l4.8 4.8-1.5 1.5-4.8-4.8A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>';
    var ICON_CATEGORY_SVG = '<svg class="p5-bnav-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.5 3L11 7.5 6.5 12 2 7.5 6.5 3zm11 0L22 7.5 17.5 12 13 7.5 17.5 3zm-11 9L11 16.5 6.5 21 2 16.5 6.5 12zm11 0L22 16.5 17.5 21 13 16.5 17.5 12z"/></svg>';
    var ICON_DICE_SVG = '<svg class="p5-btn-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm2.8 4.2a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm8.4 0a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zM12 10.4a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm-4.2 3.2a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm8.4 0a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2z"/></svg>';
    var ICON_EPISODES_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 5h16v2.4H4V5zm0 5.5h16v2.4H4v-2.4zm0 5.5h11v2.4H4V16zm13-1.2l4.5 2.7L17 20.2v-5.4z"/></svg>';
    var ICON_RAIL_TOGGLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5h18v14H3V5zm2 2v10h4.5V7H5zm6.5 0v10H19V7h-7.5z"/></svg>';
    var ICON_STAR_SVG = '<svg class="p5-loader-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l2.7 6.8L22 9.4l-5.6 4.7 1.8 7.2L12 17.5l-6.2 3.8 1.8-7.2L2 9.4l7.3-.8L12 1.8z"/></svg>';

    /* Mini status pill SVG icons */
    var ICON_PILL_SPARK_SVG = '<svg class="p5-pill-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5l2.6 7.4L22 11.5l-7.4 2.6L12 21.5l-2.6-7.4L2 11.5l7.4-2.6L12 1.5z"/></svg>';
    var ICON_PILL_PLAY_SVG = '<svg class="p5-pill-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4l14 8-14 8V4z"/></svg>';
    var ICON_PILL_STAR_SVG = '<svg class="p5-pill-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l3 6.6L22 9.4l-5.2 4.8L18.2 21 12 17.4 5.8 21l1.4-6.8L2 9.4l7-.8L12 2z"/></svg>';
    var ICON_PILL_NEXT_SVG = '<svg class="p5-pill-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 5l10 7-10 7V5zm11 0h3.2v14H15V5z"/></svg>';

    /* --- Distinct P5R Library Icons (Shows != TV!) --- */
    var LIB_ICONS = {
        airing: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 1L3 14h7l-1 9 12-14h-8l0-8z"/></svg>',
        anime: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 8.5l4.8-2.3L12 9.5l5.2-3.3L22 8.5l-2.4 7.3L12 18.8l-7.6-3L2 8.5zm5.2 2.2l-1.4 1.6 3.5 1.4 1-1.9-3.1-1.1zm9.6 0l-3.1 1.1 1 1.9 3.5-1.4-1.4-1.6z"/></svg>',
        'anime movies': '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5l16-3 1 4-16 3-1-4zm0 5h18v11H3V10zm9 2.2l-1.1 2.4-2.6.3 2 1.8-.6 2.5 2.3-1.3 2.3 1.3-.6-2.5 2-1.8-2.6-.3L12 12.2z"/></svg>',
        /* Sci-Fi Portal Swirl + Comic Stars for animated Shows */
        shows: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c3.4 0 6.4-1.8 8-4.5l-2.3-1.3C16.5 17.6 14.4 19 12 19c-3.9 0-7-3.1-7-7s3.1-7 7-7c2.3 0 4.3 1.1 5.6 2.8L15 9.2c-.8-1-2-1.7-3.4-1.7-2.4 0-4.4 2-4.4 4.5s2 4.5 4.4 4.5c2 0 3.7-1.4 4.2-3.2l-2.4-.7c-.3.9-1 1.5-1.8 1.5-1.1 0-2-1-2-2.1s.9-2.1 2-2.1c.6 0 1.2.3 1.6.8L21.5 8C20 4.8 16.3 2.5 12 2.5zM19.8 2.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7z"/></svg>',
        /* Classic Antenna TV + Play screen for TV */
        tv: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8.5 3l3.5 3.5L15.5 3l1.4 1.4L14.3 7H21v13H3V7h6.7L7.1 4.4 8.5 3zM5 9v9h14V9H5zm4 2l7 3.5L9 18v-7z"/></svg>',
        movies: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 3a2 2 0 11-2 2 2 2 0 012-2zm-5 7a2 2 0 112-2 2 2 0 01-2 2zm5 7a2 2 0 112-2 2 2 0 01-2 2zm5-7a2 2 0 112-2 2 2 0 01-2 2z"/></svg>',
        animation: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1l2.8 6.5L22 6l-4.2 5.5L22 17l-7.2-1.5L12 22l-2.8-6.5L2 17l4.2-5.5L2 6l7.2 1.5L12 1z"/></svg>',
        favorites: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>',
        collections: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 6l12-3 1 3H4v11H2V6h2zm4 3h14v12H8V9zm7 2.2l-1.1 2.3-2.5.4 1.8 1.8-.4 2.5 2.2-1.2 2.2 1.2-.4-2.5 1.8-1.8-2.5-.4L15 11.2z"/></svg>',
        playlists: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 6h12v2.5H3V6zm0 5h12v2.5H3V11zm0 5h8v2.5H3V16zm11-2l7 4-7 4v-8z"/></svg>'
    };

    /* --- Helpers --- */
    function isApiReady() {
        return !!(
            window.ApiClient &&
            typeof window.ApiClient.getCurrentUserId === 'function' &&
            window.ApiClient.getCurrentUserId() &&
            typeof window.ApiClient.getJSON === 'function' &&
            typeof window.ApiClient.getUrl === 'function'
        );
    }

    function getUserId() {
        return window.ApiClient.getCurrentUserId();
    }

    function getServerId() {
        if (window.ApiClient && typeof window.ApiClient.serverId === 'function') {
            var sid = window.ApiClient.serverId();
            if (sid) {
                return sid;
            }
        }
        var el = document.querySelector('[data-serverid]');
        return el ? (el.getAttribute('data-serverid') || '') : '';
    }

    function getDeviceId() {
        try {
            if (window.ApiClient && typeof window.ApiClient.deviceId === 'function') {
                return window.ApiClient.deviceId() || '';
            }
        } catch (e) {
            /* ignore */
        }
        return '';
    }

    function getApiUrl(path, params) {
        return window.ApiClient.getUrl(path, params || {});
    }

    function getJSON(path, params) {
        return window.ApiClient.getJSON(getApiUrl(path, params));
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function pad2(num) {
        var n = parseInt(num, 10);
        if (isNaN(n)) {
            return '';
        }
        return n < 10 ? '0' + n : String(n);
    }

    function isAsciiOnly(text) {
        return /^[\x20-\x7E]+$/.test(text);
    }

    function isDesktopWidth() {
        return (window.innerWidth || document.documentElement.clientWidth || 1024) >= 900;
    }

    function getQueryParam(name) {
        var hash = window.location.hash || '';
        var search = window.location.search || '';
        var sources = [hash, search];
        var i;
        for (i = 0; i < sources.length; i++) {
            var qIdx = sources[i].indexOf('?');
            if (qIdx === -1) {
                continue;
            }
            var qs = sources[i].slice(qIdx + 1).split('&');
            var j;
            for (j = 0; j < qs.length; j++) {
                var pair = qs[j].split('=');
                if (decodeURIComponent(pair[0] || '') === name) {
                    return decodeURIComponent(pair[1] || '');
                }
            }
        }
        return '';
    }

    function extractIdFromHref(href) {
        if (!href) {
            return '';
        }
        var qIdx = href.indexOf('?');
        if (qIdx === -1) {
            return '';
        }
        var qs = href.slice(qIdx + 1).split('&');
        var i;
        for (i = 0; i < qs.length; i++) {
            var pair = qs[i].split('=');
            if (decodeURIComponent(pair[0] || '') === 'id') {
                return decodeURIComponent(pair[1] || '');
            }
        }
        return '';
    }

    function getRoutePath() {
        var h = (window.location.hash || '').toLowerCase();
        var cleaned = '';
        if (h) {
            cleaned = h.replace(/^#!?\/?/, '');
        } else {
            cleaned = (window.location.pathname || '').toLowerCase().replace(/^\/web\/?/, '').replace(/^\/+/, '');
        }
        var qIdx = cleaned.indexOf('?');
        if (qIdx !== -1) {
            cleaned = cleaned.slice(0, qIdx);
        }
        return cleaned.replace(/\.html$/, '');
    }

    function isVideoPage() {
        var route = getRoutePath();
        return route.indexOf('video') !== -1 || document.documentElement.classList.contains('transparentDocument');
    }

    function isDashboardRoute() {
        var route = getRoutePath();
        var admin = [
            'dashboard',
            'configuration',
            'plugins',
            'log',
            'networking',
            'playback',
            'branding',
            'libraries',
            'users',
            'mypreferences',
            'scheduledtasks',
            'wizard',
            'selectserver'
        ];
        var i;
        for (i = 0; i < admin.length; i++) {
            if (route.indexOf(admin[i]) !== -1) {
                return true;
            }
        }
        return false;
    }

    function isBlockedPage() {
        var route = getRoutePath();
        if (isDashboardRoute() || isVideoPage()) {
            return true;
        }
        if (route.indexOf('login') !== -1 || route.indexOf('details') !== -1 || route.indexOf('search') !== -1) {
            return true;
        }
        if (document.querySelector('#loginPage:not(.hide)')) {
            return true;
        }
        return false;
    }

    function isDetailPage() {
        if (isVideoPage()) {
            return false;
        }
        var route = getRoutePath();
        if (route.indexOf('details') !== -1 || route === 'item') {
            return true;
        }
        return !!document.querySelector('#itemDetailPage:not(.hide)');
    }

    function isSearchPage() {
        return getRoutePath().indexOf('search') !== -1 || !!document.querySelector('#searchPage:not(.hide)');
    }

    function updateBackdropMode() {
        if (!document.body) {
            return;
        }
        var isLogin = !!document.querySelector('#loginPage:not(.hide)') || getRoutePath().indexOf('login') !== -1;
        var isDash = isDashboardRoute();
        document.body.classList.toggle('p5-is-login', isLogin);
        document.body.classList.toggle('p5-is-dashboard', isDash);
        var allow = isDetailPage() && !isVideoPage();
        document.body.classList.toggle('p5-allow-backdrop', allow);
        var railOn = isDesktopWidth() && !isLogin && !isDash && !isVideoPage() && isApiReady();
        document.body.classList.toggle('p5-rail-active', railOn);
        document.body.classList.toggle('p5-rail-collapsed', !!state.railCollapsed);
    }

    function isHomePage() {
        var route = getRoutePath();
        if (isBlockedPage() || isDetailPage()) {
            return false;
        }
        if (route === '' || route === 'home' || route === 'index') {
            return !!document.querySelector('.homeSectionsContainer');
        }
        return false;
    }

    function getCurrentLibraryId() {
        if (isBlockedPage() || isDetailPage() || isHomePage()) {
            return '';
        }
        return getQueryParam('topParentId') || getQueryParam('parentId') || '';
    }

    function isMovieLibrary(lib) {
        if (!lib) {
            return false;
        }
        var ct = String(lib.collectionType || '').toLowerCase();
        var nm = String(lib.name || '').toLowerCase();
        return ct === 'movies' || nm.indexOf('movie') !== -1;
    }

    /* --- History Back-Button Overlay Stack --- */
    function hasAnyOverlayOpen() {
        return !!(state.modalEl || state.catSheetOpen || state.mobileSearchOpen || state.osdDrawerOpen);
    }

    function pushOverlayHistory() {
        if (!state.historyBound) {
            state.historyBound = true;
            window.addEventListener('popstate', function () {
                if (state.ignoreNextPop) {
                    state.ignoreNextPop = false;
                    return;
                }
                if (hasAnyOverlayOpen()) {
                    closeTopOverlay(true);
                }
            });
        }
        try {
            if (window.history && typeof window.history.pushState === 'function') {
                window.history.pushState({ p5Overlay: true }, '', window.location.href);
                state.overlayDepth++;
            }
        } catch (e) {
            /* ignore restricted history contexts */
        }
    }

    function popOverlayHistory() {
        if (state.overlayDepth > 0) {
            state.overlayDepth--;
            try {
                if (window.history && window.history.state && window.history.state.p5Overlay) {
                    state.ignoreNextPop = true;
                    window.history.back();
                }
            } catch (e) {
                state.ignoreNextPop = false;
            }
        }
    }

    function closeTopOverlay(fromPopState) {
        if (state.osdDrawerOpen) {
            closeOsdEpisodeDrawer(fromPopState);
            return true;
        }
        if (state.modalEl) {
            closeSeriesModal(fromPopState);
            return true;
        }
        if (state.mobileSearchOpen) {
            closeMobileSearchOverlay(fromPopState);
            return true;
        }
        if (state.catSheetOpen) {
            closeCategorySheet(fromPopState);
            return true;
        }
        return false;
    }

    /* --- Romaji Search Engine (Folder Romaji + Kana-to-Romaji, zero Pinyin) --- */
    var KANA_DIGRAPHS = {
        'きゃ': 'kya', 'きゅ': 'kyu', 'きょ': 'kyo', 'しゃ': 'sha', 'しゅ': 'shu', 'しょ': 'sho',
        'ちゃ': 'cha', 'ちゅ': 'chu', 'ちょ': 'cho', 'にゃ': 'nya', 'にゅ': 'nyu', 'にょ': 'nyo',
        'ひゃ': 'hya', 'ひゅ': 'hyu', 'ひょ': 'hyo', 'みゃ': 'mya', 'みゅ': 'myu', 'みょ': 'myo',
        'りゃ': 'rya', 'りゅ': 'ryu', 'りょ': 'ryo', 'ぎゃ': 'gya', 'ぎゅ': 'gyu', 'ぎょ': 'gyo',
        'じゃ': 'ja', 'じゅ': 'ju', 'じょ': 'jo', 'びゃ': 'bya', 'びゅ': 'byu', 'びょ': 'byo',
        'ぴゃ': 'pya', 'ぴゅ': 'pyu', 'ぴょ': 'pyo', 'ふぁ': 'fa', 'ふぃ': 'fi', 'ふぇ': 'fe',
        'ふぉ': 'fo', 'てぃ': 'ti', 'でぃ': 'di', 'うぃ': 'wi', 'うぇ': 'we', 'うぉ': 'wo',
        'ゔぁ': 'va', 'ゔぃ': 'vi', 'ゔぇ': 've', 'ゔぉ': 'vo'
    };

    var KANA_MONO = {
        'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o',
        'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko',
        'さ': 'sa', 'し': 'shi', 'す': 'su', 'せ': 'se', 'そ': 'so',
        'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to',
        'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no',
        'は': 'ha', 'ひ': 'hi', 'ふ': 'fu', 'へ': 'he', 'ほ': 'ho',
        'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo',
        'や': 'ya', 'ゆ': 'yu', 'よ': 'yo',
        'ら': 'ra', 'り': 'ri', 'る': 'ru', 'れ': 're', 'ろ': 'ro',
        'わ': 'wa', 'を': 'o', 'ん': 'n',
        'が': 'ga', 'ぎ': 'gi', 'ぐ': 'gu', 'げ': 'ge', 'ご': 'go',
        'ざ': 'za', 'じ': 'ji', 'ず': 'zu', 'ぜ': 'ze', 'ぞ': 'zo',
        'だ': 'da', 'ぢ': 'ji', 'づ': 'zu', 'で': 'de', 'ど': 'do',
        'ば': 'ba', 'び': 'bi', 'ぶ': 'bu', 'べ': 'be', 'ぼ': 'bo',
        'ぱ': 'pa', 'ぴ': 'pi', 'ぷ': 'pu', 'ぺ': 'pe', 'ぽ': 'po',
        'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o',
        'ゃ': 'ya', 'ゅ': 'yu', 'ょ': 'yo', 'ゔ': 'vu'
    };

    function katakanaToHiragana(str) {
        var out = '';
        var i;
        for (i = 0; i < str.length; i++) {
            var code = str.charCodeAt(i);
            if (code >= 0x30A1 && code <= 0x30F6) {
                out += String.fromCharCode(code - 0x60);
            } else {
                out += str.charAt(i);
            }
        }
        return out;
    }

    function kanaToRomaji(input) {
        if (!input) {
            return '';
        }
        var hira = katakanaToHiragana(String(input));
        var out = '';
        var i = 0;
        while (i < hira.length) {
            var ch = hira.charAt(i);
            if (ch === 'っ' && i + 1 < hira.length) {
                var nextTwo = hira.slice(i + 1, i + 3);
                var nextRom = KANA_DIGRAPHS[nextTwo] || KANA_MONO[hira.charAt(i + 1)] || '';
                if (nextRom) {
                    out += nextRom.charAt(0);
                }
                i++;
                continue;
            }
            if (ch === 'ー') {
                if (out.length) {
                    var last = out.charAt(out.length - 1);
                    if ('aeiou'.indexOf(last) !== -1) {
                        out += last;
                    }
                }
                i++;
                continue;
            }
            if (i + 1 < hira.length && KANA_DIGRAPHS[hira.slice(i, i + 2)]) {
                out += KANA_DIGRAPHS[hira.slice(i, i + 2)];
                i += 2;
                continue;
            }
            if (KANA_MONO[ch]) {
                out += KANA_MONO[ch];
            } else {
                out += ch;
            }
            i++;
        }
        return out;
    }

    function extractRomajiFromPath(itemPath) {
        if (!itemPath) {
            return '';
        }
        var parts = String(itemPath).replace(/\\/g, '/').split('/').filter(function (p) { return !!p; });
        if (!parts.length) {
            return '';
        }
        var leaf = parts[parts.length - 1];
        if (/\.(mkv|mp4|avi|mov|wmv|flv|webm|m2ts|ts|iso)$/i.test(leaf) && parts.length >= 2) {
            leaf = parts[parts.length - 2];
        }
        leaf = leaf
            .replace(/\s*\[[^\]]*\]\s*/g, ' ')
            .replace(/\s*\((?:19|20)\d{2}\)\s*/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        return leaf;
    }

    function normalizeSearchKey(str) {
        return String(str || '')
            .toLowerCase()
            .replace(/[\u3000\s\-_:.,!?'"()\[\]\/\\]+/g, ' ')
            .trim();
    }

    function ensureSearchCatalog() {
        var now = Date.now();
        if (state.catalog && (now - state.catalogFetchedAt) < CATALOG_TTL_MS) {
            return Promise.resolve(state.catalog);
        }
        if (state.catalogPromise) {
            return state.catalogPromise;
        }
        if (!isApiReady()) {
            return Promise.resolve([]);
        }
        var uid = getUserId();
        state.catalogPromise = getJSON('Users/' + uid + '/Items', {
            IncludeItemTypes: 'Series,Movie',
            Recursive: true,
            Limit: 2000,
            Fields: 'Path,OriginalTitle,SortName,ProductionYear,CommunityRating,Genres,ImageTags,BackdropImageTags,UserData'
        }).then(function (res) {
            var items = (res && res.Items) ? res.Items : [];
            var indexed = [];
            var i;
            for (i = 0; i < items.length; i++) {
                var it = items[i];
                if (!it || !it.Id) {
                    continue;
                }
                var romajiFolder = extractRomajiFromPath(it.Path);
                var nameRom = kanaToRomaji(it.Name || '');
                var origRom = kanaToRomaji(it.OriginalTitle || '');
                var sortRom = kanaToRomaji(it.SortName || '');
                var keys = [
                    normalizeSearchKey(romajiFolder),
                    normalizeSearchKey(it.Name || ''),
                    normalizeSearchKey(nameRom),
                    normalizeSearchKey(it.OriginalTitle || ''),
                    normalizeSearchKey(origRom),
                    normalizeSearchKey(it.SortName || ''),
                    normalizeSearchKey(sortRom)
                ];
                indexed.push({
                    item: it,
                    id: it.Id,
                    type: it.Type || 'Series',
                    title: it.Name || romajiFolder || 'Untitled',
                    romajiTitle: romajiFolder || (isAsciiOnly(nameRom) ? nameRom : ''),
                    year: it.ProductionYear ? String(it.ProductionYear) : '',
                    rating: (typeof it.CommunityRating === 'number' && it.CommunityRating > 0) ? it.CommunityRating.toFixed(1) : '',
                    posterUrl: buildPosterUrl(it),
                    played: !!(it.UserData && it.UserData.Played),
                    keys: keys
                });
            }
            state.catalog = indexed;
            state.catalogFetchedAt = Date.now();
            state.catalogPromise = null;
            return indexed;
        }).catch(function () {
            state.catalogPromise = null;
            return state.catalog || [];
        });
        return state.catalogPromise;
    }

    function searchRomajiCatalog(rawQuery) {
        var q = normalizeSearchKey(kanaToRomaji(rawQuery));
        if (!q) {
            return Promise.resolve([]);
        }
        return ensureSearchCatalog().then(function (list) {
            var qNoSpace = q.replace(/\s+/g, '');
            var matches = [];
            var i;
            for (i = 0; i < list.length; i++) {
                var entry = list[i];
                var bestScore = 9999;
                var k;
                for (k = 0; k < entry.keys.length; k++) {
                    var key = entry.keys[k];
                    if (!key) {
                        continue;
                    }
                    var idx = key.indexOf(q);
                    if (idx === -1 && qNoSpace.length >= 2) {
                        idx = key.replace(/\s+/g, '').indexOf(qNoSpace);
                    }
                    if (idx !== -1) {
                        var bonus = k === 0 ? 0 : (k === 1 ? 10 : 20);
                        var wordStart = (idx === 0 || key.charAt(idx - 1) === ' ') ? 0 : 12;
                        var score = bonus + wordStart + idx;
                        if (score < bestScore) {
                            bestScore = score;
                        }
                    }
                }
                if (bestScore < 9999) {
                    matches.push({ entry: entry, score: bestScore });
                }
            }
            matches.sort(function (a, b) {
                if (a.score !== b.score) {
                    return a.score - b.score;
                }
                return a.entry.title.localeCompare(b.entry.title);
            });
            var top = [];
            for (i = 0; i < Math.min(12, matches.length); i++) {
                top.push(matches[i].entry);
            }
            return top;
        });
    }

    /* --- Load & Cache Library Views --- */
    function ensureViews() {
        if (state.viewsLoaded) {
            return Promise.resolve(state.views);
        }
        if (state.viewsPromise) {
            return state.viewsPromise;
        }
        var uid = getUserId();
        state.viewsPromise = getJSON('Users/' + uid + '/Views')
            .then(function (res) {
                var map = {};
                var order = [];
                var items = (res && res.Items) ? res.Items : [];
                var i;
                for (i = 0; i < items.length; i++) {
                    var v = items[i];
                    if (v && v.Id) {
                        var obj = {
                            id: v.Id,
                            name: v.Name || '',
                            collectionType: v.CollectionType || ''
                        };
                        map[v.Id] = obj;
                        order.push(obj);
                    }
                }
                state.views = map;
                state.viewsOrder = order;
                state.viewsLoaded = true;
                return map;
            })
            .catch(function () {
                state.viewsPromise = null;
                return {};
            });
        return state.viewsPromise;
    }

    function getLibraryRouteHash(lib) {
        if (!lib || !lib.id) {
            return '#/home';
        }
        var ct = String(lib.collectionType || '').toLowerCase();
        var nm = String(lib.name || '').toLowerCase();
        if (ct === 'movies' || nm.indexOf('movie') !== -1) {
            return '#/movies?topParentId=' + encodeURIComponent(lib.id);
        }
        return '#/tv?topParentId=' + encodeURIComponent(lib.id);
    }

    function getLibraryIconSvg(name) {
        var key = String(name || '').trim().toLowerCase();
        if (LIB_ICONS[key]) {
            return LIB_ICONS[key];
        }
        if (key.indexOf('movie') !== -1) {
            return key.indexOf('anime') !== -1 ? LIB_ICONS['anime movies'] : LIB_ICONS.movies;
        }
        if (key.indexOf('airing') !== -1) {
            return LIB_ICONS.airing;
        }
        if (key.indexOf('anime') !== -1) {
            return LIB_ICONS.anime;
        }
        if (key.indexOf('show') !== -1 || key.indexOf('animat') !== -1) {
            return LIB_ICONS.shows;
        }
        if (key.indexOf('tv') !== -1) {
            return LIB_ICONS.tv;
        }
        if (key.indexOf('fav') !== -1) {
            return LIB_ICONS.favorites;
        }
        return LIB_ICONS.collections;
    }

    /* --- Build Image URLs --- */
    function buildBackdropUrl(item) {
        if (!item) {
            return '';
        }
        if (item.ParentBackdropItemId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length) {
            return getApiUrl('Items/' + item.ParentBackdropItemId + '/Images/Backdrop/0', {
                maxWidth: 1920,
                quality: 88,
                tag: item.ParentBackdropImageTags[0]
            });
        }
        if (item.BackdropImageTags && item.BackdropImageTags.length) {
            return getApiUrl('Items/' + item.Id + '/Images/Backdrop/0', {
                maxWidth: 1920,
                quality: 88,
                tag: item.BackdropImageTags[0]
            });
        }
        if (item.SeriesId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length) {
            return getApiUrl('Items/' + item.SeriesId + '/Images/Backdrop/0', {
                maxWidth: 1920,
                quality: 88,
                tag: item.ParentBackdropImageTags[0]
            });
        }
        if (item.ImageTags && item.ImageTags.Primary) {
            return getApiUrl('Items/' + item.Id + '/Images/Primary', {
                maxWidth: 1280,
                quality: 86,
                tag: item.ImageTags.Primary
            });
        }
        if (item.SeriesId) {
            return getApiUrl('Items/' + item.SeriesId + '/Images/Backdrop/0', {
                maxWidth: 1920,
                quality: 86
            });
        }
        return '';
    }

    function buildLogoUrl(item) {
        if (!item) {
            return '';
        }
        if (item.ParentLogoItemId && item.ParentLogoImageTag) {
            return getApiUrl('Items/' + item.ParentLogoItemId + '/Images/Logo', {
                maxWidth: 520,
                quality: 90,
                tag: item.ParentLogoImageTag
            });
        }
        if (item.ImageTags && item.ImageTags.Logo) {
            return getApiUrl('Items/' + item.Id + '/Images/Logo', {
                maxWidth: 520,
                quality: 90,
                tag: item.ImageTags.Logo
            });
        }
        if (item.SeriesId) {
            return getApiUrl('Items/' + item.SeriesId + '/Images/Logo', {
                maxWidth: 520,
                quality: 90
            });
        }
        return '';
    }

    function buildPosterUrl(item) {
        if (!item) {
            return '';
        }
        if (item.ImageTags && item.ImageTags.Primary) {
            return getApiUrl('Items/' + item.Id + '/Images/Primary', {
                maxWidth: 420,
                quality: 88,
                tag: item.ImageTags.Primary
            });
        }
        if (item.SeriesId && item.SeriesPrimaryImageTag) {
            return getApiUrl('Items/' + item.SeriesId + '/Images/Primary', {
                maxWidth: 420,
                quality: 88,
                tag: item.SeriesPrimaryImageTag
            });
        }
        return '';
    }

    function buildPersonImageUrl(person) {
        if (!person || !person.Id || !person.PrimaryImageTag) {
            return '';
        }
        return getApiUrl('Items/' + person.Id + '/Images/Primary', {
            maxWidth: 140,
            quality: 82,
            tag: person.PrimaryImageTag
        });
    }

    function buildEpisodeThumbUrl(ep) {
        if (!ep) {
            return '';
        }
        if (ep.ImageTags && ep.ImageTags.Primary) {
            return getApiUrl('Items/' + ep.Id + '/Images/Primary', {
                maxWidth: 640,
                quality: 86,
                tag: ep.ImageTags.Primary
            });
        }
        return buildBackdropUrl(ep);
    }

    function formatRuntimeMinutes(ticks) {
        if (!ticks) {
            return '';
        }
        var mins = Math.round(ticks / 600000000);
        return mins > 0 ? (mins + 'm') : '';
    }

    function trimOneLine(text, maxChars) {
        var clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean || clean.length <= maxChars) {
            return clean;
        }
        var cut = clean.slice(0, maxChars - 1);
        var lastSpace = cut.lastIndexOf(' ');
        if (lastSpace > Math.floor(maxChars * 0.55)) {
            cut = cut.slice(0, lastSpace);
        }
        return cut.replace(/[,;:\-–—\s]+$/, '') + '…';
    }

    function isRecentIso(isoStr) {
        if (!isoStr) {
            return false;
        }
        var t = Date.parse(isoStr);
        if (isNaN(t)) {
            return false;
        }
        return (Date.now() - t) <= NEW_EP_DAYS_MS;
    }

    /* --- Transform Raw Jellyfin Item into Hero Slide --- */
    function toSlide(item, mode, libName) {
        var isEpisode = item.Type === 'Episode';
        var title = isEpisode ? (item.SeriesName || item.Name || '') : (item.Name || '');
        var ud = item.UserData || {};
        var posTicks = typeof ud.PlaybackPositionTicks === 'number' ? ud.PlaybackPositionTicks : 0;
        var pct = typeof ud.PlayedPercentage === 'number' ? Math.round(ud.PlayedPercentage) : 0;
        var isStarted = posTicks > 0 || (pct > 0 && pct < 100);
        var isPlayed = !!ud.Played;
        var unplayedCount = typeof ud.UnplayedItemCount === 'number' ? ud.UnplayedItemCount : -1;
        var epSub = '';
        var badge = '';
        var playId = item.Id;
        var detailsId = isEpisode ? (item.SeriesId || item.Id) : item.Id;
        var playLabel = 'Play';
        var infoLabel = 'More Info';

        if (isEpisode) {
            var s = item.ParentIndexNumber;
            var e = item.IndexNumber;
            var code = '';
            if (typeof s === 'number' && typeof e === 'number') {
                code = 'S' + pad2(s) + ' E' + pad2(e);
            } else if (typeof e === 'number') {
                code = 'EP ' + pad2(e);
            }
            var epName = trimOneLine(item.Name || '', 42);
            if (isStarted) {
                badge = code ? ('RESUME · ' + code) : 'RESUME WATCHING';
                epSub = trimOneLine('RESUME · ' + (code ? (code + (epName ? ' — ' + epName : '')) : (epName || 'Continue episode')) + (pct > 0 ? (' · ' + pct + '%') : ''), 58);
                playLabel = 'Resume';
            } else if (isPlayed) {
                badge = 'WATCH AGAIN';
                epSub = trimOneLine('WATCH AGAIN · ' + (code || 'Latest') + (epName ? ' — ' + epName : ''), 58);
                playLabel = 'Watch Again';
            } else {
                badge = code ? ('LATEST EPISODE · ' + code) : 'LATEST EPISODE';
                epSub = trimOneLine('LATEST · ' + (code || 'New') + (epName ? ' — ' + epName : ''), 58);
                playLabel = 'Play Latest';
            }
        } else if (mode === 'movie') {
            if (isStarted) {
                badge = libName ? ('RESUME · ' + libName.toUpperCase()) : 'RESUME MOVIE';
                epSub = pct > 0 ? ('RESUME · ' + pct + '% Watched') : 'RESUME · In Progress';
                playLabel = 'Resume';
            } else if (isPlayed) {
                badge = 'WATCH AGAIN';
                epSub = 'WATCH AGAIN · Completed Film';
                playLabel = 'Watch Again';
            } else {
                badge = libName ? ('NEW IN ' + libName.toUpperCase()) : 'NEW ARRIVAL';
                epSub = 'NOT YET WATCHED · Ready to Stream';
                playLabel = 'Play Movie';
            }
        } else {
            if (isStarted) {
                badge = libName ? ('RESUME · ' + libName.toUpperCase()) : 'RESUME SERIES';
                epSub = pct > 0 ? ('RESUME · ' + pct + '% Watched') : 'RESUME · Continue Watching';
                playLabel = 'Resume';
            } else if (isPlayed || unplayedCount === 0) {
                badge = 'WATCH AGAIN';
                epSub = 'WATCH AGAIN · Completed Series';
                playLabel = 'Watch Again';
            } else if (unplayedCount > 0) {
                badge = libName ? ('FEATURED · ' + libName.toUpperCase()) : 'FEATURED PICK';
                epSub = 'NOT YET WATCHED · Start from Episode 1';
                playLabel = 'Start Watching';
            } else {
                badge = libName ? ('FEATURED · ' + libName.toUpperCase()) : 'FEATURED PICK';
                epSub = 'START WATCHING · Ready from Episode 1';
                playLabel = 'Start Watching';
            }
        }

        var ratingText = 'FEATURED';
        if (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) {
            ratingText = item.CommunityRating.toFixed(1);
        } else if (item.ProductionYear && item.ProductionYear >= 2025) {
            ratingText = 'NEW';
        }

        var officialRating = item.OfficialRating ? trimOneLine(item.OfficialRating, 10) : '';
        var overview = item.Overview ? String(item.Overview).replace(/\s+/g, ' ').trim() : '';
        if (!overview) {
            overview = 'Jump right in or open More Info for episodes and details.';
        }

        var isFav = !!ud.IsFavorite;
        var favTargetId = isEpisode ? (item.SeriesId || item.Id) : item.Id;

        return {
            id: item.Id,
            itemType: item.Type || 'Series',
            seriesId: item.SeriesId || item.Id,
            positionTicks: posTicks,
            playId: playId,
            detailsId: detailsId,
            favTargetId: favTargetId,
            isFav: isFav,
            title: title,
            epSub: epSub,
            badge: badge,
            playLabel: playLabel,
            infoLabel: infoLabel,
            overview: overview,
            rating: ratingText,
            officialRating: officialRating,
            year: item.ProductionYear ? String(item.ProductionYear) : '',
            genres: (item.Genres || []).slice(0, 2),
            backdropUrl: buildBackdropUrl(item),
            logoUrl: buildLogoUrl(item)
        };
    }

    function prioritizeWithBackdrop(slides) {
        var withBg = [];
        var noBg = [];
        var i;
        for (i = 0; i < slides.length; i++) {
            if (slides[i].backdropUrl) {
                withBg.push(slides[i]);
            } else {
                noBg.push(slides[i]);
            }
        }
        return withBg.concat(noBg).slice(0, HERO_LIMIT);
    }

    /* --- Data Fetchers --- */
    function fetchHomeSlides() {
        var uid = getUserId();
        var fields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,UserData,SeriesName,SeriesId,ParentIndexNumber,IndexNumber,ImageTags,BackdropImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag';
        return getJSON('Users/' + uid + '/Items/Latest', {
            Limit: 16,
            Fields: fields
        }).then(function (res) {
            var items = Array.isArray(res) ? res : (res && res.Items ? res.Items : []);
            var seen = {};
            var slides = [];
            var i;
            for (i = 0; i < items.length; i++) {
                var it = items[i];
                if (!it || (it.Type !== 'Episode' && it.Type !== 'Series' && it.Type !== 'Movie')) {
                    continue;
                }
                var key = it.SeriesId || it.Id;
                if (seen[key]) {
                    continue;
                }
                seen[key] = true;
                slides.push(toSlide(it, it.Type === 'Movie' ? 'movie' : 'home', ''));
            }
            return prioritizeWithBackdrop(slides);
        }).catch(function () {
            return [];
        });
    }

    function fetchTvLibrarySlides(lib) {
        var uid = getUserId();
        var epFields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,UserData,SeriesName,SeriesId,ParentIndexNumber,IndexNumber,ImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag';
        return getJSON('Users/' + uid + '/Items', {
            ParentId: lib.id,
            IncludeItemTypes: 'Episode',
            Recursive: true,
            SortBy: 'DateCreated,PremiereDate',
            SortOrder: 'Descending',
            Limit: 24,
            Fields: epFields
        }).then(function (res) {
            var items = (res && res.Items) ? res.Items : [];
            var seen = {};
            var slides = [];
            var i;
            for (i = 0; i < items.length; i++) {
                var ep = items[i];
                if (!ep || !ep.Id) {
                    continue;
                }
                var key = ep.SeriesId || ep.Id;
                if (seen[key]) {
                    continue;
                }
                seen[key] = true;
                slides.push(toSlide(ep, 'tv', lib.name));
                if (slides.length >= 12) {
                    break;
                }
            }
            if (slides.length > 0) {
                return prioritizeWithBackdrop(slides);
            }
            return getJSON('Users/' + uid + '/Items/Latest', {
                ParentId: lib.id,
                Limit: 12,
                Fields: epFields
            }).then(function (latestRes) {
                var latest = Array.isArray(latestRes) ? latestRes : (latestRes && latestRes.Items ? latestRes.Items : []);
                var fallback = [];
                var k;
                for (k = 0; k < latest.length; k++) {
                    fallback.push(toSlide(latest[k], 'tv', lib.name));
                }
                return prioritizeWithBackdrop(fallback);
            });
        }).catch(function () {
            return [];
        });
    }

    function fetchMovieLibrarySlides(lib) {
        var uid = getUserId();
        var fields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,UserData,ImageTags,BackdropImageTags';
        return getJSON('Users/' + uid + '/Items', {
            ParentId: lib.id,
            IncludeItemTypes: 'Movie',
            Recursive: true,
            SortBy: 'DateCreated,CommunityRating',
            SortOrder: 'Descending',
            Limit: 12,
            Fields: fields
        }).then(function (res) {
            var items = (res && res.Items) ? res.Items : [];
            var slides = [];
            var i;
            for (i = 0; i < items.length; i++) {
                slides.push(toSlide(items[i], 'movie', lib.name));
            }
            return prioritizeWithBackdrop(slides);
        }).catch(function () {
            return [];
        });
    }

    /* --- Navigation & Native Jellyfin 12 Playback Bridge (incl. In-Video Switch) --- */
    function openDetails(itemId) {
        if (!itemId) {
            return;
        }
        try {
            if (window.Emby && window.Emby.Page && typeof window.Emby.Page.showItem === 'function') {
                window.Emby.Page.showItem(itemId);
                return;
            }
        } catch (e) {
            /* fall through */
        }
        window.location.hash = '#/details?id=' + encodeURIComponent(itemId);
    }

    function playViaSessionApi(itemId, posTicks) {
        if (!isApiReady() || typeof window.ApiClient.ajax !== 'function') {
            return false;
        }
        var myDev = getDeviceId();
        getJSON('Sessions').then(function (sessions) {
            if (!Array.isArray(sessions) || !sessions.length) {
                return;
            }
            var target = null;
            var i;
            for (i = 0; i < sessions.length; i++) {
                if (myDev && sessions[i].DeviceId === myDev) {
                    target = sessions[i];
                    break;
                }
            }
            if (!target) {
                var uid = getUserId();
                for (i = 0; i < sessions.length; i++) {
                    if (sessions[i].UserId === uid && sessions[i].NowPlayingItem) {
                        target = sessions[i];
                        break;
                    }
                }
            }
            if (target && target.Id) {
                var params = {
                    PlayCommand: 'PlayNow',
                    ItemIds: itemId
                };
                if (posTicks > 0) {
                    params.StartPositionTicks = posTicks;
                }
                window.ApiClient.ajax({
                    type: 'POST',
                    url: getApiUrl('Sessions/' + target.Id + '/Playing', params)
                });
            }
        }).catch(function () {
            /* ignore */
        });
        return true;
    }

    function playItem(itemId, itemMeta) {
        if (!itemId) {
            return;
        }
        var meta = itemMeta || {};
        var fromVideo = !!meta.fromVideo;
        if (!fromVideo) {
            closeSeriesModal();
        } else {
            closeOsdEpisodeDrawer();
        }
        var itemType = meta.type || 'Episode';
        var posTicks = typeof meta.positionTicks === 'number' && meta.positionTicks > 0 ? meta.positionTicks : 0;

        /* 1. Direct playbackManager if exposed */
        try {
            if (window.playbackManager && typeof window.playbackManager.play === 'function') {
                var opts = { ids: [itemId] };
                if (posTicks > 0) {
                    opts.startPositionTicks = posTicks;
                }
                window.playbackManager.play(opts);
                return;
            }
        } catch (e) {
            /* fall through */
        }

        /* 2. Native Jellyfin 12 emby-itemscontainer -> itemShortcuts.onClick bridge */
        var container =
            document.querySelector('.page:not(.hide) .itemsContainer') ||
            document.querySelector('.itemsContainer');
        if (container) {
            var isFolder = itemType === 'Series' || itemType === 'Season' || itemType === 'BoxSet';
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'itemAction p5-play-bridge-trigger';
            btn.setAttribute('data-action', posTicks > 0 ? 'resume' : 'play');
            btn.setAttribute('data-id', itemId);
            btn.setAttribute('data-serverid', getServerId());
            btn.setAttribute('data-type', itemType);
            btn.setAttribute('data-mediatype', 'Video');
            btn.setAttribute('data-isfolder', isFolder ? 'true' : 'false');
            btn.setAttribute('data-positionticks', String(posTicks));
            btn.style.position = 'fixed';
            btn.style.left = '-9999px';
            btn.style.top = '-9999px';
            btn.style.width = '1px';
            btn.style.height = '1px';
            btn.style.opacity = '0';
            container.appendChild(btn);
            btn.click();
            window.setTimeout(function () {
                if (btn && btn.parentNode) {
                    btn.parentNode.removeChild(btn);
                }
            }, 80);
            return;
        }

        /* 3. Session API fallback (great when switching episodes mid-playback) */
        if (fromVideo && playViaSessionApi(itemId, posTicks)) {
            return;
        }
        if (playViaSessionApi(itemId, posTicks)) {
            return;
        }

        /* 4. Final safe fallback */
        if (itemType === 'Episode') {
            window.location.hash = '#/details?id=' + encodeURIComponent(itemId) + '&p5ep=1';
        } else {
            openDetails(itemId);
        }
    }

    function toggleFavoriteById(targetId, currentlyFav, btnEl, onDone) {
        if (!isApiReady() || !targetId) {
            return;
        }
        var nextState = !currentlyFav;
        var uid = getUserId();
        if (typeof window.ApiClient.updateFavoriteStatus !== 'function') {
            return;
        }
        Promise.resolve(window.ApiClient.updateFavoriteStatus(uid, targetId, nextState))
            .then(function () {
                if (btnEl) {
                    btnEl.classList.toggle('is-fav', nextState);
                    btnEl.innerHTML = '<span class="p5-btn-inner">' + (nextState ? ICON_HEART_FILLED_SVG : ICON_HEART_OUTLINE_SVG) + '</span>';
                    btnEl.setAttribute('aria-label', nextState ? 'Remove from Favorites' : 'Add to Favorites');
                    btnEl.classList.remove('p5-fav-burst');
                    void btnEl.offsetWidth;
                    btnEl.classList.add('p5-fav-burst');
                    window.setTimeout(function () {
                        btnEl.classList.remove('p5-fav-burst');
                    }, 560);
                }
                if (typeof onDone === 'function') {
                    onDone(nextState);
                }
            })
            .catch(function () {
                /* silently ignore */
            });
    }

    function toggleFavorite(slide, btnEl) {
        if (!slide) {
            return;
        }
        toggleFavoriteById(slide.favTargetId, slide.isFav, btnEl, function (nextState) {
            slide.isFav = nextState;
        });
    }

    /* --- Sharp Classic P5R Ransom Cutout Titles + Static Next Up --- */
    function hasInteractiveAncestor(el) {
        var cur = el;
        while (cur && cur !== document.body && cur !== document) {
            var tag = (cur.tagName || '').toUpperCase();
            if (
                tag === 'A' ||
                tag === 'BUTTON' ||
                (cur.classList && cur.classList.contains('sectionTitleTextButton'))
            ) {
                return true;
            }
            cur = cur.parentNode;
        }
        return false;
    }

    function findHeadingLinkParent(el) {
        var cur = el;
        while (cur && cur !== document.body && cur !== document) {
            var tag = (cur.tagName || '').toUpperCase();
            if (tag === 'A' || tag === 'BUTTON' || (cur.classList && cur.classList.contains('sectionTitleTextButton'))) {
                return cur;
            }
            cur = cur.parentNode;
        }
        return null;
    }

    function buildBlockHtml(text, interactive) {
        var html = '';
        var idx = 0;
        var i;
        for (i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            if (ch === ' ') {
                html += '<span class="p5-blk-sp"> </span>';
                continue;
            }
            var cls = 'p5-blk p5-d' + (idx % 12);
            if (idx === 0) {
                cls += ' p5-blk-acc';
            } else if (idx === 5 && /[A-Za-z]/.test(ch)) {
                cls += ' p5-blk-inv';
            } else {
                cls += (idx % 2 === 1) ? ' p5-blk-odd' : ' p5-blk-even';
            }
            html += '<span class="' + cls + '">' + escapeHtml(ch) + '</span>';
            idx++;
        }
        var wrapCls = 'p5-blk-wrap' + (interactive ? ' p5-blk-interactive' : '');
        return '<span class="' + wrapCls + '">' + html + '</span>';
    }

    function buildPixelMascotSvg() {
        /* Crisp 16x16 inline pixel-art phantom cat mascot (zero external images) */
        return (
            '<svg class="p5-cw-mascot" viewBox="0 0 16 16" shape-rendering="crispEdges" role="img" aria-label="Phantom mascot">' +
                '<g class="p5-m-tail">' +
                    '<rect x="12" y="10" width="2" height="1" fill="#181822"/>' +
                    '<rect x="13" y="8" width="2" height="2" fill="#181822"/>' +
                    '<rect x="14" y="6" width="1" height="2" fill="#e60012"/>' +
                '</g>' +
                '<rect x="3" y="2" width="2" height="2" fill="#181822"/>' +
                '<rect x="4" y="3" width="1" height="1" fill="#e60012"/>' +
                '<rect x="10" y="2" width="2" height="2" fill="#181822"/>' +
                '<rect x="10" y="3" width="1" height="1" fill="#e60012"/>' +
                '<rect x="3" y="4" width="9" height="6" fill="#181822"/>' +
                '<rect x="4" y="3" width="7" height="1" fill="#181822"/>' +
                '<rect x="4" y="8" width="7" height="2" fill="#f5f5fa"/>' +
                '<rect x="3" y="10" width="9" height="3" fill="#e60012"/>' +
                '<rect x="4" y="11" width="7" height="2" fill="#f5c518"/>' +
                '<rect x="5" y="11" width="5" height="2" fill="#e60012"/>' +
                '<rect x="4" y="13" width="2" height="1" fill="#f5f5fa"/>' +
                '<rect x="9" y="13" width="2" height="1" fill="#f5f5fa"/>' +
                '<g class="p5-m-eyes">' +
                    '<rect x="4" y="5" width="2" height="2" fill="#5fd1ff"/>' +
                    '<rect x="5" y="5" width="1" height="1" fill="#ffffff"/>' +
                    '<rect x="9" y="5" width="2" height="2" fill="#5fd1ff"/>' +
                    '<rect x="10" y="5" width="1" height="1" fill="#ffffff"/>' +
                '</g>' +
                '<rect x="7" y="7" width="1" height="1" fill="#f5c518"/>' +
                '<rect class="p5-m-spark" x="1" y="1" width="1" height="3" fill="#f5c518"/>' +
                '<rect class="p5-m-spark" x="0" y="2" width="3" height="1" fill="#f5c518"/>' +
            '</svg>'
        );
    }

    function mountContinueWatchingMascot() {
        var cwTitle = document.querySelector('.homeSectionsContainer .section0 > .sectionTitle');
        if (!cwTitle || cwTitle.querySelector('.p5-cw-mascot')) {
            return;
        }
        var holder = document.createElement('span');
        holder.innerHTML = buildPixelMascotSvg();
        if (holder.firstChild) {
            cwTitle.appendChild(holder.firstChild);
        }
    }

    function enhanceBlockTitles() {
        var selectors = [
            '.homeSectionsContainer .section0 > .sectionTitle',
            '.sectionTitleContainer .sectionTitle',
            '.verticalSection:not(.section0) > .sectionTitle',
            '.detailSection .sectionTitle'
        ];
        var nodes = document.querySelectorAll(selectors.join(','));
        var i;
        for (i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.getAttribute('data-p5-blk') === '1') {
                continue;
            }
            if (el.querySelector('a, button, svg, input')) {
                el.setAttribute('data-p5-blk', '1');
                continue;
            }
            var raw = (el.textContent || '').trim();
            if (!raw || raw.length > 34 || !isAsciiOnly(raw)) {
                el.setAttribute('data-p5-blk', '1');
                continue;
            }
            var lower = raw.toLowerCase();
            var isStatic = lower === 'next up' || lower === 'continue watching';
            var linkParent = findHeadingLinkParent(el);
            if (isStatic && linkParent) {
                linkParent.classList.add('p5-static-heading');
                linkParent.setAttribute('tabindex', '-1');
                linkParent.setAttribute('aria-disabled', 'true');
                if (!linkParent.getAttribute('data-p5-static-bound')) {
                    linkParent.setAttribute('data-p5-static-bound', '1');
                    linkParent.addEventListener('click', function (ev) {
                        ev.preventDefault();
                        ev.stopPropagation();
                        if (typeof ev.stopImmediatePropagation === 'function') {
                            ev.stopImmediatePropagation();
                        }
                    }, true);
                }
            }
            el.innerHTML = buildBlockHtml(raw, !isStatic && hasInteractiveAncestor(el));
            el.setAttribute('data-p5-blk', '1');
        }
        mountContinueWatchingMascot();
    }

    /* --- Minimal P5R Play-Emblem Brand Wordmark (zero Jellyfin teardrop) --- */
    function buildBrandPlayEmblemSvg() {
        return (
            '<svg class="p5-brand-play-svg" viewBox="0 0 32 24" aria-hidden="true">' +
                '<polygon points="4,2 30,2 26,22 0,22" fill="#e60012" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="miter"/>' +
                '<polygon points="12.5,6.8 22.5,12 12.5,17.2 14.3,12" fill="#ffffff"/>' +
                '<polygon points="6.5,2 9,2 5,22 2.5,22" fill="rgba(255,255,255,0.22)"/>' +
            '</svg>'
        );
    }

    function buildBrandWordmarkHtml(rawName) {
        var clean = String(rawName || '').trim();
        if (!clean || clean.toLowerCase() === 'jellyfin') {
            clean = 'PHANTOM';
        }
        var m = clean.match(/^(.+?)(\d+)$/);
        var textHtml;
        if (m) {
            textHtml =
                '<span class="p5-brand-text">' + escapeHtml(m[1].trim()) + '</span>' +
                '<span class="p5-brand-num">' + escapeHtml(m[2]) + '</span>';
        } else {
            textHtml = '<span class="p5-brand-text">' + escapeHtml(clean) + '</span>';
        }
        return '<span class="p5-brand-wordmark">' + buildBrandPlayEmblemSvg() + textHtml + '</span>';
    }

    function decorateHeaderBrandAndNav() {
        var brandLinks = document.querySelectorAll(
            'header a[href="#/"], header a[href="/"], header a[href="#/home"], header a[href="/home"], header a.MuiButton-sizeLarge, .MuiDrawer-paper a[href="#/"], .MuiDrawer-paper a[href="/"]'
        );
        var fallbackServerName = '';
        try {
            if (window.ApiClient && typeof window.ApiClient.serverName === 'function') {
                fallbackServerName = window.ApiClient.serverName() || '';
            }
        } catch (e) {
            /* ignore */
        }
        var i;
        for (i = 0; i < brandLinks.length; i++) {
            var link = brandLinks[i];
            if (link.querySelector('.p5-brand-wordmark')) {
                continue;
            }
            var img = link.querySelector('img');
            var rawText = (link.textContent || '').trim();
            var isBrand = !!link.classList.contains('MuiButton-sizeLarge');
            if (!isBrand && img) {
                var src = (img.getAttribute('src') || '').toLowerCase();
                if (src.indexOf('icon-transparent') !== -1 || src.indexOf('banner') !== -1) {
                    isBrand = true;
                }
            }
            if (!isBrand) {
                continue;
            }
            var chosenName = rawText || fallbackServerName || 'PHANTOM';
            link.innerHTML = buildBrandWordmarkHtml(chosenName);
            link.classList.add('p5-brand-link');
        }
    }

    /* --- Custom P5R Library Icons, MY MEDIA Tarot Deck & MUI Drawer Icons --- */
    function decorateLibraryIcons() {
        var targets = document.querySelectorAll(
            '.headerTabs .emby-tab-button, .navMenuOption, .homeLibraryButton, .MuiDrawer-paper .MuiListItemButton-root'
        );
        var tarotIdx = 0;
        var i;
        for (i = 0; i < targets.length; i++) {
            var el = targets[i];
            var isHomeTile = el.classList.contains('homeLibraryButton');
            if (isHomeTile) {
                tarotIdx++;
            }
            if (el.getAttribute('data-p5-icon') === '1') {
                continue;
            }
            var labelNode = el.querySelector('.homeLibraryText, .emby-button-foreground, .navMenuOptionText, .MuiListItemText-primary') || el;
            var label = (labelNode.textContent || '').trim().toLowerCase();
            var isDrawerBtn = el.classList.contains('MuiListItemButton-root');
            var svg = LIB_ICONS[label] || null;
            if (!svg && isDrawerBtn) {
                if (label === 'home') {
                    svg = ICON_HOME_SVG.replace('p5-bnav-icon', 'p5-lib-icon');
                } else if (label.indexOf('favourit') !== -1 || label.indexOf('favorit') !== -1) {
                    svg = LIB_ICONS.favorites;
                } else if (label.indexOf('movie') !== -1 || label.indexOf('airing') !== -1 || label.indexOf('anime') !== -1 || label.indexOf('show') !== -1 || label.indexOf('tv') !== -1 || label.indexOf('animat') !== -1 || label.indexOf('collect') !== -1 || label.indexOf('playlist') !== -1) {
                    svg = getLibraryIconSvg(label);
                }
            }
            if (!svg && !isHomeTile) {
                continue;
            }
            if (el.querySelector('.p5-lib-icon')) {
                el.setAttribute('data-p5-icon', '1');
                continue;
            }

            if (isHomeTile) {
                if (!el.querySelector('.p5-tarot-arcana')) {
                    var arcanaSpan = document.createElement('span');
                    arcanaSpan.className = 'p5-tarot-arcana';
                    arcanaSpan.textContent = ROMAN_NUMERALS[(tarotIdx - 1) % ROMAN_NUMERALS.length];
                    el.insertBefore(arcanaSpan, el.firstChild);
                }
                var crest = el.querySelector('.p5-tarot-crest');
                if (!crest) {
                    crest = document.createElement('span');
                    crest.className = 'p5-tarot-crest';
                    var tileSvg = svg || getLibraryIconSvg(label);
                    crest.innerHTML = tileSvg;
                    if (crest.firstChild) {
                        crest.firstChild.setAttribute('class', 'p5-lib-icon p5-home-lib-icon');
                    }
                    var leftoverIcon = el.querySelector('.homeLibraryIcon, .material-icons');
                    if (leftoverIcon && leftoverIcon.parentNode === el) {
                        el.removeChild(leftoverIcon);
                    }
                    if (labelNode.parentNode === el) {
                        el.insertBefore(crest, labelNode);
                    } else {
                        el.appendChild(crest);
                    }
                }
                el.setAttribute('data-p5-icon', '1');
                continue;
            }

            var holder = document.createElement('span');
            holder.innerHTML = svg;
            var iconNode = holder.firstChild;
            if (!iconNode) {
                continue;
            }
            var oldIcon = isDrawerBtn
                ? el.querySelector('.MuiListItemIcon-root svg, .MuiListItemIcon-root .material-icons')
                : el.querySelector('.homeLibraryIcon, .navMenuOptionIcon, .material-icons');
            if (oldIcon && oldIcon.parentNode) {
                oldIcon.parentNode.replaceChild(iconNode, oldIcon);
            } else if (labelNode.firstChild && !isDrawerBtn) {
                labelNode.insertBefore(iconNode, labelNode.firstChild);
            }
            el.setAttribute('data-p5-icon', '1');
        }
    }

    /* --- Unified P5R Faceted Diamond-Heart Buttons Everywhere --- */
    function decorateP5HeartButtons() {
        var btns = document.querySelectorAll(
            '#itemDetailPage .btnUserRating, #videoOsdPage .btnUserRating, .card emby-ratingbutton, .card button[is="emby-ratingbutton"], .cardOverlayButton-br button'
        );
        var i;
        for (i = 0; i < btns.length; i++) {
            var btn = btns[i];
            var isCardOverlayGroup = !!(btn.parentNode && btn.parentNode.classList && btn.parentNode.classList.contains('cardOverlayButton-br'));
            var hasFavTestId = !!btn.querySelector('svg[data-testid="FavoriteIcon"], svg[data-testid="FavoriteBorderIcon"]');
            var hasFavMat = !!btn.querySelector('.favorite, .favorite_border, .ratingbutton-icon-withrating');
            var isRatingEl = btn.tagName === 'EMBY-RATINGBUTTON' || btn.getAttribute('is') === 'emby-ratingbutton' || btn.classList.contains('btnUserRating');
            if (isCardOverlayGroup && !isRatingEl && !hasFavTestId && !hasFavMat && !btn.querySelector('.p5-heart-svg')) {
                continue;
            }
            var isFav =
                btn.getAttribute('data-isfavorite') === 'true' ||
                btn.getAttribute('aria-pressed') === 'true' ||
                !!btn.querySelector('.ratingbutton-icon-withrating') ||
                !!btn.querySelector('svg[data-testid="FavoriteIcon"]');
            var stateTag = isFav ? '1' : '0';
            if (btn.getAttribute('data-p5-heart-state') === stateTag && btn.querySelector('.p5-heart-svg')) {
                continue;
            }
            var iconTarget = btn.querySelector(
                '.material-icons, .detailButton-icon, .cardOverlayButtonIcon, svg[data-testid="FavoriteIcon"], svg[data-testid="FavoriteBorderIcon"]'
            );
            var existingSvg = btn.querySelector('.p5-heart-svg');
            var holder = document.createElement('span');
            holder.innerHTML = isFav ? ICON_HEART_FILLED_SVG : ICON_HEART_OUTLINE_SVG;
            var svgNode = holder.firstChild;
            if (!svgNode) {
                continue;
            }
            if (existingSvg && existingSvg.parentNode) {
                existingSvg.parentNode.replaceChild(svgNode, existingSvg);
            } else if (iconTarget && iconTarget.parentNode) {
                iconTarget.parentNode.replaceChild(svgNode, iconTarget);
            }
            btn.classList.add('p5-heart-btn');
            btn.classList.toggle('p5-heart-is-fav', isFav);
            btn.setAttribute('data-p5-heart-state', stateTag);
        }
    }

    /* --- Continue Watching Dedupe (UNIFORM size — zero lead enlargement!) --- */
    function parseEpisodeOrder(text) {
        var m = String(text || '').match(/S(\d+)\s*:?\s*E(\d+)/i);
        if (!m) {
            return null;
        }
        return {
            season: parseInt(m[1], 10),
            episode: parseInt(m[2], 10)
        };
    }

    function deduplicateContinueWatching() {
        var cards = document.querySelectorAll('.homeSectionsContainer .section0 .card');
        if (!cards || !cards.length) {
            return;
        }
        var groups = {};
        var order = [];
        var i;
        for (i = 0; i < cards.length; i++) {
            var card = cards[i];
            card.classList.add('p5-ep-focus-card');
            var titleEl = card.querySelector('.cardText-first');
            var rawTitle = titleEl ? (titleEl.textContent || '') : '';
            var key = rawTitle.replace(/\s+/g, ' ').trim().toLowerCase();
            if (!key) {
                continue;
            }
            if (!groups[key]) {
                groups[key] = [];
                order.push(key);
            }
            groups[key].push(card);
        }

        for (i = 0; i < order.length; i++) {
            var list = groups[order[i]];
            var bestIdx = 0;
            var bestEp = null;
            var j;
            for (j = 0; j < list.length; j++) {
                var secEl = list[j].querySelector('.cardText-secondary');
                var parsed = parseEpisodeOrder(secEl ? secEl.textContent : '');
                if (parsed) {
                    if (
                        !bestEp ||
                        parsed.season > bestEp.season ||
                        (parsed.season === bestEp.season && parsed.episode > bestEp.episode)
                    ) {
                        bestEp = parsed;
                        bestIdx = j;
                    }
                }
            }
            for (j = 0; j < list.length; j++) {
                var itemCard = list[j];
                if (j === bestIdx) {
                    if (itemCard.getAttribute('data-p5-deduped') === '1') {
                        itemCard.style.display = '';
                        itemCard.removeAttribute('data-p5-deduped');
                    }
                } else {
                    itemCard.style.display = 'none';
                    itemCard.setAttribute('data-p5-deduped', '1');
                }
            }
        }
    }

    /* --- Smart Badges (with SVG icons) & Hover Episode Previews --- */
    function isNewerEpisode(epA, epB) {
        if (!epA) {
            return false;
        }
        if (!epB) {
            return isRecentIso(epA.DateCreated);
        }
        var sA = typeof epA.ParentIndexNumber === 'number' ? epA.ParentIndexNumber : 0;
        var eA = typeof epA.IndexNumber === 'number' ? epA.IndexNumber : 0;
        var sB = typeof epB.ParentIndexNumber === 'number' ? epB.ParentIndexNumber : 0;
        var eB = typeof epB.IndexNumber === 'number' ? epB.IndexNumber : 0;
        return sA > sB || (sA === sB && eA > eB);
    }

    function fetchHomeBadgeData() {
        var now = Date.now();
        if (state.homeBadgeCache && (now - state.homeBadgesFetchedAt) < 60000) {
            return Promise.resolve(state.homeBadgeCache);
        }
        if (state.homeBadgesLoading || !isApiReady()) {
            return Promise.resolve(state.homeBadgeCache);
        }
        state.homeBadgesLoading = true;
        var uid = getUserId();
        return Promise.all([
            getJSON('Users/' + uid + '/Items/Resume', { Limit: 24, MediaTypes: 'Video', Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated,ImageTags' }).catch(function () { return null; }),
            getJSON('Shows/NextUp', { UserId: uid, Limit: 24, Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated,UserData,ImageTags' }).catch(function () { return null; }),
            getJSON('Users/' + uid + '/Items', { IncludeItemTypes: 'Episode', Recursive: true, SortBy: 'DateCreated', SortOrder: 'Descending', Limit: 32, Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated,UserData,ImageTags' }).catch(function () { return null; })
        ]).then(function (results) {
            var resumeMap = {};
            var nextUpMap = {};
            var latestBySeries = {};
            var i;
            var it;

            var resumeItems = (results[0] && results[0].Items) ? results[0].Items : [];
            for (i = 0; i < resumeItems.length; i++) {
                it = resumeItems[i];
                if (it && it.Id) {
                    resumeMap[it.Id] = it;
                    if (it.SeriesId) {
                        state.epSeriesCache[it.Id] = it.SeriesId;
                    }
                }
            }

            var nextItems = (results[1] && results[1].Items) ? results[1].Items : [];
            for (i = 0; i < nextItems.length; i++) {
                it = nextItems[i];
                if (it && it.Id) {
                    nextUpMap[it.Id] = it;
                    if (it.SeriesId) {
                        state.epSeriesCache[it.Id] = it.SeriesId;
                    }
                }
            }

            var recentEps = (results[2] && results[2].Items) ? results[2].Items : [];
            for (i = 0; i < recentEps.length; i++) {
                it = recentEps[i];
                if (!it || !it.SeriesId) {
                    continue;
                }
                if (it.UserData && it.UserData.Played) {
                    continue;
                }
                if (!latestBySeries[it.SeriesId] || isNewerEpisode(it, latestBySeries[it.SeriesId])) {
                    latestBySeries[it.SeriesId] = it;
                }
            }

            state.homeBadgeCache = {
                resumeMap: resumeMap,
                nextUpMap: nextUpMap,
                latestBySeries: latestBySeries
            };
            state.homeBadgesFetchedAt = Date.now();
            state.homeBadgesLoading = false;
            return state.homeBadgeCache;
        }).catch(function () {
            state.homeBadgesLoading = false;
            return null;
        });
    }

    function applyBadgePills(card, pills) {
        var imgWrap = card.querySelector('.cardImageContainer') || card.querySelector('.cardScalable');
        if (!imgWrap) {
            return;
        }
        var old = imgWrap.querySelector('.p5-card-badges');
        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }
        if (!pills || !pills.length) {
            return;
        }
        var bar = document.createElement('div');
        bar.className = 'p5-card-badges';
        var html = '';
        var i;
        for (i = 0; i < pills.length; i++) {
            html += '<span class="p5-status-pill ' + pills[i].cls + '">' + (pills[i].icon || '') + '<span>' + escapeHtml(pills[i].label) + '</span></span>';
        }
        bar.innerHTML = html;
        imgWrap.appendChild(bar);
    }

    function attachEpisodeHoverPreview(card, epItem) {
        if (!card || !epItem || !epItem.Id) {
            return;
        }
        if (card.getAttribute('data-p5-preview-bound') === '1') {
            return;
        }
        var imgWrap = card.querySelector('.cardImageContainer');
        if (!imgWrap) {
            return;
        }
        card.setAttribute('data-p5-preview-bound', '1');
        var previewEl = document.createElement('div');
        previewEl.className = 'p5-ep-hover-preview';
        previewEl.innerHTML = '<span class="p5-ep-preview-tag">EP PREVIEW</span>';
        imgWrap.appendChild(previewEl);

        var loaded = false;
        card.addEventListener('mouseenter', function () {
            if (loaded) {
                return;
            }
            loaded = true;
            var url = getApiUrl('Items/' + epItem.Id + '/Images/Primary', {
                maxWidth: 640,
                quality: 86
            });
            var pre = new Image();
            pre.onload = function () {
                previewEl.style.backgroundImage = 'url(\'' + url.replace(/'/g, '%27') + '\')';
                previewEl.classList.add('is-loaded');
            };
            pre.src = url;
        });
    }

    function enhanceHomeStatusBadges() {
        if (!isHomePage() || !isApiReady()) {
            return;
        }
        fetchHomeBadgeData().then(function (data) {
            if (!data || !isHomePage()) {
                return;
            }
            var cwCards = document.querySelectorAll('.homeSectionsContainer .section0 .card');
            var i;
            for (i = 0; i < cwCards.length; i++) {
                var cwCard = cwCards[i];
                cwCard.classList.add('p5-ep-focus-card');
                if (cwCard.style.display === 'none') {
                    continue;
                }
                var cwId = cwCard.getAttribute('data-id') || '';
                var cwItem = data.resumeMap[cwId];
                var cwPills = [{ cls: 'p5-pill-resume', icon: ICON_PILL_PLAY_SVG, label: 'RESUME' }];
                if (cwItem && cwItem.SeriesId && data.latestBySeries[cwItem.SeriesId]) {
                    var newerEp = data.latestBySeries[cwItem.SeriesId];
                    if (newerEp.Id !== cwId && (isRecentIso(newerEp.DateCreated) || isNewerEpisode(newerEp, cwItem))) {
                        cwPills.unshift({ cls: 'p5-pill-new', icon: ICON_PILL_SPARK_SVG, label: 'NEW EP' });
                    }
                }
                applyBadgePills(cwCard, cwPills);
                if (cwItem && cwItem.Type === 'Episode') {
                    attachEpisodeHoverPreview(cwCard, cwItem);
                }
            }

            var sections = document.querySelectorAll('.homeSectionsContainer .verticalSection:not(.section0)');
            for (i = 0; i < sections.length; i++) {
                var sec = sections[i];
                var heading = sec.querySelector('.sectionTitle');
                var hText = heading ? (heading.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() : '';
                if (hText.indexOf('next up') === -1) {
                    continue;
                }
                var nuCards = sec.querySelectorAll('.card');
                var k;
                for (k = 0; k < nuCards.length; k++) {
                    var nuCard = nuCards[k];
                    nuCard.classList.add('p5-ep-focus-card');
                    var nuId = nuCard.getAttribute('data-id') || '';
                    var nuItem = data.nextUpMap[nuId];
                    var nuPills = [];
                    if (nuItem && isRecentIso(nuItem.DateCreated)) {
                        nuPills.push({ cls: 'p5-pill-new', icon: ICON_PILL_SPARK_SVG, label: 'NEW EP' });
                    } else if (nuItem && nuItem.ParentIndexNumber === 1 && nuItem.IndexNumber === 1) {
                        nuPills.push({ cls: 'p5-pill-start', icon: ICON_PILL_STAR_SVG, label: 'START' });
                    } else {
                        nuPills.push({ cls: 'p5-pill-next', icon: ICON_PILL_NEXT_SVG, label: 'NEXT' });
                    }
                    applyBadgePills(nuCard, nuPills);
                    if (nuItem) {
                        attachEpisodeHoverPreview(nuCard, nuItem);
                    }
                }
            }
        });
    }

    /* --- Desktop Streamlined Shell: Top Bar Center + Left Rail + I Feel Lucky --- */
    function renderSearchDropdownHtml(results, label) {
        if (!results || !results.length) {
            return '<div class="p5-search-empty">No Romaji matches found.</div>';
        }
        var html = '<div class="p5-search-dd-label">' + escapeHtml(label || 'Romaji Matches') + '</div>';
        var i;
        for (i = 0; i < results.length; i++) {
            var r = results[i];
            var pStyle = r.posterUrl ? (' style="background-image:url(\'' + r.posterUrl.replace(/'/g, '%27') + '\')"') : '';
            var subParts = [];
            if (r.romajiTitle && r.romajiTitle.toLowerCase() !== r.title.toLowerCase()) {
                subParts.push(r.romajiTitle);
            }
            if (r.year) {
                subParts.push(r.year);
            }
            if (r.rating) {
                subParts.push('★ ' + r.rating);
            }
            html +=
                '<button type="button" class="p5-search-row" data-sr-id="' + escapeHtml(r.id) + '" data-sr-type="' + escapeHtml(r.type) + '">' +
                    '<div class="p5-search-row-poster"' + pStyle + '></div>' +
                    '<div class="p5-search-row-info">' +
                        '<div class="p5-search-row-title">' + escapeHtml(r.title) + '</div>' +
                        (subParts.length ? ('<div class="p5-search-row-sub">' + escapeHtml(subParts.join(' · ')) + '</div>') : '') +
                    '</div>' +
                    '<span class="p5-search-row-badge">' + escapeHtml(r.type === 'Movie' ? 'Movie' : 'Series') + '</span>' +
                '</button>';
        }
        return html;
    }

    function wireSearchResultRows(container, onPick) {
        if (!container) {
            return;
        }
        var rows = container.querySelectorAll('.p5-search-row');
        var i;
        for (i = 0; i < rows.length; i++) {
            (function (row) {
                row.addEventListener('click', function () {
                    var id = row.getAttribute('data-sr-id');
                    var type = row.getAttribute('data-sr-type') || 'Series';
                    if (id) {
                        if (typeof onPick === 'function') {
                            onPick();
                        }
                        openSeriesModal(id, type);
                    }
                });
            })(rows[i]);
        }
    }

    function triggerFeelLucky(btnEl) {
        if (!isApiReady()) {
            return;
        }
        if (btnEl) {
            btnEl.classList.remove('is-rolling');
            void btnEl.offsetWidth;
            btnEl.classList.add('is-rolling');
            window.setTimeout(function () {
                btnEl.classList.remove('is-rolling');
            }, 500);
        }
        ensureSearchCatalog().then(function (list) {
            if (!list || !list.length) {
                return;
            }
            var pool = [];
            var i;
            for (i = 0; i < list.length; i++) {
                if (!list[i].played && state.luckyHistory.indexOf(list[i].id) === -1) {
                    pool.push(list[i]);
                }
            }
            if (!pool.length) {
                for (i = 0; i < list.length; i++) {
                    if (state.luckyHistory.indexOf(list[i].id) === -1) {
                        pool.push(list[i]);
                    }
                }
            }
            if (!pool.length) {
                pool = list;
            }
            var pick = pool[Math.floor(Math.random() * pool.length)];
            state.luckyHistory.push(pick.id);
            if (state.luckyHistory.length > 5) {
                state.luckyHistory.shift();
            }
            if (state.mobileSearchOpen) {
                closeMobileSearchOverlay(true);
            }
            openSeriesModal(pick.id, pick.type, { fromLucky: true });
        });
    }

    function syncDesktopShell() {
        var active = document.body && document.body.classList.contains('p5-rail-active');
        var topCenter = document.getElementById('p5-topbar-center');
        var rail = document.getElementById('p5-left-rail');

        if (!active) {
            if (topCenter) {
                topCenter.style.display = 'none';
            }
            if (rail) {
                rail.style.display = 'none';
            }
            return;
        }

        if (topCenter) {
            topCenter.style.display = '';
        }
        if (rail) {
            rail.style.display = '';
        }

        var toolbar = document.querySelector('header.MuiAppBar-root .MuiToolbar-root, .skinHeader .headerTop');
        if (toolbar && !topCenter) {
            topCenter = document.createElement('div');
            topCenter.id = 'p5-topbar-center';
            topCenter.innerHTML =
                '<button type="button" class="p5-top-home-btn" title="Home" aria-label="Home">' + ICON_HOME_SVG.replace('class="p5-bnav-icon"', '') + '</button>' +
                '<div class="p5-top-search-wrap">' +
                    ICON_SEARCH_SVG.replace('class="p5-bnav-icon"', 'class="p5-top-search-icon"') +
                    '<input id="p5-top-search-input" type="text" placeholder="Search Romaji title..." autocomplete="off" />' +
                    '<button type="button" class="p5-top-search-clear" aria-label="Clear search">&times;</button>' +
                    '<div class="p5-search-dropdown"></div>' +
                '</div>' +
                '<button type="button" id="p5-lucky-btn" class="p5-lucky-btn" title="Pick a random unwatched show">' +
                    ICON_DICE_SVG + '<span>Lucky</span>' +
                '</button>';
            toolbar.appendChild(topCenter);

            var homeBtn = topCenter.querySelector('.p5-top-home-btn');
            if (homeBtn) {
                homeBtn.addEventListener('click', function () {
                    window.location.hash = '#/home';
                });
            }
            var luckyBtn = topCenter.querySelector('#p5-lucky-btn');
            if (luckyBtn) {
                luckyBtn.addEventListener('click', function () {
                    triggerFeelLucky(luckyBtn);
                });
            }

            var input = topCenter.querySelector('#p5-top-search-input');
            var clearBtn = topCenter.querySelector('.p5-top-search-clear');
            var dd = topCenter.querySelector('.p5-search-dropdown');

            function runTopSearch() {
                var val = (input.value || '').trim();
                clearBtn.classList.toggle('is-visible', !!val);
                if (!val) {
                    dd.classList.remove('is-open');
                    dd.innerHTML = '';
                    return;
                }
                searchRomajiCatalog(val).then(function (results) {
                    if ((input.value || '').trim() !== val) {
                        return;
                    }
                    dd.innerHTML = renderSearchDropdownHtml(results, 'Romaji Matches');
                    dd.classList.add('is-open');
                    wireSearchResultRows(dd, function () {
                        dd.classList.remove('is-open');
                    });
                });
            }

            input.addEventListener('focus', function () {
                ensureSearchCatalog();
                if ((input.value || '').trim()) {
                    dd.classList.add('is-open');
                }
            });
            input.addEventListener('input', function () {
                if (state.topSearchTimer) {
                    window.clearTimeout(state.topSearchTimer);
                }
                state.topSearchTimer = window.setTimeout(runTopSearch, 160);
            });
            input.addEventListener('keydown', function (ev) {
                if (ev.key === 'Escape') {
                    dd.classList.remove('is-open');
                    input.blur();
                } else if (ev.key === 'Enter') {
                    var q = (input.value || '').trim();
                    if (q) {
                        dd.classList.remove('is-open');
                        window.location.hash = '#/search?query=' + encodeURIComponent(q);
                    }
                }
            });
            clearBtn.addEventListener('click', function () {
                input.value = '';
                clearBtn.classList.remove('is-visible');
                dd.classList.remove('is-open');
                dd.innerHTML = '';
                input.focus();
            });
            document.addEventListener('click', function (ev) {
                if (topCenter && !topCenter.contains(ev.target)) {
                    dd.classList.remove('is-open');
                }
            });
        }

        if (topCenter) {
            var homeCircle = topCenter.querySelector('.p5-top-home-btn');
            if (homeCircle) {
                homeCircle.classList.toggle('is-active', isHomePage());
            }
        }

        ensureViews().then(function () {
            if (!document.body || !document.body.classList.contains('p5-rail-active')) {
                return;
            }
            var curRail = document.getElementById('p5-left-rail');
            if (!curRail) {
                curRail = document.createElement('aside');
                curRail.id = 'p5-left-rail';
                curRail.setAttribute('aria-label', 'Library sidebar');
                var html =
                    '<div class="p5-rail-head">' +
                        '<button type="button" class="p5-rail-toggle" title="Toggle sidebar" aria-label="Toggle sidebar">' + ICON_RAIL_TOGGLE_SVG + '</button>' +
                    '</div>' +
                    '<button type="button" class="p5-rail-item" data-rail-key="home" data-rail-hash="#/home">' +
                        ICON_HOME_SVG.replace('class="p5-bnav-icon"', 'class="p5-lib-icon"') +
                        '<span class="p5-rail-label">Home</span>' +
                    '</button>' +
                    '<button type="button" class="p5-rail-item" data-rail-key="favorites" data-rail-hash="#/home?tab=1">' +
                        LIB_ICONS.favorites +
                        '<span class="p5-rail-label">Favorites</span>' +
                    '</button>' +
                    '<div class="p5-rail-divider"></div>' +
                    '<div class="p5-rail-section-label">Libraries</div>';
                var i;
                for (i = 0; i < state.viewsOrder.length; i++) {
                    var lib = state.viewsOrder[i];
                    html +=
                        '<button type="button" class="p5-rail-item" data-rail-key="lib:' + escapeHtml(lib.id) + '" data-rail-hash="' + escapeHtml(getLibraryRouteHash(lib)) + '" title="' + escapeHtml(lib.name) + '">' +
                            getLibraryIconSvg(lib.name) +
                            '<span class="p5-rail-label">' + escapeHtml(lib.name) + '</span>' +
                        '</button>';
                }
                curRail.innerHTML = html;
                document.body.appendChild(curRail);

                var toggleBtn = curRail.querySelector('.p5-rail-toggle');
                if (toggleBtn) {
                    toggleBtn.addEventListener('click', function () {
                        state.railCollapsed = !state.railCollapsed;
                        document.body.classList.toggle('p5-rail-collapsed', state.railCollapsed);
                        try {
                            window.localStorage.setItem('p5RailCollapsed', state.railCollapsed ? '1' : '0');
                        } catch (e) {
                            /* ignore */
                        }
                    });
                }

                var items = curRail.querySelectorAll('.p5-rail-item');
                for (i = 0; i < items.length; i++) {
                    (function (btn) {
                        btn.addEventListener('click', function () {
                            var h = btn.getAttribute('data-rail-hash');
                            if (h) {
                                closeSeriesModal();
                                window.location.hash = h;
                            }
                        });
                    })(items[i]);
                }
            }

            var tabParam = getQueryParam('tab');
            var libId = getCurrentLibraryId();
            var activeKey = 'home';
            if (libId) {
                activeKey = 'lib:' + libId;
            } else if (getRoutePath() === 'home' && tabParam === '1') {
                activeKey = 'favorites';
            } else if (!isHomePage()) {
                activeKey = '';
            }
            var railBtns = curRail.querySelectorAll('.p5-rail-item');
            var j;
            for (j = 0; j < railBtns.length; j++) {
                railBtns[j].classList.toggle('is-active', railBtns[j].getAttribute('data-rail-key') === activeKey);
            }
        });
    }

    /* --- Romaji Matches Section on Jellyfin's native #searchPage --- */
    function syncSearchPageRomaji() {
        if (!isSearchPage() || !isApiReady()) {
            return;
        }
        var searchInput = document.getElementById('searchTextInput');
        var searchPage = document.getElementById('searchPage');
        if (!searchInput || !searchPage) {
            return;
        }
        if (searchInput.getAttribute('data-p5-romaji-bound') !== '1') {
            searchInput.setAttribute('data-p5-romaji-bound', '1');
            searchInput.addEventListener('input', function () {
                if (state.pageSearchTimer) {
                    window.clearTimeout(state.pageSearchTimer);
                }
                state.pageSearchTimer = window.setTimeout(renderSearchPageRomaji, 180);
            });
            ensureSearchCatalog();
        }
        renderSearchPageRomaji();
    }

    function renderSearchPageRomaji() {
        var searchInput = document.getElementById('searchTextInput');
        var searchPage = document.getElementById('searchPage');
        if (!searchInput || !searchPage) {
            return;
        }
        var val = (searchInput.value || '').trim();
        var oldBox = document.getElementById('p5-romaji-results');
        if (!val) {
            if (oldBox && oldBox.parentNode) {
                oldBox.parentNode.removeChild(oldBox);
            }
            return;
        }
        searchRomajiCatalog(val).then(function (results) {
            if ((searchInput.value || '').trim() !== val) {
                return;
            }
            var box = document.getElementById('p5-romaji-results');
            if (!results.length) {
                if (box && box.parentNode) {
                    box.parentNode.removeChild(box);
                }
                return;
            }
            if (!box) {
                box = document.createElement('section');
                box.id = 'p5-romaji-results';
                var anchor = searchPage.querySelector('.searchFields');
                if (anchor && anchor.parentNode) {
                    if (anchor.nextSibling) {
                        anchor.parentNode.insertBefore(box, anchor.nextSibling);
                    } else {
                        anchor.parentNode.appendChild(box);
                    }
                } else {
                    searchPage.insertBefore(box, searchPage.firstChild);
                }
            }
            var html = '<div class="p5-romaji-heading">' + buildBlockHtml('ROMAJI MATCHES', false) + '</div><div class="p5-romaji-grid">';
            var i;
            for (i = 0; i < results.length; i++) {
                var r = results[i];
                var pStyle = r.posterUrl ? (' style="background-image:url(\'' + r.posterUrl.replace(/'/g, '%27') + '\')"') : '';
                html +=
                    '<div class="p5-romaji-card" data-rm-id="' + escapeHtml(r.id) + '" data-rm-type="' + escapeHtml(r.type) + '">' +
                        '<div class="p5-romaji-poster"' + pStyle + '></div>' +
                        '<div class="p5-romaji-title">' + escapeHtml(r.romajiTitle || r.title) + '</div>' +
                        (r.year ? ('<div class="p5-romaji-sub">' + escapeHtml(r.year + (r.rating ? (' · ★ ' + r.rating) : '')) + '</div>') : '') +
                    '</div>';
            }
            html += '</div>';
            box.innerHTML = html;

            var cards = box.querySelectorAll('.p5-romaji-card');
            for (i = 0; i < cards.length; i++) {
                (function (c) {
                    c.addEventListener('click', function () {
                        openSeriesModal(c.getAttribute('data-rm-id'), c.getAttribute('data-rm-type') || 'Series');
                    });
                })(cards[i]);
            }
        });
    }

    /* --- Solo Framed Billboard Hero Rendering & Quick P5R Slide Wipe --- */
    function stopHeroTimer() {
        if (state.heroTimer) {
            window.clearInterval(state.heroTimer);
            state.heroTimer = null;
        }
    }

    function startHeroTimer() {
        stopHeroTimer();
        if (state.slides.length <= 1) {
            return;
        }
        state.heroTimer = window.setInterval(function () {
            if (!state.heroPaused && !state.modalEl && state.heroEl && document.body.contains(state.heroEl)) {
                renderSlide(state.activeIndex + 1, true);
            }
        }, ROTATE_MS);
    }

    function removeExistingHero() {
        stopHeroTimer();
        var old = document.querySelectorAll('#p5-hero-home, #p5-hero-lib');
        var i;
        for (i = 0; i < old.length; i++) {
            if (old[i].parentNode) {
                old[i].parentNode.removeChild(old[i]);
            }
        }
        state.heroEl = null;
        if (document.body) {
            document.body.classList.remove('p5-has-hero');
        }
    }

    function detectDarkLogo(imgEl, targetEl) {
        if (!imgEl || !targetEl) {
            return;
        }
        function analyze() {
            try {
                if (!imgEl.naturalWidth || !imgEl.naturalHeight) {
                    return;
                }
                var w = 96;
                var h = 48;
                var canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                var ctx = canvas.getContext('2d');
                if (!ctx) {
                    return;
                }
                ctx.clearRect(0, 0, w, h);
                ctx.drawImage(imgEl, 0, 0, w, h);
                var data = ctx.getImageData(0, 0, w, h).data;
                var opaque = 0;
                var sum = 0;
                var darkCount = 0;
                var topOpaque = 0;
                var topDarkCount = 0;
                var topLimitY = Math.floor(h * 0.54);
                var x;
                var y;
                for (y = 0; y < h; y++) {
                    for (x = 0; x < w; x++) {
                        var idx = (y * w + x) * 4;
                        var a = data[idx + 3];
                        if (a > 45) {
                            var lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
                            sum += lum;
                            opaque++;
                            if (lum < 76) {
                                darkCount++;
                            }
                            if (y < topLimitY) {
                                topOpaque++;
                                if (lum < 76) {
                                    topDarkCount++;
                                }
                            }
                        }
                    }
                }
                var isDark = opaque > 12 && (
                    (sum / opaque) < 96 ||
                    (darkCount / opaque) >= 0.14 ||
                    (topOpaque > 8 && (topDarkCount / topOpaque) >= 0.22)
                );
                targetEl.classList.toggle('p5-logo-dark', isDark);
            } catch (e) {
                /* ignore cross-origin */
            }
        }
        if (imgEl.complete && imgEl.naturalWidth > 0) {
            analyze();
        } else {
            imgEl.addEventListener('load', analyze);
        }
    }

    function renderSlide(index, animateWipe) {
        if (!state.heroEl || !state.slides.length) {
            return;
        }
        var prevIdx = state.activeIndex;
        var total = state.slides.length;
        state.activeIndex = ((index % total) + total) % total;
        var s = state.slides[state.activeIndex];

        if (animateWipe && state.activeIndex !== prevIdx) {
            var oldWipe = state.heroEl.querySelector('.p5-hero-wipe');
            if (oldWipe && oldWipe.parentNode) {
                oldWipe.parentNode.removeChild(oldWipe);
            }
            var wipe = document.createElement('div');
            wipe.className = 'p5-hero-wipe';
            wipe.setAttribute('aria-hidden', 'true');
            state.heroEl.appendChild(wipe);
            window.setTimeout(function () {
                if (wipe && wipe.parentNode) {
                    wipe.parentNode.removeChild(wipe);
                }
            }, 320);
        }

        var bgs = state.heroEl.querySelectorAll('.p5-hero-bg');
        var i;
        for (i = 0; i < bgs.length; i++) {
            bgs[i].classList.toggle('is-active', i === state.activeIndex);
        }

        var dots = state.heroEl.querySelectorAll('.p5-hero-dot');
        for (i = 0; i < dots.length; i++) {
            dots[i].classList.toggle('is-active', i === state.activeIndex);
        }

        var content = state.heroEl.querySelector('.p5-hero-content');
        if (!content) {
            return;
        }

        var metaParts = [];
        metaParts.push('<span class="p5-hero-rating">&#9733; ' + escapeHtml(s.rating || 'FEATURED') + '</span>');
        if (s.year) {
            metaParts.push('<span class="p5-hero-year">' + escapeHtml(s.year) + '</span>');
        }
        if (s.officialRating) {
            metaParts.push('<span class="p5-hero-cert">' + escapeHtml(s.officialRating) + '</span>');
        }
        for (i = 0; i < s.genres.length; i++) {
            metaParts.push('<span class="p5-hero-genre">' + escapeHtml(s.genres[i]) + '</span>');
        }

        var titleInnerHtml;
        if (s.logoUrl) {
            titleInnerHtml =
                '<img class="p5-hero-logo" src="' + escapeHtml(s.logoUrl) + '" alt="' + escapeHtml(s.title) + '" />' +
                '<h1 class="p5-hero-title" style="display:none;">' + escapeHtml(s.title) + '</h1>';
        } else {
            titleInnerHtml = '<h1 class="p5-hero-title">' + escapeHtml(s.title) + '</h1>';
        }

        var favSvg = s.isFav ? ICON_HEART_FILLED_SVG : ICON_HEART_OUTLINE_SVG;
        var favCls = s.isFav ? 'p5-hero-btn p5-hero-btn-fav is-fav' : 'p5-hero-btn p5-hero-btn-fav';
        var favLabel = s.isFav ? 'Remove from Favorites' : 'Add to Favorites';

        content.classList.remove('p5-slide-in');
        content.innerHTML =
            '<div class="p5-hero-top">' +
                '<div class="p5-hero-slot-badge">' +
                    '<div class="p5-hero-badge"><span class="p5-badge-dot"></span><span>' + escapeHtml(s.badge) + '</span></div>' +
                '</div>' +
                '<div class="p5-hero-slot-logo">' + titleInnerHtml + '</div>' +
            '</div>' +
            '<div class="p5-hero-bottom">' +
                '<div class="p5-hero-slot-meta">' +
                    '<div class="p5-hero-meta">' + metaParts.join('') + '</div>' +
                '</div>' +
                '<div class="p5-hero-slot-ep">' +
                    '<p class="p5-hero-ep-sub">' + escapeHtml(s.epSub) + '</p>' +
                '</div>' +
                '<div class="p5-hero-slot-desc">' +
                    '<p class="p5-hero-overview">' + escapeHtml(s.overview) + '</p>' +
                '</div>' +
                '<div class="p5-hero-slot-actions">' +
                    '<div class="p5-hero-actions">' +
                        '<button type="button" class="p5-hero-btn p5-hero-btn-play"><span class="p5-btn-inner">' + ICON_PLAY_SVG + '<span>' + escapeHtml(s.playLabel) + '</span></span></button>' +
                        '<button type="button" class="p5-hero-btn p5-hero-btn-info"><span class="p5-btn-inner">' + ICON_INFO_SVG + '<span>' + escapeHtml(s.infoLabel) + '</span></span></button>' +
                        '<button type="button" class="' + favCls + '" aria-label="' + favLabel + '"><span class="p5-btn-inner">' + favSvg + '</span></button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        if (animateWipe) {
            void content.offsetWidth;
            content.classList.add('p5-slide-in');
        }

        var logoImg = content.querySelector('.p5-hero-logo');
        if (logoImg) {
            logoImg.onerror = function () {
                logoImg.style.display = 'none';
                var fallback = content.querySelector('.p5-hero-title');
                if (fallback) {
                    fallback.style.display = '';
                }
            };
            detectDarkLogo(logoImg, logoImg);
        }

        var playBtn = content.querySelector('.p5-hero-btn-play');
        if (playBtn) {
            playBtn.addEventListener('click', function () {
                playItem(s.playId, { type: s.itemType, positionTicks: s.positionTicks });
            });
        }
        var infoBtn = content.querySelector('.p5-hero-btn-info');
        if (infoBtn) {
            infoBtn.addEventListener('click', function () {
                openSeriesModal(s.detailsId, s.itemType === 'Movie' ? 'Movie' : 'Series');
            });
        }
        var favBtn = content.querySelector('.p5-hero-btn-fav');
        if (favBtn) {
            favBtn.addEventListener('click', function () {
                toggleFavorite(s, favBtn);
            });
        }
    }

    function mountHero(heroId, targetEl, slides) {
        if (!targetEl || !targetEl.parentNode || !slides || !slides.length) {
            return;
        }
        removeExistingHero();

        state.slides = slides;
        state.activeIndex = 0;

        var hero = document.createElement('section');
        hero.id = heroId;
        hero.className = 'p5-hero';

        var bgHtml = '';
        var i;
        for (i = 0; i < slides.length; i++) {
            var bgStyle = slides[i].backdropUrl
                ? (' style="background-image:url(\'' + slides[i].backdropUrl.replace(/'/g, '%27') + '\')"')
                : '';
            bgHtml += '<div class="p5-hero-bg' + (i === 0 ? ' is-active' : '') + '"' + bgStyle + '></div>';
        }

        var dotsHtml = '';
        if (slides.length > 1) {
            dotsHtml = '<div class="p5-hero-dots">';
            for (i = 0; i < slides.length; i++) {
                dotsHtml += '<button type="button" class="p5-hero-dot' + (i === 0 ? ' is-active' : '') + '" data-idx="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
            }
            dotsHtml += '</div>';
        }

        var navHtml = slides.length > 1
            ? '<button type="button" class="p5-hero-nav p5-hero-prev" aria-label="Previous">&#8249;</button>' +
              '<button type="button" class="p5-hero-nav p5-hero-next" aria-label="Next">&#8250;</button>'
            : '';

        hero.innerHTML = bgHtml + '<div class="p5-hero-scrim"></div><div class="p5-hero-content"></div>' + navHtml + dotsHtml;

        targetEl.parentNode.insertBefore(hero, targetEl);
        state.heroEl = hero;
        if (document.body) {
            document.body.classList.add('p5-has-hero');
        }

        hero.addEventListener('mouseenter', function () {
            state.heroPaused = true;
        });
        hero.addEventListener('mouseleave', function () {
            state.heroPaused = false;
        });

        var prevBtn = hero.querySelector('.p5-hero-prev');
        var nextBtn = hero.querySelector('.p5-hero-next');
        if (prevBtn) {
            prevBtn.addEventListener('click', function () {
                renderSlide(state.activeIndex - 1, true);
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', function () {
                renderSlide(state.activeIndex + 1, true);
            });
        }

        var dotBtns = hero.querySelectorAll('.p5-hero-dot');
        for (i = 0; i < dotBtns.length; i++) {
            (function (btn) {
                btn.addEventListener('click', function () {
                    var idx = parseInt(btn.getAttribute('data-idx'), 10);
                    if (!isNaN(idx)) {
                        renderSlide(idx, true);
                    }
                });
            })(dotBtns[i]);
        }

        var touchStartX = 0;
        var touchStartY = 0;
        hero.addEventListener('touchstart', function (ev) {
            if (ev.touches && ev.touches.length === 1) {
                touchStartX = ev.touches[0].clientX;
                touchStartY = ev.touches[0].clientY;
                state.heroPaused = true;
            }
        }, { passive: true });

        hero.addEventListener('touchend', function (ev) {
            state.heroPaused = false;
            if (!ev.changedTouches || ev.changedTouches.length !== 1) {
                return;
            }
            var dx = ev.changedTouches[0].clientX - touchStartX;
            var dy = ev.changedTouches[0].clientY - touchStartY;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) {
                    renderSlide(state.activeIndex + 1, true);
                } else {
                    renderSlide(state.activeIndex - 1, true);
                }
            }
        }, { passive: true });

        renderSlide(0, false);
        startHeroTimer();
    }

    /* --- Shared Compact Cast & Crew Builder (Top 3 + Expandable Rest) --- */
    function buildCastInlineHtml(people) {
        if (!people || !people.length) {
            return '';
        }
        var maxShow = 12;
        var list = people.slice(0, maxShow);
        var chipsHtml = '';
        var i;
        for (i = 0; i < list.length; i++) {
            var p = list[i];
            var extraCls = i >= 3 ? ' p5-cast-extra' : '';
            var imgUrl = buildPersonImageUrl(p);
            var avatarStyle = imgUrl ? (' style="background-image:url(\'' + imgUrl.replace(/'/g, '%27') + '\')"') : '';
            var role = p.Role ? p.Role : (p.Type || '');
            chipsHtml +=
                '<div class="p5-cast-chip' + extraCls + '">' +
                    '<div class="p5-cast-avatar"' + avatarStyle + '></div>' +
                    '<div class="p5-cast-text">' +
                        '<div class="p5-cast-name">' + escapeHtml(p.Name || '') + '</div>' +
                        (role ? ('<div class="p5-cast-role">' + escapeHtml(role) + '</div>') : '') +
                    '</div>' +
                '</div>';
        }
        var moreCount = list.length - 3;
        var toggleHtml = moreCount > 0
            ? '<button type="button" class="p5-cast-toggle-btn">+ ' + moreCount + ' more cast &#9662;</button>'
            : '';
        return (
            '<div class="p5-cast-inline">' +
                '<div class="p5-cast-inline-label">Cast &amp; Crew</div>' +
                '<div class="p5-cast-chips">' + chipsHtml + '</div>' +
                toggleHtml +
            '</div>'
        );
    }

    function wireCastToggle(container) {
        if (!container) {
            return;
        }
        var castBox = container.querySelector('.p5-cast-inline');
        var toggleBtn = container.querySelector('.p5-cast-toggle-btn');
        if (!castBox || !toggleBtn) {
            return;
        }
        var extraCount = castBox.querySelectorAll('.p5-cast-extra').length;
        toggleBtn.addEventListener('click', function () {
            var isOpen = castBox.classList.toggle('p5-cast-all-open');
            toggleBtn.innerHTML = isOpen
                ? '&minus; Show less cast &#9652;'
                : ('+ ' + extraCount + ' more cast &#9662;');
        });
    }

    /* --- Smooth Left Season Poster Swap on Detail Page --- */
    function swapDetailPoster(detailPage, season, fallbackSeriesUrl) {
        if (!detailPage) {
            return;
        }
        var targetUrl = (season && season.ImageTags && season.ImageTags.Primary)
            ? buildPosterUrl(season)
            : fallbackSeriesUrl;
        if (!targetUrl) {
            return;
        }
        var imgTargets = detailPage.querySelectorAll('.detailImageContainer .cardImageContainer, .detailImageContainer .cardImage');
        var i;
        for (i = 0; i < imgTargets.length; i++) {
            var el = imgTargets[i];
            if (el.tagName === 'IMG') {
                if (el.src !== targetUrl) {
                    el.style.opacity = '0.35';
                    (function (imgEl, url) {
                        imgEl.onload = function () { imgEl.style.opacity = '1'; };
                        imgEl.src = url;
                    })(el, targetUrl);
                }
            } else {
                var safe = 'url(\'' + targetUrl.replace(/'/g, '%27') + '\')';
                if (el.getAttribute('data-p5-poster') !== targetUrl) {
                    el.style.opacity = '0.45';
                    el.style.backgroundImage = safe;
                    el.setAttribute('data-p5-poster', targetUrl);
                    (function (boxEl) {
                        window.setTimeout(function () {
                            boxEl.style.opacity = '1';
                        }, 120);
                    })(el);
                }
            }
        }
    }

    /* --- Netflix-Style Quick-View Popup Modal --- */
    function closeSeriesModal(fromPopState) {
        var hadModal = !!state.modalEl;
        if (state.modalEl && state.modalEl.parentNode) {
            state.modalEl.parentNode.removeChild(state.modalEl);
        }
        state.modalEl = null;
        state.modalSeriesId = '';
        if (hadModal && !fromPopState) {
            popOverlayHistory();
        }
    }

    function renderModalEpisodes(modal, seriesId, seasonId, nextUpId) {
        var listEl = modal.querySelector('.p5-modal-ep-list');
        if (!listEl) {
            return;
        }
        listEl.innerHTML = '<div class="p5-ep-empty">Loading episodes...</div>';
        var uid = getUserId();
        var params = {
            UserId: uid,
            Fields: 'Overview,PrimaryImageAspectRatio,UserData,RunTimeTicks'
        };
        if (seasonId) {
            params.SeasonId = seasonId;
        }
        getJSON('Shows/' + seriesId + '/Episodes', params).then(function (res) {
            if (!state.modalEl || state.modalSeriesId !== seriesId) {
                return;
            }
            var eps = (res && res.Items) ? res.Items : [];
            if (!eps.length) {
                listEl.innerHTML = '<div class="p5-ep-empty">No episodes found for this season.</div>';
                return;
            }
            var html = '';
            var i;
            for (i = 0; i < eps.length; i++) {
                var ep = eps[i];
                var thumb = buildEpisodeThumbUrl(ep);
                var thumbStyle = thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '';
                var numLabel = (typeof ep.IndexNumber === 'number') ? pad2(ep.IndexNumber) : pad2(i + 1);
                var runtime = formatRuntimeMinutes(ep.RunTimeTicks);
                var pct = 0;
                var posTicks = 0;
                var played = false;
                var isNextUp = !!(nextUpId && ep.Id === nextUpId);
                if (ep.UserData) {
                    played = !!ep.UserData.Played;
                    if (typeof ep.UserData.PlaybackPositionTicks === 'number') {
                        posTicks = ep.UserData.PlaybackPositionTicks;
                    }
                    if (typeof ep.UserData.PlayedPercentage === 'number') {
                        pct = Math.max(0, Math.min(100, Math.round(ep.UserData.PlayedPercentage)));
                    }
                }
                var rowCls = 'p5-modal-ep-row' + (isNextUp ? ' is-next-up' : '');
                html +=
                    '<div class="' + rowCls + '" data-ep-id="' + escapeHtml(ep.Id) + '" data-pos-ticks="' + posTicks + '">' +
                        '<div class="p5-modal-ep-index">' + escapeHtml(numLabel) + '</div>' +
                        '<div class="p5-modal-ep-thumb"' + thumbStyle + '>' +
                            (isNextUp ? '<span class="p5-ep-next-badge" style="left:8px;">NEXT UP</span>' : '') +
                            (played ? '<span class="p5-ep-check" style="right:8px;" title="Watched">&#10003;</span>' : '') +
                            '<div class="p5-ep-play-hover"><span>&#9654;</span></div>' +
                            (pct > 0 && !played ? '<div class="p5-ep-progress"><div class="p5-ep-progress-bar" style="width:' + pct + '%"></div></div>' : '') +
                        '</div>' +
                        '<div class="p5-modal-ep-info">' +
                            '<div class="p5-modal-ep-title-line">' +
                                '<div class="p5-modal-ep-title">' + escapeHtml(ep.Name || ('Episode ' + (ep.IndexNumber || (i + 1)))) + '</div>' +
                                (runtime ? ('<div class="p5-modal-ep-runtime">' + escapeHtml(runtime) + '</div>') : '') +
                            '</div>' +
                            (ep.Overview ? ('<p class="p5-modal-ep-desc">' + escapeHtml(ep.Overview) + '</p>') : '') +
                        '</div>' +
                    '</div>';
            }
            listEl.innerHTML = html;

            var rows = listEl.querySelectorAll('.p5-modal-ep-row');
            for (i = 0; i < rows.length; i++) {
                (function (row) {
                    row.addEventListener('click', function () {
                        var id = row.getAttribute('data-ep-id');
                        var ticks = parseInt(row.getAttribute('data-pos-ticks') || '0', 10);
                        playItem(id, { type: 'Episode', positionTicks: ticks });
                    });
                })(rows[i]);
            }
        }).catch(function () {
            if (listEl) {
                listEl.innerHTML = '<div class="p5-ep-empty">Could not load episodes.</div>';
            }
        });
    }

    function openSeriesModal(itemId, itemType, opts) {
        if (!itemId || !isApiReady() || isVideoPage()) {
            return;
        }
        var options = opts || {};
        var fromLucky = !!options.fromLucky;
        var preselectSeasonId = options.preselectSeasonId || '';

        if (state.modalEl && state.modalEl.parentNode) {
            state.modalEl.parentNode.removeChild(state.modalEl);
            state.modalEl = null;
        } else {
            pushOverlayHistory();
        }
        state.modalSeriesId = itemId;

        if (!state.modalKeyBound) {
            state.modalKeyBound = true;
            document.addEventListener('keydown', function (ev) {
                if (ev.key === 'Escape') {
                    closeTopOverlay(false);
                }
            });
        }

        var backdrop = document.createElement('div');
        backdrop.className = 'p5-modal-backdrop';
        backdrop.innerHTML =
            '<div class="p5-modal-sheet" role="dialog" aria-modal="true">' +
                '<button type="button" class="p5-modal-close" aria-label="Close">&times;</button>' +
                '<div class="p5-modal-hero"></div>' +
                '<div class="p5-modal-body"><div class="p5-ep-empty">Loading...</div></div>' +
            '</div>';
        document.body.appendChild(backdrop);
        state.modalEl = backdrop;

        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) {
                closeSeriesModal(false);
            }
        });
        var closeBtn = backdrop.querySelector('.p5-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function () {
                closeSeriesModal(false);
            });
        }

        var uid = getUserId();
        var isMovie = String(itemType || '').toLowerCase() === 'movie';
        Promise.all([
            getJSON('Users/' + uid + '/Items/' + itemId).catch(function () { return null; }),
            isMovie ? Promise.resolve(null) : getJSON('Shows/' + itemId + '/Seasons', { UserId: uid, Fields: 'ImageTags' }).catch(function () { return null; }),
            isMovie ? Promise.resolve(null) : getJSON('Shows/NextUp', { SeriesId: itemId, UserId: uid, Limit: 1 }).catch(function () { return null; })
        ]).then(function (results) {
            var item = results[0];
            if (!item || !state.modalEl || state.modalSeriesId !== itemId) {
                return;
            }
            var sheet = state.modalEl.querySelector('.p5-modal-sheet');
            var hero = state.modalEl.querySelector('.p5-modal-hero');
            var body = state.modalEl.querySelector('.p5-modal-body');

            var bgUrl = buildBackdropUrl(item);
            if (bgUrl && hero) {
                hero.style.backgroundImage = 'url(\'' + bgUrl.replace(/'/g, '%27') + '\')';
            }

            var seasons = (results[1] && results[1].Items) ? results[1].Items : [];
            var nextUpItems = (results[2] && results[2].Items) ? results[2].Items : [];
            var nextUpItem = nextUpItems[0] || null;
            var nextUpId = nextUpItem ? (nextUpItem.Id || '') : '';
            var activeSeasonId = preselectSeasonId || (seasons.length ? pickDefaultSeasonId(seasons, nextUpItem) : '');
            var activeSeasonObj = null;
            var i;
            for (i = 0; i < seasons.length; i++) {
                if (seasons[i].Id === activeSeasonId) {
                    activeSeasonObj = seasons[i];
                    break;
                }
            }
            if (!activeSeasonObj && seasons.length) {
                activeSeasonObj = seasons[0];
                activeSeasonId = seasons[0].Id;
            }

            var fallbackPoster = buildPosterUrl(item);
            var initialPoster = (activeSeasonObj && activeSeasonObj.ImageTags && activeSeasonObj.ImageTags.Primary)
                ? buildPosterUrl(activeSeasonObj)
                : fallbackPoster;
            var posterStyle = initialPoster ? (' style="background-image:url(\'' + initialPoster.replace(/'/g, '%27') + '\')"') : '';

            var logoUrl = buildLogoUrl(item);
            var titleHtml = logoUrl
                ? '<div class="p5-modal-logo-wrap"><img class="p5-modal-logo" src="' + escapeHtml(logoUrl) + '" alt="' + escapeHtml(item.Name || '') + '" /><h2 class="p5-modal-title" style="display:none;">' + escapeHtml(item.Name || '') + '</h2></div>'
                : '<h2 class="p5-modal-title">' + escapeHtml(item.Name || '') + '</h2>';

            var metaParts = [];
            if (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) {
                metaParts.push('<span class="p5-hero-rating">&#9733; ' + escapeHtml(item.CommunityRating.toFixed(1)) + '</span>');
            }
            if (item.ProductionYear) {
                metaParts.push('<span class="p5-hero-year">' + escapeHtml(String(item.ProductionYear)) + '</span>');
            }
            if (item.OfficialRating) {
                metaParts.push('<span class="p5-hero-cert">' + escapeHtml(item.OfficialRating) + '</span>');
            }
            var genres = (item.Genres || []).slice(0, 3);
            for (i = 0; i < genres.length; i++) {
                metaParts.push('<span class="p5-hero-genre">' + escapeHtml(genres[i]) + '</span>');
            }

            var ud = item.UserData || {};
            var isFav = !!ud.IsFavorite;
            var playTargetId = (nextUpItem && nextUpItem.Id) ? nextUpItem.Id : item.Id;
            var playTargetType = (nextUpItem && nextUpItem.Id) ? 'Episode' : item.Type;
            var playPosTicks = (nextUpItem && nextUpItem.UserData && nextUpItem.UserData.PlaybackPositionTicks)
                ? nextUpItem.UserData.PlaybackPositionTicks
                : (ud.PlaybackPositionTicks || 0);
            var playText = playPosTicks > 0 ? 'Resume' : (nextUpItem ? 'Play Next' : 'Play');

            var tags = (item.Tags || []).slice(0, 8);
            var studios = [];
            if (item.Studios && item.Studios.length) {
                for (i = 0; i < Math.min(3, item.Studios.length); i++) {
                    studios.push(item.Studios[i].Name || '');
                }
            }
            var tagsHtml = '';
            var combined = studios.concat(tags);
            for (i = 0; i < combined.length; i++) {
                if (combined[i]) {
                    tagsHtml += '<span class="p5-modal-tag">' + escapeHtml(combined[i]) + '</span>';
                }
            }
            var castHtml = buildCastInlineHtml(item.People || []);
            var hasMoreContent = !!((item.Overview && item.Overview.length > 110) || tagsHtml || castHtml);

            var episodesBlockHtml = '';
            if (item.Type === 'Series') {
                var tabsHtml = '';
                if (seasons.length > 1) {
                    for (i = 0; i < seasons.length; i++) {
                        var sn = seasons[i];
                        var actCls = sn.Id === activeSeasonId ? ' is-active' : '';
                        tabsHtml += '<button type="button" class="p5-season-tab' + actCls + '" data-season-idx="' + i + '" data-season-id="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>';
                    }
                }
                episodesBlockHtml =
                    '<div class="p5-modal-episodes' + (seasons.length <= 1 ? ' p5-single-season' : '') + '">' +
                        '<div class="p5-ep-header">' +
                            '<div class="p5-ep-heading">' + buildBlockHtml('EPISODES', false) + '</div>' +
                            '<div class="p5-season-tabs">' + tabsHtml + '</div>' +
                        '</div>' +
                        '<div class="p5-modal-ep-list"></div>' +
                    '</div>';
            }

            var rerollHtml = fromLucky
                ? '<button type="button" class="p5-hero-btn p5-modal-lucky-reroll"><span class="p5-btn-inner">' + ICON_DICE_SVG + '<span>Roll Again</span></span></button>'
                : '';

            body.innerHTML =
                '<div class="p5-modal-top-row">' +
                    '<div class="p5-modal-poster"' + posterStyle + '></div>' +
                    '<div class="p5-modal-info">' +
                        titleHtml +
                        '<div class="p5-modal-meta">' + metaParts.join('') + '</div>' +
                        '<div class="p5-modal-actions">' +
                            '<button type="button" class="p5-hero-btn p5-hero-btn-play p5-modal-play"><span class="p5-btn-inner">' + ICON_PLAY_SVG + '<span>' + escapeHtml(playText) + '</span></span></button>' +
                            '<button type="button" class="p5-hero-btn p5-hero-btn-fav p5-modal-fav' + (isFav ? ' is-fav' : '') + '" aria-label="' + (isFav ? 'Remove from Favorites' : 'Add to Favorites') + '"><span class="p5-btn-inner">' + (isFav ? ICON_HEART_FILLED_SVG : ICON_HEART_OUTLINE_SVG) + '</span></button>' +
                            rerollHtml +
                            '<button type="button" class="p5-hero-btn p5-hero-btn-info p5-modal-open-page"><span class="p5-btn-inner">' + ICON_EXT_SVG + '<span>Open Page</span></span></button>' +
                        '</div>' +
                        (item.Overview ? ('<p class="p5-modal-overview">' + escapeHtml(item.Overview) + '</p>') : '') +
                        (hasMoreContent ? '<button type="button" class="p5-more-info-btn p5-modal-more-btn">Show more &#9662;</button>' : '') +
                        '<div class="p5-modal-more-details">' +
                            (tagsHtml ? ('<div class="p5-modal-tags">' + tagsHtml + '</div>') : '') +
                            castHtml +
                        '</div>' +
                    '</div>' +
                '</div>' +
                episodesBlockHtml;

            var modalLogo = body.querySelector('.p5-modal-logo');
            if (modalLogo) {
                modalLogo.onerror = function () {
                    modalLogo.style.display = 'none';
                    var fb = body.querySelector('.p5-modal-title');
                    if (fb) {
                        fb.style.display = '';
                    }
                };
                detectDarkLogo(modalLogo, modalLogo);
            }

            var playBtn = body.querySelector('.p5-modal-play');
            if (playBtn) {
                playBtn.addEventListener('click', function () {
                    playItem(playTargetId, { type: playTargetType, positionTicks: playPosTicks });
                });
            }
            var rerollBtn = body.querySelector('.p5-modal-lucky-reroll');
            if (rerollBtn) {
                rerollBtn.addEventListener('click', function () {
                    triggerFeelLucky(rerollBtn);
                });
            }
            var favState = { val: isFav };
            var favBtn = body.querySelector('.p5-modal-fav');
            if (favBtn) {
                favBtn.addEventListener('click', function () {
                    toggleFavoriteById(item.Id, favState.val, favBtn, function (nextVal) {
                        favState.val = nextVal;
                    });
                });
            }
            var openPageBtn = body.querySelector('.p5-modal-open-page');
            if (openPageBtn) {
                openPageBtn.addEventListener('click', function () {
                    closeSeriesModal(false);
                    openDetails(item.Id);
                });
            }
            var moreBtn = body.querySelector('.p5-modal-more-btn');
            if (moreBtn && sheet) {
                moreBtn.addEventListener('click', function () {
                    var exp = sheet.classList.toggle('p5-modal-expanded');
                    moreBtn.innerHTML = exp ? 'Show less &#9652;' : 'Show more &#9662;';
                });
            }
            wireCastToggle(body);

            if (item.Type === 'Series') {
                var posterEl = body.querySelector('.p5-modal-poster');
                var tabBtns = body.querySelectorAll('.p5-season-tab');
                for (i = 0; i < tabBtns.length; i++) {
                    (function (btn) {
                        btn.addEventListener('click', function () {
                            var sid = btn.getAttribute('data-season-id');
                            var sIdx = parseInt(btn.getAttribute('data-season-idx') || '-1', 10);
                            var j;
                            for (j = 0; j < tabBtns.length; j++) {
                                tabBtns[j].classList.toggle('is-active', tabBtns[j] === btn);
                            }
                            if (posterEl && sIdx >= 0 && seasons[sIdx]) {
                                var snUrl = (seasons[sIdx].ImageTags && seasons[sIdx].ImageTags.Primary)
                                    ? buildPosterUrl(seasons[sIdx])
                                    : fallbackPoster;
                                if (snUrl) {
                                    posterEl.style.opacity = '0.45';
                                    posterEl.style.backgroundImage = 'url(\'' + snUrl.replace(/'/g, '%27') + '\')';
                                    window.setTimeout(function () {
                                        posterEl.style.opacity = '1';
                                    }, 120);
                                }
                            }
                            renderModalEpisodes(state.modalEl, item.Id, sid, nextUpId);
                        });
                    })(tabBtns[i]);
                }
                renderModalEpisodes(state.modalEl, item.Id, activeSeasonId, nextUpId);
            }
        }).catch(function () {
            if (state.modalEl) {
                var b = state.modalEl.querySelector('.p5-modal-body');
                if (b) {
                    b.innerHTML = '<div class="p5-ep-empty">Could not load details.</div>';
                }
            }
        });
    }

    /* --- In-Video Non-Interrupting Netflix-Style Episode Switcher Drawer --- */
    function closeOsdEpisodeDrawer(fromPopState) {
        var drawer = document.getElementById('p5-osd-ep-drawer');
        if (drawer && drawer.parentNode) {
            drawer.parentNode.removeChild(drawer);
        }
        var btn = document.querySelector('.p5-osd-ep-btn');
        if (btn) {
            btn.classList.remove('is-open');
        }
        var wasOpen = state.osdDrawerOpen;
        state.osdDrawerOpen = false;
        if (wasOpen && !fromPopState) {
            popOverlayHistory();
        }
    }

    function resolveActivePlayingItem() {
        var osdRating = document.querySelector('#videoOsdPage .btnUserRating');
        var domId = osdRating ? (osdRating.getAttribute('data-id') || '') : '';
        if (domId) {
            return getJSON('Users/' + getUserId() + '/Items/' + domId).catch(function () { return null; });
        }
        var myDev = getDeviceId();
        var uid = getUserId();
        return getJSON('Sessions').then(function (sessions) {
            if (!Array.isArray(sessions)) {
                return null;
            }
            var i;
            for (i = 0; i < sessions.length; i++) {
                if (myDev && sessions[i].DeviceId === myDev && sessions[i].NowPlayingItem) {
                    return sessions[i].NowPlayingItem;
                }
            }
            for (i = 0; i < sessions.length; i++) {
                if (sessions[i].UserId === uid && sessions[i].NowPlayingItem) {
                    return sessions[i].NowPlayingItem;
                }
            }
            return null;
        }).catch(function () { return null; });
    }

    function renderOsdDrawerEpisodes(drawer, seriesId, seasonId, currentEpId) {
        var listEl = drawer.querySelector('.p5-osd-drawer-list');
        if (!listEl) {
            return;
        }
        listEl.innerHTML = '<div class="p5-ep-empty">Loading episodes...</div>';
        var params = {
            UserId: getUserId(),
            Fields: 'Overview,UserData,RunTimeTicks'
        };
        if (seasonId) {
            params.SeasonId = seasonId;
        }
        getJSON('Shows/' + seriesId + '/Episodes', params).then(function (res) {
            if (!state.osdDrawerOpen || !document.body.contains(drawer)) {
                return;
            }
            var eps = (res && res.Items) ? res.Items : [];
            if (!eps.length) {
                listEl.innerHTML = '<div class="p5-ep-empty">No episodes found.</div>';
                return;
            }
            var html = '';
            var i;
            for (i = 0; i < eps.length; i++) {
                var ep = eps[i];
                var isCur = ep.Id === currentEpId;
                var thumb = buildEpisodeThumbUrl(ep);
                var thumbStyle = thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '';
                var code = (typeof ep.IndexNumber === 'number') ? ('EP ' + pad2(ep.IndexNumber)) : ('EP ' + pad2(i + 1));
                var rt = formatRuntimeMinutes(ep.RunTimeTicks);
                html +=
                    '<div class="p5-osd-ep-row' + (isCur ? ' is-current-ep' : '') + '" data-osd-ep-id="' + escapeHtml(ep.Id) + '">' +
                        '<div class="p5-osd-ep-thumb"' + thumbStyle + '>' +
                            (isCur ? '<span class="p5-osd-ep-playing">PLAYING</span>' : '') +
                        '</div>' +
                        '<div class="p5-osd-ep-meta">' +
                            '<div class="p5-osd-ep-title">' + escapeHtml(ep.Name || code) + '</div>' +
                            '<div class="p5-osd-ep-sub">' + escapeHtml(code + (rt ? (' · ' + rt) : '')) + '</div>' +
                        '</div>' +
                    '</div>';
            }
            listEl.innerHTML = html;

            var curEl = listEl.querySelector('.is-current-ep');
            if (curEl) {
                listEl.scrollTop = Math.max(0, curEl.offsetTop - 90);
            }

            var rows = listEl.querySelectorAll('.p5-osd-ep-row');
            for (i = 0; i < rows.length; i++) {
                (function (row) {
                    row.addEventListener('click', function () {
                        var id = row.getAttribute('data-osd-ep-id');
                        if (id && id !== currentEpId) {
                            playItem(id, { type: 'Episode', positionTicks: 0, fromVideo: true });
                        } else {
                            closeOsdEpisodeDrawer(false);
                        }
                    });
                })(rows[i]);
            }
        });
    }

    function openOsdEpisodeDrawer() {
        if (state.osdDrawerOpen) {
            closeOsdEpisodeDrawer(false);
            return;
        }
        state.osdDrawerOpen = true;
        pushOverlayHistory();
        var btn = document.querySelector('.p5-osd-ep-btn');
        if (btn) {
            btn.classList.add('is-open');
        }

        var drawer = document.createElement('aside');
        drawer.id = 'p5-osd-ep-drawer';
        drawer.innerHTML =
            '<div class="p5-osd-drawer-head">' +
                '<div class="p5-osd-drawer-title">Episodes</div>' +
                '<button type="button" class="p5-osd-drawer-close" aria-label="Close">&times;</button>' +
            '</div>' +
            '<div class="p5-osd-drawer-seasons p5-single-season"></div>' +
            '<div class="p5-osd-drawer-list"><div class="p5-ep-empty">Loading episodes...</div></div>';
        document.body.appendChild(drawer);

        var closeBtn = drawer.querySelector('.p5-osd-drawer-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function () {
                closeOsdEpisodeDrawer(false);
            });
        }

        resolveActivePlayingItem().then(function (playing) {
            if (!state.osdDrawerOpen || !document.body.contains(drawer)) {
                return;
            }
            if (!playing || (!playing.SeriesId && playing.Type !== 'Series')) {
                drawer.querySelector('.p5-osd-drawer-list').innerHTML = '<div class="p5-ep-empty">No episode list available for this video.</div>';
                return;
            }
            var seriesId = playing.SeriesId || playing.Id;
            state.osdSeriesId = seriesId;
            state.osdCurrentEpId = playing.Id;
            var titleEl = drawer.querySelector('.p5-osd-drawer-title');
            if (titleEl && playing.SeriesName) {
                titleEl.textContent = playing.SeriesName;
            }
            getJSON('Shows/' + seriesId + '/Seasons', { UserId: getUserId() }).then(function (res) {
                if (!state.osdDrawerOpen || !document.body.contains(drawer)) {
                    return;
                }
                var seasons = (res && res.Items) ? res.Items : [];
                var activeSeasonId = playing.SeasonId || (seasons.length ? pickDefaultSeasonId(seasons, null) : '');
                var tabsWrap = drawer.querySelector('.p5-osd-drawer-seasons');
                if (tabsWrap && seasons.length > 1) {
                    tabsWrap.classList.remove('p5-single-season');
                    var tHtml = '';
                    var i;
                    for (i = 0; i < seasons.length; i++) {
                        var sn = seasons[i];
                        tHtml += '<button type="button" class="p5-season-tab' + (sn.Id === activeSeasonId ? ' is-active' : '') + '" data-osd-sid="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>';
                    }
                    tabsWrap.innerHTML = tHtml;
                    var tBtns = tabsWrap.querySelectorAll('.p5-season-tab');
                    for (i = 0; i < tBtns.length; i++) {
                        (function (tb) {
                            tb.addEventListener('click', function () {
                                var j;
                                for (j = 0; j < tBtns.length; j++) {
                                    tBtns[j].classList.toggle('is-active', tBtns[j] === tb);
                                }
                                renderOsdDrawerEpisodes(drawer, seriesId, tb.getAttribute('data-osd-sid'), state.osdCurrentEpId);
                            });
                        })(tBtns[i]);
                    }
                }
                renderOsdDrawerEpisodes(drawer, seriesId, activeSeasonId, state.osdCurrentEpId);
            });
        });
    }

    function syncVideoOsdEpisodeDrawer() {
        var btnRow = document.querySelector('#videoOsdPage .videoOsdBottom .buttons');
        if (!btnRow || btnRow.querySelector('.p5-osd-ep-btn')) {
            return;
        }
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'p5-osd-ep-btn';
        btn.title = 'Episodes';
        btn.setAttribute('aria-label', 'Episodes');
        btn.innerHTML = ICON_EPISODES_SVG;
        btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            openOsdEpisodeDrawer();
        });
        var anchor = btnRow.querySelector('.btnSubtitles, .btnAudio, .btnVideoOsdSettings');
        if (anchor && anchor.parentNode === btnRow) {
            btnRow.insertBefore(btn, anchor);
        } else {
            btnRow.appendChild(btn);
        }
    }

    /* --- Show / Movie Detail Page Enhancer --- */
    function removeDetailEnhancements() {
        var old = document.querySelectorAll('.p5-detail-backdrop, .p5-episodes-panel, .p5-detail-logo-wrap, .p5-more-info-btn, .p5-cast-inline');
        var i;
        for (i = 0; i < old.length; i++) {
            if (old[i].parentNode) {
                old[i].parentNode.removeChild(old[i]);
            }
        }
        var marked = document.querySelectorAll('.p5-has-detail-logo, .p5-details-expanded, .p5-has-inline-episodes, .p5-hide-seasons, .p5-has-inline-cast');
        for (i = 0; i < marked.length; i++) {
            marked[i].classList.remove('p5-has-detail-logo');
            marked[i].classList.remove('p5-details-expanded');
            marked[i].classList.remove('p5-has-inline-episodes');
            marked[i].classList.remove('p5-hide-seasons');
            marked[i].classList.remove('p5-has-inline-cast');
        }
        state.currentDetailId = '';
        state.currentDetailItem = null;
    }

    function mountDetailLogo(detailPage, item) {
        if (!detailPage || !item) {
            return;
        }
        var infoWrap = detailPage.querySelector('.infoWrapper');
        if (!infoWrap) {
            return;
        }
        var oldWrap = infoWrap.querySelector('.p5-detail-logo-wrap');
        if (oldWrap && oldWrap.parentNode) {
            oldWrap.parentNode.removeChild(oldWrap);
        }
        infoWrap.classList.remove('p5-has-detail-logo');

        var logoUrl = buildLogoUrl(item);
        if (!logoUrl) {
            return;
        }
        var wrap = document.createElement('div');
        wrap.className = 'p5-detail-logo-wrap';
        var img = document.createElement('img');
        img.className = 'p5-detail-logo';
        img.alt = item.SeriesName || item.Name || '';
        img.onload = function () {
            if (!document.body.contains(wrap)) {
                return;
            }
            infoWrap.classList.add('p5-has-detail-logo');
            detectDarkLogo(img, img);
        };
        img.onerror = function () {
            infoWrap.classList.remove('p5-has-detail-logo');
            if (wrap.parentNode) {
                wrap.parentNode.removeChild(wrap);
            }
        };
        img.src = logoUrl;
        wrap.appendChild(img);

        var nameContainer = infoWrap.querySelector('.nameContainer');
        if (nameContainer && nameContainer.parentNode === infoWrap) {
            infoWrap.insertBefore(wrap, nameContainer);
        } else {
            infoWrap.insertBefore(wrap, infoWrap.firstChild);
        }
    }

    function mountDetailExpandToggle(detailPage) {
        if (!detailPage) {
            return;
        }
        detailPage.classList.remove('p5-details-expanded');
        var oldBtn = detailPage.querySelector('.p5-more-info-btn');
        if (oldBtn && oldBtn.parentNode) {
            oldBtn.parentNode.removeChild(oldBtn);
        }
        var sectionContent = detailPage.querySelector('.detailSectionContent');
        if (!sectionContent) {
            return;
        }
        var anchor = sectionContent.querySelector('.overview-controls') || sectionContent.querySelector('.overview');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'p5-more-info-btn';
        btn.innerHTML = 'Show more &#9662;';
        btn.addEventListener('click', function () {
            var expanded = detailPage.classList.toggle('p5-details-expanded');
            btn.innerHTML = expanded ? 'Show less &#9652;' : 'Show more &#9662;';
        });
        if (anchor && anchor.parentNode === sectionContent) {
            if (anchor.nextSibling) {
                sectionContent.insertBefore(btn, anchor.nextSibling);
            } else {
                sectionContent.appendChild(btn);
            }
        } else {
            sectionContent.appendChild(btn);
        }
    }

    function mountDetailCast(detailPage, item) {
        if (!detailPage || !item) {
            return;
        }
        var old = detailPage.querySelector('.p5-cast-inline');
        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }
        detailPage.classList.remove('p5-has-inline-cast');

        var people = item.People || [];
        if (!people.length) {
            return;
        }
        var sectionContent = detailPage.querySelector('.detailSectionContent');
        if (!sectionContent) {
            return;
        }
        var holder = document.createElement('div');
        holder.innerHTML = buildCastInlineHtml(people);
        var castNode = holder.firstChild;
        if (!castNode) {
            return;
        }
        sectionContent.appendChild(castNode);
        detailPage.classList.add('p5-has-inline-cast');
        wireCastToggle(sectionContent);
    }

    function mountDetailBackdrop(detailPage, item) {
        if (!detailPage || !item) {
            return;
        }
        var bgUrl = buildBackdropUrl(item);
        if (!bgUrl) {
            return;
        }
        var existing = detailPage.querySelector('.p5-detail-backdrop');
        if (!existing) {
            existing = document.createElement('div');
            existing.className = 'p5-detail-backdrop';
            detailPage.insertBefore(existing, detailPage.firstChild);
        }
        var safeBg = 'url(\'' + bgUrl.replace(/'/g, '%27') + '\')';
        if (existing.getAttribute('data-p5-bg') !== bgUrl) {
            existing.style.backgroundImage = safeBg;
            existing.setAttribute('data-p5-bg', bgUrl);
        }
    }

    function renderEpisodesStrip(panel, episodes, nextUpId) {
        var strip = panel.querySelector('.p5-ep-strip');
        if (!strip) {
            return;
        }
        if (!episodes || !episodes.length) {
            strip.innerHTML = '<div class="p5-ep-empty">No episodes found for this season.</div>';
            return;
        }
        var html = '';
        var nextUpCardIdx = -1;
        var i;
        for (i = 0; i < episodes.length; i++) {
            var ep = episodes[i];
            var thumb = buildEpisodeThumbUrl(ep);
            var numLabel = (typeof ep.IndexNumber === 'number') ? ('EP ' + pad2(ep.IndexNumber)) : 'EP';
            var runtime = formatRuntimeMinutes(ep.RunTimeTicks);
            var pct = 0;
            var posTicks = 0;
            var played = false;
            var isNextUp = !!(nextUpId && ep.Id === nextUpId);
            if (isNextUp) {
                nextUpCardIdx = i;
            }
            if (ep.UserData) {
                played = !!ep.UserData.Played;
                if (typeof ep.UserData.PlaybackPositionTicks === 'number') {
                    posTicks = ep.UserData.PlaybackPositionTicks;
                }
                if (typeof ep.UserData.PlayedPercentage === 'number') {
                    pct = Math.max(0, Math.min(100, Math.round(ep.UserData.PlayedPercentage)));
                }
            }
            var thumbStyle = thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '';
            var cardCls = 'p5-ep-card' + (played ? ' is-played' : '') + (isNextUp ? ' is-next-up' : '');
            html +=
                '<div class="' + cardCls + '" data-ep-id="' + escapeHtml(ep.Id) + '" data-pos-ticks="' + posTicks + '">' +
                    '<div class="p5-ep-thumb"' + thumbStyle + '>' +
                        '<span class="p5-ep-num">' + escapeHtml(numLabel) + '</span>' +
                        (isNextUp ? '<span class="p5-ep-next-badge">NEXT UP</span>' : '') +
                        (played ? '<span class="p5-ep-check" title="Watched">&#10003;</span>' : '') +
                        (runtime ? '<span class="p5-ep-runtime">' + escapeHtml(runtime) + '</span>' : '') +
                        '<button type="button" class="p5-ep-more-btn" data-ep-info="' + escapeHtml(ep.Id) + '" title="Episode details" aria-label="Episode details">&#8943;</button>' +
                        '<div class="p5-ep-play-hover"><span>&#9654;</span></div>' +
                        (pct > 0 && !played ? '<div class="p5-ep-progress"><div class="p5-ep-progress-bar" style="width:' + pct + '%"></div></div>' : '') +
                    '</div>' +
                    '<div class="p5-ep-meta">' +
                        '<div class="p5-ep-title">' + escapeHtml(ep.Name || ('Episode ' + (ep.IndexNumber || (i + 1)))) + '</div>' +
                        (ep.Overview ? ('<div class="p5-ep-desc">' + escapeHtml(ep.Overview) + '</div>') : '') +
                    '</div>' +
                '</div>';
        }
        strip.innerHTML = html;

        var cards = strip.querySelectorAll('.p5-ep-card');
        if (nextUpCardIdx > 0 && cards[nextUpCardIdx]) {
            strip.scrollLeft = Math.max(0, cards[nextUpCardIdx].offsetLeft - 16);
        } else {
            strip.scrollLeft = 0;
        }

        for (i = 0; i < cards.length; i++) {
            (function (card) {
                card.addEventListener('click', function (ev) {
                    var target = ev.target;
                    if (target && target.getAttribute && target.getAttribute('data-ep-info')) {
                        return;
                    }
                    var id = card.getAttribute('data-ep-id');
                    var ticks = parseInt(card.getAttribute('data-pos-ticks') || '0', 10);
                    if (id) {
                        playItem(id, { type: 'Episode', positionTicks: ticks });
                    }
                });
            })(cards[i]);
        }

        var infoBtns = strip.querySelectorAll('.p5-ep-more-btn');
        for (i = 0; i < infoBtns.length; i++) {
            (function (btn) {
                btn.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    var id = btn.getAttribute('data-ep-info');
                    if (id) {
                        window.location.hash = '#/details?id=' + encodeURIComponent(id) + '&p5ep=1';
                    }
                });
            })(infoBtns[i]);
        }
    }

    function loadSeasonEpisodes(panel, seriesId, seasonId, nextUpId) {
        var strip = panel.querySelector('.p5-ep-strip');
        if (strip) {
            strip.innerHTML = '<div class="p5-ep-empty">Loading episodes...</div>';
        }
        var params = {
            UserId: getUserId(),
            Fields: 'Overview,PrimaryImageAspectRatio,UserData,RunTimeTicks'
        };
        if (seasonId) {
            params.SeasonId = seasonId;
        }
        getJSON('Shows/' + seriesId + '/Episodes', params).then(function (res) {
            if (!document.body.contains(panel) || state.currentDetailId !== seriesId) {
                return;
            }
            var eps = (res && res.Items) ? res.Items : [];
            renderEpisodesStrip(panel, eps, nextUpId || '');
        }).catch(function () {
            if (strip) {
                strip.innerHTML = '<div class="p5-ep-empty">Could not load episodes.</div>';
            }
        });
    }

    function mountSeriesEpisodesPanel(detailPage, seriesItem, seasons, activeSeasonId, nextUpId) {
        if (!detailPage || !seriesItem) {
            return;
        }
        var seriesId = seriesItem.Id;
        var primary = detailPage.querySelector('.detailPagePrimaryContainer');
        var childrenSection = detailPage.querySelector('#childrenCollapsible');
        var secondaryContainer = detailPage.querySelector('.detailPageSecondaryContainer');
        if (!primary && !childrenSection && !secondaryContainer) {
            return;
        }

        var oldPanel = detailPage.querySelector('.p5-episodes-panel');
        if (oldPanel && oldPanel.parentNode) {
            oldPanel.parentNode.removeChild(oldPanel);
        }

        var seasonCount = (seasons && seasons.length) ? seasons.length : 0;
        var panel = document.createElement('section');
        panel.className = 'p5-episodes-panel' + (seasonCount <= 1 ? ' p5-single-season' : '');

        var activeSeasonObj = null;
        var tabsHtml = '';
        var i;
        for (i = 0; i < seasons.length; i++) {
            var sn = seasons[i];
            if (sn.Id === activeSeasonId) {
                activeSeasonObj = sn;
            }
            if (seasonCount > 1) {
                var activeCls = sn.Id === activeSeasonId ? ' is-active' : '';
                tabsHtml += '<button type="button" class="p5-season-tab' + activeCls + '" data-season-idx="' + i + '" data-season-id="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>';
            }
        }

        panel.innerHTML =
            '<div class="p5-ep-header">' +
                '<div class="p5-ep-heading">' + buildBlockHtml('EPISODES', false) + '</div>' +
                '<div class="p5-season-tabs">' + tabsHtml + '</div>' +
                '<div class="p5-ep-controls">' +
                    '<button type="button" class="p5-ep-scroll-btn p5-ep-prev" aria-label="Scroll left">&#8249;</button>' +
                    '<button type="button" class="p5-ep-scroll-btn p5-ep-next" aria-label="Scroll right">&#8250;</button>' +
                '</div>' +
            '</div>' +
            '<div class="p5-ep-strip"></div>';

        if (primary && primary.parentNode) {
            if (primary.nextSibling) {
                primary.parentNode.insertBefore(panel, primary.nextSibling);
            } else {
                primary.parentNode.appendChild(panel);
            }
        } else if (childrenSection && childrenSection.parentNode) {
            childrenSection.parentNode.insertBefore(panel, childrenSection);
        } else if (secondaryContainer && secondaryContainer.parentNode) {
            secondaryContainer.insertBefore(panel, secondaryContainer.firstChild);
        }
        detailPage.classList.add('p5-has-inline-episodes');
        detailPage.classList.add('p5-hide-seasons');

        var fallbackPoster = buildPosterUrl(seriesItem);
        if (activeSeasonObj) {
            swapDetailPoster(detailPage, activeSeasonObj, fallbackPoster);
        }

        var tabBtns = panel.querySelectorAll('.p5-season-tab');
        for (i = 0; i < tabBtns.length; i++) {
            (function (btn) {
                btn.addEventListener('click', function () {
                    var sid = btn.getAttribute('data-season-id');
                    var sIdx = parseInt(btn.getAttribute('data-season-idx') || '-1', 10);
                    var j;
                    for (j = 0; j < tabBtns.length; j++) {
                        tabBtns[j].classList.toggle('is-active', tabBtns[j] === btn);
                    }
                    if (sIdx >= 0 && seasons[sIdx]) {
                        swapDetailPoster(detailPage, seasons[sIdx], fallbackPoster);
                    }
                    loadSeasonEpisodes(panel, seriesId, sid, nextUpId);
                });
            })(tabBtns[i]);
        }

        var strip = panel.querySelector('.p5-ep-strip');
        var prevBtn = panel.querySelector('.p5-ep-prev');
        var nextBtn = panel.querySelector('.p5-ep-next');
        if (prevBtn && strip) {
            prevBtn.addEventListener('click', function () {
                strip.scrollBy({ left: -560, behavior: 'smooth' });
            });
        }
        if (nextBtn && strip) {
            nextBtn.addEventListener('click', function () {
                strip.scrollBy({ left: 560, behavior: 'smooth' });
            });
        }

        loadSeasonEpisodes(panel, seriesId, activeSeasonId, nextUpId);
    }

    function pickDefaultSeasonId(seasons, nextUpItem) {
        if (!seasons || !seasons.length) {
            return '';
        }
        if (nextUpItem && nextUpItem.SeasonId) {
            var k;
            for (k = 0; k < seasons.length; k++) {
                if (seasons[k].Id === nextUpItem.SeasonId) {
                    return seasons[k].Id;
                }
            }
        }
        var i;
        for (i = 0; i < seasons.length; i++) {
            if (typeof seasons[i].IndexNumber === 'number' && seasons[i].IndexNumber >= 1) {
                return seasons[i].Id;
            }
        }
        return seasons[0].Id;
    }

    function syncDetailPage() {
        var detailPage = document.querySelector('#itemDetailPage:not(.hide)');
        if (!detailPage || !isApiReady()) {
            return;
        }
        var itemId = getQueryParam('id');
        if (!itemId) {
            return;
        }
        if (state.currentDetailId === itemId && detailPage.querySelector('.p5-detail-backdrop')) {
            return;
        }

        state.currentDetailId = itemId;
        var uid = getUserId();
        getJSON('Users/' + uid + '/Items/' + itemId).then(function (item) {
            if (!item || state.currentDetailId !== itemId) {
                return;
            }
            if (item.Type === 'Episode' && item.SeriesId && getQueryParam('p5ep') !== '1' && state.lastBouncedEpId !== itemId) {
                state.lastBouncedEpId = itemId;
                state.epSeriesCache[itemId] = item.SeriesId;
                state.currentDetailId = '';
                window.location.replace('#/details?id=' + encodeURIComponent(item.SeriesId));
                return;
            }
            if (item.Type !== 'Episode') {
                state.lastBouncedEpId = '';
            }
            var activeDetail = document.querySelector('#itemDetailPage:not(.hide)');
            if (!activeDetail) {
                return;
            }
            state.currentDetailItem = item;
            activeDetail.classList.remove('p5-has-inline-episodes');
            activeDetail.classList.remove('p5-hide-seasons');
            mountDetailBackdrop(activeDetail, item);
            mountDetailLogo(activeDetail, item);
            mountDetailExpandToggle(activeDetail);
            mountDetailCast(activeDetail, item);
            decorateP5HeartButtons();

            if (item.Type !== 'Series') {
                var stalePanel = activeDetail.querySelector('.p5-episodes-panel');
                if (stalePanel && stalePanel.parentNode) {
                    stalePanel.parentNode.removeChild(stalePanel);
                }
                return;
            }
            Promise.all([
                getJSON('Shows/' + itemId + '/Seasons', { UserId: uid, Fields: 'ImageTags' }).catch(function () { return null; }),
                getJSON('Shows/NextUp', { SeriesId: itemId, UserId: uid, Limit: 1 }).catch(function () { return null; })
            ]).then(function (results) {
                if (state.currentDetailId !== itemId) {
                    return;
                }
                var seasonsRes = results[0];
                var nextUpRes = results[1];
                var seasons = (seasonsRes && seasonsRes.Items) ? seasonsRes.Items : [];
                var nextUpItems = (nextUpRes && nextUpRes.Items) ? nextUpRes.Items : [];
                var nextUpItem = nextUpItems[0] || null;
                var nextUpId = nextUpItem ? (nextUpItem.Id || '') : '';
                var activeSeasonId = seasons.length ? pickDefaultSeasonId(seasons, nextUpItem) : '';
                var currentDetail = document.querySelector('#itemDetailPage:not(.hide)');
                if (currentDetail) {
                    mountSeriesEpisodesPanel(currentDetail, item, seasons, activeSeasonId, nextUpId);
                }
            }).catch(function () {
                /* fail gracefully */
            });
        }).catch(function () {
            /* fail gracefully */
        });
    }

    function findHomeSectionsContainer() {
        return (
            document.querySelector('#indexPage:not(.hide) .tabContent.is-active .homeSectionsContainer') ||
            document.querySelector('.homeSectionsContainer')
        );
    }

    function findActiveLibraryScope() {
        return (
            document.querySelector('.libraryPage:not(.hide) .pageTabContent.is-active') ||
            document.querySelector('.libraryPage:not(.hide)') ||
            document.querySelector('.page:not(.hide)') ||
            null
        );
    }

    function getActiveTabKey(scope) {
        if (!scope) {
            return '';
        }
        var tabId = scope.getAttribute('id') || scope.getAttribute('data-index') || '';
        if (tabId) {
            return tabId;
        }
        var activeBtn = document.querySelector('.headerTabs .emby-tab-button-active, header.MuiAppBar-root a[aria-current="page"]');
        if (activeBtn) {
            return (activeBtn.textContent || '').trim().toLowerCase();
        }
        return '';
    }

    function findLibraryMountTarget(scope) {
        var activeScope = scope || findActiveLibraryScope();
        if (!activeScope) {
            return null;
        }
        return (
            activeScope.querySelector('.viewSettings') ||
            activeScope.querySelector('.listPaging') ||
            activeScope.querySelector('.itemsContainer') ||
            activeScope.querySelector('.padded-top-page') ||
            activeScope.firstElementChild ||
            null
        );
    }

    /* --- Scroll Header & Auto-Hiding Minimal P5R Scrollbars Watcher --- */
    function initScrollHeader() {
        if (state.scrollHeaderBound) {
            return;
        }
        state.scrollHeaderBound = true;
        var ticking = false;
        var lastTargetTop = 0;

        function markScrolling() {
            if (!document.body) {
                return;
            }
            document.body.classList.add('p5-scrolling');
            if (state.scrollIdleTimer) {
                window.clearTimeout(state.scrollIdleTimer);
            }
            state.scrollIdleTimer = window.setTimeout(function () {
                if (document.body) {
                    document.body.classList.remove('p5-scrolling');
                }
            }, 900);
        }

        function updateScroll() {
            ticking = false;
            if (!document.body) {
                return;
            }
            var activePage = document.querySelector('.page:not(.hide)');
            var activeTop = activePage ? (activePage.scrollTop || 0) : 0;
            var top = Math.max(
                window.pageYOffset || 0,
                document.documentElement.scrollTop || 0,
                document.body.scrollTop || 0,
                lastTargetTop,
                activeTop
            );
            document.body.classList.toggle('p5-scrolled', top > 20);
        }

        function onScroll(ev) {
            markScrolling();
            var tgt = ev && ev.target;
            if (tgt && tgt !== document && tgt !== window && tgt.classList) {
                if (
                    tgt.classList.contains('p5-ep-strip') ||
                    tgt.classList.contains('emby-scroller') ||
                    tgt.classList.contains('scrollSlider') ||
                    tgt.classList.contains('p5-modal-sheet')
                ) {
                    return;
                }
                if (typeof tgt.scrollTop === 'number') {
                    lastTargetTop = tgt.scrollTop;
                }
            } else {
                lastTargetTop = window.pageYOffset || document.documentElement.scrollTop || 0;
            }
            if (!ticking) {
                ticking = true;
                if (typeof window.requestAnimationFrame === 'function') {
                    window.requestAnimationFrame(updateScroll);
                } else {
                    window.setTimeout(updateScroll, 16);
                }
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        document.addEventListener('scroll', onScroll, true);
        updateScroll();
    }

    /* --- Snappy P5R Diagonal Blade Transition & Optional Mini Loader --- */
    function clearRouteLoader() {
        if (state.loaderDelayTimer) {
            window.clearTimeout(state.loaderDelayTimer);
            state.loaderDelayTimer = null;
        }
        if (state.loaderTimer) {
            window.clearTimeout(state.loaderTimer);
            state.loaderTimer = null;
        }
        var old = document.getElementById('p5-route-loader');
        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }
    }

    function showRouteLoaderDelayed() {
        clearRouteLoader();
        state.loaderDelayTimer = window.setTimeout(function () {
            if (!document.body || isVideoPage()) {
                return;
            }
            var loader = document.createElement('div');
            loader.id = 'p5-route-loader';
            loader.innerHTML = ICON_STAR_SVG + '<span class="p5-loader-text">Loading</span>';
            document.body.appendChild(loader);
            state.loaderTimer = window.setTimeout(clearRouteLoader, 900);
        }, 140);
    }

    function triggerPageTransition(routeKey) {
        if (!routeKey || routeKey === 'blocked') {
            return;
        }
        if (!state.lastTransitionRoute) {
            state.lastTransitionRoute = routeKey;
            return;
        }
        if (state.lastTransitionRoute === routeKey) {
            return;
        }
        state.lastTransitionRoute = routeKey;
        if (!document.body) {
            return;
        }
        document.body.classList.remove('p5-scrolled');
        showRouteLoaderDelayed();

        var oldSlash = document.querySelector('.p5-page-slash');
        if (oldSlash && oldSlash.parentNode) {
            oldSlash.parentNode.removeChild(oldSlash);
        }
        if (state.slashTimer) {
            window.clearTimeout(state.slashTimer);
        }
        var slash = document.createElement('div');
        slash.className = 'p5-page-slash';
        slash.setAttribute('aria-hidden', 'true');
        document.body.appendChild(slash);
        state.slashTimer = window.setTimeout(function () {
            if (slash && slash.parentNode) {
                slash.parentNode.removeChild(slash);
            }
        }, 250);

        var activePage = document.querySelector('.page:not(.hide)');
        if (activePage) {
            activePage.classList.remove('p5-page-enter');
            void activePage.offsetWidth;
            activePage.classList.add('p5-page-enter');
            window.setTimeout(function () {
                activePage.classList.remove('p5-page-enter');
            }, 240);
        }
    }

    /* --- Mobile Long-Press Context-Menu Guard --- */
    function initMobileTouchGuard() {
        if (state.touchGuardBound) {
            return;
        }
        state.touchGuardBound = true;
        document.addEventListener('contextmenu', function (ev) {
            var isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
            if (!isTouch && !document.documentElement.classList.contains('layout-mobile')) {
                return;
            }
            var node = ev.target;
            while (node && node !== document.body && node !== document) {
                if (
                    node.id === 'p5-mobile-nav' ||
                    node.id === 'p5-cat-sheet' ||
                    (node.classList && (
                        node.classList.contains('card') ||
                        node.classList.contains('homeLibraryButton') ||
                        node.classList.contains('p5-hero')
                    ))
                ) {
                    ev.preventDefault();
                    return;
                }
                node = node.parentNode;
            }
        }, true);
    }

    /* --- 100% Universal Card Click -> Quick-View Popup Modal Interceptor --- */
    function isExplicitCardActionControl(el) {
        if (!el || !el.classList) {
            return false;
        }
        var tag = (el.tagName || '').toUpperCase();
        if (tag === 'EMBY-PLAYSTATEBUTTON' || tag === 'EMBY-RATINGBUTTON') {
            return true;
        }
        if (
            el.classList.contains('cardOverlayFab-primary') ||
            el.classList.contains('btnCardOptions') ||
            el.classList.contains('p5-play-bridge-trigger') ||
            el.classList.contains('p5-heart-btn') ||
            el.classList.contains('MuiIconButton-root')
        ) {
            return true;
        }
        if (el.getAttribute && (el.getAttribute('is') === 'emby-ratingbutton' || el.getAttribute('is') === 'emby-playstatebutton')) {
            return true;
        }
        var isOverlayWrapper =
            el.classList.contains('cardOverlayContainer') ||
            el.classList.contains('cardImageContainer') ||
            el.classList.contains('card');
        if (!isOverlayWrapper && el.getAttribute) {
            var act = (el.getAttribute('data-action') || '').toLowerCase();
            if (act === 'menu') {
                return true;
            }
            if ((act === 'play' || act === 'resume') && (tag === 'BUTTON' || el.classList.contains('cardOverlayButton'))) {
                return true;
            }
        }
        return false;
    }

    function initCardModalInterceptor() {
        if (state.cardModalBound) {
            return;
        }
        state.cardModalBound = true;
        document.addEventListener('click', function (ev) {
            var node = ev.target;
            if (!node || !node.classList) {
                if (node && node.parentNode) {
                    node = node.parentNode;
                } else {
                    return;
                }
            }
            if (node.classList && node.classList.contains('p5-play-bridge-trigger')) {
                return;
            }
            var card = null;
            var isIgnoredControl = false;
            var insideDetailOrModal = false;
            while (node && node !== document.body && node !== document) {
                if (
                    node.id === 'itemDetailPage' ||
                    node.id === 'p5-osd-ep-drawer' ||
                    node.id === 'p5-cat-sheet' ||
                    node.id === 'p5-search-overlay' ||
                    (node.classList && node.classList.contains('p5-modal-sheet'))
                ) {
                    insideDetailOrModal = true;
                    break;
                }
                if (node.classList && node.classList.contains('cardOverlayButton-br')) {
                    isIgnoredControl = true;
                }
                if (isExplicitCardActionControl(node)) {
                    isIgnoredControl = true;
                }
                if (!card && node.classList && node.classList.contains('card')) {
                    var cType = node.getAttribute('data-type') || '';
                    if (
                        cType === 'Episode' ||
                        cType === 'Series' ||
                        cType === 'Movie' ||
                        cType === 'Season' ||
                        (!cType && node.querySelector('a[href*="details?id="]'))
                    ) {
                        card = node;
                    }
                }
                node = node.parentNode;
            }
            if (insideDetailOrModal || !card || isIgnoredControl) {
                return;
            }
            var cardType = card.getAttribute('data-type') || '';
            var itemId = card.getAttribute('data-id') || '';
            if (!itemId) {
                var anyLink = card.querySelector('a[href*="details?id="]');
                if (anyLink) {
                    itemId = extractIdFromHref(anyLink.getAttribute('href') || '');
                }
            }
            if (!itemId) {
                return;
            }

            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') {
                ev.stopImmediatePropagation();
            }

            if (cardType === 'Episode' || cardType === 'Season') {
                var firstLink = card.querySelector('.cardText-first a[href*="id="]');
                var candidateId = firstLink ? extractIdFromHref(firstLink.getAttribute('href') || '') : '';
                var seriesId = '';
                if (candidateId && candidateId !== itemId) {
                    seriesId = candidateId;
                } else if (state.epSeriesCache[itemId]) {
                    seriesId = state.epSeriesCache[itemId];
                }
                if (seriesId) {
                    openSeriesModal(seriesId, 'Series', cardType === 'Season' ? { preselectSeasonId: itemId } : null);
                    return;
                }
                if (isApiReady()) {
                    getJSON('Users/' + getUserId() + '/Items/' + itemId).then(function (it) {
                        var targetId = (it && it.SeriesId) ? it.SeriesId : itemId;
                        if (it && it.SeriesId) {
                            state.epSeriesCache[itemId] = it.SeriesId;
                        }
                        var opts = (cardType === 'Season' && it && it.SeriesId) ? { preselectSeasonId: itemId } : null;
                        openSeriesModal(targetId, it && it.SeriesId ? 'Series' : (it ? it.Type : 'Episode'), opts);
                    }).catch(function () {
                        openDetails(itemId);
                    });
                }
                return;
            }

            if (!cardType && isApiReady()) {
                getJSON('Users/' + getUserId() + '/Items/' + itemId).then(function (it) {
                    if (!it) {
                        return;
                    }
                    if (it.Type === 'Series' || it.Type === 'Movie') {
                        openSeriesModal(it.Id, it.Type);
                    } else if ((it.Type === 'Episode' || it.Type === 'Season') && it.SeriesId) {
                        openSeriesModal(it.SeriesId, 'Series', it.Type === 'Season' ? { preselectSeasonId: it.Id } : null);
                    } else {
                        openDetails(it.Id);
                    }
                }).catch(function () {
                    openDetails(itemId);
                });
                return;
            }

            openSeriesModal(itemId, cardType);
        }, true);
    }

    /* --- Mobile Floating Pill Dock (4 tabs) + Category Sheet + Search Overlay --- */
    function closeCategorySheet(fromPopState) {
        var sheet = document.getElementById('p5-cat-sheet');
        var bg = document.getElementById('p5-cat-backdrop');
        if (sheet) {
            sheet.classList.remove('is-open');
        }
        if (bg) {
            bg.classList.remove('is-open');
        }
        var wasOpen = state.catSheetOpen;
        state.catSheetOpen = false;
        if (wasOpen && !fromPopState) {
            popOverlayHistory();
        }
    }

    function openCategorySheet() {
        if (state.catSheetOpen) {
            closeCategorySheet(false);
            return;
        }
        if (state.mobileSearchOpen) {
            closeMobileSearchOverlay(true);
        }
        ensureViews().then(function () {
            var bg = document.getElementById('p5-cat-backdrop');
            if (!bg) {
                bg = document.createElement('div');
                bg.id = 'p5-cat-backdrop';
                bg.addEventListener('click', function () {
                    closeCategorySheet(false);
                });
                document.body.appendChild(bg);
            }
            var sheet = document.getElementById('p5-cat-sheet');
            if (!sheet) {
                sheet = document.createElement('div');
                sheet.id = 'p5-cat-sheet';
                sheet.setAttribute('role', 'dialog');
                sheet.setAttribute('aria-label', 'Categories');
                document.body.appendChild(sheet);
            }
            var curLib = getCurrentLibraryId();
            var html = '<div class="p5-cat-sheet-title">Categories</div><div class="p5-cat-grid">';
            var i;
            for (i = 0; i < state.viewsOrder.length; i++) {
                var lib = state.viewsOrder[i];
                var isAct = curLib && curLib === lib.id;
                html +=
                    '<button type="button" class="p5-cat-tile' + (isAct ? ' is-active' : '') + '" data-cat-hash="' + escapeHtml(getLibraryRouteHash(lib)) + '">' +
                        getLibraryIconSvg(lib.name) +
                        '<span>' + escapeHtml(lib.name) + '</span>' +
                    '</button>';
            }
            html += '</div>';
            sheet.innerHTML = html;
            var tiles = sheet.querySelectorAll('.p5-cat-tile');
            for (i = 0; i < tiles.length; i++) {
                (function (tile) {
                    tile.addEventListener('click', function () {
                        var h = tile.getAttribute('data-cat-hash');
                        closeCategorySheet(false);
                        if (h) {
                            window.location.hash = h;
                        }
                    });
                })(tiles[i]);
            }
            bg.classList.add('is-open');
            sheet.classList.add('is-open');
            state.catSheetOpen = true;
            pushOverlayHistory();
        });
    }

    function closeMobileSearchOverlay(fromPopState) {
        var ov = document.getElementById('p5-search-overlay');
        if (ov) {
            ov.classList.remove('is-open');
        }
        var wasOpen = state.mobileSearchOpen;
        state.mobileSearchOpen = false;
        if (wasOpen && !fromPopState) {
            popOverlayHistory();
        }
    }

    function openMobileSearchOverlay() {
        if (state.catSheetOpen) {
            closeCategorySheet(true);
        }
        var ov = document.getElementById('p5-search-overlay');
        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'p5-search-overlay';
            ov.innerHTML =
                '<div class="p5-ms-head">' +
                    '<div class="p5-ms-input-wrap">' +
                        ICON_SEARCH_SVG.replace('class="p5-bnav-icon"', '') +
                        '<input id="p5-mobile-search-input" type="text" placeholder="Search Romaji title..." autocomplete="off" />' +
                    '</div>' +
                    '<button type="button" class="p5-ms-close">Cancel</button>' +
                '</div>' +
                '<button type="button" class="p5-lucky-btn p5-ms-lucky">' + ICON_DICE_SVG + '<span>I Feel Lucky</span></button>' +
                '<div class="p5-ms-results"><div class="p5-search-empty">Type a Romaji anime or movie title...</div></div>';
            document.body.appendChild(ov);

            var closeBtn = ov.querySelector('.p5-ms-close');
            closeBtn.addEventListener('click', function () {
                closeMobileSearchOverlay(false);
            });
            var luckyBtn = ov.querySelector('.p5-ms-lucky');
            luckyBtn.addEventListener('click', function () {
                triggerFeelLucky(luckyBtn);
            });
            var input = ov.querySelector('#p5-mobile-search-input');
            var resBox = ov.querySelector('.p5-ms-results');
            input.addEventListener('input', function () {
                if (state.mobileSearchTimer) {
                    window.clearTimeout(state.mobileSearchTimer);
                }
                state.mobileSearchTimer = window.setTimeout(function () {
                    var val = (input.value || '').trim();
                    if (!val) {
                        resBox.innerHTML = '<div class="p5-search-empty">Type a Romaji anime or movie title...</div>';
                        return;
                    }
                    searchRomajiCatalog(val).then(function (results) {
                        resBox.innerHTML = renderSearchDropdownHtml(results, 'Romaji Matches');
                        wireSearchResultRows(resBox, function () {
                            closeMobileSearchOverlay(true);
                        });
                    });
                }, 160);
            });
        }
        ov.classList.add('is-open');
        state.mobileSearchOpen = true;
        pushOverlayHistory();
        ensureSearchCatalog();
        var inp = ov.querySelector('#p5-mobile-search-input');
        if (inp) {
            window.setTimeout(function () {
                inp.focus();
            }, 60);
        }
    }

    function syncMobileBottomNav() {
        if (!document.body || !isApiReady()) {
            return;
        }
        var nav = state.mobileNavEl;
        if (!nav || !document.body.contains(nav)) {
            nav = document.createElement('nav');
            nav.id = 'p5-mobile-nav';
            nav.setAttribute('aria-label', 'Mobile navigation');

            var items = [
                { key: 'home', label: 'Home', svg: ICON_HOME_SVG },
                { key: 'search', label: 'Search', svg: ICON_SEARCH_SVG },
                { key: 'favorites', label: 'Favorites', svg: LIB_ICONS.favorites.replace('p5-lib-icon', 'p5-bnav-icon') },
                { key: 'category', label: 'Category', svg: ICON_CATEGORY_SVG }
            ];
            var html = '';
            var i;
            for (i = 0; i < items.length; i++) {
                html +=
                    '<button type="button" class="p5-bnav-item" data-bnav-key="' + items[i].key + '">' +
                        items[i].svg +
                        '<span>' + items[i].label + '</span>' +
                    '</button>';
            }
            nav.innerHTML = html;
            document.body.appendChild(nav);
            state.mobileNavEl = nav;

            var btns = nav.querySelectorAll('.p5-bnav-item');
            for (i = 0; i < btns.length; i++) {
                (function (btn) {
                    btn.addEventListener('click', function () {
                        var k = btn.getAttribute('data-bnav-key');
                        if (k === 'home') {
                            closeCategorySheet(true);
                            closeMobileSearchOverlay(true);
                            closeSeriesModal(true);
                            window.location.hash = '#/home';
                        } else if (k === 'search') {
                            openMobileSearchOverlay();
                        } else if (k === 'favorites') {
                            closeCategorySheet(true);
                            closeMobileSearchOverlay(true);
                            closeSeriesModal(true);
                            window.location.hash = '#/home?tab=1';
                        } else if (k === 'category') {
                            openCategorySheet();
                        }
                    });
                })(btns[i]);
            }
        }

        var libId = getCurrentLibraryId();
        var activeKey = 'home';
        if (state.mobileSearchOpen || isSearchPage()) {
            activeKey = 'search';
        } else if (state.catSheetOpen || libId) {
            activeKey = 'category';
        } else if (getRoutePath() === 'home' && getQueryParam('tab') === '1') {
            activeKey = 'favorites';
        } else if (!isHomePage() && !isDetailPage()) {
            activeKey = '';
        }

        var navBtns = nav.querySelectorAll('.p5-bnav-item');
        var j;
        for (j = 0; j < navBtns.length; j++) {
            navBtns[j].classList.toggle('is-active', navBtns[j].getAttribute('data-bnav-key') === activeKey);
        }
    }

    /* --- Main Route Synchronizer --- */
    function syncUi() {
        updateBackdropMode();
        if (isVideoPage()) {
            clearRouteLoader();
            closeSeriesModal(true);
            closeCategorySheet(true);
            closeMobileSearchOverlay(true);
            if (state.heroEl) {
                removeExistingHero();
            }
            decorateP5HeartButtons();
            syncVideoOsdEpisodeDrawer();
            return;
        }
        if (state.osdDrawerOpen) {
            closeOsdEpisodeDrawer(true);
        }

        decorateHeaderBrandAndNav();
        decorateLibraryIcons();
        decorateP5HeartButtons();
        enhanceBlockTitles();
        deduplicateContinueWatching();

        if (!isApiReady()) {
            return;
        }

        syncDesktopShell();
        syncMobileBottomNav();

        if (isSearchPage()) {
            if (state.heroEl) {
                removeExistingHero();
            }
            clearRouteLoader();
            syncSearchPageRomaji();
            state.currentRouteKey = 'search';
            return;
        }

        if (isDetailPage()) {
            if (state.heroEl) {
                removeExistingHero();
            }
            var detailId = getQueryParam('id') || 'item';
            state.currentRouteKey = 'detail';
            triggerPageTransition('detail:' + detailId);
            syncDetailPage();
            clearRouteLoader();
            return;
        } else if (state.currentDetailId || document.querySelector('.p5-episodes-panel, .p5-detail-backdrop')) {
            removeDetailEnhancements();
        }

        if (isBlockedPage()) {
            if (state.heroEl) {
                removeExistingHero();
            }
            clearRouteLoader();
            state.currentRouteKey = 'blocked';
            return;
        }

        if (isHomePage()) {
            var homeKey = 'home';
            triggerPageTransition(homeKey);
            enhanceHomeStatusBadges();
            var homeTarget = findHomeSectionsContainer();
            if (!homeTarget) {
                return;
            }
            clearRouteLoader();
            var existingHomeHero = document.getElementById('p5-hero-home');
            if (
                state.currentRouteKey === homeKey &&
                existingHomeHero &&
                homeTarget.parentNode &&
                homeTarget.parentNode.contains(existingHomeHero)
            ) {
                return;
            }
            state.currentRouteKey = homeKey;
            fetchHomeSlides().then(function (slides) {
                if (state.currentRouteKey !== homeKey) {
                    return;
                }
                var t = findHomeSectionsContainer();
                if (t && slides.length) {
                    mountHero('p5-hero-home', t, slides);
                }
            });
            return;
        }

        var libId = getCurrentLibraryId();
        if (libId) {
            triggerPageTransition('lib:' + libId);
            var activeScope = findActiveLibraryScope();
            var tabKey = getActiveTabKey(activeScope);
            var libKey = 'lib:' + libId + (tabKey ? (':' + tabKey) : '');
            var existingLibHero = document.getElementById('p5-hero-lib');
            if (
                state.currentRouteKey === libKey &&
                existingLibHero &&
                activeScope &&
                activeScope.contains(existingLibHero)
            ) {
                clearRouteLoader();
                return;
            }
            state.currentRouteKey = libKey;
            ensureViews().then(function (views) {
                if (state.currentRouteKey !== libKey) {
                    return;
                }
                var lib = views[libId] || { id: libId, name: '', collectionType: '' };
                var fetcher = isMovieLibrary(lib)
                    ? fetchMovieLibrarySlides(lib)
                    : fetchTvLibrarySlides(lib);
                fetcher.then(function (slides) {
                    if (state.currentRouteKey !== libKey) {
                        return;
                    }
                    var currentScope = findActiveLibraryScope();
                    var target = findLibraryMountTarget(currentScope);
                    if (target && slides.length) {
                        mountHero('p5-hero-lib', target, slides);
                    }
                    clearRouteLoader();
                });
            });
            return;
        }

        if (state.heroEl) {
            removeExistingHero();
        }
        clearRouteLoader();
        state.currentRouteKey = 'other';
    }

    function scheduleSync() {
        if (state.refreshTimer) {
            window.clearTimeout(state.refreshTimer);
        }
        state.refreshTimer = window.setTimeout(syncUi, 200);
    }

    /* --- Bootstrapping --- */
    function startObserver() {
        if (state.observer || !document.body) {
            return;
        }
        state.observer = new MutationObserver(function () {
            scheduleSync();
        });
        state.observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    function boot() {
        updateBackdropMode();
        initScrollHeader();
        initCardModalInterceptor();
        initMobileTouchGuard();
        window.addEventListener('resize', function () {
            updateBackdropMode();
            syncDesktopShell();
        });
        window.addEventListener('hashchange', function () {
            state.currentRouteKey = '';
            updateBackdropMode();
            scheduleSync();
        });
        window.addEventListener('popstate', function () {
            if (!state.ignoreNextPop) {
                state.currentRouteKey = '';
                updateBackdropMode();
                scheduleSync();
            }
        });
        startObserver();

        var attempts = 0;
        var poll = window.setInterval(function () {
            attempts++;
            if (isApiReady()) {
                window.clearInterval(poll);
                ensureViews().then(scheduleSync);
                scheduleSync();
            } else if (attempts >= 90) {
                window.clearInterval(poll);
                scheduleSync();
            }
        }, 500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
