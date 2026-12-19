/* ==========================================================================
   Phantom Stream v3 — Netflix × Persona 5 Royal Hero & UI Enhancer
   ES2019-compatible (safe for Windows Jellyfin Media Player QtWebEngine,
   official Android Jellyfin app on S25 Ultra, and modern web browsers).

   Features:
   - Detail-only backdrop guard (body.p5-allow-backdrop) stops show backdrops
     from bleeding or cropping behind Home and Library rows
   - Rotating Hero Banner on Home page (latest & featured picks across libraries)
   - Context-aware Hero Banner on active Library tabs:
       * TV / Series libraries (Airing, Anime, Shows, Animation):
         displays the LATEST UPDATED EPISODE per series (deduplicated by SeriesId)
       * Movie libraries (Anime Movies, Movies):
         displays newest / featured movies
   - Auto-deduplicates Continue Watching so only the latest unfinished episode
     (highest SxxExx) per show appears (so multi-episode partial progress shows only the latest episode)
   - P5R calling-card block-letter styling for ASCII-only UI section headings
     (including Detail sections; skips Japanese / Traditional Chinese titles)
   - Custom inline SVG P5R library icons in top tabs, side drawer, and MY MEDIA
     Calling-Card Tiles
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
        heroTimer: null,
        heroPaused: false,
        slides: [],
        activeIndex: 0,
        heroEl: null,
        refreshTimer: null,
        observer: null
    };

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

    function isBlockedPage() {
        var h = (window.location.hash || '').toLowerCase();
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
            if (h.indexOf(blocked[i]) !== -1) {
                return true;
            }
        }
        if (document.querySelector('#loginPage:not(.hide)')) {
            return true;
        }
        return false;
    }

    function isDetailPage() {
        var h = (window.location.hash || '').toLowerCase();
        if (h.indexOf('details') !== -1 || h.indexOf('item?') !== -1) {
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
        var h = (window.location.hash || '').toLowerCase();
        if (isBlockedPage()) {
            return false;
        }
        if (h === '' || h === '#' || h === '#/' || h.indexOf('#/home') === 0 || h.indexOf('#/index') === 0) {
            return !!document.querySelector('.homeSectionsContainer');
        }
        return false;
    }

    function getCurrentLibraryId() {
        if (isBlockedPage() || isHomePage()) {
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

    /* --- Transform Raw Jellyfin Item into Hero Slide --- */
    function toSlide(item, mode, libName) {
        var isEpisode = item.Type === 'Episode';
        var title = isEpisode ? (item.SeriesName || item.Name || '') : (item.Name || '');
        var epSub = '';
        var badge = '';
        var playId = item.Id;
        var detailsId = isEpisode ? (item.SeriesId || item.Id) : item.Id;
        var playLabel = 'Play';
        var infoLabel = isEpisode ? 'Series' : 'Details';

        if (isEpisode) {
            var s = item.ParentIndexNumber;
            var e = item.IndexNumber;
            var code = '';
            if (typeof s === 'number' && typeof e === 'number') {
                code = 'S' + pad2(s) + ' E' + pad2(e);
            } else if (typeof e === 'number') {
                code = 'EP ' + pad2(e);
            }
            badge = code ? ('LATEST EPISODE · ' + code) : 'LATEST EPISODE';
            epSub = (code ? (code + ' — ') : '') + (item.Name || '');
            playLabel = 'Play Latest';
        } else if (mode === 'movie') {
            badge = libName ? ('NEW IN ' + libName.toUpperCase()) : 'NEW ARRIVAL';
            playLabel = 'Play Movie';
        } else {
            badge = libName ? ('FEATURED · ' + libName.toUpperCase()) : 'FEATURED PICK';
        }

        var isFav = !!(item.UserData && item.UserData.IsFavorite);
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
            overview: item.Overview || '',
            rating: item.CommunityRating ? item.CommunityRating.toFixed(1) : '',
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
        var fields = 'Overview,Genres,CommunityRating,ProductionYear,SeriesName,SeriesId,ParentIndexNumber,IndexNumber,ImageTags,BackdropImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag';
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
        var epFields = 'Overview,Genres,CommunityRating,ProductionYear,SeriesName,SeriesId,ParentIndexNumber,IndexNumber,ImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag';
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
        var fields = 'Overview,Genres,CommunityRating,ProductionYear,ImageTags,BackdropImageTags';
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
                    btnEl.innerHTML = '<span>' + (nextState ? '&#9829;' : '&#9825;') + '</span>';
                    btnEl.setAttribute('aria-label', nextState ? 'Remove from Favorites' : 'Add to Favorites');
                }
            })
            .catch(function () {
                /* silently ignore network hiccups */
            });
    }

    /* --- P5R Cutout Block-Letter Enhancer (ASCII-only UI headings) --- */
    function buildBlockHtml(text) {
        var html = '';
        var idx = 0;
        var i;
        for (i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            if (ch === ' ') {
                html += '<span class="p5-blk-sp"> </span>';
                continue;
            }
            var cls = 'p5-blk';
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
        return '<span class="p5-blk-wrap">' + html + '</span>';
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
            el.innerHTML = buildBlockHtml(raw);
            el.setAttribute('data-p5-blk', '1');
        }
    }

    /* --- Custom P5R Library Icons (Header Tabs + Side Drawer + MY MEDIA Tiles) --- */
    function decorateLibraryIcons() {
        var targets = document.querySelectorAll('.headerTabs .emby-tab-button, .navMenuOption, .homeLibraryButton');
        var i;
        for (i = 0; i < targets.length; i++) {
            var el = targets[i];
            if (el.getAttribute('data-p5-icon') === '1') {
                continue;
            }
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
            var oldIcon = el.querySelector('.homeLibraryIcon, .navMenuOptionIcon, .material-icons');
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

        /* Rebuild left content stack */
        var content = state.heroEl.querySelector('.p5-hero-content');
        if (!content) {
            return;
        }

        var metaParts = [];
        if (s.rating) {
            metaParts.push('<span class="p5-hero-rating">&#9733; ' + escapeHtml(s.rating) + '</span>');
        }
        if (s.year) {
            metaParts.push('<span>' + escapeHtml(s.year) + '</span>');
        }
        for (i = 0; i < s.genres.length; i++) {
            metaParts.push('<span class="p5-hero-genre">' + escapeHtml(s.genres[i]) + '</span>');
        }

        var titleHtml;
        if (s.logoUrl) {
            titleHtml =
                '<img class="p5-hero-logo" src="' + escapeHtml(s.logoUrl) + '" alt="' + escapeHtml(s.title) + '" />' +
                '<h1 class="p5-hero-title" style="display:none;">' + escapeHtml(s.title) + '</h1>';
        } else {
            titleHtml = '<h1 class="p5-hero-title">' + escapeHtml(s.title) + '</h1>';
        }

        var epHtml = s.epSub ? ('<p class="p5-hero-ep-sub">' + escapeHtml(s.epSub) + '</p>') : '';
        var overviewHtml = s.overview ? ('<p class="p5-hero-overview">' + escapeHtml(s.overview) + '</p>') : '';
        var favChar = s.isFav ? '&#9829;' : '&#9825;';
        var favCls = s.isFav ? 'p5-hero-btn p5-hero-btn-fav is-fav' : 'p5-hero-btn p5-hero-btn-fav';

        content.innerHTML =
            '<div class="p5-hero-badge"><span class="p5-hero-badge-inner">' + escapeHtml(s.badge) + '</span></div>' +
            titleHtml +
            epHtml +
            (metaParts.length ? ('<div class="p5-hero-meta">' + metaParts.join('') + '</div>') : '') +
            overviewHtml +
            '<div class="p5-hero-actions">' +
                '<button type="button" class="p5-hero-btn p5-hero-btn-play"><span>&#9654; ' + escapeHtml(s.playLabel) + '</span></button>' +
                '<button type="button" class="p5-hero-btn p5-hero-btn-info"><span>i ' + escapeHtml(s.infoLabel) + '</span></button>' +
                '<button type="button" class="' + favCls + '" aria-label="Favorite"><span>' + favChar + '</span></button>' +
            '</div>';

        /* Graceful fallback if ClearLogo image doesn't exist on server */
        var logoImg = content.querySelector('.p5-hero-logo');
        if (logoImg) {
            logoImg.onerror = function () {
                logoImg.style.display = 'none';
                var fallback = content.querySelector('.p5-hero-title');
                if (fallback) {
                    fallback.style.display = '';
                }
            };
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
        var activeBtn = document.querySelector('.headerTabs .emby-tab-button-active');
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

    /* --- Main Route Synchronizer --- */
    function syncUi() {
        updateBackdropMode();
        decorateLibraryIcons();
        enhanceBlockTitles();
        deduplicateContinueWatching();

        if (!isApiReady()) {
            return;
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
            } else if (attempts >= 60) {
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
