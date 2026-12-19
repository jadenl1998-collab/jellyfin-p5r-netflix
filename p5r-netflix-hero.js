/* ==========================================================================
   Phantom Stream v6 — Modern Minimalist Streaming × Persona 5 Royal Enhancer
   ES2019-compatible (safe for Windows Jellyfin Media Player Qt 5.15 /
   Chromium 83, official Android Jellyfin app, and modern web browsers).

   Features:
   - Normalized hash (#, #!, #/, #!/) and pathname (/web/) routing
   - Jellyfin × P5R hybrid inline SVG emblem preserving Jellyfin's silhouette
   - Floating frosted-glass header watcher (transparent over Hero / Detail)
   - 60fps diagonal crimson-slash page-transition animation
   - Rotating Hero Banner on Home & active Library tabs:
       * Badge + ClearLogo pinned top; standardized details pinned bottom
       * Upgraded dark-pixel & upper-half luminance halo for mixed kanji logos
       * Smart watch-state 1-liners & 3 inline SVG button animations
       * TV / Series libraries show the LATEST UPDATED EPISODE per series
   - Show Detail Page upgrade: real inline ClearLogo, Episodes Strip ON TOP
     above Seasons, auto-hides Seasons when 0 or 1 season exists, compact
     utility buttons, collapsible Details & Tags drawer
   - Redirects Episode card clicks and direct Episode URLs straight to the
     parent Anime (Series) page (hover-only overflow allows ?p5ep=1)
   - Auto-deduplicates Continue Watching to highest SxxExx unfinished episode
   - Refined P5R comic headings with staggered hover wave animation
   - Custom inline SVG P5R library icons across top bar, drawer & MY MEDIA
   ========================================================================== */

