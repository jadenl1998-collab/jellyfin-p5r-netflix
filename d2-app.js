/* ==========================================================================
   DOUBLE2 (D2) — Comic-Realistic Tokyo Subway Noir × Modern Glass Streaming
   Persistent GitHub Pages URL (keeps legacy p5r-netflix-hero.js untouched):
     https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/d2-app.js
   ES2019 safe for Jellyfin Desktop App (Qt 5.15 / Chromium 83),
   Android App WebView & modern Desktop/Mobile browsers.
   ========================================================================== */

(function () {
    'use strict';

    if (window.__d2V2Loaded) {
        return;
    }
    window.__d2V2Loaded = true;

    function resolveAssetBase() {
        if (window.__D2_ASSET_BASE__) {
            return String(window.__D2_ASSET_BASE__).replace(/\/+$/, '') + '/';
        }
        var scripts = document.getElementsByTagName('script');
        for (var i = scripts.length - 1; i >= 0; i--) {
            var src = scripts[i].src || '';
            if (src.indexOf('d2-app.js') !== -1) {
                return src.replace(/[^\/?#]+([?#].*)?$/, '') + 'assets/';
            }
        }
        return 'https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/assets/';
    }

    var ASSET_BASE = resolveAssetBase();
    var LOGO_URL = window.__D2_LOGO_URL__ || (ASSET_BASE + 'd2-logo.png');
    var TRAIN_URL = window.__D2_TRAIN_URL__ || (ASSET_BASE + 'subway-train-side.png');

    var HERO_LIMIT = 8;
    var HERO_ROTATE_MS = 9000;
    var DECK_MAX = 12;
    var NEW_EP_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
    var CATALOG_TTL_MS = 5 * 60 * 1000;
    var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    var ARCANA_NAMES = ['THE MAGICIAN', 'THE PRIESTESS', 'THE EMPRESS', 'THE EMPEROR', 'THE HIEROPHANT', 'THE LOVERS', 'THE CHARIOT', 'JUSTICE', 'THE HERMIT', 'FORTUNE'];

    var state = {
        views: {}, viewsOrder: [], viewsLoaded: false, viewsPromise: null,
        libShowcase: {}, libShowcasePromise: null,
        catalog: null, catalogFetchedAt: 0, catalogPromise: null,
        luckyHistory: [], luckyFilter: 'all', luckyPackOpen: false, luckyPackToken: 0,
        currentRouteKey: '', currentDetailId: '', lastBouncedEpId: '',
        heroEl: null, heroTimer: null, heroPaused: false, heroTransitioning: false,
        slides: [], activeIndex: 0,
        modalEl: null, modalDeck: [], modalDeckIndex: -1, modalReqToken: 0, modalKeyBound: false, modalFromLucky: false,
        modalItemCache: {}, modalSuppressBackdrop: false, modalRailCoolUntil: 0,
        osdDrawerOpen: false, osdSeriesId: '', osdCurrentEpId: '',
        catSheetOpen: false, mobileSearchOpen: false,
        searchKbdIdx: -1, searchTimer: null, mobileSearchTimer: null,
        flipTimer: null, flipCursor: 0,
        badgeCache: null, badgeFetchedAt: 0, badgeLoading: false,
        epSeriesCache: {},
        mascotScenario: 'patrol', mascotPos: 22,
        mascotPatrolTimer: null, mascotIdleTimer: null, mascotBubbleTimer: null, mascotReturnTimer: null,
        mascotPetIdx: 0, mascotLocked: false, mascotDragging: false, mascotReturning: false,
        mascotDragToken: 0, mascotGrappleRaf: 0,
        scrollBound: false, scrollIdleTimer: null, lastScrollY: 0, anchorRestTop: null, anchorEl: null,
        observer: null, refreshTimer: null, cardInterceptBound: false, shortcutsBound: false, resizeBound: false
    };

    var ICONS = {
        home: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l9 7.8-1.3 1.5-1.7-1.5V20h-5v-5.5h-2V20H6v-9.2l-1.7 1.5L3 10.8 12 3z"/></svg>',
        cat: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z"/></svg>',
        fav: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21L3.5 11.4 7.2 4.5 12 8.4l4.8-3.9 3.7 6.9L12 21z"/></svg>',
        favOutline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21L3.5 11.4 7.2 4.5 12 8.4l4.8-3.9 3.7 6.9L12 21z"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.8 4.8-1.5 1.5-4.8-4.8A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>',
        dice: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm2.8 4.2a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm8.4 0a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zM12 10.4a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm-4.2 3.2a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm8.4 0a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2z"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.2L20 12 6.5 19.8 9.2 12z"/></svg>',
        info: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l9.2 5.2v9.6L12 22l-9.2-5.2V7.2L12 2zm-1.1 7.6v6.6h2.2V9.6h-2.2zm0-3.1v2.1h2.2V6.5h-2.2z"/></svg>',
        ext: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 3h7v7h-2.2V6.7l-9.1 9.1-1.5-1.5 9.1-9.1H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>',
        episodes: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5h16v2.4H4V5zm0 5.5h16v2.4H4v-2.4zm0 5.5h11v2.4H4V16zm13-1.2l4.5 2.7L17 20.2v-5.4z"/></svg>',
        pillSpark: '<svg class="d2-pill-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.4L22 11.5l-7.4 2.6L12 21.5l-2.6-7.4L2 11.5l7.4-2.6L12 1.5z"/></svg>',
        pillPlay: '<svg class="d2-pill-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8V4z"/></svg>',
        pillNext: '<svg class="d2-pill-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l10 7-10 7V5zm11 0h3.2v14H15V5z"/></svg>'
    };

    var LIB_ICONS = {
        home: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l9.5 8.2-1.4 1.6-1.6-1.4V20h-5v-5.5h-3V20h-5v-8.8L3.9 12.6 2.5 11 12 2.8z"/></svg>',
        airing: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1L3 14h7l-1 9 12-14h-8l0-8z"/></svg>',
        anime: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8.5l4.8-2.3L12 9.5l5.2-3.3L22 8.5l-2.4 7.3L12 18.8l-7.6-3L2 8.5zm5.2 2.2l-1.4 1.6 3.5 1.4 1-1.9-3.1-1.1zm9.6 0l-3.1 1.1 1 1.9 3.5-1.4-1.4-1.6z"/></svg>',
        'anime movies': '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l16-3 1 4-16 3-1-4zm0 5h18v11H3V10zm9 2.2l-1.1 2.4-2.6.3 2 1.8-.6 2.5 2.3-1.3 2.3 1.3-.6-2.5 2-1.8-2.6-.3L12 12.2z"/></svg>',
        shows: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c3.4 0 6.4-1.8 8-4.5l-2.3-1.3C16.5 17.6 14.4 19 12 19c-3.9 0-7-3.1-7-7s3.1-7 7-7c2.3 0 4.3 1.1 5.6 2.8L15 9.2c-.8-1-2-1.7-3.4-1.7-2.4 0-4.4 2-4.4 4.5s2 4.5 4.4 4.5c2 0 3.7-1.4 4.2-3.2l-2.4-.7c-.3.9-1 1.5-1.8 1.5-1.1 0-2-1-2-2.1s.9-2.1 2-2.1c.6 0 1.2.3 1.6.8L21.5 8C20 4.8 16.3 2.5 12 2.5zM19.8 2.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7z"/></svg>',
        tv: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3l3.5 3.5L15.5 3l1.4 1.4L14.3 7H21v13H3V7h6.7L7.1 4.4 8.5 3zM5 9v9h14V9H5zm4 2l7 3.5L9 18v-7z"/></svg>',
        movies: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 3a2 2 0 11-2 2 2 2 0 012-2zm-5 7a2 2 0 112-2 2 2 0 01-2 2zm5 7a2 2 0 112-2 2 2 0 01-2 2zm5-7a2 2 0 112-2 2 2 0 01-2 2z"/></svg>',
        favorites: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>',
        favourites: '<svg class="d2-drawer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>'
    };

    /* --- Helpers --- */
    function isApiReady() { return !!(window.ApiClient && typeof window.ApiClient.getCurrentUserId === 'function' && window.ApiClient.getCurrentUserId()); }
    function getUserId() { return window.ApiClient.getCurrentUserId(); }
    function getServerId() {
        if (window.ApiClient && typeof window.ApiClient.serverId === 'function') {
            var sid = window.ApiClient.serverId();
            if (sid) return sid;
        }
        var el = document.querySelector('[data-serverid]');
        return el ? (el.getAttribute('data-serverid') || '') : '';
    }
    function getDeviceId() { try { return (window.ApiClient && window.ApiClient.deviceId) ? (window.ApiClient.deviceId() || '') : ''; } catch (e) { return ''; } }
    function getApiUrl(path, params) { return window.ApiClient.getUrl(path, params || {}); }
    function getJSON(path, params) { return window.ApiClient.getJSON(getApiUrl(path, params)); }
    function escapeHtml(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    function pad2(n) { var x = parseInt(n, 10); return isNaN(x) ? '' : (x < 10 ? '0' + x : String(x)); }
    function trimText(t, max) { var c = String(t || '').replace(/\s+/g, ' ').trim(); return c.length <= max ? c : c.slice(0, max - 1).replace(/[,;:\s]+$/, '') + '…'; }
    function isAscii(s) { return /^[\x20-\x7E]+$/.test(s); }
    function isRecentIso(iso) { if (!iso) return false; var t = Date.parse(iso); return !isNaN(t) && (Date.now() - t) <= NEW_EP_DAYS_MS; }
    function formatRuntime(ticks) { if (!ticks) return ''; var m = Math.round(ticks / 600000000); return m > 0 ? (m + 'm') : ''; }
    function isReducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    function isDesktopWidth() { return (window.innerWidth || document.documentElement.clientWidth || 1024) >= 900; }
    function clearSelection() { try { if (window.getSelection) { var sel = window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges(); } } catch (e) { /* ignore */ } }
    function getQueryParam(name) {
        var sources = [window.location.hash || '', window.location.search || ''];
        for (var i = 0; i < sources.length; i++) {
            var q = sources[i].indexOf('?');
            if (q === -1) continue;
            var pairs = sources[i].slice(q + 1).split('&');
            for (var j = 0; j < pairs.length; j++) {
                var kv = pairs[j].split('=');
                if (decodeURIComponent(kv[0] || '') === name) return decodeURIComponent(kv[1] || '');
            }
        }
        return '';
    }
    function extractIdFromHref(href) { var m = String(href || '').match(/[?&]id=([^&#]+)/i); return m ? decodeURIComponent(m[1]) : ''; }
    function getRoutePath() {
        var h = (window.location.hash || '').toLowerCase();
        var cleaned = h ? h.replace(/^#!?\/?/, '') : (window.location.pathname || '').toLowerCase().replace(/^\/web\/?/, '');
        var q = cleaned.indexOf('?');
        if (q !== -1) cleaned = cleaned.slice(0, q);
        return cleaned.replace(/\.html$/, '');
    }
    function isVideoPage() { return getRoutePath().indexOf('video') !== -1 || document.documentElement.classList.contains('transparentDocument') || !!document.querySelector('#videoOsdPage:not(.hide)'); }
    function isDashboardRoute() {
        var r = getRoutePath();
        var list = ['dashboard', 'configuration', 'plugins', 'log', 'networking', 'playback', 'branding', 'libraries', 'users', 'mypreferences', 'scheduledtasks', 'wizard', 'selectserver'];
        for (var i = 0; i < list.length; i++) if (r.indexOf(list[i]) !== -1) return true;
        return false;
    }
    function isLoginPage() { return getRoutePath().indexOf('login') !== -1 || !!document.querySelector('#loginPage:not(.hide)'); }
    function isDetailPage() { return !isVideoPage() && (getRoutePath().indexOf('details') !== -1 || getRoutePath() === 'item' || !!document.querySelector('#itemDetailPage:not(.hide)')); }
    function isHomePage() {
        var r = getRoutePath();
        if (isVideoPage() || isDashboardRoute() || isLoginPage() || isDetailPage()) return false;
        if (!document.querySelector('.homeSectionsContainer')) return false;
        return r === '' || r === 'home' || r === 'index' || !!document.querySelector('#homePage:not(.hide)');
    }
    function getCurrentLibraryId() {
        if (isVideoPage() || isDashboardRoute() || isLoginPage() || isDetailPage() || isHomePage()) return '';
        return getQueryParam('topParentId') || getQueryParam('parentId') || '';
    }
    function isMovieLib(lib) { return !!lib && (String(lib.collectionType || '').toLowerCase() === 'movies' || String(lib.name || '').toLowerCase().indexOf('movie') !== -1); }

    /* Native Jellyfin 12.4 Details Navigation (NEVER touches history.pushState!) */
    function navigateToDetails(itemId, extraQuery) {
        if (!itemId) return;
        var sid = getServerId();
        var hash = '#/details?id=' + encodeURIComponent(itemId) + (sid ? ('&serverId=' + encodeURIComponent(sid)) : '') + (extraQuery || '');
        window.location.hash = hash;
    }

    /* --- Romaji Search Dictionary --- */
    var KANA_DIGRAPH = {'きゃ':'kya','きゅ':'kyu','きょ':'kyo','しゃ':'sha','しゅ':'shu','しょ':'sho','ちゃ':'cha','ちゅ':'chu','ちょ':'cho','にゃ':'nya','にゅ':'nyu','にょ':'nyo','ひゃ':'hya','ひゅ':'hyu','ひょ':'hyo','みゃ':'mya','みゅ':'myu','みょ':'myo','りゃ':'rya','りゅ':'ryu','りょ':'ryo','ぎゃ':'gya','ぎゅ':'gyu','ぎょ':'gyo','じゃ':'ja','じゅ':'ju','じょ':'jo','びゃ':'bya','びゅ':'byu','びょ':'byo','ぴゃ':'pya','ぴゅ':'pyu','ぴょ':'pyo'};
    var KANA_MONO = {'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko','さ':'sa','し':'shi','す':'su','せ':'se','そ':'so','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to','な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no','は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho','ま':'ma','み':'mi','む':'mu','め':'me','も':'mo','や':'ya','ゆ':'yu','よ':'yo','ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro','わ':'wa','を':'o','ん':'n','が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go','ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo','だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do','ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo','ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po'};
    function kanaToRomaji(input) {
        var hira = String(input || '').replace(/[\u30A1-\u30F6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
        var out = '', i = 0;
        while (i < hira.length) {
            var ch = hira.charAt(i);
            if (ch === 'っ' && i + 1 < hira.length) { var nr = KANA_DIGRAPH[hira.slice(i + 1, i + 3)] || KANA_MONO[hira.charAt(i + 1)] || ''; if (nr) out += nr.charAt(0); i++; continue; }
            if (ch === 'ー' && out.length) { var l = out.charAt(out.length - 1); if ('aeiou'.indexOf(l) !== -1) out += l; i++; continue; }
            if (i + 1 < hira.length && KANA_DIGRAPH[hira.slice(i, i + 2)]) { out += KANA_DIGRAPH[hira.slice(i, i + 2)]; i += 2; continue; }
            out += KANA_MONO[ch] || ch; i++;
        }
        return out;
    }
    function extractRomajiFromPath(p) {
        if (!p) return '';
        var parts = String(p).replace(/\\/g, '/').split('/').filter(Boolean);
        if (!parts.length) return '';
        var leaf = parts[parts.length - 1];
        if (/\.(mkv|mp4|avi|mov|webm|m2ts|ts|iso)$/i.test(leaf) && parts.length >= 2) leaf = parts[parts.length - 2];
        return leaf.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s*\((?:19|20)\d{2}\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function normKey(s) { return String(s || '').toLowerCase().replace(/[\u3000\s\-_:.,!?'"()\[\]\/\\]+/g, ' ').trim(); }

    /* --- Image Builders --- */
    function buildBackdropInfo(item) {
        if (!item) return { url: '', isFallback: false };
        if (item.ParentBackdropItemId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length)
            return { url: getApiUrl('Items/' + item.ParentBackdropItemId + '/Images/Backdrop/0', { maxWidth: 1920, quality: 88, tag: item.ParentBackdropImageTags[0] }), isFallback: false };
        if (item.BackdropImageTags && item.BackdropImageTags.length)
            return { url: getApiUrl('Items/' + item.Id + '/Images/Backdrop/0', { maxWidth: 1920, quality: 88, tag: item.BackdropImageTags[0] }), isFallback: false };
        if (item.SeriesId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length)
            return { url: getApiUrl('Items/' + item.SeriesId + '/Images/Backdrop/0', { maxWidth: 1920, quality: 88, tag: item.ParentBackdropImageTags[0] }), isFallback: false };
        if (item.SeriesId && item.SeriesPrimaryImageTag)
            return { url: getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 960, quality: 86, tag: item.SeriesPrimaryImageTag }), isFallback: true };
        if (item.ImageTags && item.ImageTags.Primary)
            return { url: getApiUrl('Items/' + item.Id + '/Images/Primary', { maxWidth: 960, quality: 86, tag: item.ImageTags.Primary }), isFallback: true };
        if (item.SeriesId) return { url: getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 960, quality: 86 }), isFallback: true };
        if (item.Id) return { url: getApiUrl('Items/' + item.Id + '/Images/Primary', { maxWidth: 960, quality: 86 }), isFallback: true };
        return { url: '', isFallback: true };
    }
    function buildLogoUrl(item) {
        if (!item) return '';
        if (item.ParentLogoItemId && item.ParentLogoImageTag) return getApiUrl('Items/' + item.ParentLogoItemId + '/Images/Logo', { maxWidth: 520, quality: 90, tag: item.ParentLogoImageTag });
        if (item.ImageTags && item.ImageTags.Logo) return getApiUrl('Items/' + item.Id + '/Images/Logo', { maxWidth: 520, quality: 90, tag: item.ImageTags.Logo });
        if (item.SeriesId) return getApiUrl('Items/' + item.SeriesId + '/Images/Logo', { maxWidth: 520, quality: 90 });
        return '';
    }
    function buildPosterUrl(item) {
        if (!item) return '';
        if (item.ImageTags && item.ImageTags.Primary) return getApiUrl('Items/' + item.Id + '/Images/Primary', { maxWidth: 460, quality: 88, tag: item.ImageTags.Primary });
        if (item.SeriesId && item.SeriesPrimaryImageTag) return getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 460, quality: 88, tag: item.SeriesPrimaryImageTag });
        return '';
    }
    function buildPersonImgUrl(person) {
        if (!person || !person.Id) return '';
        var p = { maxWidth: 160, quality: 82 };
        if (person.PrimaryImageTag) p.tag = person.PrimaryImageTag;
        return getApiUrl('Items/' + person.Id + '/Images/Primary', p);
    }
    function buildEpisodeThumbUrl(ep) {
        if (!ep) return '';
        if (ep.ImageTags && ep.ImageTags.Primary) return getApiUrl('Items/' + ep.Id + '/Images/Primary', { maxWidth: 640, quality: 86, tag: ep.ImageTags.Primary });
        return buildBackdropInfo(ep).url;
    }
    function hasBdFlag(item) { return /\b(BD|BDRip|Blu-?ray)\b/i.test(String((item && (item.Path || item.Name)) || '')); }
    function detectDarkLogo(imgEl) {
        if (!imgEl) return;
        function analyze() {
            try {
                var c = document.createElement('canvas'); c.width = 48; c.height = 24;
                var ctx = c.getContext('2d'); ctx.drawImage(imgEl, 0, 0, 48, 24);
                var d = ctx.getImageData(0, 0, 48, 24).data, sum = 0, cnt = 0;
                for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 140) { sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; cnt++; }
                if (cnt > 20 && (sum / cnt) < 80) imgEl.classList.add('is-dark-logo');
            } catch (e) {
                imgEl.style.filter = 'drop-shadow(0 0 12px rgba(255, 255, 255, 0.35)) drop-shadow(0 6px 18px rgba(0, 0, 0, 0.9))';
            }
        }
        if (imgEl.complete && imgEl.naturalWidth > 0) analyze();
        else imgEl.addEventListener('load', analyze);
    }

    /* Exact Hero Top-Gap Compensator (14-18px below island / toolbar / mobile header) */
    function alignHeroTopGap(heroEl) {
        var el = heroEl || state.heroEl;
        if (!el || !document.body.contains(el)) return;
        var winY = Math.max(window.scrollY || 0, window.pageYOffset || 0, (document.documentElement && document.documentElement.scrollTop) || 0);
        if (winY > 4) return;
        var desiredTop = 86;
        if (isDesktopWidth()) {
            var tb = document.querySelector('header.MuiAppBar-root > .MuiToolbar-root:nth-of-type(2)');
            var isl = document.getElementById('d2-island');
            if (getCurrentLibraryId() && tb && tb.getBoundingClientRect().height > 8) {
                desiredTop = Math.round(tb.getBoundingClientRect().bottom + 14);
            } else if (isl && isl.getBoundingClientRect().height > 8) {
                desiredTop = Math.round(isl.getBoundingClientRect().bottom + 18);
            } else {
                desiredTop = 96;
            }
        } else {
            var hdr = document.querySelector('header.MuiAppBar-root, .skinHeader:not(.osdHeader)');
            desiredTop = (hdr && hdr.getBoundingClientRect().height > 8) ? Math.round(hdr.getBoundingClientRect().bottom + 10) : 70;
        }
        el.style.marginTop = '';
        var rect = el.getBoundingClientRect();
        var excess = Math.round(rect.top - desiredTop);
        if (excess > 6) el.style.marginTop = (-Math.min(excess, 220)) + 'px';
        else if (excess < -4) el.style.marginTop = Math.min(-excess, 120) + 'px';
        state.anchorEl = null;
        state.anchorRestTop = null;
    }

    /* --- Backdrops --- */
    function ensureBackdrops() {
        if (!document.body) return;
        if (!document.getElementById('d2-city-backdrop')) {
            var city = document.createElement('div');
            city.id = 'd2-city-backdrop'; city.setAttribute('aria-hidden', 'true');
            document.body.insertBefore(city, document.body.firstChild);
        }
        var activePage = document.querySelector('#homePage:not(.hide), #tvshowsPage:not(.hide), #moviesPage:not(.hide)');
        var oldSub = document.getElementById('d2-subway-backdrop');
        if (activePage && !isVideoPage()) {
            if (!oldSub || oldSub.parentNode !== activePage) {
                if (oldSub && oldSub.parentNode) oldSub.parentNode.removeChild(oldSub);
                var sub = document.createElement('div');
                sub.id = 'd2-subway-backdrop'; sub.setAttribute('aria-hidden', 'true');
                activePage.insertBefore(sub, activePage.firstChild);
            }
        } else if (oldSub && oldSub.parentNode) {
            oldSub.parentNode.removeChild(oldSub);
        }
    }

    /* --- Scroll-Hide + Auto-Hiding Crimson Scrollbar Engine --- */
    function getPrimaryScrollAnchor() {
        return (
            document.getElementById('d2-hero-home') ||
            document.getElementById('d2-hero-lib') ||
            document.querySelector('#homePage:not(.hide) .homeSectionsContainer') ||
            document.querySelector('#itemDetailPage:not(.hide) .detailPageWrapperContainer') ||
            document.querySelector('.page:not(.hide) .itemsContainer') ||
            null
        );
    }
    function markScrolling() {
        if (!document.body) return;
        document.body.classList.add('d2-scrolling');
        if (state.scrollIdleTimer) window.clearTimeout(state.scrollIdleTimer);
        state.scrollIdleTimer = window.setTimeout(function () { if (document.body) document.body.classList.remove('d2-scrolling'); }, 950);
    }
    function getScrollY(ev) {
        var el = ev && ev.target;
        var docY = Math.max(window.scrollY || 0, window.pageYOffset || 0, (document.documentElement && document.documentElement.scrollTop) || 0, (document.body && document.body.scrollTop) || 0);
        var elY = 0;
        if (el && el !== document && el !== window && typeof el.scrollTop === 'number') {
            if (!(el.classList && (el.classList.contains('emby-scroller') || el.classList.contains('scrollSlider') || el.classList.contains('d2-ep-strip')))) elY = el.scrollTop;
        }
        var activePage = document.querySelector('.page:not(.hide)');
        var pageY = (activePage && typeof activePage.scrollTop === 'number') ? activePage.scrollTop : 0;
        var anchorY = 0, anchor = getPrimaryScrollAnchor();
        if (anchor && anchor.getBoundingClientRect) {
            var top = anchor.getBoundingClientRect().top;
            if (state.anchorEl !== anchor) { state.anchorEl = anchor; state.anchorRestTop = top + Math.max(docY, elY, pageY); }
            if (typeof state.anchorRestTop === 'number') anchorY = Math.max(0, state.anchorRestTop - top);
        }
        return Math.max(docY, elY, pageY, anchorY);
    }
    function bindScrollNav() {
        if (state.scrollBound) return;
        state.scrollBound = true;
        var pendingRaf = false;
        function evaluate(ev) {
            pendingRaf = false;
            if (isVideoPage() || isDashboardRoute() || isLoginPage()) return;
            var el = ev && ev.target;
            if (el && el.closest && (el.closest('#d2-quickview-backdrop') || el.closest('#d2-search-dropdown') || el.closest('#d2-cat-dropdown') || el.closest('#d2-mobile-search') || el.closest('#d2-osd-ep-drawer') || el.closest('.MuiDrawer-paper') || el.closest('.mainDrawer'))) return;
            var y = getScrollY(ev);
            var city = document.getElementById('d2-city-backdrop');
            if (city && !isReducedMotion()) city.style.setProperty('--d2-city-parallax', Math.min(28, Math.round(y * 0.04)) + 'px');
            var island = document.getElementById('d2-island');
            var lockOpen = state.mascotDragging || state.mascotReturning ||
                (island && (island.classList.contains('is-search-active') || island.classList.contains('is-cat-open'))) ||
                document.activeElement === document.getElementById('d2-search-input');
            if (lockOpen || y < 56) { document.body.classList.remove('d2-nav-hidden'); state.lastScrollY = y; return; }
            var delta = y - state.lastScrollY;
            if (Math.abs(delta) < 8) return;
            if (delta > 0 && y > 80) document.body.classList.add('d2-nav-hidden');
            else if (delta < 0) document.body.classList.remove('d2-nav-hidden');
            state.lastScrollY = y;
        }
        function onScrollEvent(ev) { markScrolling(); evaluate(ev); }
        function onGestureEvent(ev) {
            markScrolling();
            if (pendingRaf) return;
            pendingRaf = true;
            var saved = ev;
            if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(function () { evaluate(saved); });
            else window.setTimeout(function () { evaluate(saved); }, 16);
        }
        window.addEventListener('scroll', onScrollEvent, { passive: true });
        document.addEventListener('scroll', onScrollEvent, { passive: true, capture: true });
        window.addEventListener('wheel', onGestureEvent, { passive: true });
        window.addEventListener('touchmove', onGestureEvent, { passive: true });
    }

    /* --- Cleanup Any Stale Cached v9 .p5-* Nodes --- */
    function purgeStaleP5Artifacts() {
        var stale = document.querySelectorAll('#p5-mobile-nav, #p5-left-rail, #p5-topbar-center, #p5-hero-home, #p5-hero-lib, .p5-cw-mascot, .p5-card-badges, .p5-ep-hover-preview, .p5-lib-numeral, .p5-lib-icon-badge');
        for (var i = 0; i < stale.length; i++) if (stale[i].parentNode) stale[i].parentNode.removeChild(stale[i]);
    }

    /* --- Sidebar Drawer Enhancement --- */
    function enhanceDrawerBrand() {
        var drawers = document.querySelectorAll('.mainDrawer, .MuiDrawer-paper');
        for (var i = 0; i < drawers.length; i++) {
            var d = drawers[i];
            if (!d.querySelector('.d2-drawer-brand')) {
                var hdr = document.createElement('div'); hdr.className = 'd2-drawer-brand';
                hdr.innerHTML = '<img src="' + escapeHtml(LOGO_URL) + '" alt="DOUBLE2" /><div class="d2-drawer-brand-text"><span class="d2-drawer-wordmark">DOUBLE2</span><span class="d2-drawer-line-tag">LINE 02 &middot; STREAMING</span></div>';
                d.insertBefore(hdr, d.firstChild);
            }
            var items = d.querySelectorAll('a, .MuiListItemButton-root, .MuiBox-root');
            for (var j = 0; j < items.length; j++) {
                var el = items[j];
                if (el.classList.contains('d2-drawer-brand') || el.closest('.d2-drawer-brand') || el.classList.contains('d2-hide-native-brand')) continue;
                var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
                var hasStockImg = !!el.querySelector('img[src*="icon"], img[src*="banner"], svg[data-testid*="Jellyfin"]');
                if ((hasStockImg && txt.length < 40 && !el.closest('[role="menu"]')) || (txt.indexOf('DOUBLE2') !== -1 && /\b1[0-2]\.\d/.test(txt) && txt.length < 30)) {
                    el.classList.add('d2-hide-native-brand');
                }
            }
            var btns = d.querySelectorAll('.MuiListItemButton-root');
            for (var k = 0; k < btns.length; k++) {
                var btn = btns[k], iconWrap = btn.querySelector('.MuiListItemIcon-root');
                if (!iconWrap || iconWrap.getAttribute('data-d2-icon') === '1') continue;
                var label = ((btn.querySelector('.MuiListItemText-primary') || btn).textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
                if (LIB_ICONS[label]) { iconWrap.innerHTML = LIB_ICONS[label]; iconWrap.setAttribute('data-d2-icon', '1'); }
            }
        }
    }
    function enhanceLoginPage() {
        var login = document.querySelector('#loginPage:not(.hide)');
        if (!login || login.querySelector('.d2-login-logo')) return;
        var box = login.querySelector('.padded-left.padded-right.padded-bottom-page') || login;
        var img = document.createElement('img'); img.className = 'd2-login-logo'; img.src = LOGO_URL; img.alt = 'DOUBLE2';
        box.insertBefore(img, box.firstChild);
    }

    /* --- Views & Catalog Fetchers --- */
    function ensureViews() {
        if (state.viewsLoaded) return Promise.resolve(state.views);
        if (state.viewsPromise) return state.viewsPromise;
        state.viewsPromise = getJSON('Users/' + getUserId() + '/Views').then(function (res) {
            var map = {}, order = [], items = (res && res.Items) ? res.Items : [];
            for (var i = 0; i < items.length; i++) {
                var v = items[i];
                if (v && v.Id) { var o = { id: v.Id, name: v.Name || '', collectionType: v.CollectionType || '' }; map[v.Id] = o; order.push(o); }
            }
            state.views = map; state.viewsOrder = order; state.viewsLoaded = true;
            return map;
        }).catch(function () { state.viewsPromise = null; return {}; });
        return state.viewsPromise;
    }
    function getLibraryHash(lib) { return (!lib || !lib.id) ? '#/home' : (isMovieLib(lib) ? '#/movies?topParentId=' : '#/tv?topParentId=') + encodeURIComponent(lib.id); }

    function ensureSearchCatalog() {
        if (state.catalog && (Date.now() - state.catalogFetchedAt) < CATALOG_TTL_MS) return Promise.resolve(state.catalog);
        if (state.catalogPromise) return state.catalogPromise;
        state.catalogPromise = getJSON('Users/' + getUserId() + '/Items', {
            IncludeItemTypes: 'Series,Movie', Recursive: true, Limit: 2000,
            Fields: 'Path,OriginalTitle,SortName,ProductionYear,CommunityRating,Genres,ImageTags,BackdropImageTags,UserData'
        }).then(function (res) {
            var items = (res && res.Items) ? res.Items : [];
            state.catalog = items.filter(function (it) { return it && it.Id; }).map(function (it) {
                var romaji = extractRomajiFromPath(it.Path), genres = it.Genres || [], isAnimeFlag = false;
                for (var g = 0; g < genres.length; g++) {
                    var gl = String(genres[g] || '').toLowerCase();
                    if (gl.indexOf('anime') !== -1 || gl.indexOf('animation') !== -1) { isAnimeFlag = true; break; }
                }
                if (!isAnimeFlag && /[\u3040-\u30ff\u4e00-\u9faf]/.test(String(it.OriginalTitle || '') + String(it.Name || ''))) isAnimeFlag = true;
                return {
                    id: it.Id, type: it.Type || 'Series', title: it.Name || romaji || 'Untitled', romaji: romaji,
                    year: it.ProductionYear ? String(it.ProductionYear) : '',
                    rating: (typeof it.CommunityRating === 'number' && it.CommunityRating > 0) ? it.CommunityRating.toFixed(1) : '',
                    ratingNum: (typeof it.CommunityRating === 'number') ? it.CommunityRating : 0,
                    posterUrl: buildPosterUrl(it), played: !!(it.UserData && it.UserData.Played), isAnime: isAnimeFlag,
                    keys: [normKey(romaji), normKey(it.Name), normKey(kanaToRomaji(it.Name)), normKey(it.OriginalTitle), normKey(kanaToRomaji(it.OriginalTitle))]
                };
            });
            state.catalogFetchedAt = Date.now(); state.catalogPromise = null;
            return state.catalog;
        }).catch(function () { state.catalogPromise = null; return state.catalog || []; });
        return state.catalogPromise;
    }
    function getRecentSearches() { try { var r = JSON.parse(window.localStorage.getItem('d2RecentSearches') || '[]'); return Array.isArray(r) ? r.slice(0, 5) : []; } catch (e) { return []; } }
    function saveRecentSearch(q) {
        var clean = String(q || '').replace(/\s+/g, ' ').trim(); if (clean.length < 2) return;
        var next = [clean], prev = getRecentSearches();
        for (var i = 0; i < prev.length && next.length < 5; i++) if (prev[i].toLowerCase() !== clean.toLowerCase()) next.push(prev[i]);
        try { window.localStorage.setItem('d2RecentSearches', JSON.stringify(next)); } catch (e) { /* ignore */ }
    }
    function searchRomaji(query) {
        var q = normKey(kanaToRomaji(query)); if (!q) return Promise.resolve([]);
        var qn = q.replace(/\s+/g, '');
        return ensureSearchCatalog().then(function (list) {
            var matches = [];
            for (var i = 0; i < list.length; i++) {
                var e = list[i], best = 9999;
                for (var k = 0; k < e.keys.length; k++) {
                    var key = e.keys[k]; if (!key) continue;
                    var idx = key.indexOf(q);
                    if (idx === -1 && qn.length >= 2) idx = key.replace(/\s+/g, '').indexOf(qn);
                    if (idx !== -1) { var sc = (k === 0 ? 0 : 12) + ((idx === 0 || key.charAt(idx - 1) === ' ') ? 0 : 10) + idx; if (sc < best) best = sc; }
                }
                if (best < 9999) matches.push({ e: e, s: best });
            }
            matches.sort(function (a, b) { return a.s !== b.s ? a.s - b.s : a.e.title.localeCompare(b.e.title); });
            return matches.slice(0, 10).map(function (m) { return m.e; });
        });
    }

    /* --- Playback & Favorites --- */
    function playItem(itemId, opts) {
        if (!itemId) return;
        var meta = opts || {};
        if (!meta.fromVideo) closeQuickView();
        var itemType = meta.type || 'Episode';
        var posTicks = (typeof meta.positionTicks === 'number' && meta.positionTicks > 0) ? meta.positionTicks : 0;
        try {
            if (window.playbackManager && typeof window.playbackManager.play === 'function') {
                var p = { ids: [itemId] }; if (posTicks > 0) p.startPositionTicks = posTicks;
                window.playbackManager.play(p); return;
            }
        } catch (e) { /* fall through */ }
        var container = document.querySelector('.page:not(.hide) .itemsContainer') || document.querySelector('.itemsContainer');
        if (container) {
            var btn = document.createElement('button');
            btn.type = 'button'; btn.className = 'itemAction d2-play-bridge';
            btn.setAttribute('data-action', posTicks > 0 ? 'resume' : 'play');
            btn.setAttribute('data-id', itemId); btn.setAttribute('data-serverid', getServerId());
            btn.setAttribute('data-type', itemType); btn.setAttribute('data-mediatype', 'Video');
            btn.setAttribute('data-isfolder', (itemType === 'Series' || itemType === 'Season') ? 'true' : 'false');
            btn.setAttribute('data-positionticks', String(posTicks));
            btn.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;';
            container.appendChild(btn); btn.click();
            window.setTimeout(function () { if (btn.parentNode) btn.parentNode.removeChild(btn); }, 80);
            return;
        }
        navigateToDetails(itemId);
    }
    function toggleFavorite(targetId, curFav, btnEl, onDone) {
        if (!isApiReady() || !targetId || typeof window.ApiClient.updateFavoriteStatus !== 'function') return;
        var next = !curFav;
        Promise.resolve(window.ApiClient.updateFavoriteStatus(getUserId(), targetId, next)).then(function () {
            if (btnEl) { btnEl.classList.toggle('is-fav', next); btnEl.innerHTML = next ? ICONS.fav : ICONS.favOutline; }
            if (typeof onDone === 'function') onDone(next);
        }).catch(function () { /* ignore */ });
    }

    /* --- Drag-and-Drop Morgana Mascot + Logical Spy Grappling-Hook Return! --- */
    function buildMascotSvg() {
        return (
            '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">' +
                '<g class="d2-m-tail"><rect x="1" y="9" width="2" height="1" fill="#161822"/><rect x="0" y="7" width="2" height="2" fill="#161822"/><rect x="0" y="5" width="1" height="2" fill="#dc1428"/></g>' +
                '<rect x="4" y="2" width="2" height="2" fill="#161822"/><rect x="5" y="3" width="1" height="1" fill="#dc1428"/>' +
                '<rect x="10" y="2" width="2" height="2" fill="#161822"/><rect x="10" y="3" width="1" height="1" fill="#dc1428"/>' +
                '<rect x="4" y="3" width="7" height="1" fill="#161822"/><rect x="3" y="4" width="9" height="6" fill="#161822"/>' +
                '<rect x="5" y="8" width="6" height="2" fill="#f5f6fa"/>' +
                '<rect x="3" y="10" width="9" height="3" fill="#dc1428"/><rect x="5" y="11" width="6" height="2" fill="#161822"/><rect x="9" y="11" width="2" height="1" fill="#f5c518"/>' +
                '<g class="d2-m-paws-a"><rect x="4" y="13" width="2" height="2" fill="#f5f6fa"/><rect x="9" y="13" width="2" height="1" fill="#f5f6fa"/></g>' +
                '<g class="d2-m-paws-b"><rect x="4" y="13" width="2" height="1" fill="#f5f6fa"/><rect x="9" y="13" width="2" height="2" fill="#f5f6fa"/></g>' +
                '<g class="d2-m-eyes"><rect x="6" y="5" width="2" height="2" fill="#f5f6fa"/><rect x="7" y="5" width="1" height="1" fill="#dc1428"/><rect x="10" y="5" width="2" height="2" fill="#f5f6fa"/><rect x="11" y="5" width="1" height="1" fill="#dc1428"/></g>' +
                '<rect x="9" y="7" width="1" height="1" fill="#f5c518"/>' +
            '</svg>'
        );
    }
    var PET_LINES = ['Looking cool, Jaden!', 'Whoa! Not the ears!', 'Meow! Pick something good!', 'One ep? Never just one.'];
    function removeGrappleSvg() {
        if (state.mascotGrappleRaf) { window.cancelAnimationFrame(state.mascotGrappleRaf); state.mascotGrappleRaf = 0; }
        var old = document.getElementById('d2-grapple-svg');
        if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    function getActiveMascotTrack() {
        if (!isDesktopWidth()) return document.getElementById('d2-mobile-mascot-track') || document.getElementById('d2-mascot-track');
        return document.getElementById('d2-mascot-track') || document.getElementById('d2-mobile-mascot-track');
    }
    function redockMascot(mascotBtn, targetPct) {
        removeGrappleSvg();
        var track = getActiveMascotTrack();
        mascotBtn.classList.remove('is-floating', 'is-returning');
        mascotBtn.style.top = '';
        mascotBtn.style.right = '';
        mascotBtn.style.bottom = '0px';
        mascotBtn.style.transform = '';
        if (track && mascotBtn.parentNode !== track) track.appendChild(mascotBtn);
        state.mascotPos = targetPct;
        mascotBtn.style.left = targetPct + '%';
        state.mascotReturning = false;
    }
    function syncMascotHost() {
        var m = document.getElementById('d2-mascot');
        if (!m || state.mascotDragging || state.mascotReturning) return;
        var track = getActiveMascotTrack();
        if (track && m.parentNode !== track) redockMascot(m, state.mascotPos);
    }
    function showMascotBubble(text, sfx, ms) {
        var m = document.getElementById('d2-mascot'), b = document.getElementById('d2-mascot-bubble'), s = document.getElementById('d2-mascot-sfx');
        if (!m || !b || !s) return;
        s.textContent = sfx || '';
        if (text) { b.textContent = text; m.classList.add('show-bubble'); }
        else { m.classList.remove('show-bubble'); }
        if (state.mascotBubbleTimer) window.clearTimeout(state.mascotBubbleTimer);
        if (ms > 0) state.mascotBubbleTimer = window.setTimeout(function () { m.classList.remove('show-bubble'); }, ms);
    }
    function setMascotScenario(scenario, opts) {
        var m = document.getElementById('d2-mascot'); if (!m) return;
        var o = opts || {};
        state.mascotScenario = scenario;
        m.setAttribute('data-scenario', scenario);
        m.classList.remove('is-moving');
        if (typeof o.pos === 'number') {
            m.classList.toggle('is-facing-left', o.pos < state.mascotPos);
            state.mascotPos = o.pos;
            m.style.left = o.pos + '%';
        }
        m.classList.toggle('bubble-left', state.mascotPos > 55);
        if (scenario === 'patrol') showMascotBubble('', '', 0);
        else if (scenario === 'search-peek') showMascotBubble(o.bubble || 'Search Romaji!', '?', 2200);
        else if (scenario === 'nap') showMascotBubble('', 'Zzz', 0);
        else if (scenario === 'pet-react') showMascotBubble(PET_LINES[state.mascotPetIdx++ % PET_LINES.length], '♥', 2200);
        else if (scenario === 'train-spotter') showMascotBubble(o.bubble || 'Train incoming!', '!!', 1900);
        else if (scenario === 'lucky-hype') showMascotBubble(o.bubble || "Let's roll!", '★', 2000);
        else if (scenario === 'night-owl') showMascotBubble("Aren't you tired? ...Okay, one more ep.", '☽', 3200);
        else if (scenario === 'popcorn-watch') showMascotBubble(o.bubble || 'Good pick!', 'POP', 2000);
        else if (scenario === 'dragged') showMascotBubble('Hey! Put me down!', '!!', 0);
        else if (scenario === 'returning') showMascotBubble(o.bubble || 'Grappling hook!', o.sfx || 'SHING!', 0);
        if (o.durationMs > 0) {
            state.mascotLocked = true;
            if (state.mascotReturnTimer) window.clearTimeout(state.mascotReturnTimer);
            state.mascotReturnTimer = window.setTimeout(function () {
                state.mascotLocked = false;
                setMascotScenario(state.modalEl ? 'popcorn-watch' : 'patrol');
            }, o.durationMs);
        }
        if (state.mascotIdleTimer) window.clearTimeout(state.mascotIdleTimer);
        state.mascotIdleTimer = window.setTimeout(function () {
            if (!state.modalEl && !state.mascotLocked && !state.mascotDragging && !state.mascotReturning && state.mascotScenario === 'patrol') setMascotScenario('nap');
        }, 25000);
    }

    /* Spy Grappling-Hook Swing Return (curved wire + golden hook claw!) */
    function runGrappleReturn(mascotBtn, dropX, dropY, targetX, targetY, targetPct, useGrapple, token) {
        var mSize = isDesktopWidth() ? 28 : 32;
        var half = mSize / 2;
        var endX = targetX + half;
        var endY = targetY + mSize - 4;

        mascotBtn.classList.remove('is-floating');
        mascotBtn.classList.add('is-returning');
        mascotBtn.classList.toggle('is-facing-left', targetX < dropX);

        if (!useGrapple || isReducedMotion()) {
            /* Short hop back onto the bar */
            setMascotScenario('returning', { bubble: 'Hopping back!', sfx: 'HOP!' });
            var hStart = performance.now(), hDur = 440;
            function hopStep(now) {
                if (token !== state.mascotDragToken) return;
                var t = Math.min(1, (now - hStart) / hDur);
                var ease = 1 - Math.pow(1 - t, 3);
                var arc = -Math.sin(t * Math.PI) * 34;
                mascotBtn.style.left = (dropX + (targetX - dropX) * ease) + 'px';
                mascotBtn.style.top = (dropY + (targetY - dropY) * ease + arc) + 'px';
                if (t < 1) { state.mascotGrappleRaf = window.requestAnimationFrame(hopStep); }
                else { redockMascot(mascotBtn, targetPct); setMascotScenario('patrol'); showMascotBubble('Made it back!', '✓', 1300); }
            }
            state.mascotGrappleRaf = window.requestAnimationFrame(hopStep);
            return;
        }

        /* Far away: Aim -> Fire Spy Grappling Wire -> Zip-Line Swing! */
        setMascotScenario('returning', { bubble: 'Grappling hook!', sfx: 'SHING!' });
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'd2-grapple-svg';
        svg.setAttribute('aria-hidden', 'true');

        var wireGlow = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        wireGlow.setAttribute('stroke', '#dc1428'); wireGlow.setAttribute('stroke-width', '4');
        wireGlow.setAttribute('stroke-opacity', '0.45'); wireGlow.setAttribute('stroke-linecap', 'round');

        var wire = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        wire.setAttribute('stroke', '#f5f6fa'); wire.setAttribute('stroke-width', '2');
        wire.setAttribute('stroke-linecap', 'round'); wire.setAttribute('stroke-dasharray', '6 2');

        var hook = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        hook.setAttribute('r', '5'); hook.setAttribute('fill', '#f5c518'); hook.setAttribute('stroke', '#090a0f'); hook.setAttribute('stroke-width', '1.5');

        var spark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        spark.setAttribute('cx', endX); spark.setAttribute('cy', endY); spark.setAttribute('r', '0');
        spark.setAttribute('fill', 'none'); spark.setAttribute('stroke', '#f5c518'); spark.setAttribute('stroke-width', '2.5');
        spark.setAttribute('opacity', '0');

        svg.appendChild(wireGlow); svg.appendChild(wire); svg.appendChild(hook); svg.appendChild(spark);
        document.body.appendChild(svg);

        var sx0 = dropX + half, sy0 = dropY + half;
        var ctrlX = (dropX + targetX) / 2 + (dropX < targetX ? -40 : 40);
        var ctrlY = Math.max(dropY, targetY) + 46;

        function setLine(x1, y1, x2, y2) {
            wireGlow.setAttribute('x1', x1); wireGlow.setAttribute('y1', y1); wireGlow.setAttribute('x2', x2); wireGlow.setAttribute('y2', y2);
            wire.setAttribute('x1', x1); wire.setAttribute('y1', y1); wire.setAttribute('x2', x2); wire.setAttribute('y2', y2);
            hook.setAttribute('cx', x2); hook.setAttribute('cy', y2);
        }
        setLine(sx0, sy0, sx0, sy0);

        /* Phase 1: Shoot wire out (240ms) -> Phase 2: Reel in along swing arc (640ms) */
        var fireStart = performance.now(), fireDur = 240;
        function fireStep(now) {
            if (token !== state.mascotDragToken) return;
            var t = Math.min(1, (now - fireStart) / fireDur);
            var hx = sx0 + (endX - sx0) * t;
            var hy = sy0 + (endY - sy0) * t;
            setLine(sx0, sy0, hx, hy);
            if (t < 1) { state.mascotGrappleRaf = window.requestAnimationFrame(fireStep); return; }

            /* Anchor spark burst! */
            spark.setAttribute('r', '14'); spark.setAttribute('opacity', '1');
            showMascotBubble('Reeling in!', 'ZIP!', 0);
            var zipStart = performance.now(), zipDur = 640;
            function zipStep(zNow) {
                if (token !== state.mascotDragToken) return;
                var zt = Math.min(1, (zNow - zipStart) / zipDur);
                var ze = zt < 0.5 ? 2 * zt * zt : 1 - Math.pow(-2 * zt + 2, 2) / 2;
                var inv = 1 - ze;
                var cx = inv * inv * dropX + 2 * inv * ze * ctrlX + ze * ze * targetX;
                var cy = inv * inv * dropY + 2 * inv * ze * ctrlY + ze * ze * targetY;
                mascotBtn.style.left = cx + 'px';
                mascotBtn.style.top = cy + 'px';
                var tilt = Math.sin(zt * Math.PI) * (dropX < targetX ? -22 : 22);
                mascotBtn.style.transform = 'rotate(' + tilt + 'deg)';
                setLine(cx + half, cy + half, endX, endY);
                spark.setAttribute('r', String(14 + zt * 16));
                spark.setAttribute('opacity', String(Math.max(0, 1 - zt * 2.2)));
                if (zt < 1) { state.mascotGrappleRaf = window.requestAnimationFrame(zipStep); }
                else { redockMascot(mascotBtn, targetPct); setMascotScenario('patrol'); showMascotBubble('Looking cool!', '★', 1600); }
            }
            state.mascotGrappleRaf = window.requestAnimationFrame(zipStep);
        }
        window.setTimeout(function () {
            if (token === state.mascotDragToken) state.mascotGrappleRaf = window.requestAnimationFrame(fireStep);
        }, 160);
    }

    function wireMascotDrag(mascotBtn) {
        var dragging = false, moved = false, startX = 0, startY = 0, curX = 0, curY = 0;
        mascotBtn.addEventListener('pointerdown', function (ev) {
            state.mascotDragToken++;
            removeGrappleSvg();
            state.mascotReturning = false;
            dragging = true; moved = false;
            startX = ev.clientX; startY = ev.clientY;
            var rect = mascotBtn.getBoundingClientRect();
            curX = rect.left; curY = rect.top;
            clearSelection();
            try { mascotBtn.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        });
        mascotBtn.addEventListener('pointermove', function (ev) {
            if (!dragging) return;
            var dx = ev.clientX - startX, dy = ev.clientY - startY;
            if (!moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            if (!moved) {
                moved = true; state.mascotDragging = true;
                document.body.classList.remove('d2-nav-hidden');
                if (mascotBtn.parentNode !== document.body) document.body.appendChild(mascotBtn);
                mascotBtn.classList.remove('is-returning');
                mascotBtn.classList.add('is-floating');
                setMascotScenario('dragged');
            }
            ev.preventDefault(); clearSelection();
            var nx = Math.max(8, Math.min(window.innerWidth - 38, curX + dx));
            var ny = Math.max(8, Math.min(window.innerHeight - 38, curY + dy));
            mascotBtn.style.left = nx + 'px';
            mascotBtn.style.top = ny + 'px';
            mascotBtn.style.bottom = 'auto';
            mascotBtn.style.transform = '';
            mascotBtn.classList.toggle('bubble-left', nx > window.innerWidth * 0.58);
        });
        mascotBtn.addEventListener('pointerup', function () {
            if (!dragging) return;
            dragging = false;
            if (!moved) {
                if (state.mascotScenario === 'nap') setMascotScenario('train-spotter', { durationMs: 1800, bubble: 'Mrow! I was awake!' });
                else if (state.mascotPetIdx % 5 === 4) { setMascotScenario('night-owl', { durationMs: 3000 }); state.mascotPetIdx++; }
                else setMascotScenario('pet-react', { durationMs: 2200 });
                return;
            }
            state.mascotDragging = false;
            state.mascotReturning = true;
            document.body.classList.remove('d2-nav-hidden');

            var token = ++state.mascotDragToken;
            var dropRect = mascotBtn.getBoundingClientRect();
            var track = getActiveMascotTrack();
            if (!track) { redockMascot(mascotBtn, 32); return; }
            var tr = track.getBoundingClientRect();
            var mSize = isDesktopWidth() ? 28 : 32;
            var targetPct = 18 + Math.round(Math.random() * 64);
            var targetX = tr.left + (tr.width * targetPct / 100);
            var targetY = tr.top + tr.height - mSize;
            var dist = Math.sqrt(Math.pow(dropRect.left - targetX, 2) + Math.pow(dropRect.top - targetY, 2));
            runGrappleReturn(mascotBtn, dropRect.left, dropRect.top, targetX, targetY, targetPct, dist >= 140, token);
        });
    }
    function startMascotLoop() {
        if (state.mascotPatrolTimer) return;
        state.mascotPatrolTimer = window.setInterval(function () {
            var m = document.getElementById('d2-mascot');
            if (!m || document.hidden || isReducedMotion() || state.mascotDragging || state.mascotReturning) return;
            if (state.mascotScenario !== 'patrol' || state.mascotLocked) return;
            var next = isDesktopWidth() ? (3 + Math.round(Math.random() * 90)) : (4 + Math.round(Math.random() * 86));
            m.classList.toggle('is-facing-left', next < state.mascotPos);
            m.classList.toggle('bubble-left', next > 55);
            m.classList.add('is-moving');
            state.mascotPos = next;
            m.style.left = next + '%';
            window.setTimeout(function () { if (m) m.classList.remove('is-moving'); }, 1720);
        }, 4200);
        var hr = new Date().getHours();
        if (hr >= 23 || hr < 4) window.setTimeout(function () { if (state.mascotScenario === 'patrol') setMascotScenario('night-owl', { durationMs: 3600 }); }, 3200);
        window.addEventListener('d2:train-pass', function () {
            if (!state.modalEl && !state.mascotLocked && !state.mascotDragging && !state.mascotReturning) setMascotScenario('train-spotter', { durationMs: 1900 });
        });
    }

    /* --- Close Overlays Helpers --- */
    function closeCatDropdown() {
        var cat = document.getElementById('d2-cat-dropdown'), isl = document.getElementById('d2-island');
        if (cat) cat.classList.remove('is-open');
        if (isl) isl.classList.remove('is-cat-open');
    }
    function closeSearchDropdown() {
        if (state.searchTimer) { window.clearTimeout(state.searchTimer); state.searchTimer = null; }
        var dd = document.getElementById('d2-search-dropdown'), isl = document.getElementById('d2-island');
        var inp = document.getElementById('d2-search-input'), clr = document.querySelector('.d2-search-clear');
        if (dd) { dd.classList.remove('is-open'); dd.innerHTML = ''; }
        if (isl) isl.classList.remove('is-search-active');
        if (inp) { inp.value = ''; inp.blur(); }
        if (clr) clr.classList.remove('is-visible');
        if (state.mascotScenario === 'search-peek') setMascotScenario('patrol');
    }

    /* --- Wildcard Tarot Lucky Reveal Overlay --- */
    function closeLuckyPackOverlay() {
        state.luckyPackToken++;
        var ov = document.getElementById('d2-lucky-pack-overlay');
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
        state.luckyPackOpen = false;
    }
    function pickLuckyAndOpen(overrideFilter) {
        if (!isApiReady()) return;
        if (overrideFilter) state.luckyFilter = overrideFilter;
        setMascotScenario('lucky-hype', { pos: 82, durationMs: 2000 });
        ensureSearchCatalog().then(function (list) {
            if (!list || !list.length) return;
            var scoped = list.filter(function (x) {
                if (state.luckyFilter === 'movies') return x.type === 'Movie';
                if (state.luckyFilter === 'anime') return x.isAnime;
                return true;
            });
            if (!scoped.length) scoped = list;
            var pool = scoped.filter(function (x) { return !x.played && state.luckyHistory.indexOf(x.id) === -1; });
            if (!pool.length) pool = scoped.filter(function (x) { return state.luckyHistory.indexOf(x.id) === -1; });
            if (!pool.length) pool = scoped;
            var pick = pool[Math.floor(Math.random() * pool.length)];
            state.luckyHistory.push(pick.id);
            if (state.luckyHistory.length > 6) state.luckyHistory.shift();

            var token = ++state.luckyPackToken;
            if (state.modalEl) closeQuickView();
            closeLuckyPackOverlay();

            if (isReducedMotion()) {
                openQuickView(pick.id, pick.type, [{ id: pick.id, type: pick.type, title: pick.title, posterUrl: pick.posterUrl }], 0, true);
                return;
            }
            var ov = document.createElement('div'); ov.id = 'd2-lucky-pack-overlay';
            ov.innerHTML = '<div class="d2-pack-rays" aria-hidden="true"></div><div class="d2-pack-card"><div class="d2-pack-label">WILDCARD</div><div class="d2-pack-status">DRAWING FATE...</div></div>';
            document.body.appendChild(ov);
            state.luckyPackOpen = true;
            ov.addEventListener('click', function (ev) { if (ev.target === ov) closeLuckyPackOverlay(); });

            Promise.all([new Promise(function (r) { window.setTimeout(r, 760); }), fetchModalData(pick.id, pick.type)]).then(function () {
                if (state.luckyPackToken !== token || !document.body.contains(ov)) return;
                var st = ov.querySelector('.d2-pack-status'); if (st) st.textContent = 'REVEALED!';
                ov.classList.add('is-ripping');
                window.setTimeout(function () {
                    if (state.luckyPackToken !== token) return;
                    if (ov.parentNode) ov.parentNode.removeChild(ov);
                    state.luckyPackOpen = false;
                    var deck = pool.slice(0, DECK_MAX);
                    if (deck.indexOf(pick) === -1) deck[0] = pick;
                    openQuickView(pick.id, pick.type, deck.map(function (d) { return { id: d.id, type: d.type, title: d.title, posterUrl: d.posterUrl }; }), deck.indexOf(pick), true);
                }, 360);
            });
        });
    }

    /* --- Compact Dynamic Island --- */
    function renderDropdownRows(results, label, query) {
        if (!results || !results.length) {
            var qMsg = query ? (' "' + escapeHtml(query) + '"') : '';
            return '<div class="d2-search-empty">No titles matched' + qMsg + '. Try Romaji, Japanese, or English &mdash; or press Enter for full search.</div>';
        }
        return '<div class="d2-dd-label">' + escapeHtml(label) + '</div>' + results.map(function (r) {
            var imgStyle = r.posterUrl ? (' style="background-image:url(\'' + r.posterUrl.replace(/'/g, '%27') + '\')"') : '';
            var sub = [r.romaji && r.romaji !== r.title ? r.romaji : '', r.year, r.rating ? ('★ ' + r.rating) : '', r.type === 'Movie' ? 'Movie' : 'Series'].filter(Boolean).join(' · ');
            return '<div class="d2-search-row" data-s-id="' + escapeHtml(r.id) + '" data-s-type="' + escapeHtml(r.type) + '"><div class="d2-search-thumb"' + imgStyle + '></div><div class="d2-search-meta"><div class="d2-search-title">' + escapeHtml(r.title) + '</div><div class="d2-search-sub">' + escapeHtml(sub) + '</div></div></div>';
        }).join('');
    }
    function populateCatDropdown(catEl) {
        ensureViews().then(function () {
            var curLib = getCurrentLibraryId();
            catEl.innerHTML = state.viewsOrder.map(function (lib, idx) {
                var act = curLib === lib.id ? ' is-active' : '';
                return '<button type="button" class="d2-cat-opt' + act + '" data-cat-hash="' + escapeHtml(getLibraryHash(lib)) + '"><span class="d2-cat-opt-left"><span class="d2-cat-opt-num">' + (ROMAN[idx] || idx + 1) + '</span><span>' + escapeHtml(lib.name) + '</span></span></button>';
            }).join('') + '<button type="button" class="d2-cat-opt" data-cat-hash="#/home?tab=1"><span class="d2-cat-opt-left"><span class="d2-cat-opt-num">★</span><span>Favorites</span></span></button>';
            catEl.querySelectorAll('.d2-cat-opt').forEach(function (btn) {
                btn.addEventListener('click', function () { closeCatDropdown(); closeQuickView(); window.location.hash = btn.getAttribute('data-cat-hash'); });
            });
        });
    }
    function syncDynamicIsland() {
        var active = !isVideoPage() && !isDashboardRoute() && !isLoginPage() && isApiReady();
        document.body.classList.toggle('d2-shell-active', active);
        var shell = document.getElementById('d2-island-shell'), brand = document.querySelector('.d2-brand-btn');
        if (!active) { if (shell) shell.style.display = 'none'; if (brand) brand.style.display = 'none'; return; }
        if (shell) shell.style.display = ''; if (brand) brand.style.display = '';

        if (!brand) {
            brand = document.createElement('button'); brand.type = 'button'; brand.className = 'd2-brand-btn';
            brand.title = 'DOUBLE2 Home'; brand.setAttribute('aria-label', 'DOUBLE2 Home');
            brand.innerHTML = '<img src="' + escapeHtml(LOGO_URL) + '" alt="DOUBLE2" />';
            brand.addEventListener('click', function () { window.location.hash = '#/home'; });
            document.body.appendChild(brand);
        }
        if (!shell) {
            shell = document.createElement('div'); shell.id = 'd2-island-shell';
            shell.innerHTML =
                '<div id="d2-island">' +
                    '<div id="d2-mascot-track"><button type="button" id="d2-mascot" data-scenario="patrol" title="Click or drag Morgana!"><span id="d2-mascot-bubble"></span><span id="d2-mascot-sfx"></span>' + buildMascotSvg() + '</button></div>' +
                    '<button type="button" class="d2-nav-btn" data-d2-nav="home">' + ICONS.home + '<span>Home</span></button>' +
                    '<button type="button" class="d2-nav-btn" id="d2-cat-toggle">' + ICONS.cat + '<span>Categories</span><span class="d2-cat-caret">&#9662;</span></button>' +
                    '<div class="d2-search-box"><span class="d2-search-icon">' + ICONS.search + '</span><input id="d2-search-input" type="text" placeholder="Search Romaji, JP, or English..." autocomplete="off" /><span class="d2-search-kbd">Ctrl K</span><button type="button" class="d2-search-clear" aria-label="Clear">&times;</button></div>' +
                    '<button type="button" class="d2-lucky-btn" title="Random unwatched Tarot pick">' + ICONS.dice + '<span>Lucky</span></button>' +
                    '<div id="d2-cat-dropdown"></div>' +
                    '<div id="d2-search-dropdown"></div>' +
                '</div>';
            document.body.appendChild(shell);

            var island = shell.querySelector('#d2-island'), catBtn = shell.querySelector('#d2-cat-toggle'), catDD = shell.querySelector('#d2-cat-dropdown');
            shell.querySelector('[data-d2-nav="home"]').addEventListener('click', function () { closeCatDropdown(); closeSearchDropdown(); closeQuickView(); window.location.hash = '#/home'; });
            catBtn.addEventListener('click', function (ev) {
                ev.stopPropagation(); closeSearchDropdown();
                var open = catDD.classList.toggle('is-open'); island.classList.toggle('is-cat-open', open);
                if (open) populateCatDropdown(catDD);
            });
            var luckyBtn = shell.querySelector('.d2-lucky-btn');
            luckyBtn.addEventListener('mouseenter', function () { if (!state.mascotLocked && !state.mascotDragging) setMascotScenario('lucky-hype', { pos: 88, durationMs: 1400, bubble: 'Feeling lucky?' }); });
            luckyBtn.addEventListener('click', function () { pickLuckyAndOpen(); });
            wireMascotDrag(shell.querySelector('#d2-mascot'));

            var input = shell.querySelector('#d2-search-input'), clearBtn = shell.querySelector('.d2-search-clear'), dd = shell.querySelector('#d2-search-dropdown');
            function wireDD() {
                var rows = dd.querySelectorAll('.d2-search-row');
                var deck = Array.prototype.slice.call(rows).map(function (rw) { return { id: rw.getAttribute('data-s-id'), type: rw.getAttribute('data-s-type'), title: (rw.querySelector('.d2-search-title') || {}).textContent || '' }; });
                rows.forEach(function (rw, idx) {
                    rw.addEventListener('click', function () {
                        var q = (input.value || '').trim(); if (q) saveRecentSearch(q);
                        closeSearchDropdown();
                        openQuickView(rw.getAttribute('data-s-id'), rw.getAttribute('data-s-type'), deck, idx);
                    });
                });
                dd.querySelectorAll('.d2-recent-chip').forEach(function (c) { c.addEventListener('click', function () { input.value = c.getAttribute('data-q') || ''; runSearch(); }); });
            }
            function renderRecs() {
                ensureSearchCatalog().then(function (list) {
                    if (document.activeElement !== input || (input.value || '').trim()) return;
                    var recents = getRecentSearches();
                    var rHtml = recents.length ? '<div class="d2-dd-label">Recent Searches</div><div class="d2-recent-chips">' + recents.map(function (q) { return '<button type="button" class="d2-recent-chip" data-q="' + escapeHtml(q) + '">' + escapeHtml(q) + '</button>'; }).join('') + '</div>' : '';
                    dd.innerHTML = rHtml + renderDropdownRows(list.slice().sort(function (a, b) { return (b.ratingNum || 0) - (a.ratingNum || 0); }).slice(0, 6), 'Top Picks');
                    dd.classList.add('is-open'); wireDD();
                });
            }
            function runSearch() {
                if (document.activeElement !== input) return;
                var val = (input.value || '').trim(); clearBtn.classList.toggle('is-visible', !!val);
                if (!val) { renderRecs(); return; }
                searchRomaji(val).then(function (res) {
                    if (document.activeElement !== input || (input.value || '').trim() !== val) return;
                    dd.innerHTML = renderDropdownRows(res, 'Search Matches', val); dd.classList.add('is-open'); wireDD();
                    setMascotScenario('search-peek', { pos: 52, bubble: res.length ? ('Found ' + res.length + '!') : 'Nothing found' });
                });
            }
            input.addEventListener('focus', function () { closeCatDropdown(); island.classList.add('is-search-active'); setMascotScenario('search-peek', { pos: 52, bubble: 'Search Romaji!' }); runSearch(); });
            input.addEventListener('input', function () { if (state.searchTimer) window.clearTimeout(state.searchTimer); state.searchTimer = window.setTimeout(runSearch, 150); });
            input.addEventListener('keydown', function (ev) {
                var rows = dd.querySelectorAll('.d2-search-row');
                if (ev.key === 'ArrowDown' && rows.length) { ev.preventDefault(); state.searchKbdIdx = (state.searchKbdIdx + 1) % rows.length; rows.forEach(function (r, k) { r.classList.toggle('is-kbd-active', k === state.searchKbdIdx); }); }
                else if (ev.key === 'ArrowUp' && rows.length) { ev.preventDefault(); state.searchKbdIdx = state.searchKbdIdx <= 0 ? rows.length - 1 : state.searchKbdIdx - 1; rows.forEach(function (r, k) { r.classList.toggle('is-kbd-active', k === state.searchKbdIdx); }); }
                else if (ev.key === 'Enter') {
                    if (state.searchKbdIdx >= 0 && rows[state.searchKbdIdx]) { ev.preventDefault(); rows[state.searchKbdIdx].click(); }
                    else if ((input.value || '').trim()) { saveRecentSearch(input.value); var q = input.value.trim(); closeSearchDropdown(); window.location.hash = '#/search?query=' + encodeURIComponent(q); }
                } else if (ev.key === 'Escape') { ev.preventDefault(); closeSearchDropdown(); }
            });
            clearBtn.addEventListener('click', function () { input.value = ''; clearBtn.classList.remove('is-visible'); renderRecs(); input.focus(); });
            document.addEventListener('click', function (ev) { if (!island.contains(ev.target)) { closeCatDropdown(); if (dd.classList.contains('is-open')) closeSearchDropdown(); } });
            document.addEventListener('keydown', function (ev) {
                if (ev.key === 'Escape') {
                    if (state.luckyPackOpen) closeLuckyPackOverlay();
                    else if (state.osdDrawerOpen) closeOsdEpisodeDrawer();
                    else if (state.modalEl) closeQuickView();
                    else { closeCatDropdown(); if (dd.classList.contains('is-open') || document.activeElement === input) closeSearchDropdown(); }
                }
            }, true);
            startMascotLoop();
        }
        if (!state.shortcutsBound) {
            state.shortcutsBound = true;
            document.addEventListener('keydown', function (ev) {
                if (isVideoPage() || isDashboardRoute()) return;
                var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
                if (((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'k') || (tag !== 'INPUT' && tag !== 'TEXTAREA' && ev.key === '/')) {
                    var inp = document.getElementById('d2-search-input'); if (inp) { ev.preventDefault(); document.body.classList.remove('d2-nav-hidden'); inp.focus(); inp.select(); }
                }
            });
        }
        var homeBtn = shell.querySelector('[data-d2-nav="home"]'), catTgl = shell.querySelector('#d2-cat-toggle');
        if (homeBtn) homeBtn.classList.toggle('is-active', isHomePage());
        if (catTgl) catTgl.classList.toggle('is-active', !!getCurrentLibraryId());
    }

    /* --- Taller Subway Platform Screen Gate Hero (60fps Zero-Lag Train!) --- */
    function toSlide(item, mode, libName) {
        var isEp = item.Type === 'Episode', title = isEp ? (item.SeriesName || item.Name || '') : (item.Name || ''), ud = item.UserData || {};
        var pos = typeof ud.PlaybackPositionTicks === 'number' ? ud.PlaybackPositionTicks : 0, pct = typeof ud.PlayedPercentage === 'number' ? Math.round(ud.PlayedPercentage) : 0;
        var code = (typeof item.ParentIndexNumber === 'number' && typeof item.IndexNumber === 'number') ? ('S' + pad2(item.ParentIndexNumber) + ' E' + pad2(item.IndexNumber)) : (typeof item.IndexNumber === 'number' ? ('EP ' + pad2(item.IndexNumber)) : '');
        var bgInfo = buildBackdropInfo(item);
        return {
            id: item.Id, itemType: item.Type || 'Series', detailsId: isEp ? (item.SeriesId || item.Id) : item.Id, favTargetId: isEp ? (item.SeriesId || item.Id) : item.Id, playId: item.Id, positionTicks: pos,
            isFav: !!ud.IsFavorite, isBd: hasBdFlag(item), title: title,
            badge: isEp ? (pos > 0 ? ('RESUME · ' + code) : ('LATEST · ' + (code || 'EP'))) : (libName ? ('FEATURED · ' + libName.toUpperCase()) : 'DOUBLE2 PICK'),
            epSub: isEp ? trimText((code ? (code + ' — ') : '') + (item.Name || ''), 56) : (pos > 0 ? ('RESUME · ' + pct + '% Watched') : (item.ChildCount ? (item.ChildCount + (item.ChildCount === 1 ? ' Season' : ' Seasons')) : '')),
            playLabel: pos > 0 ? 'Resume' : (isEp ? 'Play Latest' : 'Play'),
            overview: item.Overview ? trimText(item.Overview, 170) : '',
            rating: (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) ? item.CommunityRating.toFixed(1) : '',
            cert: item.OfficialRating ? trimText(item.OfficialRating, 10) : '', year: item.ProductionYear ? String(item.ProductionYear) : '', genres: (item.Genres || []).slice(0, 2),
            backdropUrl: bgInfo.url, posterUrl: buildPosterUrl(item) || (item.SeriesId ? getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 960, quality: 86 }) : ''),
            isPosterFallback: bgInfo.isFallback, logoUrl: buildLogoUrl(item)
        };
    }
    function fetchHomeSlides() {
        var fields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,UserData,SeriesName,SeriesId,SeriesPrimaryImageTag,ParentIndexNumber,IndexNumber,ImageTags,BackdropImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag,Path';
        return getJSON('Users/' + getUserId() + '/Items/Latest', { Limit: 16, Fields: fields }).then(function (res) {
            var items = Array.isArray(res) ? res : ((res && res.Items) ? res.Items : []), seen = {}, withBg = [], fb = [];
            for (var i = 0; i < items.length; i++) {
                var it = items[i]; if (!it || (it.Type !== 'Episode' && it.Type !== 'Series' && it.Type !== 'Movie')) continue;
                var k = it.SeriesId || it.Id; if (seen[k]) continue; seen[k] = true;
                var sl = toSlide(it, it.Type === 'Movie' ? 'movie' : 'home', '');
                if (!sl.isPosterFallback && sl.backdropUrl) withBg.push(sl); else fb.push(sl);
            }
            return withBg.concat(fb).slice(0, HERO_LIMIT);
        }).catch(function () { return []; });
    }
    function fetchLibSlides(lib) {
        var fields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,UserData,SeriesName,SeriesId,SeriesPrimaryImageTag,ParentIndexNumber,IndexNumber,ImageTags,BackdropImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag,Path';
        return getJSON('Users/' + getUserId() + '/Items', { ParentId: lib.id, IncludeItemTypes: isMovieLib(lib) ? 'Movie' : 'Episode', Recursive: true, SortBy: 'DateCreated,PremiereDate', SortOrder: 'Descending', Limit: 18, Fields: fields }).then(function (res) {
            var items = (res && res.Items) ? res.Items : [], seen = {}, withBg = [], fb = [];
            for (var i = 0; i < items.length; i++) {
                var it = items[i], k = it.SeriesId || it.Id; if (seen[k]) continue; seen[k] = true;
                var sl = toSlide(it, isMovieLib(lib) ? 'movie' : 'tv', lib.name);
                if (!sl.isPosterFallback && sl.backdropUrl) withBg.push(sl); else fb.push(sl);
            }
            return withBg.concat(fb).slice(0, HERO_LIMIT);
        }).catch(function () { return []; });
    }
    function stopHeroTimer() { if (state.heroTimer) { window.clearInterval(state.heroTimer); state.heroTimer = null; } }
    function startHeroTimer() { stopHeroTimer(); if (state.slides.length <= 1) return; state.heroTimer = window.setInterval(function () { if (!state.heroPaused && !state.modalEl && !document.hidden && state.heroEl) triggerTrainSwap(state.activeIndex + 1, 1); }, HERO_ROTATE_MS); }

    function renderHeroContent(idx) {
        if (!state.heroEl || !state.slides.length) return;
        var total = state.slides.length;
        state.activeIndex = ((idx % total) + total) % total;
        var s = state.slides[state.activeIndex];
        state.heroEl.querySelectorAll('.d2-hero-slide-bg').forEach(function (el, i) { el.classList.toggle('is-active', i === state.activeIndex); });
        state.heroEl.querySelectorAll('.d2-hero-dot').forEach(function (el, i) { el.classList.toggle('is-active', i === state.activeIndex); });
        var cnt = state.heroEl.querySelector('.d2-gate-counter'); if (cnt) cnt.textContent = pad2(state.activeIndex + 1) + ' / ' + pad2(total);
        var nt = state.heroEl.querySelector('.d2-gate-next-title'); if (nt) nt.textContent = trimText(state.slides[(state.activeIndex + 1) % total].title, 26);

        var content = state.heroEl.querySelector('.d2-hero-content'); if (!content) return;
        var meta = [];
        if (s.rating) meta.push('<span class="d2-meta-star">★ ' + escapeHtml(s.rating) + '</span>');
        if (s.year) meta.push('<span>' + escapeHtml(s.year) + '</span>');
        if (s.cert) meta.push('<span class="d2-meta-pill">' + escapeHtml(s.cert) + '</span>');
        if (s.isBd) meta.push('<span class="d2-meta-pill d2-meta-bd">BD</span>');
        s.genres.forEach(function (g) { meta.push('<span class="d2-meta-pill">' + escapeHtml(g) + '</span>'); });

        var titleHtml = s.logoUrl ? '<img class="d2-hero-logo" src="' + escapeHtml(s.logoUrl) + '" alt="' + escapeHtml(s.title) + '" /><h1 class="d2-hero-title" style="display:none;">' + escapeHtml(s.title) + '</h1>' : '<h1 class="d2-hero-title">' + escapeHtml(s.title) + '</h1>';
        content.innerHTML =
            '<div class="d2-hero-badge"><span class="d2-hero-badge-dot"></span><span>' + escapeHtml(s.badge) + '</span></div>' +
            titleHtml + '<div class="d2-hero-meta">' + meta.join('') + '</div>' +
            (s.epSub ? '<p class="d2-hero-ep-sub">' + escapeHtml(s.epSub) + '</p>' : '') +
            (s.overview ? '<p class="d2-hero-overview">' + escapeHtml(s.overview) + '</p>' : '') +
            '<div class="d2-hero-actions">' +
                '<button type="button" class="d2-btn d2-btn-primary d2-h-play">' + ICONS.play + '<span>' + escapeHtml(s.playLabel) + '</span></button>' +
                '<button type="button" class="d2-btn d2-btn-glass d2-h-info">' + ICONS.info + '<span>Quick View</span></button>' +
                '<button type="button" class="d2-btn d2-btn-glass d2-btn-icon d2-h-fav' + (s.isFav ? ' is-fav' : '') + '" aria-label="Favorite">' + (s.isFav ? ICONS.fav : ICONS.favOutline) + '</button>' +
            '</div>';
        var logo = content.querySelector('.d2-hero-logo');
        if (logo) { logo.onerror = function () { logo.style.display = 'none'; var h = content.querySelector('.d2-hero-title'); if (h) h.style.display = ''; }; detectDarkLogo(logo); }
        content.querySelector('.d2-h-play').addEventListener('click', function (ev) { ev.stopPropagation(); playItem(s.playId, { type: s.itemType, positionTicks: s.positionTicks }); });
        content.querySelector('.d2-h-info').addEventListener('click', function (ev) {
            ev.stopPropagation();
            var deck = state.slides.map(function (sl) { return { id: sl.detailsId, type: sl.itemType === 'Movie' ? 'Movie' : 'Series', title: sl.title, posterUrl: sl.backdropUrl }; });
            openQuickView(s.detailsId, s.itemType === 'Movie' ? 'Movie' : 'Series', deck, state.activeIndex);
        });
        content.querySelector('.d2-h-fav').addEventListener('click', function (ev) { ev.stopPropagation(); toggleFavorite(s.favTargetId, s.isFav, ev.currentTarget, function (nv) { s.isFav = nv; }); });
    }
    function triggerTrainSwap(nextIdx, dir) {
        if (!state.heroEl || state.slides.length <= 1 || state.heroTransitioning) return;
        var target = ((nextIdx % state.slides.length) + state.slides.length) % state.slides.length;
        if (target === state.activeIndex) return;
        if (isReducedMotion()) { renderHeroContent(target); return; }
        state.heroTransitioning = true;
        var stage = state.heroEl.querySelector('.d2-gate-stage'), train = state.heroEl.querySelector('.d2-passing-train'), content = state.heroEl.querySelector('.d2-hero-content');
        if (train) { train.classList.remove('is-passing-right', 'is-passing-left'); void train.offsetWidth; train.classList.add(dir < 0 ? 'is-passing-left' : 'is-passing-right'); }
        if (stage) { stage.classList.remove('is-train-flashing'); void stage.offsetWidth; stage.classList.add('is-train-flashing'); }
        if (content) content.classList.add('is-swapping');
        try { window.dispatchEvent(new CustomEvent('d2:train-pass', { detail: { direction: dir } })); } catch (e) { /* ignore */ }
        window.setTimeout(function () { renderHeroContent(target); if (content) content.classList.remove('is-swapping'); }, 460);
        window.setTimeout(function () { if (stage) stage.classList.remove('is-train-flashing'); if (train) train.classList.remove('is-passing-right', 'is-passing-left'); state.heroTransitioning = false; }, 1240);
    }
    function removeHero() { stopHeroTimer(); document.querySelectorAll('.d2-hero-gate').forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); }); state.heroEl = null; state.slides = []; }
    function mountHeroGate(id, targetEl, slides, libTitle) {
        if (!targetEl || !targetEl.parentNode || !slides.length) return;
        removeHero(); state.slides = slides; state.activeIndex = 0;
        var hero = document.createElement('section'); hero.id = id; hero.className = 'd2-hero-gate';
        var bgsHtml = slides.map(function (sl, i) { return '<div class="d2-hero-slide-bg' + (i === 0 ? ' is-active' : '') + (sl.isPosterFallback ? ' is-poster-fallback' : '') + '"' + (sl.backdropUrl ? (' style="background-image:url(\'' + sl.backdropUrl.replace(/'/g, '%27') + '\')"') : '') + '></div>'; }).join('');
        var dotsHtml = slides.length > 1 ? '<div class="d2-hero-dots">' + slides.map(function (_, i) { return '<button type="button" class="d2-hero-dot' + (i === 0 ? ' is-active' : '') + '" data-didx="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>'; }).join('') + '</div>' : '';
        hero.innerHTML =
            '<div class="d2-gate-top-rail"><div class="d2-gate-top-left"><span class="d2-gate-line-badge">D2</span><span class="d2-gate-live-dot"></span><span class="d2-gate-station">TOKYO SUBWAY · ' + escapeHtml(libTitle ? libTitle.toUpperCase() : 'PLATFORM 02') + '</span></div>' +
                '<div class="d2-gate-top-right">' + (slides.length > 1 ? '<span class="d2-gate-next-wrap">NEXT <strong class="d2-gate-next-title"></strong></span>' : '') + '<span class="d2-gate-counter">01 / ' + pad2(slides.length) + '</span></div></div>' +
            '<div class="d2-gate-stage"><div class="d2-tunnel-track" aria-hidden="true"><img class="d2-passing-train" src="' + escapeHtml(TRAIN_URL) + '" alt="" /></div>' +
                '<div class="d2-gate-frame"><div class="d2-gate-wing d2-gate-wing-left">' + (slides.length > 1 ? '<button type="button" class="d2-gate-nav-btn d2-hero-prev" aria-label="Previous">&#8249;</button>' : '') + '</div>' +
                    '<div class="d2-digital-ad">' + bgsHtml + '<div class="d2-hero-scrim"></div><div class="d2-train-flash-layer" aria-hidden="true"><div class="d2-light-wash d2-light-wash-1"></div><div class="d2-light-wash d2-light-wash-2"></div></div><div class="d2-hero-content"></div>' + dotsHtml + '</div>' +
                    '<div class="d2-gate-wing d2-gate-wing-right">' + (slides.length > 1 ? '<button type="button" class="d2-gate-nav-btn d2-hero-next" aria-label="Next">&#8250;</button>' : '') + '</div></div></div>' +
            '<div class="d2-gate-bottom-rail" aria-hidden="true"></div>';
        targetEl.parentNode.insertBefore(hero, targetEl); state.heroEl = hero; state.anchorEl = null; state.anchorRestTop = null;

        hero.querySelectorAll('.d2-hero-slide-bg').forEach(function (bgDiv, idx) {
            var sl = slides[idx], fb = sl.posterUrl;
            function applyFb() { if (fb && bgDiv.getAttribute('data-fb') !== '1') { bgDiv.setAttribute('data-fb', '1'); bgDiv.style.backgroundImage = 'url(\'' + fb.replace(/'/g, '%27') + '\')'; bgDiv.classList.add('is-poster-fallback'); sl.backdropUrl = fb; sl.isPosterFallback = true; } }
            if (!sl.backdropUrl) { applyFb(); return; }
            var probe = new Image(); probe.onerror = applyFb; probe.src = sl.backdropUrl;
        });

        hero.addEventListener('mouseenter', function () { state.heroPaused = true; });
        hero.addEventListener('mouseleave', function () { state.heroPaused = false; });
        var prev = hero.querySelector('.d2-hero-prev'), next = hero.querySelector('.d2-hero-next');
        if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); triggerTrainSwap(state.activeIndex - 1, -1); });
        if (next) next.addEventListener('click', function (e) { e.stopPropagation(); triggerTrainSwap(state.activeIndex + 1, 1); });

        var ad = hero.querySelector('.d2-digital-ad'), swX0 = 0, swY0 = 0, swActive = false, swDidSwipe = false;
        ad.addEventListener('touchstart', function (ev) { if (!ev.touches || !ev.touches.length) return; swActive = true; swDidSwipe = false; swX0 = ev.touches[0].clientX; swY0 = ev.touches[0].clientY; }, { passive: true });
        ad.addEventListener('touchend', function (ev) {
            if (!swActive || !ev.changedTouches || !ev.changedTouches.length) return; swActive = false;
            var dx = ev.changedTouches[0].clientX - swX0, dy = ev.changedTouches[0].clientY - swY0;
            if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4 && state.slides.length > 1) {
                swDidSwipe = true; triggerTrainSwap(state.activeIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
                window.setTimeout(function () { swDidSwipe = false; }, 120);
            }
        }, { passive: true });
        ad.addEventListener('click', function (e) {
            if (swDidSwipe || e.target.closest('button')) return;
            var s = state.slides[state.activeIndex]; if (!s) return;
            var deck = state.slides.map(function (sl) { return { id: sl.detailsId, type: sl.itemType === 'Movie' ? 'Movie' : 'Series', title: sl.title, posterUrl: sl.backdropUrl }; });
            openQuickView(s.detailsId, s.itemType === 'Movie' ? 'Movie' : 'Series', deck, state.activeIndex);
        });
        hero.querySelectorAll('.d2-hero-dot').forEach(function (d) { d.addEventListener('click', function (e) { e.stopPropagation(); var i = parseInt(d.getAttribute('data-didx'), 10); if (!isNaN(i) && i !== state.activeIndex) triggerTrainSwap(i, i > state.activeIndex ? 1 : -1); }); });
        renderHeroContent(0); startHeroTimer();
        alignHeroTopGap(hero);
        window.setTimeout(function () { alignHeroTopGap(hero); }, 300);
    }

    /* --- Animated Ransom-Note Hover Wave Titles + Ep Hover Preview + Badges --- */
    function buildRansomHtml(text) {
        var idx = 0;
        var out = String(text || '').split(/\s+/).map(function (w) {
            var letters = '';
            for (var i = 0; i < w.length; i++) {
                var ch = w.charAt(i), cls = 'd2-blk d2-t' + (idx % 8) + ' d2-d' + (idx % 12);
                if (idx === 0) cls += ' d2-blk-acc'; else if (idx === 5 && /[A-Za-z]/.test(ch)) cls += ' d2-blk-inv';
                letters += '<span class="' + cls + '">' + escapeHtml(ch) + '</span>'; idx++;
            }
            return '<span class="d2-blk-word">' + letters + '</span>';
        }).join('<span class="d2-blk-sp"> </span>');
        return '<span class="d2-blk-wrap d2-blk-interactive">' + out + '</span>';
    }
    function enhanceTitles() {
        document.querySelectorAll('.homeSectionsContainer .section0 > .sectionTitle, .sectionTitleContainer .sectionTitle, .verticalSection:not(.section0) > .sectionTitle').forEach(function (el) {
            if (el.getAttribute('data-d2-blk') === '1' || el.querySelector('a,button,svg,input')) return;
            var raw = (el.textContent || '').trim();
            if (!raw || raw.length > 34 || !isAscii(raw)) { el.setAttribute('data-d2-blk', '1'); return; }
            el.innerHTML = buildRansomHtml(raw); el.setAttribute('data-d2-blk', '1');
            if (raw.toLowerCase() === 'continue watching') {
                var sp = document.createElement('span'); sp.innerHTML = buildMascotSvg().replace('<svg ', '<svg class="d2-cw-mascot" ');
                if (sp.firstChild) el.appendChild(sp.firstChild);
            }
        });
    }
    function deduplicateContinueWatching() {
        var cards = document.querySelectorAll('.homeSectionsContainer .section0 .card'); if (!cards.length) return;
        var groups = {}, order = [];
        cards.forEach(function (c) {
            var k = ((c.querySelector('.cardText-first') || {}).textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (!k) return; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(c);
        });
        order.forEach(function (k) {
            var list = groups[k]; if (list.length <= 1) return;
            var best = 0, bestEp = null;
            list.forEach(function (c, j) {
                var m = ((c.querySelector('.cardText-secondary') || {}).textContent || '').match(/S(\d+)\s*:?\s*E(\d+)/i);
                var p = m ? { s: parseInt(m[1], 10), e: parseInt(m[2], 10) } : null;
                if (p && (!bestEp || p.s > bestEp.s || (p.s === bestEp.s && p.e > bestEp.e))) { bestEp = p; best = j; }
            });
            list.forEach(function (c, j) { c.style.display = j === best ? '' : 'none'; });
        });
    }
    function attachEpisodeHoverPreview(card, itemId) {
        if (!card || !itemId || !isDesktopWidth() || card.getAttribute('data-d2-prev') === '1') return;
        var w = card.querySelector('.cardImageContainer'); if (!w) return;
        card.setAttribute('data-d2-prev', '1');
        var epTitle = ((card.querySelector('.cardText-secondary') || {}).textContent || '').replace(/\s+/g, ' ').trim();
        var prev = document.createElement('div'); prev.className = 'd2-ep-hover-preview';
        var scrim = document.createElement('div'); scrim.className = 'd2-ep-hover-scrim';
        scrim.innerHTML = '<span class="d2-ep-preview-tag">EP PREVIEW</span>' + (epTitle ? '<span class="d2-ep-preview-sub">' + escapeHtml(trimText(epTitle, 34)) + '</span>' : '');
        w.appendChild(prev);
        w.appendChild(scrim);
        var loaded = false;
        card.addEventListener('mouseenter', function () {
            if (!prev.style.backgroundImage && w.style.backgroundImage) {
                prev.style.backgroundImage = w.style.backgroundImage;
                prev.classList.add('is-loaded');
            }
            if (loaded) return; loaded = true;
            var url = getApiUrl('Items/' + itemId + '/Images/Primary', { maxWidth: 720, quality: 88 });
            var pre = new Image();
            pre.onload = function () { prev.style.backgroundImage = 'url(\'' + url.replace(/'/g, '%27') + '\')'; prev.classList.add('is-loaded'); };
            pre.src = url;
        });
    }
    function attachAllHorizontalPreviews() {
        if (!isDesktopWidth()) return;
        document.querySelectorAll('.backdropCard, .overflowBackdropCard').forEach(function (c) {
            var cid = c.getAttribute('data-id') || '';
            if (cid) attachEpisodeHoverPreview(c, cid);
        });
    }
    function enhanceHomeBadges() {
        if (!isHomePage() || !isApiReady() || state.badgeLoading) return;
        if (state.badgeCache && (Date.now() - state.badgeFetchedAt) < 60000) { paintBadges(state.badgeCache); return; }
        state.badgeLoading = true; var uid = getUserId();
        Promise.all([
            getJSON('Users/' + uid + '/Items/Resume', { Limit: 24, MediaTypes: 'Video', Fields: 'SeriesId,DateCreated' }).catch(function () { return null; }),
            getJSON('Shows/NextUp', { UserId: uid, Limit: 24, Fields: 'SeriesId,DateCreated' }).catch(function () { return null; })
        ]).then(function (res) {
            var rm = {}, nm = {};
            ((res[0] && res[0].Items) || []).forEach(function (it) { if (it && it.Id) { rm[it.Id] = it; if (it.SeriesId) state.epSeriesCache[it.Id] = it.SeriesId; } });
            ((res[1] && res[1].Items) || []).forEach(function (it) { if (it && it.Id) { nm[it.Id] = it; if (it.SeriesId) state.epSeriesCache[it.Id] = it.SeriesId; } });
            state.badgeCache = { rm: rm, nm: nm }; state.badgeFetchedAt = Date.now(); state.badgeLoading = false; paintBadges(state.badgeCache);
        }).catch(function () { state.badgeLoading = false; });
    }
    function paintBadges(data) {
        document.querySelectorAll('.homeSectionsContainer .section0 .card').forEach(function (c) {
            c.classList.add('d2-ep-focus-card');
            var w = c.querySelector('.cardImageContainer');
            if (w && !w.querySelector('.d2-card-badges')) {
                var b = document.createElement('div'); b.className = 'd2-card-badges';
                b.innerHTML = '<span class="d2-status-pill is-resume">' + ICONS.pillPlay + '<span>RESUME</span></span>'; w.appendChild(b);
            }
            var cid = c.getAttribute('data-id') || '';
            if (cid) attachEpisodeHoverPreview(c, cid);
        });
        document.querySelectorAll('.homeSectionsContainer .verticalSection:not(.section0)').forEach(function (sec) {
            if ((((sec.querySelector('.sectionTitle') || {}).textContent) || '').toLowerCase().replace(/\s+/g, ' ').indexOf('next up') === -1) return;
            sec.querySelectorAll('.card').forEach(function (c) {
                c.classList.add('d2-ep-focus-card');
                var w = c.querySelector('.cardImageContainer'), cid = c.getAttribute('data-id') || '', it = data.nm[cid];
                if (w && !w.querySelector('.d2-card-badges')) {
                    var b = document.createElement('div'); b.className = 'd2-card-badges';
                    b.innerHTML = (it && isRecentIso(it.DateCreated)) ? '<span class="d2-status-pill is-new">' + ICONS.pillSpark + '<span>NEW EP</span></span>' : '<span class="d2-status-pill is-next">' + ICONS.pillNext + '<span>NEXT</span></span>';
                    w.appendChild(b);
                }
                if (cid) attachEpisodeHoverPreview(c, cid);
            });
        });
        attachAllHorizontalPreviews();
    }

    /* --- Quick-View Modal: Adjacent Preloading + Full-Sheet Swipe + Railway Bumpers --- */
    function closeQuickView() {
        if (state.modalEl && state.modalEl.parentNode) state.modalEl.parentNode.removeChild(state.modalEl);
        state.modalEl = null; state.modalDeck = []; state.modalDeckIndex = -1; state.modalFromLucky = false; state.modalSuppressBackdrop = false;
        if (state.mascotScenario === 'popcorn-watch') setMascotScenario('patrol');
    }
    function pickDefaultSeasonId(seasons, nextUp) {
        if (!seasons || !seasons.length) return '';
        if (nextUp && nextUp.SeasonId) for (var i = 0; i < seasons.length; i++) if (seasons[i].Id === nextUp.SeasonId) return seasons[i].Id;
        for (var j = 0; j < seasons.length; j++) if (typeof seasons[j].IndexNumber === 'number' && seasons[j].IndexNumber >= 1) return seasons[j].Id;
        return seasons[0].Id;
    }
    function preloadUrls(urls) {
        urls.forEach(function (u) { if (u) { var im = new Image(); im.src = u; } });
    }
    function fetchModalData(itemId, itemType) {
        if (!itemId) return Promise.resolve(null);
        var cached = state.modalItemCache[itemId];
        if (cached && cached.data && (Date.now() - cached.at) < 180000) return Promise.resolve(cached.data);
        if (cached && cached.promise) return cached.promise;
        var uid = getUserId(), isMov = String(itemType || '').toLowerCase() === 'movie';
        var pr = Promise.all([
            getJSON('Users/' + uid + '/Items/' + itemId).catch(function () { return null; }),
            isMov ? Promise.resolve(null) : getJSON('Shows/' + itemId + '/Seasons', { UserId: uid, Fields: 'ImageTags' }).catch(function () { return null; }),
            isMov ? Promise.resolve(null) : getJSON('Shows/NextUp', { SeriesId: itemId, UserId: uid, Limit: 1 }).catch(function () { return null; })
        ]).then(function (res) {
            var item = res[0]; if (!item) return null;
            var seasons = (res[1] && res[1].Items) || [], nextUp = (res[2] && res[2].Items && res[2].Items[0]) || null;
            var activeSid = seasons.length ? pickDefaultSeasonId(seasons, nextUp) : '';
            var bgInfo = buildBackdropInfo(item), posterUrl = buildPosterUrl(item), logoUrl = buildLogoUrl(item);
            preloadUrls([bgInfo.url, posterUrl, logoUrl]);
            var epPr = item.Type === 'Series'
                ? getJSON('Shows/' + item.Id + '/Episodes', (activeSid ? { UserId: uid, Fields: 'Overview,UserData,RunTimeTicks,Path', SeasonId: activeSid } : { UserId: uid, Fields: 'Overview,UserData,RunTimeTicks,Path' })).catch(function () { return null; })
                : Promise.resolve(null);
            return epPr.then(function (epRes) {
                var eps = (epRes && epRes.Items) || [];
                var data = { item: item, seasons: seasons, nextUp: nextUp, activeSid: activeSid, episodes: eps };
                state.modalItemCache[itemId] = { at: Date.now(), data: data };
                return data;
            });
        }).catch(function () { delete state.modalItemCache[itemId]; return null; });
        state.modalItemCache[itemId] = { at: Date.now(), promise: pr };
        return pr;
    }
    function preloadModalIndex(idx) {
        if (!state.modalDeck || !state.modalDeck.length) return;
        var len = state.modalDeck.length, entry = state.modalDeck[((idx % len) + len) % len];
        if (entry && entry.id) fetchModalData(entry.id, entry.type);
    }
    function paintModalEpisodes(listEl, eps, nextUpId) {
        if (!eps || !eps.length) { listEl.innerHTML = '<div class="d2-search-empty">No episodes found for this season.</div>'; return; }
        listEl.innerHTML = eps.map(function (ep, i) {
            var thumb = buildEpisodeThumbUrl(ep), ud = ep.UserData || {};
            var pct = typeof ud.PlayedPercentage === 'number' ? Math.max(0, Math.min(100, Math.round(ud.PlayedPercentage))) : 0;
            var pos = typeof ud.PlaybackPositionTicks === 'number' ? ud.PlaybackPositionTicks : 0;
            var isNext = !!(nextUpId && ep.Id === nextUpId);
            return '<div class="d2-ep-row' + (isNext ? ' is-next-up' : '') + '" data-ep-id="' + escapeHtml(ep.Id) + '" data-pos="' + pos + '">' +
                '<div class="d2-ep-num">' + pad2(typeof ep.IndexNumber === 'number' ? ep.IndexNumber : i + 1) + '</div>' +
                '<div class="d2-ep-thumb"' + (thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '') + '>' +
                    (isNext ? '<span class="d2-ep-badge">NEXT UP</span>' : '') + (ud.Played ? '<span class="d2-ep-check">&#10003;</span>' : '') +
                    '<div class="d2-ep-play-overlay">&#9654;</div>' + (pct > 0 && !ud.Played ? '<div class="d2-ep-progress"><div class="d2-ep-progress-bar" style="width:' + pct + '%"></div></div>' : '') +
                '</div>' +
                '<div class="d2-ep-info"><div class="d2-ep-title-line"><div class="d2-ep-title">' + escapeHtml(ep.Name || ('Episode ' + (i + 1))) + (hasBdFlag(ep) ? ' <span class="d2-meta-pill d2-meta-bd">BD</span>' : '') + '</div><span class="d2-ep-runtime">' + escapeHtml(formatRuntime(ep.RunTimeTicks)) + '</span></div>' + (ep.Overview ? '<p class="d2-ep-desc">' + escapeHtml(ep.Overview) + '</p>' : '') + '</div>' +
                '<button type="button" class="d2-ep-info-btn" data-ep-page="' + escapeHtml(ep.Id) + '" title="Episode details page" aria-label="Open episode details page">i</button></div>';
        }).join('');
        listEl.querySelectorAll('.d2-ep-row').forEach(function (row) {
            row.addEventListener('click', function (ev) { if (ev.target.closest('.d2-ep-info-btn')) return; playItem(row.getAttribute('data-ep-id'), { type: 'Episode', positionTicks: parseInt(row.getAttribute('data-pos') || '0', 10) }); });
        });
        listEl.querySelectorAll('.d2-ep-info-btn').forEach(function (btn) {
            btn.addEventListener('click', function (ev) { ev.stopPropagation(); var id = btn.getAttribute('data-ep-page'); closeQuickView(); navigateToDetails(id, '&p5ep=1'); });
        });
    }
    function updateDeckChrome() {
        if (!state.modalEl) return;
        var len = state.modalDeck.length, idx = state.modalDeckIndex;
        var cnt = state.modalEl.querySelector('.d2-qv-counter'), prev = state.modalEl.querySelector('.d2-deck-prev'), next = state.modalEl.querySelector('.d2-deck-next');
        var pp = state.modalEl.querySelector('.d2-deck-peek-prev'), np = state.modalEl.querySelector('.d2-deck-peek-next');
        if (len > 1 && idx >= 0) {
            if (cnt) { cnt.textContent = (idx + 1) + ' / ' + len; cnt.style.display = ''; }
            var p = state.modalDeck[(idx - 1 + len) % len], n = state.modalDeck[(idx + 1) % len];
            if (prev) { prev.classList.remove('is-hidden'); prev.title = p.title || 'Previous'; }
            if (next) { next.classList.remove('is-hidden'); next.title = n.title || 'Next'; }
            if (pp) pp.style.backgroundImage = p.posterUrl ? ('url(\'' + p.posterUrl.replace(/'/g, '%27') + '\')') : 'none';
            if (np) np.style.backgroundImage = n.posterUrl ? ('url(\'' + n.posterUrl.replace(/'/g, '%27') + '\')') : 'none';
        } else {
            if (cnt) cnt.style.display = 'none';
            if (prev) prev.classList.add('is-hidden'); if (next) next.classList.add('is-hidden');
            if (pp) pp.style.opacity = '0'; if (np) np.style.opacity = '0';
        }
    }
    function renderModalData(data, token) {
        if (!state.modalEl || token !== state.modalReqToken) return;
        var hero = state.modalEl.querySelector('.d2-qv-hero'), body = state.modalEl.querySelector('.d2-qv-body');
        if (!data || !data.item) { if (body) body.innerHTML = '<div class="d2-search-empty" style="padding-top:96px;">Could not load details.</div>'; return; }
        var item = data.item, seasons = data.seasons, nextUp = data.nextUp, nextUpId = nextUp ? nextUp.Id : '', activeSid = data.activeSid;
        var bgInfo = buildBackdropInfo(item);
        if (hero && bgInfo.url) {
            hero.style.backgroundImage = 'url(\'' + bgInfo.url.replace(/'/g, '%27') + '\')';
            hero.classList.toggle('is-poster-fallback', bgInfo.isFallback);
            hero.innerHTML = bgInfo.isFallback ? ('<div class="d2-qv-poster-art" style="background-image:url(\'' + bgInfo.url.replace(/'/g, '%27') + '\')"></div>') : '';
        }
        var posterUrl = buildPosterUrl(item), logoUrl = buildLogoUrl(item), ud = item.UserData || {};
        var playId = nextUp ? nextUp.Id : item.Id, playType = nextUp ? 'Episode' : item.Type;
        var playTicks = (nextUp && nextUp.UserData && nextUp.UserData.PlaybackPositionTicks) || ud.PlaybackPositionTicks || 0;
        var meta = [];
        if (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) meta.push('<span class="d2-meta-star">★ ' + item.CommunityRating.toFixed(1) + '</span>');
        if (item.ProductionYear) meta.push('<span>' + escapeHtml(String(item.ProductionYear)) + '</span>');
        if (item.OfficialRating) meta.push('<span class="d2-meta-pill">' + escapeHtml(item.OfficialRating) + '</span>');
        if (hasBdFlag(item)) meta.push('<span class="d2-meta-pill d2-meta-bd">BD</span>');
        (item.Genres || []).slice(0, 3).forEach(function (g) { meta.push('<span class="d2-meta-pill">' + escapeHtml(g) + '</span>'); });

        var luckyBar = state.modalFromLucky
            ? '<div class="d2-lucky-filters"><button type="button" class="d2-lucky-pill' + (state.luckyFilter === 'all' ? ' is-active' : '') + '" data-lf="all">All</button><button type="button" class="d2-lucky-pill' + (state.luckyFilter === 'anime' ? ' is-active' : '') + '" data-lf="anime">Anime</button><button type="button" class="d2-lucky-pill' + (state.luckyFilter === 'movies' ? ' is-active' : '') + '" data-lf="movies">Movies</button><button type="button" class="d2-lucky-pill d2-lucky-reroll">Re-roll Lucky</button></div>' : '';
        var epHtml = item.Type === 'Series' ? '<div class="d2-qv-episodes"><div class="d2-qv-ep-head"><div>' + buildRansomHtml('EPISODES') + '</div><div class="d2-season-tabs">' + (seasons.length > 1 ? seasons.map(function (sn) { return '<button type="button" class="d2-season-tab' + (sn.Id === activeSid ? ' is-active' : '') + '" data-sid="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>'; }).join('') : '') + '</div></div><div class="d2-qv-ep-list"></div></div>' : '';

        body.innerHTML =
            '<div class="d2-qv-top-row"><div class="d2-qv-poster"' + (posterUrl ? (' style="background-image:url(\'' + posterUrl.replace(/'/g, '%27') + '\')"') : '') + '></div><div class="d2-qv-info">' +
                (logoUrl ? '<img class="d2-qv-logo" src="' + escapeHtml(logoUrl) + '" alt="' + escapeHtml(item.Name || '') + '" /><h2 class="d2-qv-title" style="display:none;">' + escapeHtml(item.Name || '') + '</h2>' : '<h2 class="d2-qv-title">' + escapeHtml(item.Name || '') + '</h2>') +
                '<div class="d2-qv-meta">' + meta.join('') + '</div>' +
                '<div class="d2-qv-actions"><button type="button" class="d2-btn d2-btn-primary d2-qv-play">' + ICONS.play + '<span>' + (playTicks > 0 ? 'Resume' : (nextUp ? 'Play Next' : 'Play')) + '</span></button><button type="button" class="d2-btn d2-btn-glass d2-btn-icon d2-qv-fav' + (ud.IsFavorite ? ' is-fav' : '') + '" aria-label="Favorite">' + (ud.IsFavorite ? ICONS.fav : ICONS.favOutline) + '</button><button type="button" class="d2-btn d2-btn-glass d2-qv-open-page" title="Open full page">' + ICONS.ext + '<span>' + (item.Type === 'Movie' ? 'Details' : 'Series Page') + '</span></button></div>' +
            '</div></div>' + luckyBar +
            (item.Overview ? '<p class="d2-qv-overview">' + escapeHtml(item.Overview) + '</p>' : '') +
            (state.modalDeck.length > 1 ? (isDesktopWidth()
                ? '<div class="d2-qv-swipe-hint"><span class="d2-kbd">&larr;</span><span class="d2-kbd">&rarr;</span><span>Switch show or drag card</span><span class="d2-qv-hint-sep">&middot;</span><span class="d2-kbd">Esc</span><span>Close</span></div>'
                : '<div class="d2-qv-swipe-hint"><span>&larr; Swipe left or right anywhere to switch shows &rarr;</span></div>') : '') + epHtml;

        var mLogo = body.querySelector('.d2-qv-logo'); if (mLogo) { mLogo.onerror = function () { mLogo.style.display = 'none'; var h = body.querySelector('.d2-qv-title'); if (h) h.style.display = ''; }; detectDarkLogo(mLogo); }
        body.querySelector('.d2-qv-play').addEventListener('click', function () { playItem(playId, { type: playType, positionTicks: playTicks }); });
        var favBtn = body.querySelector('.d2-qv-fav'), fState = { v: !!ud.IsFavorite };
        favBtn.addEventListener('click', function () { toggleFavorite(item.Id, fState.v, favBtn, function (nv) { fState.v = nv; }); });
        body.querySelector('.d2-qv-open-page').addEventListener('click', function () { closeQuickView(); navigateToDetails(item.Id); });
        var ov = body.querySelector('.d2-qv-overview'); if (ov) ov.addEventListener('click', function () { ov.classList.toggle('is-expanded'); });
        body.querySelectorAll('.d2-lucky-pill[data-lf]').forEach(function (lp) { lp.addEventListener('click', function () { pickLuckyAndOpen(lp.getAttribute('data-lf')); }); });
        var rr = body.querySelector('.d2-lucky-reroll'); if (rr) rr.addEventListener('click', function () { pickLuckyAndOpen(); });
        if (item.Type === 'Series') {
            var listEl = body.querySelector('.d2-qv-ep-list');
            paintModalEpisodes(listEl, data.episodes || [], nextUpId);
            var tBtns = body.querySelectorAll('.d2-season-tab');
            tBtns.forEach(function (tb) {
                tb.addEventListener('click', function () {
                    tBtns.forEach(function (x) { x.classList.toggle('is-active', x === tb); });
                    listEl.innerHTML = '<div class="d2-search-empty">Loading episodes...</div>';
                    getJSON('Shows/' + item.Id + '/Episodes', { UserId: getUserId(), Fields: 'Overview,UserData,RunTimeTicks,Path', SeasonId: tb.getAttribute('data-sid') }).then(function (r) { if (state.modalEl && token === state.modalReqToken) paintModalEpisodes(listEl, (r && r.Items) || [], nextUpId); });
                });
            });
        }
        /* Preload adjacent shows immediately for instant swiping! */
        if (state.modalDeck.length > 1) {
            preloadModalIndex(state.modalDeckIndex + 1);
            preloadModalIndex(state.modalDeckIndex - 1);
        }
    }
    function loadModalItem(itemId, itemType) {
        if (!state.modalEl) return;
        var token = ++state.modalReqToken;
        var cached = state.modalItemCache[itemId];
        if (cached && cached.data && (Date.now() - cached.at) < 180000) {
            renderModalData(cached.data, token);
            return;
        }
        var hero = state.modalEl.querySelector('.d2-qv-hero'), body = state.modalEl.querySelector('.d2-qv-body');
        if (hero) { hero.style.backgroundImage = 'none'; hero.classList.remove('is-poster-fallback'); hero.innerHTML = ''; }
        if (body) body.innerHTML = '<div class="d2-search-empty" style="padding-top:96px;">Loading...</div>';
        fetchModalData(itemId, itemType).then(function (data) { renderModalData(data, token); });
    }
    function stepModalDeck(dir) {
        if (!state.modalEl || state.modalDeck.length <= 1) return;
        var sheet = state.modalEl.querySelector('.d2-qv-sheet'), len = state.modalDeck.length;
        state.modalDeckIndex = (state.modalDeckIndex + dir + len) % len;
        var t = state.modalDeck[state.modalDeckIndex]; updateDeckChrome();
        if (sheet) {
            sheet.classList.add(dir > 0 ? 'is-exit-left' : 'is-exit-right');
            window.setTimeout(function () { sheet.classList.remove('is-exit-left', 'is-exit-right'); sheet.scrollTop = 0; loadModalItem(t.id, t.type); }, 150);
        } else loadModalItem(t.id, t.type);
    }
    function triggerRailBumper(sheet, side) {
        if (Date.now() < state.modalRailCoolUntil || isReducedMotion()) return;
        state.modalRailCoolUntil = Date.now() + 420;
        var cls = side === 'top' ? 'd2-rail-hit-top' : 'd2-rail-hit-bottom';
        sheet.classList.remove('d2-rail-hit-top', 'd2-rail-hit-bottom');
        void sheet.offsetWidth;
        sheet.classList.add(cls);
        window.setTimeout(function () { sheet.classList.remove(cls); }, 440);
    }
    function openQuickView(itemId, itemType, deckItems, deckIdx, fromLucky) {
        if (!itemId || !isApiReady() || isVideoPage()) return;
        closeQuickView(); closeCatDropdown();
        state.modalDeck = Array.isArray(deckItems) && deckItems.length ? deckItems : [{ id: itemId, type: itemType || 'Series', title: '' }];
        state.modalDeckIndex = (typeof deckIdx === 'number' && deckIdx >= 0 && deckIdx < state.modalDeck.length) ? deckIdx : 0;
        state.modalFromLucky = !!fromLucky;

        var bd = document.createElement('div'); bd.id = 'd2-quickview-backdrop';
        bd.innerHTML =
            '<div class="d2-deck-stage">' +
                '<div class="d2-deck-peek d2-deck-peek-prev"></div>' +
                '<button type="button" class="d2-deck-arrow d2-deck-prev" aria-label="Previous">&#8249;</button>' +
                '<div class="d2-qv-sheet" role="dialog" aria-modal="true">' +
                    '<div class="d2-rail-bumper d2-rail-bumper-top" aria-hidden="true"></div>' +
                    '<div class="d2-qv-topbar"><span class="d2-qv-counter"></span><button type="button" class="d2-qv-close" aria-label="Close">&times;</button></div>' +
                    '<div class="d2-qv-hero"></div>' +
                    '<div class="d2-qv-body"></div>' +
                    '<div class="d2-rail-bumper d2-rail-bumper-bottom" aria-hidden="true"></div>' +
                '</div>' +
                '<button type="button" class="d2-deck-arrow d2-deck-next" aria-label="Next">&#8250;</button>' +
                '<div class="d2-deck-peek d2-deck-peek-next"></div>' +
            '</div>';
        document.body.appendChild(bd); state.modalEl = bd;
        setMascotScenario('popcorn-watch'); updateDeckChrome();

        /* Backdrop click NEVER closes after a hard swipe release! */
        bd.addEventListener('click', function (ev) {
            if (state.modalSuppressBackdrop) return;
            if (ev.target === bd || ev.target.classList.contains('d2-deck-stage')) closeQuickView();
        });
        bd.querySelector('.d2-qv-close').addEventListener('click', closeQuickView);
        bd.querySelector('.d2-deck-prev').addEventListener('click', function () { stepModalDeck(-1); });
        bd.querySelector('.d2-deck-next').addEventListener('click', function () { stepModalDeck(1); });

        /* Full-Sheet Axis-Locked Swipe + Clamped Rubber-Band Resistance */
        var sheet = bd.querySelector('.d2-qv-sheet');
        var swActive = false, swMode = '', x0 = 0, y0 = 0, dx = 0;
        sheet.addEventListener('pointerdown', function (ev) {
            if (state.modalDeck.length <= 1 || ev.target.closest('button, input, a')) return;
            swActive = true; swMode = ''; x0 = ev.clientX; y0 = ev.clientY; dx = 0;
        });
        window.addEventListener('pointermove', function (ev) {
            if (!swActive || !state.modalEl) return;
            var cdx = ev.clientX - x0, cdy = ev.clientY - y0;
            if (!swMode && (Math.abs(cdx) > 14 || Math.abs(cdy) > 14)) {
                if (Math.abs(cdx) > Math.abs(cdy) * 1.35) {
                    swMode = 'h';
                    state.modalSuppressBackdrop = true;
                    sheet.classList.add('is-dragging');
                    clearSelection();
                } else {
                    swMode = 'v';
                }
            }
            if (swMode === 'h') {
                dx = cdx; clearSelection();
                var clamped = Math.max(-190, Math.min(190, dx * 0.48));
                sheet.style.transform = 'translateX(' + clamped + 'px) rotate(' + (clamped * 0.022) + 'deg)';
            }
        });
        function endSwipe() {
            if (!swActive) return;
            var wasH = swMode === 'h', finalDX = dx;
            swActive = false; swMode = ''; dx = 0;
            if (wasH) {
                sheet.classList.remove('is-dragging'); sheet.style.transform = '';
                if (Math.abs(finalDX) > 64) stepModalDeck(finalDX < 0 ? 1 : -1);
                window.setTimeout(function () { state.modalSuppressBackdrop = false; }, 260);
            }
        }
        window.addEventListener('pointerup', endSwipe);
        window.addEventListener('pointercancel', endSwipe);

        /* Railway Bumper Scroll-Boundary Animation */
        sheet.addEventListener('wheel', function (ev) {
            if (sheet.scrollTop <= 1 && ev.deltaY < -8) triggerRailBumper(sheet, 'top');
            else if (sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 2 && ev.deltaY > 8) triggerRailBumper(sheet, 'bottom');
        }, { passive: true });
        var touchY0 = 0;
        sheet.addEventListener('touchstart', function (ev) { if (ev.touches && ev.touches.length) touchY0 = ev.touches[0].clientY; }, { passive: true });
        sheet.addEventListener('touchmove', function (ev) {
            if (!ev.touches || !ev.touches.length) return;
            var dy = ev.touches[0].clientY - touchY0;
            if (sheet.scrollTop <= 1 && dy > 24) triggerRailBumper(sheet, 'top');
            else if (sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 2 && dy < -24) triggerRailBumper(sheet, 'bottom');
        }, { passive: true });

        if (!state.modalKeyBound) {
            state.modalKeyBound = true;
            document.addEventListener('keydown', function (ev) {
                if (!state.modalEl) return;
                if (ev.key === 'ArrowRight') stepModalDeck(1);
                else if (ev.key === 'ArrowLeft') stepModalDeck(-1);
            });
        }
        loadModalItem(itemId, itemType);
    }

    /* --- Universal Card Click Interceptor (Bounded Relevant Deck <= 12) --- */
    function initCardInterceptor() {
        if (state.cardInterceptBound) return;
        state.cardInterceptBound = true;
        document.addEventListener('click', function (ev) {
            if (isVideoPage() || isDashboardRoute()) return;
            var node = ev.target, card = null;
            while (node && node !== document.body && node !== document) {
                if (node.id === 'itemDetailPage' || node.id === 'd2-quickview-backdrop' || node.id === 'd2-island-shell' || node.id === 'd2-mobile-cat-sheet' || node.id === 'd2-mobile-search' || node.id === 'd2-osd-ep-drawer') return;
                if (node.classList && (node.classList.contains('cardOverlayFab-primary') || node.classList.contains('btnCardOptions') || node.classList.contains('d2-play-bridge'))) return;
                var tag = (node.tagName || '').toUpperCase();
                if (tag === 'EMBY-PLAYSTATEBUTTON' || tag === 'EMBY-RATINGBUTTON') return;
                if (!card && node.classList && node.classList.contains('card')) {
                    var ct = node.getAttribute('data-type') || '';
                    if (ct === 'Series' || ct === 'Movie' || ct === 'Episode' || ct === 'Season' || (!ct && node.querySelector('a[href*="details?id="]'))) card = node;
                }
                node = node.parentNode;
            }
            if (!card) return;
            var cType = card.getAttribute('data-type') || 'Series';
            var itemId = card.getAttribute('data-id') || extractIdFromHref((card.querySelector('a[href*="details?id="]') || {}).href || '');
            if (!itemId) return;
            ev.preventDefault(); ev.stopPropagation(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();

            var parentList = card.closest('.itemsContainer') || card.parentNode, siblings = parentList ? parentList.querySelectorAll('.card') : [];
            var rawDeck = [], seen = {}, clickedIdx = 0;
            for (var i = 0; i < siblings.length; i++) {
                var sc = siblings[i]; if (sc.style.display === 'none') continue;
                var sid = sc.getAttribute('data-id') || '', st = sc.getAttribute('data-type') || 'Series';
                if (!sid) continue;
                if (st === 'Episode' || st === 'Season') { sid = state.epSeriesCache[sid] || sid; st = 'Series'; }
                if (seen[sid]) continue; seen[sid] = true;
                var imgEl = sc.querySelector('.cardImageContainer');
                var bgMatch = imgEl ? (imgEl.style.backgroundImage || '').match(/url\(["']?([^"')]+)["']?\)/i) : null;
                var posterUrl = bgMatch ? bgMatch[1] : '';
                if (sc === card) clickedIdx = rawDeck.length;
                rawDeck.push({ id: sid, type: st, title: ((sc.querySelector('.cardText-first') || {}).textContent || '').trim(), posterUrl: posterUrl });
            }
            var deck = rawDeck, activeIdx = clickedIdx;
            if (rawDeck.length > DECK_MAX) {
                var start = Math.max(0, Math.min(rawDeck.length - DECK_MAX, clickedIdx - 4));
                deck = rawDeck.slice(start, start + DECK_MAX); activeIdx = clickedIdx - start;
            }
            if (cType === 'Episode' || cType === 'Season') {
                var mapped = state.epSeriesCache[itemId]; if (mapped) { openQuickView(mapped, 'Series', deck, activeIdx); return; }
                getJSON('Users/' + getUserId() + '/Items/' + itemId).then(function (it) {
                    var tid = (it && it.SeriesId) ? it.SeriesId : itemId;
                    if (it && it.SeriesId) state.epSeriesCache[itemId] = it.SeriesId;
                    openQuickView(tid, (it && it.SeriesId) ? 'Series' : (it ? it.Type : 'Episode'), deck, activeIdx);
                }).catch(function () { openQuickView(itemId, 'Series', deck, activeIdx); });
                return;
            }
            openQuickView(itemId, cType, deck, activeIdx);
        }, true);
    }

    /* --- Authentic Tall Portrait P5R Arcana Tarot Deck (`My Media`) --- */
    function fetchLibraryShowcase(views) {
        if (state.libShowcasePromise) return state.libShowcasePromise;
        var uid = getUserId();
        state.libShowcasePromise = Promise.all(views.map(function (lib) {
            return getJSON('Users/' + uid + '/Items', { ParentId: lib.id, IncludeItemTypes: isMovieLib(lib) ? 'Movie' : 'Series', Recursive: true, SortBy: 'DateCreated,CommunityRating', SortOrder: 'Descending', Limit: 4, Fields: 'ImageTags,BackdropImageTags' }).then(function (res) {
                var items = (res && res.Items) || [], total = (res && typeof res.TotalRecordCount === 'number') ? res.TotalRecordCount : items.length;
                var f = items[0] ? (buildPosterUrl(items[0]) || buildBackdropInfo(items[0]).url) : '';
                var bi = items[1] || items[0], b = bi ? (buildBackdropInfo(bi).url || buildPosterUrl(bi)) : f;
                state.libShowcase[lib.id] = { count: total, unit: isMovieLib(lib) ? 'Films' : 'Series', frontArt: f, backArt: b, backTitle: bi ? bi.Name : lib.name };
            }).catch(function () { state.libShowcase[lib.id] = { count: 0, unit: 'Items', frontArt: '', backArt: '', backTitle: lib.name }; });
        }));
        return state.libShowcasePromise;
    }
    function syncMyMediaFlipDeck() {
        if (!isHomePage() || !isApiReady()) return;
        var sections = document.querySelectorAll('.homeSectionsContainer .verticalSection'), targetSec = null;
        for (var i = 0; i < sections.length; i++) if ((((sections[i].querySelector('.sectionTitle') || {}).textContent) || '').replace(/\s+/g, '').toLowerCase().indexOf('mymedia') !== -1) { targetSec = sections[i]; break; }
        if (!targetSec || targetSec.querySelector('.d2-flip-deck')) return;
        ensureViews().then(function () {
            if (!state.viewsOrder.length) return;
            fetchLibraryShowcase(state.viewsOrder).then(function () {
                if (!isHomePage() || targetSec.querySelector('.d2-flip-deck')) return;
                var deck = document.createElement('div'); deck.className = 'd2-flip-deck';
                deck.innerHTML = state.viewsOrder.map(function (lib, idx) {
                    var sc = state.libShowcase[lib.id] || {}, num = ROMAN[idx] || String(idx + 1), arcana = ARCANA_NAMES[idx] || 'ARCANA';
                    var metaTxt = arcana + (sc.count ? (' · ' + sc.count + ' ' + sc.unit) : '');
                    return '<button type="button" class="d2-flip-card" data-lib-hash="' + escapeHtml(getLibraryHash(lib)) + '">' +
                        '<div class="d2-flip-inner">' +
                            '<div class="d2-flip-face d2-tarot-front">' +
                                '<div class="d2-tarot-top-crest"><span class="d2-tarot-line"></span><span class="d2-tarot-roman">' + num + '</span><span class="d2-tarot-line"></span></div>' +
                                '<div class="d2-tarot-art-win"><div class="d2-tarot-art-img"' + (sc.frontArt ? (' style="background-image:url(\'' + sc.frontArt.replace(/'/g, '%27') + '\')"') : '') + '></div><div class="d2-tarot-duotone"></div><span class="d2-tarot-corner d2-tarot-corner-tl"></span><span class="d2-tarot-corner d2-tarot-corner-br"></span></div>' +
                                '<div class="d2-tarot-foot"><div class="d2-tarot-title">' + escapeHtml(lib.name) + '</div><div class="d2-tarot-count">' + escapeHtml(metaTxt) + '</div></div>' +
                            '</div>' +
                            '<div class="d2-flip-face d2-tarot-back">' +
                                '<div class="d2-tarot-back-head">' + num + ' &middot; ' + escapeHtml(lib.name.toUpperCase()) + '</div>' +
                                '<div class="d2-tarot-back-preview"' + (sc.backArt ? (' style="background-image:url(\'' + sc.backArt.replace(/'/g, '%27') + '\')"') : '') + '></div>' +
                                '<div class="d2-tarot-back-copy"><div class="d2-tarot-back-sub">' + escapeHtml(sc.backTitle ? trimText(sc.backTitle, 26) : lib.name) + '</div><span class="d2-tarot-enter">ENTER &rarr;</span></div>' +
                            '</div>' +
                        '</div></button>';
                }).join('');
                targetSec.classList.add('d2-my-media-replaced'); targetSec.appendChild(deck);
                deck.querySelectorAll('.d2-flip-card').forEach(function (c) {
                    c.addEventListener('click', function () { window.location.hash = c.getAttribute('data-lib-hash'); });
                    c.addEventListener('mouseenter', function () { c.setAttribute('data-hover', '1'); });
                    c.addEventListener('mouseleave', function () { c.removeAttribute('data-hover'); });
                });
                if (!state.flipTimer && !isReducedMotion()) {
                    state.flipTimer = window.setInterval(function () {
                        if (document.hidden || state.modalEl) return;
                        var cards = document.querySelectorAll('.d2-flip-deck .d2-flip-card'); if (!cards.length) return;
                        var t = cards[state.flipCursor++ % cards.length];
                        if (t && t.getAttribute('data-hover') !== '1') t.classList.toggle('is-flipped');
                    }, 3600);
                }
            });
        });
    }

    /* --- Streamlined "At-a-Glance" Detail Page --- */
    function removeDetailEnhancements() {
        document.querySelectorAll('.d2-detail-backdrop, .d2-episodes-panel, .d2-detail-logo-wrap, .d2-detail-stats, .d2-more-info-btn, .d2-cast-inline').forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
        document.querySelectorAll('.d2-has-detail-logo, .d2-details-expanded, .d2-has-inline-episodes, .d2-has-inline-cast').forEach(function (el) { el.classList.remove('d2-has-detail-logo', 'd2-details-expanded', 'd2-has-inline-episodes', 'd2-has-inline-cast'); });
        state.currentDetailId = '';
    }
    function swapDetailPoster(dp, seasonObj, fallbackUrl) {
        var url = (seasonObj && seasonObj.ImageTags && seasonObj.ImageTags.Primary) ? buildPosterUrl(seasonObj) : fallbackUrl;
        if (!url) return;
        dp.querySelectorAll('.detailImageContainer .cardImageContainer').forEach(function (img) {
            img.style.backgroundImage = 'url(\'' + url.replace(/'/g, '%27') + '\')';
        });
    }
    function paintDetailEpisodes(panel, eps, nextUpId) {
        var strip = panel.querySelector('.d2-ep-strip'); if (!strip) return;
        if (!eps || !eps.length) { strip.innerHTML = '<div class="d2-search-empty">No episodes found for this season.</div>'; return; }
        var nextIdx = -1;
        strip.innerHTML = eps.map(function (ep, i) {
            var thumb = buildEpisodeThumbUrl(ep), ud = ep.UserData || {};
            var pct = typeof ud.PlayedPercentage === 'number' ? Math.max(0, Math.min(100, Math.round(ud.PlayedPercentage))) : 0;
            var pos = typeof ud.PlaybackPositionTicks === 'number' ? ud.PlaybackPositionTicks : 0;
            var isNext = !!(nextUpId && ep.Id === nextUpId); if (isNext) nextIdx = i;
            var numLabel = typeof ep.IndexNumber === 'number' ? ('EP ' + pad2(ep.IndexNumber)) : ('EP ' + pad2(i + 1));
            var rt = formatRuntime(ep.RunTimeTicks);
            return '<div class="d2-ep-card' + (isNext ? ' is-next-up' : '') + '" data-ep-id="' + escapeHtml(ep.Id) + '" data-pos="' + pos + '">' +
                '<div class="d2-ep-card-thumb"' + (thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '') + '>' +
                    '<span class="d2-ep-card-num">' + numLabel + '</span>' + (isNext ? '<span class="d2-ep-card-next">NEXT UP</span>' : '') +
                    (ud.Played ? '<span class="d2-ep-check" style="right:36px;">&#10003;</span>' : '') + (rt ? '<span class="d2-ep-card-rt">' + rt + '</span>' : '') +
                    '<button type="button" class="d2-ep-card-more" data-ep-page="' + escapeHtml(ep.Id) + '" title="Episode details" aria-label="Open episode details page">i</button>' +
                    (pct > 0 && !ud.Played ? '<div class="d2-ep-progress"><div class="d2-ep-progress-bar" style="width:' + pct + '%"></div></div>' : '') +
                '</div><div class="d2-ep-card-meta"><div class="d2-ep-card-title">' + escapeHtml(ep.Name || numLabel) + '</div>' + (ep.Overview ? '<div class="d2-ep-card-desc">' + escapeHtml(ep.Overview) + '</div>' : '') + '</div></div>';
        }).join('');
        var cards = strip.querySelectorAll('.d2-ep-card');
        if (nextIdx > 0 && cards[nextIdx]) strip.scrollLeft = Math.max(0, cards[nextIdx].offsetLeft - 16);
        cards.forEach(function (c) { c.addEventListener('click', function (ev) { if (ev.target.closest('.d2-ep-card-more')) return; playItem(c.getAttribute('data-ep-id'), { type: 'Episode', positionTicks: parseInt(c.getAttribute('data-pos') || '0', 10) }); }); });
        strip.querySelectorAll('.d2-ep-card-more').forEach(function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); navigateToDetails(b.getAttribute('data-ep-page'), '&p5ep=1'); }); });
    }
    function syncDetailPage() {
        var dp = document.querySelector('#itemDetailPage:not(.hide)');
        if (!dp || !isApiReady()) { if (state.currentDetailId) removeDetailEnhancements(); document.body.classList.remove('d2-allow-backdrop'); return; }
        var itemId = getQueryParam('id'); if (!itemId) return;
        if (state.currentDetailId === itemId && dp.querySelector('.d2-detail-backdrop')) return;
        removeDetailEnhancements(); state.currentDetailId = itemId;
        var uid = getUserId();
        getJSON('Users/' + uid + '/Items/' + itemId).then(function (item) {
            if (!item || state.currentDetailId !== itemId) return;
            if (item.Type === 'Episode' && item.SeriesId && getQueryParam('p5ep') !== '1' && state.lastBouncedEpId !== itemId) {
                state.lastBouncedEpId = itemId; state.epSeriesCache[itemId] = item.SeriesId; state.currentDetailId = '';
                navigateToDetails(item.SeriesId); return;
            }
            if (item.Type !== 'Episode') state.lastBouncedEpId = '';
            var activeDp = document.querySelector('#itemDetailPage:not(.hide)'); if (!activeDp) return;
            var bg = buildBackdropInfo(item);
            if (bg.url) { var bd = document.createElement('div'); bd.className = 'd2-detail-backdrop'; bd.style.backgroundImage = 'url(\'' + bg.url.replace(/'/g, '%27') + '\')'; activeDp.insertBefore(bd, activeDp.firstChild); }
            var infoWrap = activeDp.querySelector('.infoWrapper');
            if (infoWrap) {
                var logoUrl = buildLogoUrl(item);
                if (logoUrl) {
                    var lw = document.createElement('div'); lw.className = 'd2-detail-logo-wrap';
                    var li = document.createElement('img'); li.className = 'd2-detail-logo'; li.alt = item.Name || '';
                    li.onload = function () { infoWrap.classList.add('d2-has-detail-logo'); };
                    li.onerror = function () { if (lw.parentNode) lw.parentNode.removeChild(lw); };
                    detectDarkLogo(li);
                    li.src = logoUrl; lw.appendChild(li);
                    infoWrap.insertBefore(lw, infoWrap.querySelector('.nameContainer') || infoWrap.firstChild);
                }
                var stats = [];
                if (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) stats.push('<span class="d2-stat-pill is-star">★ ' + item.CommunityRating.toFixed(1) + '</span>');
                if (item.ProductionYear) stats.push('<span class="d2-stat-pill">' + escapeHtml(String(item.ProductionYear)) + '</span>');
                if (item.OfficialRating) stats.push('<span class="d2-stat-pill">' + escapeHtml(item.OfficialRating) + '</span>');
                if (item.Type === 'Series' && item.ChildCount) stats.push('<span class="d2-stat-pill">' + item.ChildCount + (item.ChildCount === 1 ? ' Season' : ' Seasons') + '</span>');
                if (item.RunTimeTicks && item.Type === 'Movie') stats.push('<span class="d2-stat-pill">' + formatRuntime(item.RunTimeTicks) + '</span>');
                if (hasBdFlag(item)) stats.push('<span class="d2-stat-pill is-bd">BD</span>');
                (item.Genres || []).slice(0, 3).forEach(function (g) { stats.push('<span class="d2-stat-pill">' + escapeHtml(g) + '</span>'); });
                if (stats.length) { var stEl = document.createElement('div'); stEl.className = 'd2-detail-stats'; stEl.innerHTML = stats.join(''); infoWrap.appendChild(stEl); }
            }
            var secContent = activeDp.querySelector('.detailSectionContent');
            if (secContent) {
                var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'd2-more-info-btn'; btn.innerHTML = 'Cast &amp; Details &#9662;';
                btn.addEventListener('click', function () { var ex = activeDp.classList.toggle('d2-details-expanded'); btn.innerHTML = ex ? 'Hide Details &#9652;' : 'Cast &amp; Details &#9662;'; });
                var ov = secContent.querySelector('.overview'); if (ov && ov.nextSibling) secContent.insertBefore(btn, ov.nextSibling); else secContent.appendChild(btn);
                var people = item.People || [];
                if (people.length) {
                    var castWrap = document.createElement('div'); castWrap.className = 'd2-cast-inline';
                    castWrap.innerHTML = '<div class="d2-cast-label">Cast &amp; Staff</div><div class="d2-cast-chips">' +
                        people.slice(0, 14).map(function (p, i) { var img = buildPersonImgUrl(p); return '<div class="d2-cast-chip' + (i >= 3 ? ' is-extra' : '') + '"><div class="d2-cast-avatar"' + (img ? (' style="background-image:url(\'' + img.replace(/'/g, '%27') + '\')"') : '') + '></div><div><div class="d2-cast-name">' + escapeHtml(p.Name || '') + '</div><div class="d2-cast-role">' + escapeHtml(p.Role || p.Type || '') + '</div></div></div>'; }).join('') +
                        '</div>' + (people.length > 3 ? '<button type="button" class="d2-cast-toggle">+' + (Math.min(14, people.length) - 3) + ' More</button>' : '');
                    secContent.appendChild(castWrap); activeDp.classList.add('d2-has-inline-cast');
                    var ct = castWrap.querySelector('.d2-cast-toggle'); if (ct) ct.addEventListener('click', function () { var open = castWrap.classList.toggle('is-all-open'); ct.textContent = open ? 'Show Fewer' : ('+' + (Math.min(14, people.length) - 3) + ' More'); });
                }
            }
            if (item.Type !== 'Series') return;
            Promise.all([
                getJSON('Shows/' + itemId + '/Seasons', { UserId: uid, Fields: 'ImageTags' }).catch(function () { return null; }),
                getJSON('Shows/NextUp', { SeriesId: itemId, UserId: uid, Limit: 1 }).catch(function () { return null; })
            ]).then(function (pair) {
                if (state.currentDetailId !== itemId) return;
                var seasons = (pair[0] && pair[0].Items) || [], nextUp = (pair[1] && pair[1].Items && pair[1].Items[0]) || null;
                var nextUpId = nextUp ? nextUp.Id : '', activeSid = seasons.length ? pickDefaultSeasonId(seasons, nextUp) : '';
                var primary = activeDp.querySelector('.detailPagePrimaryContainer'); if (!primary || !primary.parentNode) return;
                var panel = document.createElement('section'); panel.className = 'd2-episodes-panel';
                var tabs = seasons.length > 1 ? seasons.map(function (sn, idx) { return '<button type="button" class="d2-season-tab' + (sn.Id === activeSid ? ' is-active' : '') + '" data-sid="' + escapeHtml(sn.Id) + '" data-sidx="' + idx + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>'; }).join('') : '';
                panel.innerHTML = '<div class="d2-ep-header"><div class="d2-ep-header-left">' + buildRansomHtml('EPISODES') + (tabs ? '<div class="d2-season-tabs">' + tabs + '</div>' : '') + '</div><div><button type="button" class="d2-ep-scroll-btn d2-ep-prev" aria-label="Scroll left">&#8249;</button><button type="button" class="d2-ep-scroll-btn d2-ep-next" aria-label="Scroll right">&#8250;</button></div></div><div class="d2-ep-strip"><div class="d2-search-empty">Loading episodes...</div></div>';
                primary.parentNode.insertBefore(panel, primary.nextSibling); activeDp.classList.add('d2-has-inline-episodes');
                var fbPoster = buildPosterUrl(item);
                function loadSeason(sid) {
                    var params = { UserId: uid, Fields: 'Overview,UserData,RunTimeTicks' }; if (sid) params.SeasonId = sid;
                    getJSON('Shows/' + itemId + '/Episodes', params).then(function (r) { if (state.currentDetailId === itemId) paintDetailEpisodes(panel, (r && r.Items) || [], nextUpId); });
                }
                panel.querySelectorAll('.d2-season-tab').forEach(function (tb) {
                    tb.addEventListener('click', function () {
                        panel.querySelectorAll('.d2-season-tab').forEach(function (x) { x.classList.toggle('is-active', x === tb); });
                        var si = parseInt(tb.getAttribute('data-sidx') || '-1', 10); if (si >= 0 && seasons[si]) swapDetailPoster(activeDp, seasons[si], fbPoster);
                        loadSeason(tb.getAttribute('data-sid'));
                    });
                });
                var strip = panel.querySelector('.d2-ep-strip');
                panel.querySelector('.d2-ep-prev').addEventListener('click', function () { strip.scrollLeft -= 560; });
                panel.querySelector('.d2-ep-next').addEventListener('click', function () { strip.scrollLeft += 560; });
                loadSeason(activeSid);
            });
        }).catch(function () { /* ignore */ });
    }

    /* --- In-Video Non-Interrupting Episode Switcher Drawer --- */
    function closeOsdEpisodeDrawer() {
        var d = document.getElementById('d2-osd-ep-drawer'); if (d && d.parentNode) d.parentNode.removeChild(d);
        document.querySelectorAll('.d2-osd-ep-btn, .d2-osd-ep-header-btn').forEach(function (b) { b.classList.remove('is-open'); });
        state.osdDrawerOpen = false;
    }
    function resolvePlayingItem() {
        var r = document.querySelector('#videoOsdPage .btnUserRating'), id = r ? (r.getAttribute('data-id') || '') : '';
        if (id) return getJSON('Users/' + getUserId() + '/Items/' + id).catch(function () { return null; });
        var dev = getDeviceId(), uid = getUserId();
        return getJSON('Sessions').then(function (list) {
            if (!Array.isArray(list)) return null;
            for (var i = 0; i < list.length; i++) if (dev && list[i].DeviceId === dev && list[i].NowPlayingItem) return list[i].NowPlayingItem;
            for (var j = 0; j < list.length; j++) if (list[j].UserId === uid && list[j].NowPlayingItem) return list[j].NowPlayingItem;
            return null;
        }).catch(function () { return null; });
    }
    function renderOsdEpisodes(drawer, seriesId, seasonId, curEpId) {
        var listEl = drawer.querySelector('.d2-osd-list'); if (!listEl) return;
        listEl.innerHTML = '<div class="d2-search-empty">Loading episodes...</div>';
        var params = { UserId: getUserId(), Fields: 'Overview,UserData,RunTimeTicks' }; if (seasonId) params.SeasonId = seasonId;
        getJSON('Shows/' + seriesId + '/Episodes', params).then(function (res) {
            if (!state.osdDrawerOpen || !document.body.contains(drawer)) return;
            var eps = (res && res.Items) || []; if (!eps.length) { listEl.innerHTML = '<div class="d2-search-empty">No episodes found.</div>'; return; }
            listEl.innerHTML = eps.map(function (ep, i) {
                var isCur = ep.Id === curEpId, thumb = buildEpisodeThumbUrl(ep), code = 'EP ' + pad2(typeof ep.IndexNumber === 'number' ? ep.IndexNumber : i + 1), rt = formatRuntime(ep.RunTimeTicks);
                return '<div class="d2-osd-ep-row' + (isCur ? ' is-current-ep' : '') + '" data-ep="' + escapeHtml(ep.Id) + '"><div class="d2-osd-ep-thumb"' + (thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '') + '>' + (isCur ? '<span class="d2-osd-playing">PLAYING</span>' : '') + '</div><div class="d2-osd-ep-meta"><div class="d2-osd-ep-title">' + escapeHtml(ep.Name || code) + '</div><div class="d2-osd-ep-sub">' + escapeHtml(code + (rt ? (' · ' + rt) : '')) + '</div></div></div>';
            }).join('');
            listEl.querySelectorAll('.d2-osd-ep-row').forEach(function (rw) {
                rw.addEventListener('click', function () { var epId = rw.getAttribute('data-ep'); if (epId && epId !== curEpId) playItem(epId, { type: 'Episode', fromVideo: true }); else closeOsdEpisodeDrawer(); });
            });
        });
    }
    function openOsdEpisodeDrawer() {
        if (state.osdDrawerOpen) { closeOsdEpisodeDrawer(); return; }
        state.osdDrawerOpen = true;
        document.querySelectorAll('.d2-osd-ep-btn, .d2-osd-ep-header-btn').forEach(function (b) { b.classList.add('is-open'); });
        var drawer = document.createElement('aside'); drawer.id = 'd2-osd-ep-drawer';
        drawer.innerHTML = '<div class="d2-osd-head"><div class="d2-osd-title">Episodes</div><button type="button" class="d2-osd-close" aria-label="Close">&times;</button></div><div class="d2-osd-seasons"></div><div class="d2-osd-list"><div class="d2-search-empty">Loading...</div></div>';
        document.body.appendChild(drawer);
        drawer.querySelector('.d2-osd-close').addEventListener('click', closeOsdEpisodeDrawer);
        resolvePlayingItem().then(function (playing) {
            if (!state.osdDrawerOpen || !document.body.contains(drawer)) return;
            if (!playing || (!playing.SeriesId && playing.Type !== 'Series')) { drawer.querySelector('.d2-osd-list').innerHTML = '<div class="d2-search-empty">No episode list for this video.</div>'; return; }
            var sid = playing.SeriesId || playing.Id; state.osdSeriesId = sid; state.osdCurrentEpId = playing.Id;
            if (playing.SeriesName) drawer.querySelector('.d2-osd-title').textContent = playing.SeriesName;
            getJSON('Shows/' + sid + '/Seasons', { UserId: getUserId() }).then(function (r) {
                var seasons = (r && r.Items) || [], act = playing.SeasonId || (seasons.length ? pickDefaultSeasonId(seasons, null) : ''), tw = drawer.querySelector('.d2-osd-seasons');
                if (tw && seasons.length > 1) {
                    tw.innerHTML = seasons.map(function (sn) { return '<button type="button" class="d2-season-tab' + (sn.Id === act ? ' is-active' : '') + '" data-sid="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>'; }).join('');
                    tw.querySelectorAll('.d2-season-tab').forEach(function (tb) { tb.addEventListener('click', function () { tw.querySelectorAll('.d2-season-tab').forEach(function (x) { x.classList.toggle('is-active', x === tb); }); renderOsdEpisodes(drawer, sid, tb.getAttribute('data-sid'), state.osdCurrentEpId); }); });
                } else if (tw) tw.style.display = 'none';
                renderOsdEpisodes(drawer, sid, act, state.osdCurrentEpId);
            });
        });
    }
    function syncVideoOsdEpisodeDrawer() {
        var btnRow = document.querySelector('#videoOsdPage .videoOsdBottom .buttons');
        if (btnRow && !btnRow.querySelector('.d2-osd-ep-btn')) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'd2-osd-ep-btn'; b.title = 'Episodes'; b.innerHTML = ICONS.episodes;
            b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openOsdEpisodeDrawer(); });
            btnRow.insertBefore(b, btnRow.querySelector('.btnSubtitles, .btnAudio, .btnVideoOsdSettings') || null);
        }
        var osdHdr = document.querySelector('.skinHeader.osdHeader .headerRight, .osdHeader .headerRight');
        if (osdHdr && !document.querySelector('.d2-osd-ep-header-btn')) {
            var hb = document.createElement('button'); hb.type = 'button'; hb.className = 'd2-osd-ep-header-btn'; hb.innerHTML = ICONS.episodes + '<span>Episodes</span>';
            hb.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openOsdEpisodeDrawer(); });
            osdHdr.insertBefore(hb, osdHdr.firstChild);
        }
    }

    /* --- Mobile Pill Dock (+ Bottom Mascot Track!) + Categories Sheet + Romaji Search --- */
    function closeMobileCatSheet() { var bg = document.getElementById('d2-mobile-cat-bg'), sh = document.getElementById('d2-mobile-cat-sheet'); if (bg) bg.classList.remove('is-open'); if (sh) sh.classList.remove('is-open'); state.catSheetOpen = false; }
    function openMobileCatSheet() {
        closeMobileSearch();
        ensureViews().then(function () {
            var bg = document.getElementById('d2-mobile-cat-bg'), sh = document.getElementById('d2-mobile-cat-sheet');
            if (!bg) { bg = document.createElement('div'); bg.id = 'd2-mobile-cat-bg'; bg.addEventListener('click', closeMobileCatSheet); document.body.appendChild(bg); }
            if (!sh) { sh = document.createElement('div'); sh.id = 'd2-mobile-cat-sheet'; document.body.appendChild(sh); }
            sh.innerHTML = '<div class="d2-msheet-title">Categories</div><div class="d2-msheet-grid">' +
                state.viewsOrder.map(function (l, i) { return '<button type="button" class="d2-msheet-tile" data-h="' + escapeHtml(getLibraryHash(l)) + '">' + (ROMAN[i] || i + 1) + ' · ' + escapeHtml(l.name) + '</button>'; }).join('') +
                '<button type="button" class="d2-msheet-tile" data-h="#/home?tab=1">★ Favorites</button></div>';
            sh.querySelectorAll('.d2-msheet-tile').forEach(function (t) { t.addEventListener('click', function () { closeMobileCatSheet(); window.location.hash = t.getAttribute('data-h'); }); });
            bg.classList.add('is-open'); sh.classList.add('is-open'); state.catSheetOpen = true;
        });
    }
    function closeMobileSearch() { var ov = document.getElementById('d2-mobile-search'); if (ov) ov.classList.remove('is-open'); state.mobileSearchOpen = false; }
    function openMobileSearch() {
        closeMobileCatSheet();
        var ov = document.getElementById('d2-mobile-search');
        if (!ov) {
            ov = document.createElement('div'); ov.id = 'd2-mobile-search';
            ov.innerHTML = '<div class="d2-msearch-head"><input id="d2-mobile-search-input" type="text" placeholder="Search Romaji, JP, or English..." /><button type="button" class="d2-msearch-close">Close</button></div><div id="d2-mobile-search-res"></div>';
            document.body.appendChild(ov);
            ov.querySelector('.d2-msearch-close').addEventListener('click', closeMobileSearch);
            var inp = ov.querySelector('#d2-mobile-search-input'), resBox = ov.querySelector('#d2-mobile-search-res');
            function runM() {
                var q = (inp.value || '').trim(), p = q ? searchRomaji(q) : ensureSearchCatalog().then(function (l) { return l.slice(0, 8); });
                p.then(function (res) {
                    resBox.innerHTML = renderDropdownRows(res, q ? 'Search Matches' : 'Top Picks', q);
                    var rows = resBox.querySelectorAll('.d2-search-row');
                    var deck = Array.prototype.slice.call(rows).map(function (rw) { return { id: rw.getAttribute('data-s-id'), type: rw.getAttribute('data-s-type'), title: (rw.querySelector('.d2-search-title') || {}).textContent || '' }; });
                    rows.forEach(function (rw, idx) { rw.addEventListener('click', function () { closeMobileSearch(); openQuickView(rw.getAttribute('data-s-id'), rw.getAttribute('data-s-type'), deck, idx); }); });
                });
            }
            inp.addEventListener('input', function () { if (state.mobileSearchTimer) window.clearTimeout(state.mobileSearchTimer); state.mobileSearchTimer = window.setTimeout(runM, 160); });
            ov._runM = runM;
        }
        ov.classList.add('is-open'); state.mobileSearchOpen = true; if (ov._runM) ov._runM();
        var f = ov.querySelector('#d2-mobile-search-input'); if (f) window.setTimeout(function () { f.focus(); }, 60);
    }
    function syncMobileDock() {
        if (!isApiReady() || isVideoPage() || isDashboardRoute() || isLoginPage()) { var old = document.getElementById('d2-mobile-nav'); if (old) old.style.display = 'none'; return; }
        var nav = document.getElementById('d2-mobile-nav');
        if (!nav) {
            nav = document.createElement('nav'); nav.id = 'd2-mobile-nav'; nav.setAttribute('aria-label', 'Mobile navigation');
            nav.innerHTML =
                '<div id="d2-mobile-mascot-track"></div>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="home">' + ICONS.home + '<span>Home</span></button>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="search">' + ICONS.search + '<span>Search</span></button>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="cat">' + ICONS.cat + '<span>Categories</span></button>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="lucky">' + ICONS.dice + '<span>Lucky</span></button>';
            document.body.appendChild(nav);
            nav.querySelectorAll('.d2-mnav-btn').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var k = btn.getAttribute('data-mnav');
                    if (k === 'home') { closeMobileCatSheet(); closeMobileSearch(); window.location.hash = '#/home'; }
                    else if (k === 'search') openMobileSearch();
                    else if (k === 'cat') openMobileCatSheet();
                    else if (k === 'lucky') { closeMobileCatSheet(); closeMobileSearch(); pickLuckyAndOpen(); }
                });
            });
        }
        nav.style.display = '';
        nav.querySelector('[data-mnav="home"]').classList.toggle('is-active', isHomePage());
        nav.querySelector('[data-mnav="cat"]').classList.toggle('is-active', !!getCurrentLibraryId());
    }

    /* --- Main Route Sync --- */
    function syncUi() {
        purgeStaleP5Artifacts(); ensureBackdrops(); enhanceDrawerBrand();
        if (isLoginPage()) { closeQuickView(); closeCatDropdown(); closeSearchDropdown(); enhanceLoginPage(); syncDynamicIsland(); return; }
        if (isVideoPage()) { closeQuickView(); closeCatDropdown(); closeSearchDropdown(); closeMobileCatSheet(); closeMobileSearch(); syncDynamicIsland(); syncMobileDock(); syncVideoOsdEpisodeDrawer(); return; }
        if (isDashboardRoute()) { closeQuickView(); closeCatDropdown(); closeSearchDropdown(); removeHero(); syncDynamicIsland(); syncMobileDock(); return; }
        syncDynamicIsland(); syncMobileDock(); syncMascotHost(); enhanceTitles(); syncDetailPage();
        if (!isApiReady()) return;

        if (isHomePage()) {
            deduplicateContinueWatching(); enhanceHomeBadges(); syncMyMediaFlipDeck();
            var hc = document.querySelector('.homeSectionsContainer'); if (!hc) return;
            if (state.currentRouteKey === 'home' && document.getElementById('d2-hero-home')) { alignHeroTopGap(); return; }
            state.currentRouteKey = 'home';
            fetchHomeSlides().then(function (slides) { if (state.currentRouteKey === 'home' && slides.length) { var t = document.querySelector('.homeSectionsContainer'); if (t) mountHeroGate('d2-hero-home', t, slides, ''); } });
            return;
        }
        var libId = getCurrentLibraryId();
        if (libId) {
            var key = 'lib:' + libId;
            if (state.currentRouteKey === key && document.getElementById('d2-hero-lib')) { alignHeroTopGap(); return; }
            state.currentRouteKey = key;
            ensureViews().then(function (views) {
                if (state.currentRouteKey !== key) return;
                var lib = views[libId] || { id: libId, name: '', collectionType: '' };
                fetchLibSlides(lib).then(function (slides) {
                    if (state.currentRouteKey !== key || !slides.length) return;
                    var scope = document.querySelector('#tvshowsPage:not(.hide), #moviesPage:not(.hide), .libraryPage:not(.hide)');
                    var t = scope ? (scope.querySelector('.itemsContainer') || scope.querySelector('.padded-top-focusscale')) : null;
                    if (t) mountHeroGate('d2-hero-lib', t, slides, lib.name || '');
                });
            });
            return;
        }
        removeHero(); state.currentRouteKey = 'other';
    }
    function scheduleSync() { if (state.refreshTimer) window.clearTimeout(state.refreshTimer); state.refreshTimer = window.setTimeout(syncUi, 200); }
    function boot() {
        ensureBackdrops(); bindScrollNav(); initCardInterceptor();
        if (!state.resizeBound) {
            state.resizeBound = true;
            window.addEventListener('resize', function () { syncMascotHost(); state.anchorEl = null; state.anchorRestTop = null; alignHeroTopGap(); });
        }
        function onNav() {
            closeQuickView(); closeCatDropdown(); closeSearchDropdown(); closeMobileCatSheet(); closeMobileSearch(); closeOsdEpisodeDrawer();
            document.body.classList.remove('d2-nav-hidden');
            state.currentRouteKey = ''; state.lastScrollY = 0; state.anchorEl = null; state.anchorRestTop = null;
            try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
            scheduleSync();
        }
        window.addEventListener('hashchange', onNav);
        if (!state.observer && document.body) { state.observer = new MutationObserver(scheduleSync); state.observer.observe(document.body, { childList: true, subtree: true }); }
        var tries = 0, poll = window.setInterval(function () {
            tries++;
            if (isApiReady()) { window.clearInterval(poll); ensureViews().then(scheduleSync); scheduleSync(); }
            else if (tries >= 60) { window.clearInterval(poll); scheduleSync(); }
        }, 400);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
