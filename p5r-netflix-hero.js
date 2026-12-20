/* ==========================================================================
   Phantom Stream v7 — Modern Rounded Streaming × Persona 5 Royal Enhancer
   ES2019-compatible (safe for Windows Jellyfin Media Player Qt 5.15 /
   Chromium 83, official Android Jellyfin app, and modern web browsers).

   Features:
   - Native Jellyfin 12 Playback Bridge (fixes episode playback bounce)
   - Video playback transparency awareness (html.transparentDocument)
   - Netflix-style Quick-View Popup Modal with vertical episode scrolling,
     left Season poster swap, unified Show more + top-3 expandable Cast
   - Jellyfin × P5R Arcana Tarot Card brand emblem & MY MEDIA Tarot Deck
   - Unified Persona 5 Royal faceted geometric heart & action icons
   - Sharp classic P5R ransom cutout titles with staggered hover wave
   - Featured bigger Continue Watching lead card + smart NEW EP / RESUME /
     START / NEXT pills on Continue Watching and Next Up only
   - Detail Page: Episodes on top (no duplicate Seasons or giant Cast rows),
     left Season poster swap, compact 3-button bar, single Show more toggle
   - High-contrast frosted scrolled header & Mobile Bottom Navigation Bar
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
    var ROMAN_ARCANAS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

    var state = {
        views: {},
        viewsLoaded: false,
        viewsPromise: null,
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
        cardModalBound: false,
        modalKeyBound: false,
        slashTimer: null,
        modalEl: null,
        modalSeriesId: '',
        homeBadgeCache: null,
        homeBadgesLoading: false,
        homeBadgesFetchedAt: 0,
        mobileNavEl: null
    };

    /* --- Unified Persona 5 Royal Faceted Geometric SVG Icons --- */
    var ICON_PLAY_SVG = '<svg class="p5-btn-svg p5-svg-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.5 4.2L20 12 6.5 19.8 9.2 12z"/></svg>';
    var ICON_INFO_SVG = '<svg class="p5-btn-svg p5-svg-info" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l9.2 5.2v9.6L12 22l-9.2-5.2V7.2L12 2zm0 2.3L4.8 8.3v7.4L12 19.7l7.2-4V8.3L12 4.3zm-1.1 5.9h2.2v6.2h-2.2v-6.2zm0-3.3h2.2v2.1h-2.2V6.9z"/></svg>';
    var ICON_HEART_OUTLINE_SVG = '<svg class="p5-btn-svg p5-svg-heart p5-heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>';
    var ICON_HEART_FILLED_SVG = '<svg class="p5-btn-svg p5-svg-heart p5-heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>';
    var ICON_EXT_SVG = '<svg class="p5-btn-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 3h7v7h-2.2V6.7l-9.1 9.1-1.5-1.5 9.1-9.1H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>';
    var ICON_HOME_SVG = '<svg class="p5-bnav-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l9.5 8.2-1.4 1.6-1.6-1.4V20h-5v-5.5h-3V20h-5v-8.8L3.9 12.6 2.5 11 12 2.8z"/></svg>';
    var ICON_SEARCH_SVG = '<svg class="p5-bnav-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10.5 3a7.5 7.5 0 015.9 12.1l4.8 4.8-1.5 1.5-4.8-4.8A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>';

    /* --- Inline SVG P5R Library Icons --- */
    var LIB_ICONS = {
        airing: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1L3 14h7l-1 9 12-14h-8l0-8z"/></svg>',
        anime: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8.5l4.8-2.3L12 9.5l5.2-3.3L22 8.5l-2.4 7.3L12 18.8l-7.6-3L2 8.5zm5.2 2.2l-1.4 1.6 3.5 1.4 1-1.9-3.1-1.1zm9.6 0l-3.1 1.1 1 1.9 3.5-1.4-1.4-1.6z"/></svg>',
        'anime movies': '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l16-3 1 4-16 3-1-4zm0 5h18v11H3V10zm9 2.2l-1.1 2.4-2.6.3 2 1.8-.6 2.5 2.3-1.3 2.3 1.3-.6-2.5 2-1.8-2.6-.3L12 12.2z"/></svg>',
        shows: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3l3.5 3.5L15.5 3l1.4 1.4L14.3 7H21v13H3V7h6.7L7.1 4.4 8.5 3zM5 9v9h14V9H5zm4 2l7 3.5L9 18v-7z"/></svg>',
        tv: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3l3.5 3.5L15.5 3l1.4 1.4L14.3 7H21v13H3V7h6.7L7.1 4.4 8.5 3zM5 9v9h14V9H5zm4 2l7 3.5L9 18v-7z"/></svg>',
        movies: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 3a2 2 0 11-2 2 2 2 0 012-2zm-5 7a2 2 0 112-2 2 2 0 01-2 2zm5 7a2 2 0 112-2 2 2 0 01-2 2zm5-7a2 2 0 112-2 2 2 0 01-2 2z"/></svg>',
        animation: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.8 6.5L22 6l-4.2 5.5L22 17l-7.2-1.5L12 22l-2.8-6.5L2 17l4.2-5.5L2 6l7.2 1.5L12 1z"/></svg>',
        favorites: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5L3 11.2 6.8 4 12 8.2 17.2 4 21 11.2 12 21.5z"/></svg>',
        collections: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6l12-3 1 3H4v11H2V6h2zm4 3h14v12H8V9zm7 2.2l-1.1 2.3-2.5.4 1.8 1.8-.4 2.5 2.2-1.2 2.2 1.2-.4-2.5 1.8-1.8-2.5-.4L15 11.2z"/></svg>',
        playlists: '<svg class="p5-lib-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h12v2.5H3V6zm0 5h12v2.5H3V11zm0 5h8v2.5H3V16zm11-2l7 4-7 4v-8z"/></svg>'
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

    function isBlockedPage() {
        var route = getRoutePath();
        var blocked = [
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
            'video',
            'login',
            'selectserver',
            'wizard',
            'details',
            'search',
            'scheduledtasks'
        ];
        var i;
        for (i = 0; i < blocked.length; i++) {
            if (route.indexOf(blocked[i]) !== -1) {
                return true;
            }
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

    function updateBackdropMode() {
        if (!document.body) {
            return;
        }
        var isLogin = !!document.querySelector('#loginPage:not(.hide)') || getRoutePath().indexOf('login') !== -1;
        document.body.classList.toggle('p5-is-login', isLogin);
        var allow = isDetailPage() && !isVideoPage();
        document.body.classList.toggle('p5-allow-backdrop', allow);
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

    function isTvLibrary(lib) {
        if (!lib || isMovieLibrary(lib)) {
            return false;
        }
        var ct = String(lib.collectionType || '').toLowerCase();
        var nm = String(lib.name || '').toLowerCase();
        if (ct === 'tvshows') {
            return true;
        }
        return (
            nm.indexOf('airing') !== -1 ||
            nm.indexOf('anime') !== -1 ||
            nm.indexOf('show') !== -1 ||
            nm.indexOf('tv') !== -1 ||
            nm.indexOf('animation') !== -1
        );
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
                var items = (res && res.Items) ? res.Items : [];
                var i;
                for (i = 0; i < items.length; i++) {
                    var v = items[i];
                    if (v && v.Id) {
                        map[v.Id] = {
                            id: v.Id,
                            name: v.Name || '',
                            collectionType: v.CollectionType || ''
                        };
                    }
                }
                state.views = map;
                state.viewsLoaded = true;
                return map;
            })
            .catch(function () {
                state.viewsPromise = null;
                return {};
            });
        return state.viewsPromise;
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
                maxWidth: 480,
                quality: 84,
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

    /* --- Navigation & Native Jellyfin 12 Playback Bridge --- */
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

    function playItem(itemId, itemMeta) {
        if (!itemId) {
            return;
        }
        closeSeriesModal();
        var meta = itemMeta || {};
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
            /* fall through to native emby-itemscontainer click bridge */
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

        /* 3. Safe fallback */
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
                /* silently ignore network hiccups */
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

    /* --- Sharp Classic P5R Ransom Cutout Titles WITH Hover Wave --- */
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
            el.innerHTML = buildBlockHtml(raw, hasInteractiveAncestor(el));
            el.setAttribute('data-p5-blk', '1');
        }
    }

    /* --- Jellyfin × P5R Arcana Tarot Card Brand Emblem --- */
    function buildJellyfinTarotEmblem(clipId) {
        return (
            '<svg class="p5-brand-tarot" viewBox="0 0 36 44" aria-hidden="true">' +
            '<defs><clipPath id="' + clipId + '">' +
            '<path d="M18 9.2c-2.2 0-10.3 14.8-9.1 18 1 2.6 17.2 2.6 18.2 0 1.2-3.2-6.9-18-9.1-18z"/>' +
            '</clipPath></defs>' +
            '<rect x="1.5" y="1.5" width="33" height="41" rx="4.5" fill="#0d0d16" stroke="#f5c518" stroke-width="1.8"/>' +
            '<rect x="4.2" y="4.2" width="27.6" height="35.6" rx="2.5" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.9"/>' +
            '<polygon points="18,3.2 19,5.4 21.2,6 19,6.6 18,8.8 17,6.6 14.8,6 17,5.4" fill="#f5c518"/>' +
            '<path d="M6.8 6.8l.9.9-.9.9-.9-.9zM29.2 6.8l.9.9-.9.9-.9-.9zM6.8 36.2l.9.9-.9.9-.9-.9zM29.2 36.2l.9.9-.9.9-.9-.9z" fill="rgba(245,197,24,0.75)"/>' +
            '<path d="M18 9.2c-2.2 0-10.3 14.8-9.1 18 1 2.6 17.2 2.6 18.2 0 1.2-3.2-6.9-18-9.1-18z" fill="#09090d" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>' +
            '<polygon points="6,23 30,13 30,33 6,33" fill="#e60012" clip-path="url(#' + clipId + ')"/>' +
            '<path d="M18 16c-1.1 0-4.9 6.8-4.3 8.2.5 1.2 8.1 1.2 8.6 0 .6-1.4-3.2-8.2-4.3-8.2z" fill="#ffffff"/>' +
            '<path d="M18 19.7c-.5 0-2 2.7-1.8 3.3.2.5 3.4.5 3.6 0 .2-.6-1.3-3.3-1.8-3.3z" fill="#e60012"/>' +
            '<path d="M27 11l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#ffffff"/>' +
            '<line x1="9" y1="35" x2="27" y2="35" stroke="rgba(245,197,24,0.65)" stroke-width="1"/>' +
            '</svg>'
        );
    }

    function decorateHeaderBrandAndNav() {
        var brandLinks = document.querySelectorAll(
            'header a[href="#/"], header a[href="/"], header a[href="#/home"], header a[href="/home"], header a.MuiButton-sizeLarge, .MuiDrawer-root a[href="#/"], .MuiDrawer-root a[href="/"]'
        );
        var i;
        for (i = 0; i < brandLinks.length; i++) {
            var link = brandLinks[i];
            if (link.querySelector('.p5-brand-tarot')) {
                continue;
            }
            var img = link.querySelector('img');
            if (!img) {
                continue;
            }
            var src = (img.getAttribute('src') || '').toLowerCase();
            if (src.indexOf('icon-transparent') === -1 && src.indexOf('banner') === -1 && !link.classList.contains('MuiButton-sizeLarge')) {
                continue;
            }
            var holder = document.createElement('span');
            holder.innerHTML = buildJellyfinTarotEmblem('p5-jf-tarot-' + i);
            var svgNode = holder.firstChild;
            if (svgNode && img.parentNode) {
                img.parentNode.replaceChild(svgNode, img);
                link.classList.add('p5-brand-link');
            }
        }
    }

    /* --- Custom P5R Library Icons & MY MEDIA Arcana Tarot Card Deck --- */
    function decorateLibraryIcons() {
        var targets = document.querySelectorAll(
            '.headerTabs .emby-tab-button, .navMenuOption, .homeLibraryButton, header.MuiAppBar-root a.MuiButton-root:not(.MuiButton-sizeLarge)'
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
            var isMuiTopBtn = !!(el.classList.contains('MuiButton-root') && !isHomeTile);
            var labelNode = el.querySelector('.homeLibraryText, .emby-button-foreground, .navMenuOptionText') || el;
            var label = (labelNode.textContent || '').trim().toLowerCase();
            var svg = LIB_ICONS[label];
            if (!svg && !isHomeTile) {
                continue;
            }
            if (el.querySelector('.p5-lib-icon')) {
                el.setAttribute('data-p5-icon', '1');
                continue;
            }

            if (isHomeTile) {
                /* Add Tarot Roman Arcana header */
                if (!el.querySelector('.p5-tarot-arcana')) {
                    var arcanaSpan = document.createElement('span');
                    arcanaSpan.className = 'p5-tarot-arcana';
                    arcanaSpan.textContent = ROMAN_ARCANAS[(tarotIdx - 1) % ROMAN_ARCANAS.length];
                    el.insertBefore(arcanaSpan, el.firstChild);
                }
                /* Wrap library SVG inside Tarot circular crest */
                var crest = el.querySelector('.p5-tarot-crest');
                if (!crest) {
                    crest = document.createElement('span');
                    crest.className = 'p5-tarot-crest';
                    if (svg) {
                        crest.innerHTML = svg;
                        if (crest.firstChild) {
                            crest.firstChild.setAttribute('class', 'p5-lib-icon p5-home-lib-icon');
                        }
                    } else {
                        var oldTileIcon = el.querySelector('.homeLibraryIcon, .material-icons');
                        if (oldTileIcon) {
                            crest.appendChild(oldTileIcon);
                        }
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
            var startIconWrap = isMuiTopBtn ? el.querySelector('.MuiButton-startIcon') : null;
            var oldIcon = startIconWrap
                ? (startIconWrap.querySelector('svg, .material-icons') || startIconWrap.firstChild)
                : el.querySelector('.homeLibraryIcon, .navMenuOptionIcon, .material-icons');
            if (oldIcon && oldIcon.parentNode && iconNode) {
                oldIcon.parentNode.replaceChild(iconNode, oldIcon);
            } else if (iconNode) {
                if (labelNode.firstChild) {
                    labelNode.insertBefore(iconNode, labelNode.firstChild);
                } else {
                    labelNode.appendChild(iconNode);
                }
            }
            el.setAttribute('data-p5-icon', '1');
        }
    }

    /* --- Standardize Jellyfin Heart Buttons to Faceted P5R Diamond-Heart --- */
    function decorateP5HeartButtons() {
        var btns = document.querySelectorAll('#itemDetailPage .btnUserRating, .card emby-ratingbutton');
        var i;
        for (i = 0; i < btns.length; i++) {
            var btn = btns[i];
            var isFav = btn.getAttribute('data-isfavorite') === 'true' ||
                !!btn.querySelector('.ratingbutton-icon-withrating');
            var stateTag = isFav ? '1' : '0';
            if (btn.getAttribute('data-p5-heart-state') === stateTag && btn.querySelector('.p5-heart-svg')) {
                continue;
            }
            var iconTarget = btn.querySelector('.material-icons, .detailButton-icon, .cardOverlayButtonIcon');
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
            btn.setAttribute('data-p5-heart-state', stateTag);
        }
    }

    /* --- Continue Watching Dedupe + Featured Lead Card --- */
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
            card.classList.remove('p5-cw-lead');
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

        /* Highlight the first visible stopped-at card as larger spotlight */
        for (i = 0; i < cards.length; i++) {
            if (cards[i].style.display !== 'none') {
                cards[i].classList.add('p5-cw-lead');
                break;
            }
        }
    }

    /* --- Smart Badges on Continue Watching & Next Up ONLY --- */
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
            getJSON('Users/' + uid + '/Items/Resume', { Limit: 24, MediaTypes: 'Video', Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated' }).catch(function () { return null; }),
            getJSON('Shows/NextUp', { UserId: uid, Limit: 24, Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated,UserData' }).catch(function () { return null; }),
            getJSON('Users/' + uid + '/Items', { IncludeItemTypes: 'Episode', Recursive: true, SortBy: 'DateCreated', SortOrder: 'Descending', Limit: 32, Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated,UserData' }).catch(function () { return null; })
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
            html += '<span class="p5-status-pill ' + pills[i].cls + '">' + escapeHtml(pills[i].label) + '</span>';
        }
        bar.innerHTML = html;
        imgWrap.appendChild(bar);
    }

    function enhanceHomeStatusBadges() {
        if (!isHomePage() || !isApiReady()) {
            return;
        }
        fetchHomeBadgeData().then(function (data) {
            if (!data || !isHomePage()) {
                return;
            }
            /* Continue Watching (.section0) */
            var cwCards = document.querySelectorAll('.homeSectionsContainer .section0 .card');
            var i;
            for (i = 0; i < cwCards.length; i++) {
                var cwCard = cwCards[i];
                if (cwCard.style.display === 'none') {
                    continue;
                }
                var cwId = cwCard.getAttribute('data-id') || '';
                var cwItem = data.resumeMap[cwId];
                var cwPills = [{ cls: 'p5-pill-resume', label: 'RESUME' }];
                if (cwItem && cwItem.SeriesId && data.latestBySeries[cwItem.SeriesId]) {
                    var newerEp = data.latestBySeries[cwItem.SeriesId];
                    if (newerEp.Id !== cwId && (isRecentIso(newerEp.DateCreated) || isNewerEpisode(newerEp, cwItem))) {
                        cwPills.unshift({ cls: 'p5-pill-new', label: 'NEW EP' });
                    }
                }
                applyBadgePills(cwCard, cwPills);
            }

            /* Next Up section */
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
                    var nuId = nuCard.getAttribute('data-id') || '';
                    var nuItem = data.nextUpMap[nuId];
                    var nuPills = [];
                    if (nuItem && isRecentIso(nuItem.DateCreated)) {
                        nuPills.push({ cls: 'p5-pill-new', label: 'NEW EP' });
                    } else if (nuItem && nuItem.ParentIndexNumber === 1 && nuItem.IndexNumber === 1) {
                        nuPills.push({ cls: 'p5-pill-start', label: 'START' });
                    } else {
                        nuPills.push({ cls: 'p5-pill-next', label: 'NEXT' });
                    }
                    applyBadgePills(nuCard, nuPills);
                }
            }
        });
    }

    /* --- Hero Banner Rendering & Controls --- */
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
                renderSlide(state.activeIndex + 1);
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
                /* cross-origin or canvas unavailable */
            }
        }
        if (imgEl.complete && imgEl.naturalWidth > 0) {
            analyze();
        } else {
            imgEl.addEventListener('load', analyze);
        }
    }

    function renderSlide(index) {
        if (!state.heroEl || !state.slides.length) {
            return;
        }
        var total = state.slides.length;
        state.activeIndex = ((index % total) + total) % total;
        var s = state.slides[state.activeIndex];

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
                renderSlide(state.activeIndex - 1);
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', function () {
                renderSlide(state.activeIndex + 1);
            });
        }

        var dotBtns = hero.querySelectorAll('.p5-hero-dot');
        for (i = 0; i < dotBtns.length; i++) {
            (function (btn) {
                btn.addEventListener('click', function () {
                    var idx = parseInt(btn.getAttribute('data-idx'), 10);
                    if (!isNaN(idx)) {
                        renderSlide(idx);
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
                    renderSlide(state.activeIndex + 1);
                } else {
                    renderSlide(state.activeIndex - 1);
                }
            }
        }, { passive: true });

        renderSlide(0);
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
    function closeSeriesModal() {
        if (state.modalEl && state.modalEl.parentNode) {
            state.modalEl.parentNode.removeChild(state.modalEl);
        }
        state.modalEl = null;
        state.modalSeriesId = '';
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

    function openSeriesModal(itemId, itemType) {
        if (!itemId || !isApiReady() || isVideoPage()) {
            return;
        }
        closeSeriesModal();
        state.modalSeriesId = itemId;

        if (!state.modalKeyBound) {
            state.modalKeyBound = true;
            document.addEventListener('keydown', function (ev) {
                if (ev.key === 'Escape' && state.modalEl) {
                    closeSeriesModal();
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
                closeSeriesModal();
            }
        });
        var closeBtn = backdrop.querySelector('.p5-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeSeriesModal);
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
            var activeSeasonId = seasons.length ? pickDefaultSeasonId(seasons, nextUpItem) : '';
            var activeSeasonObj = null;
            var i;
            for (i = 0; i < seasons.length; i++) {
                if (seasons[i].Id === activeSeasonId) {
                    activeSeasonObj = seasons[i];
                    break;
                }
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

            body.innerHTML =
                '<div class="p5-modal-top-row">' +
                    '<div class="p5-modal-poster"' + posterStyle + '></div>' +
                    '<div class="p5-modal-info">' +
                        titleHtml +
                        '<div class="p5-modal-meta">' + metaParts.join('') + '</div>' +
                        '<div class="p5-modal-actions">' +
                            '<button type="button" class="p5-hero-btn p5-hero-btn-play p5-modal-play"><span class="p5-btn-inner">' + ICON_PLAY_SVG + '<span>' + escapeHtml(playText) + '</span></span></button>' +
                            '<button type="button" class="p5-hero-btn p5-hero-btn-fav p5-modal-fav' + (isFav ? ' is-fav' : '') + '" aria-label="' + (isFav ? 'Remove from Favorites' : 'Add to Favorites') + '"><span class="p5-btn-inner">' + (isFav ? ICON_HEART_FILLED_SVG : ICON_HEART_OUTLINE_SVG) + '</span></button>' +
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
                    closeSeriesModal();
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
            var thumbStyle = thumb
                ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"')
                : '';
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
        var uid = getUserId();
        var params = {
            UserId: uid,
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

    /* --- Floating Header Scroll Watcher --- */
    function initScrollHeader() {
        if (state.scrollHeaderBound) {
            return;
        }
        state.scrollHeaderBound = true;
        var ticking = false;
        var lastTargetTop = 0;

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

    /* --- 60fps Diagonal Crimson-Slash Page Transition --- */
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
        }, 320);

        var activePage = document.querySelector('.page:not(.hide)');
        if (activePage) {
            activePage.classList.remove('p5-page-enter');
            void activePage.offsetWidth;
            activePage.classList.add('p5-page-enter');
            window.setTimeout(function () {
                activePage.classList.remove('p5-page-enter');
            }, 340);
        }
    }

    /* --- Card Click -> Netflix Quick-View Popup Modal Interceptor --- */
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
                if (node.id === 'itemDetailPage' || (node.classList && node.classList.contains('p5-modal-sheet'))) {
                    insideDetailOrModal = true;
                    break;
                }
                var tag = (node.tagName || '').toUpperCase();
                var action = node.getAttribute ? (node.getAttribute('data-action') || '').toLowerCase() : '';
                if (
                    tag === 'BUTTON' ||
                    tag === 'EMBY-PLAYSTATEBUTTON' ||
                    tag === 'EMBY-RATINGBUTTON' ||
                    action === 'play' ||
                    action === 'resume' ||
                    action === 'menu' ||
                    action === 'none' ||
                    (node.classList && (
                        node.classList.contains('p5-play-bridge-trigger') ||
                        node.classList.contains('cardOverlayButton') ||
                        node.classList.contains('cardOverlayFab-primary') ||
                        node.classList.contains('btnCardOptions')
                    ))
                ) {
                    isIgnoredControl = true;
                }
                if (!card && node.classList && node.classList.contains('card')) {
                    var cType = node.getAttribute('data-type') || '';
                    if (cType === 'Episode' || cType === 'Series' || cType === 'Movie') {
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
                return;
            }

            ev.preventDefault();
            ev.stopPropagation();

            if (cardType === 'Episode') {
                var firstLink = card.querySelector('.cardText-first a[href*="id="]');
                var candidateId = firstLink ? extractIdFromHref(firstLink.getAttribute('href') || '') : '';
                var seriesId = '';
                if (candidateId && candidateId !== itemId) {
                    seriesId = candidateId;
                } else if (state.epSeriesCache[itemId]) {
                    seriesId = state.epSeriesCache[itemId];
                }
                if (seriesId) {
                    openSeriesModal(seriesId, 'Series');
                    return;
                }
                if (isApiReady()) {
                    var uid = getUserId();
                    getJSON('Users/' + uid + '/Items/' + itemId).then(function (ep) {
                        var targetId = (ep && ep.SeriesId) ? ep.SeriesId : itemId;
                        if (ep && ep.SeriesId) {
                            state.epSeriesCache[itemId] = ep.SeriesId;
                        }
                        openSeriesModal(targetId, ep && ep.SeriesId ? 'Series' : 'Episode');
                    }).catch(function () {
                        openDetails(itemId);
                    });
                }
                return;
            }

            openSeriesModal(itemId, cardType);
        }, true);
    }

    /* --- Mobile Bottom Navigation Bar (S25 Ultra) --- */
    function findLibraryByKeywords(views, keywords) {
        var ids = Object.keys(views || {});
        var i;
        var k;
        for (k = 0; k < keywords.length; k++) {
            for (i = 0; i < ids.length; i++) {
                var v = views[ids[i]];
                var nm = String(v.name || '').toLowerCase();
                if (nm === keywords[k]) {
                    return v;
                }
            }
        }
        for (k = 0; k < keywords.length; k++) {
            for (i = 0; i < ids.length; i++) {
                var v2 = views[ids[i]];
                var nm2 = String(v2.name || '').toLowerCase();
                if (nm2.indexOf(keywords[k]) !== -1) {
                    return v2;
                }
            }
        }
        return null;
    }

    function syncMobileBottomNav() {
        if (!document.body || !isApiReady()) {
            return;
        }
        ensureViews().then(function (views) {
            if (!document.body) {
                return;
            }
            var airingLib = findLibraryByKeywords(views, ['airing']);
            var animeLib = findLibraryByKeywords(views, ['anime']);
            var movieLib = findLibraryByKeywords(views, ['anime movies', 'movies', 'movie']);

            var nav = state.mobileNavEl;
            if (!nav || !document.body.contains(nav)) {
                nav = document.createElement('nav');
                nav.id = 'p5-mobile-nav';
                nav.setAttribute('aria-label', 'Primary navigation');

                var items = [
                    { key: 'home', label: 'Home', svg: ICON_HOME_SVG, hash: '#/home' },
                    { key: 'airing', label: 'Airing', svg: LIB_ICONS.airing.replace('p5-lib-icon', 'p5-bnav-icon'), hash: airingLib ? ('#/tv?topParentId=' + encodeURIComponent(airingLib.id)) : '#/home' },
                    { key: 'anime', label: 'Anime', svg: LIB_ICONS.anime.replace('p5-lib-icon', 'p5-bnav-icon'), hash: animeLib ? ('#/tv?topParentId=' + encodeURIComponent(animeLib.id)) : '#/home' },
                    { key: 'movies', label: 'Movies', svg: LIB_ICONS['anime movies'].replace('p5-lib-icon', 'p5-bnav-icon'), hash: movieLib ? ('#/movies?topParentId=' + encodeURIComponent(movieLib.id)) : '#/home' },
                    { key: 'search', label: 'Search', svg: ICON_SEARCH_SVG, hash: '#/search' }
                ];

                var html = '';
                var i;
                for (i = 0; i < items.length; i++) {
                    html +=
                        '<button type="button" class="p5-bnav-item" data-bnav-key="' + items[i].key + '" data-bnav-hash="' + escapeHtml(items[i].hash) + '">' +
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
                            var h = btn.getAttribute('data-bnav-hash');
                            if (h) {
                                closeSeriesModal();
                                window.location.hash = h;
                            }
                        });
                    })(btns[i]);
                }
            }

            var route = getRoutePath();
            var libId = getCurrentLibraryId();
            var activeKey = 'home';
            if (route.indexOf('search') !== -1) {
                activeKey = 'search';
            } else if (libId && airingLib && libId === airingLib.id) {
                activeKey = 'airing';
            } else if (libId && animeLib && libId === animeLib.id) {
                activeKey = 'anime';
            } else if (libId && movieLib && libId === movieLib.id) {
                activeKey = 'movies';
            } else if (!isHomePage() && !isDetailPage()) {
                activeKey = '';
            }

            var navBtns = nav.querySelectorAll('.p5-bnav-item');
            var j;
            for (j = 0; j < navBtns.length; j++) {
                navBtns[j].classList.toggle('is-active', navBtns[j].getAttribute('data-bnav-key') === activeKey);
            }
        });
    }

    /* --- Main Route Synchronizer --- */
    function syncUi() {
        updateBackdropMode();
        if (isVideoPage()) {
            closeSeriesModal();
            if (state.heroEl) {
                removeExistingHero();
            }
            return;
        }

        decorateHeaderBrandAndNav();
        decorateLibraryIcons();
        decorateP5HeartButtons();
        enhanceBlockTitles();
        deduplicateContinueWatching();

        if (!isApiReady()) {
            return;
        }

        syncMobileBottomNav();

        if (isDetailPage()) {
            if (state.heroEl) {
                removeExistingHero();
            }
            var detailId = getQueryParam('id') || 'item';
            state.currentRouteKey = 'detail';
            triggerPageTransition('detail:' + detailId);
            syncDetailPage();
            return;
        } else if (state.currentDetailId || document.querySelector('.p5-episodes-panel, .p5-detail-backdrop')) {
            removeDetailEnhancements();
        }

        if (isBlockedPage()) {
            if (state.heroEl) {
                removeExistingHero();
            }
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
                });
            });
            return;
        }

        if (state.heroEl) {
            removeExistingHero();
        }
        state.currentRouteKey = 'other';
    }

    function scheduleSync() {
        if (state.refreshTimer) {
            window.clearTimeout(state.refreshTimer);
        }
        state.refreshTimer = window.setTimeout(syncUi, 220);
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
        window.addEventListener('hashchange', function () {
            state.currentRouteKey = '';
            updateBackdropMode();
            scheduleSync();
        });
        window.addEventListener('popstate', function () {
            state.currentRouteKey = '';
            updateBackdropMode();
            scheduleSync();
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