(function () {
    'use strict';

    if (window.__p5rNetflixLoaded) {
        return;
    }
    window.__p5rNetflixLoaded = true;

    var ROTATE_MS = 8000;
    var HERO_LIMIT = 8;

    var state = {
        views: {},
        viewsLoaded: false,
        viewsPromise: null,
        currentRouteKey: '',
        currentDetailId: '',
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
        epRedirectBound: false,
        slashTimer: null
    };

    /* --- Crisp Inline SVG Hero Action Icons --- */
    var ICON_PLAY_SVG = '<svg class="p5-btn-svg p5-svg-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.14v13.72a1 1 0 001.53.85l10.6-6.86a1 1 0 000-1.7L9.53 4.29A1 1 0 008 5.14z"/></svg>';
    var ICON_INFO_SVG = '<svg class="p5-btn-svg p5-svg-info" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 18a8 8 0 118-8 8 8 0 01-8 8zm-1-9h2v6h-2v-6zm0-4h2v2h-2V7z"/></svg>';
    var ICON_HEART_OUTLINE_SVG = '<svg class="p5-btn-svg p5-svg-heart" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 20.4l-1.3-1.2C5.4 14.5 2 11.4 2 7.6 2 4.6 4.4 2.3 7.3 2.3c1.7 0 3.3.8 4.7 2.2 1.4-1.4 3-2.2 4.7-2.2 2.9 0 5.3 2.3 5.3 5.3 0 3.8-3.4 6.9-8.7 11.6L12 20.4z"/></svg>';
    var ICON_HEART_FILLED_SVG = '<svg class="p5-btn-svg p5-svg-heart" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';

    /* --- Inline SVG P5R Library Icons (zero external assets) --- */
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
        var allow = isDetailPage();
        var has = document.body.classList.contains('p5-allow-backdrop');
        if (allow && !has) {
            document.body.classList.add('p5-allow-backdrop');
        } else if (!allow && has) {
            document.body.classList.remove('p5-allow-backdrop');
        }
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
        if (ct === 'movies') {
            return true;
        }
        if (nm.indexOf('movie') !== -1) {
            return true;
        }
        return false;
    }

    function isTvLibrary(lib) {
        if (!lib) {
            return false;
        }
        var ct = String(lib.collectionType || '').toLowerCase();
        var nm = String(lib.name || '').toLowerCase();
        if (isMovieLibrary(lib)) {
            return false;
        }
        if (ct === 'tvshows') {
            return true;
        }
        if (
            nm.indexOf('airing') !== -1 ||
            nm.indexOf('anime') !== -1 ||
            nm.indexOf('show') !== -1 ||
            nm.indexOf('tv') !== -1 ||
            nm.indexOf('animation') !== -1
        ) {
            return true;
        }
        return false;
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
            overview = 'Jump right in or open Details for full episodes and info.';
        }

        var isFav = !!ud.IsFavorite;
        var favTargetId = isEpisode ? (item.SeriesId || item.Id) : item.Id;

        return {
            id: item.Id,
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
            /* Fallback to Latest for this library if no episodes returned */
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

    /* --- Navigation & Playback Actions --- */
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
            /* fall through to hash navigation */
        }
        window.location.hash = '#/details?id=' + encodeURIComponent(itemId);
    }

    function playItem(itemId) {
        if (!itemId) {
            return;
        }
        try {
            if (window.playbackManager && typeof window.playbackManager.play === 'function') {
                window.playbackManager.play({ ids: [itemId] });
                return;
            }
        } catch (e) {
            /* fall through to item details page */
        }
        openDetails(itemId);
    }

    function toggleFavorite(slide, btnEl) {
        if (!isApiReady() || !slide || !slide.favTargetId) {
            return;
        }
        var nextState = !slide.isFav;
        var uid = getUserId();
        var promise;
        if (typeof window.ApiClient.updateFavoriteStatus === 'function') {
            promise = window.ApiClient.updateFavoriteStatus(uid, slide.favTargetId, nextState);
        } else {
            return;
        }
        Promise.resolve(promise)
            .then(function () {
                slide.isFav = nextState;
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
            })
            .catch(function () {
                /* silently ignore network hiccups */
            });
    }

    /* --- Refined P5R Comic Heading Enhancer (ASCII-only UI headings) --- */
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

    function buildJellyfinP5Emblem(clipId) {
        return (
            '<svg class="p5-brand-emblem" viewBox="0 0 32 32" aria-hidden="true">' +
            '<defs><clipPath id="' + clipId + '">' +
            '<path d="M16 2.5c-2.6 0-12.6 18-11.2 21.8 1.2 3.3 21.2 3.3 22.4 0C28.6 20.5 18.6 2.5 16 2.5z"/>' +
            '</clipPath></defs>' +
            '<path d="M16 2.5c-2.6 0-12.6 18-11.2 21.8 1.2 3.3 21.2 3.3 22.4 0C28.6 20.5 18.6 2.5 16 2.5z" fill="#08080b" stroke="#ffffff" stroke-width="2.1" stroke-linejoin="round"/>' +
            '<polygon points="0,19 32,7 32,32 0,32" fill="#e60012" clip-path="url(#' + clipId + ')"/>' +
            '<path d="M16 10.6c-1.4 0-6 8.3-5.3 10.1.6 1.5 10 1.5 10.6 0 .7-1.8-3.9-10.1-5.3-10.1z" fill="#ffffff"/>' +
            '<path d="M16 15.2c-.6 0-2.5 3.3-2.2 4 .2.6 4.2.6 4.4 0 .3-.7-1.6-4-2.2-4z" fill="#e60012"/>' +
            '<path d="M25.8 3.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="#ffffff"/>' +
            '</svg>'
        );
    }

    /* --- Jellyfin × P5R Brand Emblem (Preserves Jellyfin Silhouette with P5R Cutout Style) --- */
    function decorateHeaderBrandAndNav() {
        var brandLinks = document.querySelectorAll(
            'header a[href="#/"], header a[href="/"], header a[href="#/home"], header a[href="/home"], header a.MuiButton-sizeLarge, .MuiDrawer-root a[href="#/"], .MuiDrawer-root a[href="/"]'
        );
        var i;
        for (i = 0; i < brandLinks.length; i++) {
            var link = brandLinks[i];
            if (link.querySelector('.p5-brand-emblem')) {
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
            holder.innerHTML = buildJellyfinP5Emblem('p5-jf-clip-' + i);
            var svgNode = holder.firstChild;
            if (svgNode && img.parentNode) {
                img.parentNode.replaceChild(svgNode, img);
                link.classList.add('p5-brand-link');
            }
        }
    }

    /* --- Custom P5R Library Icons (Header Tabs + Jellyfin 12 MUI Top Bar + Side Drawer + MY MEDIA Tiles) --- */
    function decorateLibraryIcons() {
        var targets = document.querySelectorAll(
            '.headerTabs .emby-tab-button, .navMenuOption, .homeLibraryButton, header.MuiAppBar-root a.MuiButton-root:not(.MuiButton-sizeLarge)'
        );
        var i;
        for (i = 0; i < targets.length; i++) {
            var el = targets[i];
            if (el.getAttribute('data-p5-icon') === '1') {
                continue;
            }
            var isMuiTopBtn = !!(el.classList.contains('MuiButton-root') && !el.classList.contains('homeLibraryButton'));
            var labelNode = el.querySelector('.homeLibraryText, .emby-button-foreground, .navMenuOptionText') || el;
            var label = (labelNode.textContent || '').trim().toLowerCase();
            var svg = LIB_ICONS[label];
            if (!svg) {
                continue;
            }
            /* Avoid duplicating if icon already inserted */
            if (el.querySelector('.p5-lib-icon')) {
                el.setAttribute('data-p5-icon', '1');
                continue;
            }
            var isHomeTile = el.classList.contains('homeLibraryButton');
            var holder = document.createElement('span');
            holder.innerHTML = svg;
            var iconNode = holder.firstChild;
            if (iconNode && isHomeTile) {
                iconNode.setAttribute('class', 'p5-lib-icon p5-home-lib-icon');
            }
            var startIconWrap = isMuiTopBtn ? el.querySelector('.MuiButton-startIcon') : null;
            var oldIcon = startIconWrap
                ? (startIconWrap.querySelector('svg, .material-icons') || startIconWrap.firstChild)
                : el.querySelector('.homeLibraryIcon, .navMenuOptionIcon, .material-icons');
            if (oldIcon && oldIcon.parentNode && iconNode) {
                oldIcon.parentNode.replaceChild(iconNode, oldIcon);
            } else if (iconNode) {
                if (isHomeTile && labelNode.parentNode && labelNode !== el) {
                    labelNode.parentNode.insertBefore(iconNode, labelNode);
                } else if (labelNode.firstChild) {
                    labelNode.insertBefore(iconNode, labelNode.firstChild);
                } else {
                    labelNode.appendChild(iconNode);
                }
            }
            el.setAttribute('data-p5-icon', '1');
        }
    }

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

    /* --- Auto-Deduplicate Continue Watching (Latest Unfinished Only) --- */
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
            if (!state.heroPaused && state.heroEl && document.body.contains(state.heroEl)) {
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
                if (isDark) {
                    targetEl.classList.add('p5-logo-dark');
                } else {
                    targetEl.classList.remove('p5-logo-dark');
                }
            } catch (e) {
                /* cross-origin or canvas unavailable — keep default shadow */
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

        /* Toggle backdrop fade layers */
        var bgs = state.heroEl.querySelectorAll('.p5-hero-bg');
        var i;
        for (i = 0; i < bgs.length; i++) {
            bgs[i].classList.toggle('is-active', i === state.activeIndex);
        }

        /* Toggle indicator dots */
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
                playItem(s.playId);
            });
        }
        var infoBtn = content.querySelector('.p5-hero-btn-info');
        if (infoBtn) {
            infoBtn.addEventListener('click', function () {
                openDetails(s.detailsId);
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

        /* Wire hover pause */
        hero.addEventListener('mouseenter', function () {
            state.heroPaused = true;
        });
        hero.addEventListener('mouseleave', function () {
            state.heroPaused = false;
        });

        /* Wire arrow controls */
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

        /* Wire indicator dots */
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

        /* Wire mobile horizontal swipe (S25 Ultra) */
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

    /* --- Show / Movie Detail Page Enhancer (Backdrop + Inline ClearLogo + Expandable Details + Episodes Strip) --- */
    function removeDetailEnhancements() {
        var old = document.querySelectorAll('.p5-detail-backdrop, .p5-episodes-panel, .p5-detail-logo-wrap, .p5-more-info-btn');
        var i;
        for (i = 0; i < old.length; i++) {
            if (old[i].parentNode) {
                old[i].parentNode.removeChild(old[i]);
            }
        }
        var marked = document.querySelectorAll('.p5-has-detail-logo, .p5-details-expanded, .p5-has-inline-episodes, .p5-hide-seasons');
        for (i = 0; i < marked.length; i++) {
            marked[i].classList.remove('p5-has-detail-logo');
            marked[i].classList.remove('p5-details-expanded');
            marked[i].classList.remove('p5-has-inline-episodes');
            marked[i].classList.remove('p5-hide-seasons');
        }
        state.currentDetailId = '';
    }

    function formatRuntimeMinutes(ticks) {
        if (!ticks) {
            return '';
        }
        var mins = Math.round(ticks / 600000000);
        return mins > 0 ? (mins + 'm') : '';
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
        btn.innerHTML = '+ Details &amp; Tags &#9662;';
        btn.addEventListener('click', function () {
            var expanded = detailPage.classList.toggle('p5-details-expanded');
            btn.innerHTML = expanded ? '&minus; Hide Details &#9652;' : '+ Details &amp; Tags &#9662;';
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
            var played = false;
            var isNextUp = !!(nextUpId && ep.Id === nextUpId);
            if (isNextUp) {
                nextUpCardIdx = i;
            }
            if (ep.UserData) {
                played = !!ep.UserData.Played;
                if (typeof ep.UserData.PlayedPercentage === 'number') {
                    pct = Math.max(0, Math.min(100, Math.round(ep.UserData.PlayedPercentage)));
                }
            }
            var thumbStyle = thumb
                ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"')
                : '';
            var cardCls = 'p5-ep-card' + (played ? ' is-played' : '') + (isNextUp ? ' is-next-up' : '');
            html +=
                '<div class="' + cardCls + '" data-ep-id="' + escapeHtml(ep.Id) + '">' +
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
                    if (id) {
                        playItem(id);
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

    function mountSeriesEpisodesPanel(detailPage, seriesId, seasons, activeSeasonId, nextUpId) {
        if (!detailPage) {
            return;
        }
        var childrenSection = detailPage.querySelector('#childrenCollapsible');
        var listChildren = detailPage.querySelector('#listChildrenCollapsible');
        var secondaryContainer = detailPage.querySelector('.detailPageSecondaryContainer');
        var primary = detailPage.querySelector('.detailPagePrimaryContainer');
        if (!childrenSection && !listChildren && !secondaryContainer && !primary) {
            return;
        }

        var oldPanel = detailPage.querySelector('.p5-episodes-panel');
        if (oldPanel && oldPanel.parentNode) {
            oldPanel.parentNode.removeChild(oldPanel);
        }

        var seasonCount = (seasons && seasons.length) ? seasons.length : 0;
        if (seasonCount <= 1) {
            detailPage.classList.add('p5-hide-seasons');
        } else {
            detailPage.classList.remove('p5-hide-seasons');
        }

        var panel = document.createElement('section');
        panel.className = 'p5-episodes-panel' + (seasonCount <= 1 ? ' p5-single-season' : '');

        var tabsHtml = '';
        var i;
        if (seasonCount > 1) {
            for (i = 0; i < seasons.length; i++) {
                var sn = seasons[i];
                var activeCls = sn.Id === activeSeasonId ? ' is-active' : '';
                tabsHtml += '<button type="button" class="p5-season-tab' + activeCls + '" data-season-id="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>';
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

        if (childrenSection && childrenSection.parentNode) {
            childrenSection.parentNode.insertBefore(panel, childrenSection);
        } else if (listChildren && listChildren.parentNode) {
            listChildren.parentNode.insertBefore(panel, listChildren);
        } else if (secondaryContainer && secondaryContainer.parentNode) {
            secondaryContainer.insertBefore(panel, secondaryContainer.firstChild);
        } else if (primary && primary.parentNode) {
            if (primary.nextSibling) {
                primary.parentNode.insertBefore(panel, primary.nextSibling);
            } else {
                primary.parentNode.appendChild(panel);
            }
        }
        detailPage.classList.add('p5-has-inline-episodes');

        var tabBtns = panel.querySelectorAll('.p5-season-tab');
        for (i = 0; i < tabBtns.length; i++) {
            (function (btn) {
                btn.addEventListener('click', function () {
                    var sid = btn.getAttribute('data-season-id');
                    var j;
                    for (j = 0; j < tabBtns.length; j++) {
                        tabBtns[j].classList.toggle('is-active', tabBtns[j] === btn);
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
            activeDetail.classList.remove('p5-has-inline-episodes');
            activeDetail.classList.remove('p5-hide-seasons');
            mountDetailBackdrop(activeDetail, item);
            mountDetailLogo(activeDetail, item);
            mountDetailExpandToggle(activeDetail);

            if (item.Type !== 'Series') {
                var stalePanel = activeDetail.querySelector('.p5-episodes-panel');
                if (stalePanel && stalePanel.parentNode) {
                    stalePanel.parentNode.removeChild(stalePanel);
                }
                return;
            }
            Promise.all([
                getJSON('Shows/' + itemId + '/Seasons', { UserId: uid }).catch(function () { return null; }),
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
                    mountSeriesEpisodesPanel(currentDetail, itemId, seasons, activeSeasonId, nextUpId);
                }
            }).catch(function () {
                /* fail gracefully if show endpoints unavailable */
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
        function updateScroll() {
            ticking = false;
            if (!document.body) {
                return;
            }
            var top = window.pageYOffset || document.documentElement.scrollTop || 0;
            var scrollContainer = document.querySelector('.mainDrawer-scrollContainer, .scrollFrameY');
            if (scrollContainer && scrollContainer.scrollTop > top) {
                top = scrollContainer.scrollTop;
            }
            document.body.classList.toggle('p5-scrolled', top > 24);
        }
        function onScroll() {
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

    /* --- Episode Card Click -> Anime (Series) Page Redirector --- */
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

    function initEpisodeLinkRedirector() {
        if (state.epRedirectBound) {
            return;
        }
        state.epRedirectBound = true;
        document.addEventListener('click', function (ev) {
            var node = ev.target;
            var card = null;
            var isIgnoredControl = false;
            while (node && node !== document.body && node !== document) {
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
                        node.classList.contains('cardOverlayButton') ||
                        node.classList.contains('cardOverlayFab-primary') ||
                        node.classList.contains('btnCardOptions')
                    ))
                ) {
                    isIgnoredControl = true;
                }
                if (!card && node.classList && node.classList.contains('card') && node.getAttribute('data-type') === 'Episode') {
                    card = node;
                    break;
                }
                node = node.parentNode;
            }
            if (!card || isIgnoredControl) {
                return;
            }
            var epId = card.getAttribute('data-id') || '';
            var firstLink = card.querySelector('.cardText-first a[href*="id="]');
            var candidateId = firstLink ? extractIdFromHref(firstLink.getAttribute('href') || '') : '';
            var seriesId = '';
            if (candidateId && candidateId !== epId) {
                seriesId = candidateId;
            } else if (epId && state.epSeriesCache[epId]) {
                seriesId = state.epSeriesCache[epId];
            }

            if (seriesId) {
                ev.preventDefault();
                ev.stopPropagation();
                openDetails(seriesId);
                return;
            }

            if (epId && isApiReady()) {
                ev.preventDefault();
                ev.stopPropagation();
                var uid = getUserId();
                getJSON('Users/' + uid + '/Items/' + epId).then(function (item) {
                    var targetId = (item && item.SeriesId) ? item.SeriesId : epId;
                    if (item && item.SeriesId) {
                        state.epSeriesCache[epId] = item.SeriesId;
                    }
                    openDetails(targetId);
                }).catch(function () {
                    openDetails(epId);
                });
            }
        }, true);
    }

    /* --- Main Route Synchronizer --- */
    function syncUi() {
        updateBackdropMode();
        decorateHeaderBrandAndNav();
        decorateLibraryIcons();
        enhanceBlockTitles();
        deduplicateContinueWatching();

        if (!isApiReady()) {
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
                var fetcher;
                if (isMovieLibrary(lib)) {
                    fetcher = fetchMovieLibrarySlides(lib);
                } else if (isTvLibrary(lib)) {
                    fetcher = fetchTvLibrarySlides(lib);
                } else {
                    fetcher = fetchTvLibrarySlides(lib);
                }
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
        initEpisodeLinkRedirector();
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
