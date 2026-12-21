/* ==========================================================================
   DOUBLE2 (D2) v2 — Comic-Realistic Tokyo Noir × Modern Glass Streaming
   Standalone Jellyfin 12.x UI & UX enhancer (ES2019 safe).
   Leaves legacy p5r-netflix-hero.js untouched as rollback backup.
   ========================================================================== */

(function () {
    'use strict';

    if (window.__d2V2Loaded) {
        return;
    }
    window.__d2V2Loaded = true;

    /* --- Detect asset base (supports GitHub Pages or local preview override) --- */
    function resolveAssetBase() {
        if (window.__D2_ASSET_BASE__) {
            return String(window.__D2_ASSET_BASE__).replace(/\/+$/, '') + '/';
        }
        var scripts = document.getElementsByTagName('script');
        var i;
        for (i = scripts.length - 1; i >= 0; i--) {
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
    var NEW_EP_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
    var CATALOG_TTL_MS = 5 * 60 * 1000;
    var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

    var state = {
        views: {},
        viewsOrder: [],
        viewsLoaded: false,
        viewsPromise: null,
        libShowcase: {},
        libShowcasePromise: null,
        catalog: null,
        catalogFetchedAt: 0,
        catalogPromise: null,
        currentRouteKey: '',
        heroEl: null,
        heroTimer: null,
        heroPaused: false,
        heroTransitioning: false,
        slides: [],
        activeIndex: 0,
        heroLibTitle: '',
        modalEl: null,
        modalDeck: [],
        modalDeckIndex: -1,
        modalReqToken: 0,
        modalSeriesId: '',
        modalKeyBound: false,
        searchKbdIdx: -1,
        searchTimer: null,
        flipTimer: null,
        flipCursor: 0,
        badgeCache: null,
        badgeFetchedAt: 0,
        badgeLoading: false,
        epSeriesCache: {},
        mascotScenario: 'patrol',
        mascotPos: 16,
        mascotPatrolTimer: null,
        mascotIdleTimer: null,
        mascotBubbleTimer: null,
        mascotPetIdx: 0,
        mascotLockedScenario: false,
        osdDrawerOpen: false,
        osdSeriesId: '',
        osdCurrentEpId: '',
        observer: null,
        refreshTimer: null,
        cardInterceptBound: false,
        shortcutsBound: false
    };

    /* --- Crisp Unified SVG Icons (no emoji chrome) --- */
    var ICONS = {
        home: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l9 7.8-1.3 1.5-1.7-1.5V20h-5v-5.5h-2V20H6v-9.2l-1.7 1.5L3 10.8 12 3z"/></svg>',
        airing: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 11-13h-7l0-7z"/></svg>',
        anime: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.7 6.3L21 11l-6.3 2.7L12 20l-2.7-6.3L3 11l6.3-2.7L12 2z"/></svg>',
        movies: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm2 2v3h3V7H6zm0 7v3h3v-3H6zm9-7v3h3V7h-3zm0 7v3h3v-3h-3z"/></svg>',
        fav: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21L3.5 11.4 7.2 4.5 12 8.4l4.8-3.9 3.7 6.9L12 21z"/></svg>',
        favOutline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" aria-hidden="true"><path d="M12 21L3.5 11.4 7.2 4.5 12 8.4l4.8-3.9 3.7 6.9L12 21z"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.8 4.8-1.5 1.5-4.8-4.8A7.5 7.5 0 1110.5 3zm0 2.2a5.3 5.3 0 100 10.6 5.3 5.3 0 000-10.6z"/></svg>',
        dice: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm2.8 4.2a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm8.4 0a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zM12 10.4a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm-4.2 3.2a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2zm8.4 0a1.6 1.6 0 100 3.2 1.6 1.6 0 000-3.2z"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.2L20 12 6.5 19.8 9.2 12z"/></svg>',
        info: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l9.2 5.2v9.6L12 22l-9.2-5.2V7.2L12 2zm-1.1 7.6v6.6h2.2V9.6h-2.2zm0-3.1v2.1h2.2V6.5h-2.2z"/></svg>',
        ext: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 3h7v7h-2.2V6.7l-9.1 9.1-1.5-1.5 9.1-9.1H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>',
        cat: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 3L11 7.5 6.5 12 2 7.5 6.5 3zm11 0L22 7.5 17.5 12 13 7.5 17.5 3zm-11 9L11 16.5 6.5 21 2 16.5 6.5 12zm11 0L22 16.5 17.5 21 13 16.5 17.5 12z"/></svg>',
        episodes: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5h16v2.4H4V5zm0 5.5h16v2.4H4v-2.4zm0 5.5h11v2.4H4V16zm13-1.2l4.5 2.7L17 20.2v-5.4z"/></svg>'
    };

    /* --- Helpers --- */
    function isApiReady() {
        return !!(window.ApiClient && typeof window.ApiClient.getCurrentUserId === 'function' && window.ApiClient.getCurrentUserId());
    }
    function getUserId() { return window.ApiClient.getCurrentUserId(); }
    function getServerId() {
        if (window.ApiClient && typeof window.ApiClient.serverId === 'function') {
            var sid = window.ApiClient.serverId();
            if (sid) return sid;
        }
        var el = document.querySelector('[data-serverid]');
        return el ? (el.getAttribute('data-serverid') || '') : '';
    }
    function getDeviceId() {
        try { return (window.ApiClient && window.ApiClient.deviceId) ? (window.ApiClient.deviceId() || '') : ''; }
        catch (e) { return ''; }
    }
    function getApiUrl(path, params) { return window.ApiClient.getUrl(path, params || {}); }
    function getJSON(path, params) { return window.ApiClient.getJSON(getApiUrl(path, params)); }
    function escapeHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function pad2(n) {
        var x = parseInt(n, 10);
        return isNaN(x) ? '' : (x < 10 ? '0' + x : String(x));
    }
    function trimText(t, max) {
        var c = String(t || '').replace(/\s+/g, ' ').trim();
        if (c.length <= max) return c;
        return c.slice(0, max - 1).replace(/[,;:\s]+$/, '') + '…';
    }
    function isAscii(s) { return /^[\x20-\x7E]+$/.test(s); }
    function isRecentIso(iso) {
        if (!iso) return false;
        var t = Date.parse(iso);
        return !isNaN(t) && (Date.now() - t) <= NEW_EP_DAYS_MS;
    }
    function formatRuntime(ticks) {
        if (!ticks) return '';
        var m = Math.round(ticks / 600000000);
        return m > 0 ? (m + 'm') : '';
    }
    function isReducedMotion() {
        try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
        catch (e) { return false; }
    }
    function getQueryParam(name) {
        var sources = [window.location.hash || '', window.location.search || ''];
        var i, j;
        for (i = 0; i < sources.length; i++) {
            var q = sources[i].indexOf('?');
            if (q === -1) continue;
            var pairs = sources[i].slice(q + 1).split('&');
            for (j = 0; j < pairs.length; j++) {
                var kv = pairs[j].split('=');
                if (decodeURIComponent(kv[0] || '') === name) {
                    return decodeURIComponent(kv[1] || '');
                }
            }
        }
        return '';
    }
    function extractIdFromHref(href) {
        if (!href) return '';
        var m = String(href).match(/[?&]id=([^&#]+)/i);
        return m ? decodeURIComponent(m[1]) : '';
    }
    function getRoutePath() {
        var h = (window.location.hash || '').toLowerCase();
        var cleaned = h ? h.replace(/^#!?\/?/, '') : (window.location.pathname || '').toLowerCase().replace(/^\/web\/?/, '');
        var q = cleaned.indexOf('?');
        if (q !== -1) cleaned = cleaned.slice(0, q);
        return cleaned.replace(/\.html$/, '');
    }
    function isVideoPage() {
        return getRoutePath().indexOf('video') !== -1 ||
            document.documentElement.classList.contains('transparentDocument') ||
            !!document.querySelector('#videoOsdPage:not(.hide)');
    }
    function isDashboardRoute() {
        var r = getRoutePath();
        var list = ['dashboard', 'configuration', 'plugins', 'log', 'networking', 'playback', 'branding', 'libraries', 'users', 'mypreferences', 'scheduledtasks', 'wizard', 'selectserver'];
        for (var i = 0; i < list.length; i++) {
            if (r.indexOf(list[i]) !== -1) return true;
        }
        return false;
    }
    function isLoginPage() {
        return getRoutePath().indexOf('login') !== -1 || !!document.querySelector('#loginPage:not(.hide)');
    }
    function isDetailPage() {
        return !isVideoPage() && (getRoutePath().indexOf('details') !== -1 || getRoutePath() === 'item' || !!document.querySelector('#itemDetailPage:not(.hide)'));
    }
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
    function isMovieLib(lib) {
        if (!lib) return false;
        return String(lib.collectionType || '').toLowerCase() === 'movies' ||
            String(lib.name || '').toLowerCase().indexOf('movie') !== -1;
    }

    /* --- Romaji Search Engine (kana-to-romaji + folder path extraction) --- */
    var KANA_DIGRAPH = {
        'きゃ':'kya','きゅ':'kyu','きょ':'kyo','しゃ':'sha','しゅ':'shu','しょ':'sho','ちゃ':'cha','ちゅ':'chu','ちょ':'cho',
        'にゃ':'nya','にゅ':'nyu','にょ':'nyo','ひゃ':'hya','ひゅ':'hyu','ひょ':'hyo','みゃ':'mya','みゅ':'myu','みょ':'myo',
        'りゃ':'rya','りゅ':'ryu','りょ':'ryo','ぎゃ':'gya','ぎゅ':'gyu','ぎょ':'gyo','じゃ':'ja','じゅ':'ju','じょ':'jo',
        'びゃ':'bya','びゅ':'byu','びょ':'byo','ぴゃ':'pya','ぴゅ':'pyu','ぴょ':'pyo'
    };
    var KANA_MONO = {
        'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
        'さ':'sa','し':'shi','す':'su','せ':'se','そ':'so','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
        'な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no','は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho',
        'ま':'ma','み':'mi','む':'mu','め':'me','も':'mo','や':'ya','ゆ':'yu','よ':'yo','ら':'ra','り':'ri',
        'る':'ru','れ':'re','ろ':'ro','わ':'wa','を':'o','ん':'n','が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go',
        'ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo','だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do',
        'ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo','ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po'
    };
    function kanaToRomaji(input) {
        var hira = String(input || '').replace(/[\u30A1-\u30F6]/g, function (c) {
            return String.fromCharCode(c.charCodeAt(0) - 0x60);
        });
        var out = '', i = 0;
        while (i < hira.length) {
            var ch = hira.charAt(i);
            if (ch === 'っ' && i + 1 < hira.length) {
                var nr = KANA_DIGRAPH[hira.slice(i + 1, i + 3)] || KANA_MONO[hira.charAt(i + 1)] || '';
                if (nr) out += nr.charAt(0);
                i++; continue;
            }
            if (ch === 'ー' && out.length) {
                var last = out.charAt(out.length - 1);
                if ('aeiou'.indexOf(last) !== -1) out += last;
                i++; continue;
            }
            if (i + 1 < hira.length && KANA_DIGRAPH[hira.slice(i, i + 2)]) {
                out += KANA_DIGRAPH[hira.slice(i, i + 2)];
                i += 2; continue;
            }
            out += KANA_MONO[ch] || ch;
            i++;
        }
        return out;
    }
    function extractRomajiFromPath(p) {
        if (!p) return '';
        var parts = String(p).replace(/\\/g, '/').split('/').filter(Boolean);
        if (!parts.length) return '';
        var leaf = parts[parts.length - 1];
        if (/\.(mkv|mp4|avi|mov|webm|m2ts|ts|iso)$/i.test(leaf) && parts.length >= 2) {
            leaf = parts[parts.length - 2];
        }
        return leaf.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s*\((?:19|20)\d{2}\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function normKey(s) {
        return String(s || '').toLowerCase().replace(/[\u3000\s\-_:.,!?'"()\[\]\/\\]+/g, ' ').trim();
    }

    /* --- Image URL Builders (with explicit backdrop vs poster flag!) --- */
    function buildBackdropInfo(item) {
        if (!item) return { url: '', isFallback: false };
        if (item.ParentBackdropItemId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length) {
            return {
                url: getApiUrl('Items/' + item.ParentBackdropItemId + '/Images/Backdrop/0', { maxWidth: 1920, quality: 88, tag: item.ParentBackdropImageTags[0] }),
                isFallback: false
            };
        }
        if (item.BackdropImageTags && item.BackdropImageTags.length) {
            return {
                url: getApiUrl('Items/' + item.Id + '/Images/Backdrop/0', { maxWidth: 1920, quality: 88, tag: item.BackdropImageTags[0] }),
                isFallback: false
            };
        }
        if (item.SeriesId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length) {
            return {
                url: getApiUrl('Items/' + item.SeriesId + '/Images/Backdrop/0', { maxWidth: 1920, quality: 88, tag: item.ParentBackdropImageTags[0] }),
                isFallback: false
            };
        }
        if (item.SeriesId && item.SeriesPrimaryImageTag) {
            return {
                url: getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 960, quality: 86, tag: item.SeriesPrimaryImageTag }),
                isFallback: true
            };
        }
        if (item.ImageTags && item.ImageTags.Primary) {
            return {
                url: getApiUrl('Items/' + item.Id + '/Images/Primary', { maxWidth: 960, quality: 86, tag: item.ImageTags.Primary }),
                isFallback: true
            };
        }
        if (item.SeriesId) {
            return {
                url: getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 960, quality: 86 }),
                isFallback: true
            };
        }
        if (item.Id) {
            return {
                url: getApiUrl('Items/' + item.Id + '/Images/Primary', { maxWidth: 960, quality: 86 }),
                isFallback: true
            };
        }
        return { url: '', isFallback: true };
    }
    function buildLogoUrl(item) {
        if (!item) return '';
        if (item.ParentLogoItemId && item.ParentLogoImageTag) {
            return getApiUrl('Items/' + item.ParentLogoItemId + '/Images/Logo', { maxWidth: 520, quality: 90, tag: item.ParentLogoImageTag });
        }
        if (item.ImageTags && item.ImageTags.Logo) {
            return getApiUrl('Items/' + item.Id + '/Images/Logo', { maxWidth: 520, quality: 90, tag: item.ImageTags.Logo });
        }
        if (item.SeriesId) {
            return getApiUrl('Items/' + item.SeriesId + '/Images/Logo', { maxWidth: 520, quality: 90 });
        }
        return '';
    }
    function buildPosterUrl(item) {
        if (!item) return '';
        if (item.ImageTags && item.ImageTags.Primary) {
            return getApiUrl('Items/' + item.Id + '/Images/Primary', { maxWidth: 460, quality: 88, tag: item.ImageTags.Primary });
        }
        if (item.SeriesId && item.SeriesPrimaryImageTag) {
            return getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 460, quality: 88, tag: item.SeriesPrimaryImageTag });
        }
        return '';
    }
    function buildEpisodeThumbUrl(ep) {
        if (!ep) return '';
        if (ep.ImageTags && ep.ImageTags.Primary) {
            return getApiUrl('Items/' + ep.Id + '/Images/Primary', { maxWidth: 640, quality: 86, tag: ep.ImageTags.Primary });
        }
        return buildBackdropInfo(ep).url;
    }
    function hasBdFlag(item) {
        var name = String((item && (item.Path || item.Name)) || '');
        return /\b(BD|BDRip|Blu-?ray)\b/i.test(name);
    }
    function detectDarkLogo(imgEl) {
        try {
            imgEl.addEventListener('load', function () {
                try {
                    var c = document.createElement('canvas');
                    c.width = 48; c.height = 24;
                    var ctx = c.getContext('2d');
                    ctx.drawImage(imgEl, 0, 0, 48, 24);
                    var d = ctx.getImageData(0, 0, 48, 24).data;
                    var sum = 0, cnt = 0;
                    for (var i = 0; i < d.length; i += 4) {
                        if (d[i + 3] > 140) {
                            sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                            cnt++;
                        }
                    }
                    if (cnt > 20 && (sum / cnt) < 62) {
                        imgEl.classList.add('is-dark-logo');
                    }
                } catch (e) { /* tainted canvas ok */ }
            });
        } catch (e) { /* ignore */ }
    }

    /* --- Cityscape Backdrop + Login Logo --- */
    function ensureCityBackdrop() {
        if (document.getElementById('d2-city-backdrop') || !document.body) return;
        var el = document.createElement('div');
        el.id = 'd2-city-backdrop';
        el.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(el, document.body.firstChild);

        window.addEventListener('scroll', function () {
            if (isReducedMotion() || isVideoPage()) return;
            var y = window.scrollY || document.documentElement.scrollTop || 0;
            el.style.setProperty('--d2-city-parallax', Math.min(28, Math.round(y * 0.04)) + 'px');
        }, { passive: true });
    }
    function enhanceLoginPage() {
        var login = document.querySelector('#loginPage:not(.hide)');
        if (!login || login.querySelector('.d2-login-logo')) return;
        var box = login.querySelector('.padded-left.padded-right.padded-bottom-page') || login;
        var img = document.createElement('img');
        img.className = 'd2-login-logo';
        img.src = LOGO_URL;
        img.alt = 'DOUBLE2';
        box.insertBefore(img, box.firstChild);
    }

    /* --- Data Fetchers --- */
    function ensureViews() {
        if (state.viewsLoaded) return Promise.resolve(state.views);
        if (state.viewsPromise) return state.viewsPromise;
        state.viewsPromise = getJSON('Users/' + getUserId() + '/Views').then(function (res) {
            var map = {}, order = [], items = (res && res.Items) ? res.Items : [];
            for (var i = 0; i < items.length; i++) {
                var v = items[i];
                if (v && v.Id) {
                    var obj = { id: v.Id, name: v.Name || '', collectionType: v.CollectionType || '' };
                    map[v.Id] = obj;
                    order.push(obj);
                }
            }
            state.views = map;
            state.viewsOrder = order;
            state.viewsLoaded = true;
            return map;
        }).catch(function () {
            state.viewsPromise = null;
            return {};
        });
        return state.viewsPromise;
    }
    function getLibraryHash(lib) {
        if (!lib || !lib.id) return '#/home';
        return isMovieLib(lib) ? ('#/movies?topParentId=' + encodeURIComponent(lib.id)) : ('#/tv?topParentId=' + encodeURIComponent(lib.id));
    }
    function ensureSearchCatalog() {
        if (state.catalog && (Date.now() - state.catalogFetchedAt) < CATALOG_TTL_MS) return Promise.resolve(state.catalog);
        if (state.catalogPromise) return state.catalogPromise;
        state.catalogPromise = getJSON('Users/' + getUserId() + '/Items', {
            IncludeItemTypes: 'Series,Movie',
            Recursive: true,
            Limit: 2000,
            Fields: 'Path,OriginalTitle,SortName,ProductionYear,CommunityRating,Genres,ImageTags,BackdropImageTags,UserData'
        }).then(function (res) {
            var items = (res && res.Items) ? res.Items : [];
            var out = [];
            for (var i = 0; i < items.length; i++) {
                var it = items[i];
                if (!it || !it.Id) continue;
                var romaji = extractRomajiFromPath(it.Path);
                out.push({
                    id: it.Id,
                    type: it.Type || 'Series',
                    title: it.Name || romaji || 'Untitled',
                    romaji: romaji,
                    year: it.ProductionYear ? String(it.ProductionYear) : '',
                    rating: (typeof it.CommunityRating === 'number' && it.CommunityRating > 0) ? it.CommunityRating.toFixed(1) : '',
                    ratingNum: (typeof it.CommunityRating === 'number') ? it.CommunityRating : 0,
                    posterUrl: buildPosterUrl(it),
                    played: !!(it.UserData && it.UserData.Played),
                    keys: [normKey(romaji), normKey(it.Name), normKey(kanaToRomaji(it.Name)), normKey(it.OriginalTitle), normKey(kanaToRomaji(it.OriginalTitle))]
                });
            }
            state.catalog = out;
            state.catalogFetchedAt = Date.now();
            state.catalogPromise = null;
            return out;
        }).catch(function () {
            state.catalogPromise = null;
            return state.catalog || [];
        });
        return state.catalogPromise;
    }
    function getRecentSearches() {
        try {
            var r = JSON.parse(window.localStorage.getItem('d2RecentSearches') || '[]');
            return Array.isArray(r) ? r.slice(0, 5) : [];
        } catch (e) { return []; }
    }
    function saveRecentSearch(q) {
        var clean = String(q || '').replace(/\s+/g, ' ').trim();
        if (clean.length < 2) return;
        var next = [clean], prev = getRecentSearches();
        for (var i = 0; i < prev.length && next.length < 5; i++) {
            if (prev[i].toLowerCase() !== clean.toLowerCase()) next.push(prev[i]);
        }
        try { window.localStorage.setItem('d2RecentSearches', JSON.stringify(next)); } catch (e) { /* ignore */ }
    }
    function searchRomaji(query) {
        var q = normKey(kanaToRomaji(query));
        if (!q) return Promise.resolve([]);
        var qn = q.replace(/\s+/g, '');
        return ensureSearchCatalog().then(function (list) {
            var matches = [];
            for (var i = 0; i < list.length; i++) {
                var e = list[i], best = 9999;
                for (var k = 0; k < e.keys.length; k++) {
                    var key = e.keys[k];
                    if (!key) continue;
                    var idx = key.indexOf(q);
                    if (idx === -1 && qn.length >= 2) idx = key.replace(/\s+/g, '').indexOf(qn);
                    if (idx !== -1) {
                        var sc = (k === 0 ? 0 : 12) + ((idx === 0 || key.charAt(idx - 1) === ' ') ? 0 : 10) + idx;
                        if (sc < best) best = sc;
                    }
                }
                if (best < 9999) matches.push({ e: e, s: best });
            }
            matches.sort(function (a, b) { return a.s !== b.s ? a.s - b.s : a.e.title.localeCompare(b.e.title); });
            return matches.slice(0, 10).map(function (m) { return m.e; });
        });
    }

    /* --- Playback & Favorite Actions --- */
    function playViaSessionApi(itemId, posTicks) {
        if (!isApiReady() || typeof window.ApiClient.ajax !== 'function') return false;
        var dev = getDeviceId();
        getJSON('Sessions').then(function (sessions) {
            if (!Array.isArray(sessions) || !sessions.length) return;
            var target = null;
            for (var i = 0; i < sessions.length; i++) {
                if (dev && sessions[i].DeviceId === dev) { target = sessions[i]; break; }
            }
            if (target && target.Id) {
                var params = { PlayCommand: 'PlayNow', ItemIds: itemId };
                if (posTicks > 0) params.StartPositionTicks = posTicks;
                window.ApiClient.ajax({ type: 'POST', url: getApiUrl('Sessions/' + target.Id + '/Playing', params) });
            }
        }).catch(function () { /* ignore */ });
        return true;
    }
    function playItem(itemId, opts) {
        if (!itemId) return;
        var meta = opts || {};
        if (!meta.fromVideo) closeQuickView();
        else closeOsdDrawer();
        var itemType = meta.type || 'Episode';
        var posTicks = (typeof meta.positionTicks === 'number' && meta.positionTicks > 0) ? meta.positionTicks : 0;

        try {
            if (window.playbackManager && typeof window.playbackManager.play === 'function') {
                var pOpts = { ids: [itemId] };
                if (posTicks > 0) pOpts.startPositionTicks = posTicks;
                window.playbackManager.play(pOpts);
                return;
            }
        } catch (e) { /* fall through */ }

        var container = document.querySelector('.page:not(.hide) .itemsContainer') || document.querySelector('.itemsContainer');
        if (container) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'itemAction d2-play-bridge';
            btn.setAttribute('data-action', posTicks > 0 ? 'resume' : 'play');
            btn.setAttribute('data-id', itemId);
            btn.setAttribute('data-serverid', getServerId());
            btn.setAttribute('data-type', itemType);
            btn.setAttribute('data-mediatype', 'Video');
            btn.setAttribute('data-isfolder', (itemType === 'Series' || itemType === 'Season') ? 'true' : 'false');
            btn.setAttribute('data-positionticks', String(posTicks));
            btn.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;';
            container.appendChild(btn);
            btn.click();
            window.setTimeout(function () { if (btn.parentNode) btn.parentNode.removeChild(btn); }, 80);
            return;
        }
        if (!playViaSessionApi(itemId, posTicks)) {
            window.location.hash = '#/details?id=' + encodeURIComponent(itemId);
        }
    }
    function toggleFavorite(targetId, curFav, btnEl, onDone) {
        if (!isApiReady() || !targetId || typeof window.ApiClient.updateFavoriteStatus !== 'function') return;
        var next = !curFav;
        Promise.resolve(window.ApiClient.updateFavoriteStatus(getUserId(), targetId, next)).then(function () {
            if (btnEl) {
                btnEl.classList.toggle('is-fav', next);
                btnEl.innerHTML = next ? ICONS.fav : ICONS.favOutline;
                btnEl.setAttribute('aria-label', next ? 'Remove from Favorites' : 'Add to Favorites');
            }
            if (typeof onDone === 'function') onDone(next);
        }).catch(function () { /* ignore */ });
    }

    /* --- 8-Scenario Interactive Morgana Mascot --- */
    function buildMascotSvg() {
        return (
            '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">' +
                '<g class="d2-m-tail">' +
                    '<rect x="1" y="9" width="2" height="1" fill="#161822"/>' +
                    '<rect x="0" y="7" width="2" height="2" fill="#161822"/>' +
                    '<rect x="0" y="5" width="1" height="2" fill="#dc1428"/>' +
                '</g>' +
                '<rect x="4" y="2" width="2" height="2" fill="#161822"/>' +
                '<rect x="5" y="3" width="1" height="1" fill="#dc1428"/>' +
                '<rect x="10" y="2" width="2" height="2" fill="#161822"/>' +
                '<rect x="10" y="3" width="1" height="1" fill="#dc1428"/>' +
                '<rect x="4" y="3" width="7" height="1" fill="#161822"/>' +
                '<rect x="3" y="4" width="9" height="6" fill="#161822"/>' +
                '<rect x="5" y="8" width="6" height="2" fill="#f7f8fc"/>' +
                '<rect x="3" y="10" width="9" height="3" fill="#dc1428"/>' +
                '<rect x="5" y="11" width="6" height="2" fill="#161822"/>' +
                '<rect x="9" y="11" width="2" height="1" fill="#f5c518"/>' +
                '<g class="d2-m-paws-a"><rect x="4" y="13" width="2" height="2" fill="#f7f8fc"/><rect x="9" y="13" width="2" height="1" fill="#f7f8fc"/></g>' +
                '<g class="d2-m-paws-b"><rect x="4" y="13" width="2" height="1" fill="#f7f8fc"/><rect x="9" y="13" width="2" height="2" fill="#f7f8fc"/></g>' +
                '<g class="d2-m-eyes">' +
                    '<rect x="6" y="5" width="2" height="2" fill="#59d2ff"/><rect x="7" y="5" width="1" height="1" fill="#ffffff"/>' +
                    '<rect x="10" y="5" width="2" height="2" fill="#59d2ff"/><rect x="11" y="5" width="1" height="1" fill="#ffffff"/>' +
                '</g>' +
                '<rect x="9" y="7" width="1" height="1" fill="#f5c518"/>' +
            '</svg>'
        );
    }

    var MASCOT_PET_LINES = [
        'Looking cool, Jaden!',
        'Whoa! Careful with the ears!',
        'Meow! What are we watching?',
        'One episode? Never just one.'
    ];

    function showMascotBubble(text, sfx, ms) {
        var m = document.getElementById('d2-mascot');
        var b = document.getElementById('d2-mascot-bubble');
        var s = document.getElementById('d2-mascot-sfx');
        if (!m || !b || !s) return;
        s.textContent = sfx || '';
        if (text) {
            b.textContent = text;
            m.classList.add('show-bubble');
        } else {
            m.classList.remove('show-bubble');
        }
        if (state.mascotBubbleTimer) window.clearTimeout(state.mascotBubbleTimer);
        if (ms > 0) {
            state.mascotBubbleTimer = window.setTimeout(function () {
                m.classList.remove('show-bubble');
            }, ms);
        }
    }

    function setMascotScenario(scenario, opts) {
        var m = document.getElementById('d2-mascot');
        if (!m) return;
        var o = opts || {};
        state.mascotScenario = scenario;
        m.setAttribute('data-scenario', scenario);
        m.classList.remove('is-moving');

        if (typeof o.pos === 'number') {
            var left = o.pos < state.mascotPos;
            m.classList.toggle('is-facing-left', left);
            state.mascotPos = o.pos;
            m.style.left = o.pos + '%';
        }
        m.classList.toggle('bubble-left', state.mascotPos > 62);

        if (scenario === 'patrol') {
            showMascotBubble('', '', 0);
        } else if (scenario === 'search-peek') {
            showMascotBubble(o.bubble || 'Whatcha looking for?', '?', 2400);
        } else if (scenario === 'nap') {
            showMascotBubble('', 'Zzz', 0);
        } else if (scenario === 'pet-react') {
            var line = MASCOT_PET_LINES[state.mascotPetIdx % MASCOT_PET_LINES.length];
            state.mascotPetIdx++;
            showMascotBubble(line, '♥', 2400);
        } else if (scenario === 'train-spotter') {
            showMascotBubble(o.bubble || 'Train incoming!', '!!', 1900);
        } else if (scenario === 'lucky-hype') {
            showMascotBubble(o.bubble || "Let's roll the dice!", '★', 2200);
        } else if (scenario === 'night-owl') {
            showMascotBubble("Aren't you tired? ...Okay, one more ep.", '☽', 3400);
        } else if (scenario === 'popcorn-watch') {
            showMascotBubble(o.bubble || 'Oooh, good pick!', 'POP', 2200);
        }

        if (o.durationMs > 0) {
            state.mascotLockedScenario = true;
            if (state.mascotReturnTimer) window.clearTimeout(state.mascotReturnTimer);
            state.mascotReturnTimer = window.setTimeout(function () {
                state.mascotLockedScenario = false;
                if (state.modalEl) {
                    setMascotScenario('popcorn-watch');
                } else {
                    setMascotScenario('patrol');
                }
            }, o.durationMs);
        }
        resetMascotIdle();
    }

    function resetMascotIdle() {
        if (state.mascotIdleTimer) window.clearTimeout(state.mascotIdleTimer);
        state.mascotIdleTimer = window.setTimeout(function () {
            if (!state.modalEl && !state.mascotLockedScenario && state.mascotScenario === 'patrol') {
                setMascotScenario('nap');
            }
        }, 25000);
    }

    function startMascotLoop() {
        if (state.mascotPatrolTimer) return;
        state.mascotPatrolTimer = window.setInterval(function () {
            var m = document.getElementById('d2-mascot');
            if (!m || document.hidden || isReducedMotion()) return;
            if (state.mascotScenario !== 'patrol' || state.mascotLockedScenario) return;
            var nextPos = 10 + Math.round(Math.random() * 78);
            m.classList.toggle('is-facing-left', nextPos < state.mascotPos);
            m.classList.add('is-moving');
            state.mascotPos = nextPos;
            m.style.left = nextPos + '%';
            window.setTimeout(function () {
                if (m) m.classList.remove('is-moving');
            }, 1820);
        }, 4200);

        /* Night owl check (23:00–04:00 local) */
        var hr = new Date().getHours();
        if (hr >= 23 || hr < 4) {
            window.setTimeout(function () {
                if (state.mascotScenario === 'patrol') {
                    setMascotScenario('night-owl', { durationMs: 4200 });
                }
            }, 3500);
        }

        /* Listen to train passing events from hero gate */
        window.addEventListener('d2:train-pass', function () {
            if (state.modalEl || state.mascotLockedScenario) return;
            setMascotScenario('train-spotter', { durationMs: 1900 });
        });
    }

    /* --- Three-Zone Dynamic Island Top Navigation + Romaji Search --- */
    function renderDropdownRows(results, label) {
        if (!results || !results.length) {
            return '<div class="d2-search-empty">No Romaji matches found.</div>';
        }
        var html = '<div class="d2-dd-label">' + escapeHtml(label) + '</div>';
        for (var i = 0; i < results.length; i++) {
            var r = results[i];
            var imgStyle = r.posterUrl ? (' style="background-image:url(\'' + r.posterUrl.replace(/'/g, '%27') + '\')"') : '';
            var sub = [r.romaji && r.romaji !== r.title ? r.romaji : '', r.year, r.rating ? ('★ ' + r.rating) : '', r.type === 'Movie' ? 'Movie' : 'Series'].filter(Boolean).join(' · ');
            html +=
                '<div class="d2-search-row" data-s-id="' + escapeHtml(r.id) + '" data-s-type="' + escapeHtml(r.type) + '">' +
                    '<div class="d2-search-thumb"' + imgStyle + '></div>' +
                    '<div class="d2-search-meta">' +
                        '<div class="d2-search-title">' + escapeHtml(r.title) + '</div>' +
                        '<div class="d2-search-sub">' + escapeHtml(sub) + '</div>' +
                    '</div>' +
                '</div>';
        }
        return html;
    }

    function pickLuckyAndOpen() {
        setMascotScenario('lucky-hype', { pos: 84, durationMs: 2200 });
        ensureSearchCatalog().then(function (list) {
            if (!list || !list.length) return;
            var pool = list.filter(function (x) { return !x.played; });
            if (!pool.length) pool = list;
            var idx = Math.floor(Math.random() * pool.length);
            var pick = pool[idx];
            var deck = pool.slice(0, 12);
            if (deck.indexOf(pick) === -1) deck.unshift(pick);
            openQuickView(pick.id, pick.type, deck.map(function (d) { return { id: d.id, type: d.type, title: d.title, posterUrl: d.posterUrl }; }), deck.indexOf(pick));
        });
    }

    function findLibByHint(hint) {
        for (var i = 0; i < state.viewsOrder.length; i++) {
            if (String(state.viewsOrder[i].name || '').toLowerCase().indexOf(hint) !== -1) {
                return state.viewsOrder[i];
            }
        }
        return null;
    }

    function syncDynamicIsland() {
        var active = !isVideoPage() && !isDashboardRoute() && !isLoginPage() && isApiReady();
        document.body.classList.toggle('d2-shell-active', active);
        var shell = document.getElementById('d2-island-shell');
        var brand = document.querySelector('.d2-brand-btn');
        if (!active) {
            if (shell) shell.style.display = 'none';
            if (brand) brand.style.display = 'none';
            return;
        }
        if (shell) shell.style.display = '';
        if (brand) brand.style.display = '';

        if (!brand) {
            brand = document.createElement('button');
            brand.type = 'button';
            brand.className = 'd2-brand-btn';
            brand.title = 'DOUBLE2 Home';
            brand.setAttribute('aria-label', 'DOUBLE2 Home');
            brand.innerHTML = '<img src="' + escapeHtml(LOGO_URL) + '" alt="DOUBLE2" />';
            brand.addEventListener('click', function () { window.location.hash = '#/home'; });
            document.body.appendChild(brand);
        }

        if (!shell) {
            shell = document.createElement('div');
            shell.id = 'd2-island-shell';
            shell.innerHTML =
                '<div id="d2-island">' +
                    '<div id="d2-mascot-track">' +
                        '<button type="button" id="d2-mascot" data-scenario="patrol" aria-label="Phantom buddy mascot" title="Click to interact">' +
                            '<span id="d2-mascot-bubble"></span>' +
                            '<span id="d2-mascot-sfx"></span>' +
                            buildMascotSvg() +
                        '</button>' +
                    '</div>' +
                    '<div class="d2-island-nav d2-island-left">' +
                        '<button type="button" class="d2-nav-btn" data-d2-nav="home">' + ICONS.home + '<span>Home</span></button>' +
                        '<button type="button" class="d2-nav-btn" data-d2-nav="airing">' + ICONS.airing + '<span>Airing</span></button>' +
                        '<button type="button" class="d2-nav-btn" data-d2-nav="anime">' + ICONS.anime + '<span>Anime</span></button>' +
                    '</div>' +
                    '<div class="d2-search-box">' +
                        '<span class="d2-search-icon">' + ICONS.search + '</span>' +
                        '<input id="d2-search-input" type="text" placeholder="Search Romaji or title..." autocomplete="off" />' +
                        '<span class="d2-search-kbd">Ctrl K</span>' +
                        '<button type="button" class="d2-search-clear" aria-label="Clear search">&times;</button>' +
                    '</div>' +
                    '<div class="d2-island-nav d2-island-right">' +
                        '<button type="button" class="d2-nav-btn" data-d2-nav="movies">' + ICONS.movies + '<span>Movies</span></button>' +
                        '<button type="button" class="d2-nav-btn" data-d2-nav="fav">' + ICONS.fav + '<span>Favs</span></button>' +
                        '<button type="button" class="d2-lucky-btn" title="Pick a random unwatched show">' + ICONS.dice + '<span>Lucky</span></button>' +
                    '</div>' +
                    '<div id="d2-search-dropdown"></div>' +
                '</div>';
            document.body.appendChild(shell);

            /* Wire Nav Buttons */
            var navBtns = shell.querySelectorAll('[data-d2-nav]');
            for (var i = 0; i < navBtns.length; i++) {
                (function (btn) {
                    btn.addEventListener('click', function () {
                        var k = btn.getAttribute('data-d2-nav');
                        closeQuickView();
                        if (k === 'home') window.location.hash = '#/home';
                        else if (k === 'fav') window.location.hash = '#/home?tab=1';
                        else {
                            ensureViews().then(function () {
                                var target = k === 'airing' ? findLibByHint('airing')
                                    : k === 'anime' ? (findLibByHint('anime') && findLibByHint('anime').name.toLowerCase() === 'anime' ? findLibByHint('anime') : findLibByHint('anime'))
                                    : findLibByHint('movie');
                                if (k === 'anime') {
                                    for (var j = 0; j < state.viewsOrder.length; j++) {
                                        if (state.viewsOrder[j].name.toLowerCase() === 'anime') { target = state.viewsOrder[j]; break; }
                                    }
                                }
                                if (target) window.location.hash = getLibraryHash(target);
                            });
                        }
                    });
                })(navBtns[i]);
            }

            var luckyBtn = shell.querySelector('.d2-lucky-btn');
            luckyBtn.addEventListener('mouseenter', function () {
                if (!state.mascotLockedScenario) setMascotScenario('lucky-hype', { pos: 84, durationMs: 1600, bubble: 'Feeling lucky?' });
            });
            luckyBtn.addEventListener('click', pickLuckyAndOpen);

            /* Wire Interactive Mascot click (cycles pet-react & night-owl) */
            var mascotBtn = shell.querySelector('#d2-mascot');
            mascotBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                if (state.mascotScenario === 'nap') {
                    setMascotScenario('train-spotter', { durationMs: 1800, bubble: 'Mrow! I was awake!' });
                } else if (state.mascotPetIdx % 5 === 4) {
                    setMascotScenario('night-owl', { durationMs: 3200 });
                    state.mascotPetIdx++;
                } else {
                    setMascotScenario('pet-react', { durationMs: 2200 });
                }
            });
            mascotBtn.addEventListener('mouseenter', function () {
                if (state.mascotScenario === 'nap') {
                    setMascotScenario('patrol');
                }
            });

            /* Wire Expandable Search */
            var island = shell.querySelector('#d2-island');
            var input = shell.querySelector('#d2-search-input');
            var clearBtn = shell.querySelector('.d2-search-clear');
            var dd = shell.querySelector('#d2-search-dropdown');

            function wireDropdown() {
                var rows = dd.querySelectorAll('.d2-search-row');
                var deck = [];
                for (var r = 0; r < rows.length; r++) {
                    deck.push({ id: rows[r].getAttribute('data-s-id'), type: rows[r].getAttribute('data-s-type'), title: (rows[r].querySelector('.d2-search-title') || {}).textContent || '' });
                }
                for (var idx = 0; idx < rows.length; idx++) {
                    (function (row, i) {
                        row.addEventListener('click', function () {
                            var q = (input.value || '').trim();
                            if (q) saveRecentSearch(q);
                            dd.classList.remove('is-open');
                            island.classList.remove('is-search-active');
                            openQuickView(row.getAttribute('data-s-id'), row.getAttribute('data-s-type'), deck, i);
                        });
                    })(rows[idx], idx);
                }
                var chips = dd.querySelectorAll('.d2-recent-chip');
                for (var c = 0; c < chips.length; c++) {
                    (function (chip) {
                        chip.addEventListener('click', function () {
                            input.value = chip.getAttribute('data-q') || '';
                            runSearch();
                        });
                    })(chips[c]);
                }
            }

            function renderRecs() {
                ensureSearchCatalog().then(function (list) {
                    if (document.activeElement !== input || (input.value || '').trim()) return;
                    var recents = getRecentSearches();
                    var rHtml = '';
                    if (recents.length) {
                        rHtml = '<div class="d2-dd-label">Recent Searches</div><div class="d2-recent-chips">' +
                            recents.map(function (q) { return '<button type="button" class="d2-recent-chip" data-q="' + escapeHtml(q) + '">' + escapeHtml(q) + '</button>'; }).join('') +
                            '</div>';
                    }
                    var top = list.slice().sort(function (a, b) { return (b.ratingNum || 0) - (a.ratingNum || 0); }).slice(0, 6);
                    dd.innerHTML = rHtml + renderDropdownRows(top, 'Top Picks');
                    dd.classList.add('is-open');
                    wireDropdown();
                });
            }

            function runSearch() {
                if (document.activeElement !== input) return;
                var val = (input.value || '').trim();
                clearBtn.classList.toggle('is-visible', !!val);
                state.searchKbdIdx = -1;
                if (!val) { renderRecs(); return; }
                searchRomaji(val).then(function (results) {
                    if (document.activeElement !== input || (input.value || '').trim() !== val) return;
                    dd.innerHTML = renderDropdownRows(results, 'Romaji Matches');
                    dd.classList.add('is-open');
                    wireDropdown();
                    setMascotScenario('search-peek', { pos: 46, bubble: results.length ? ('Found ' + results.length + '!') : 'Hmm... nothing?' });
                });
            }

            input.addEventListener('focus', function () {
                island.classList.add('is-search-active');
                setMascotScenario('search-peek', { pos: 46, bubble: 'Search Romaji!' });
                runSearch();
            });
            input.addEventListener('input', function () {
                if (state.searchTimer) window.clearTimeout(state.searchTimer);
                state.searchTimer = window.setTimeout(runSearch, 150);
            });
            input.addEventListener('keydown', function (ev) {
                var rows = dd.querySelectorAll('.d2-search-row');
                if (ev.key === 'ArrowDown' && rows.length) {
                    ev.preventDefault();
                    state.searchKbdIdx = (state.searchKbdIdx + 1) % rows.length;
                    rows.forEach(function (rw, k) { rw.classList.toggle('is-kbd-active', k === state.searchKbdIdx); });
                } else if (ev.key === 'ArrowUp' && rows.length) {
                    ev.preventDefault();
                    state.searchKbdIdx = state.searchKbdIdx <= 0 ? rows.length - 1 : state.searchKbdIdx - 1;
                    rows.forEach(function (rw, k) { rw.classList.toggle('is-kbd-active', k === state.searchKbdIdx); });
                } else if (ev.key === 'Enter') {
                    if (state.searchTimer) { window.clearTimeout(state.searchTimer); state.searchTimer = null; }
                    if (state.searchKbdIdx >= 0 && rows[state.searchKbdIdx]) {
                        ev.preventDefault();
                        rows[state.searchKbdIdx].click();
                    } else if ((input.value || '').trim()) {
                        saveRecentSearch(input.value);
                        dd.classList.remove('is-open');
                        island.classList.remove('is-search-active');
                        window.location.hash = '#/search?query=' + encodeURIComponent(input.value.trim());
                    }
                } else if (ev.key === 'Escape') {
                    ev.preventDefault();
                    ev.stopPropagation();
                    if (state.searchTimer) { window.clearTimeout(state.searchTimer); state.searchTimer = null; }
                    dd.classList.remove('is-open');
                    island.classList.remove('is-search-active');
                    input.value = '';
                    clearBtn.classList.remove('is-visible');
                    input.blur();
                    setMascotScenario('patrol');
                }
            });
            clearBtn.addEventListener('click', function () {
                input.value = '';
                clearBtn.classList.remove('is-visible');
                renderRecs();
                input.focus();
            });
            function closeSearchAll() {
                if (state.searchTimer) { window.clearTimeout(state.searchTimer); state.searchTimer = null; }
                dd.classList.remove('is-open');
                dd.innerHTML = '';
                island.classList.remove('is-search-active');
                input.value = '';
                clearBtn.classList.remove('is-visible');
                input.blur();
                setMascotScenario('patrol');
            }
            document.addEventListener('keydown', function (ev) {
                if (ev.key === 'Escape' && (dd.classList.contains('is-open') || document.activeElement === input || island.classList.contains('is-search-active'))) {
                    if (!state.modalEl) {
                        ev.preventDefault();
                        closeSearchAll();
                    }
                }
            }, true);
            document.addEventListener('click', function (ev) {
                if (!island.contains(ev.target)) {
                    if (state.searchTimer) { window.clearTimeout(state.searchTimer); state.searchTimer = null; }
                    dd.classList.remove('is-open');
                    island.classList.remove('is-search-active');
                    if (state.mascotScenario === 'search-peek') setMascotScenario('patrol');
                }
            });

            startMascotLoop();
        }

        /* Keyboard shortcut Ctrl+K or / */
        if (!state.shortcutsBound) {
            state.shortcutsBound = true;
            document.addEventListener('keydown', function (ev) {
                if (isVideoPage() || isDashboardRoute()) return;
                var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
                var editable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!(ev.target && ev.target.isContentEditable);
                if (((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'k') || (!editable && ev.key === '/')) {
                    var inp = document.getElementById('d2-search-input');
                    if (inp) { ev.preventDefault(); inp.focus(); inp.select(); }
                }
            });
        }

        /* Update active nav highlight */
        ensureViews().then(function () {
            var curLib = getCurrentLibraryId();
            var libObj = curLib ? state.views[curLib] : null;
            var libName = libObj ? String(libObj.name || '').toLowerCase() : '';
            var activeKey = '';
            if (isHomePage()) activeKey = getQueryParam('tab') === '1' ? 'fav' : 'home';
            else if (libName.indexOf('airing') !== -1) activeKey = 'airing';
            else if (libName === 'anime') activeKey = 'anime';
            else if (libName.indexOf('movie') !== -1) activeKey = 'movies';
            var btns = shell.querySelectorAll('[data-d2-nav]');
            for (var i = 0; i < btns.length; i++) {
                btns[i].classList.toggle('is-active', btns[i].getAttribute('data-d2-nav') === activeKey);
            }
        });
    }

    /* --- Subway Platform Screen Gate Hero + Passing Train Light-Flash --- */
    function closeSearchDropdown() {
        if (state.searchTimer) { window.clearTimeout(state.searchTimer); state.searchTimer = null; }
        var dd = document.getElementById('d2-search-dropdown');
        var island = document.getElementById('d2-island');
        var inp = document.getElementById('d2-search-input');
        var clr = document.querySelector('.d2-search-clear');
        if (dd) { dd.classList.remove('is-open'); dd.innerHTML = ''; }
        if (island) island.classList.remove('is-search-active');
        if (inp) { inp.value = ''; inp.blur(); }
        if (clr) clr.classList.remove('is-visible');
        if (state.mascotScenario === 'search-peek') setMascotScenario('patrol');
    }

    function toSlide(item, mode, libName) {
        var isEp = item.Type === 'Episode';
        var title = isEp ? (item.SeriesName || item.Name || '') : (item.Name || '');
        var ud = item.UserData || {};
        var pos = typeof ud.PlaybackPositionTicks === 'number' ? ud.PlaybackPositionTicks : 0;
        var pct = typeof ud.PlayedPercentage === 'number' ? Math.round(ud.PlayedPercentage) : 0;
        var code = (typeof item.ParentIndexNumber === 'number' && typeof item.IndexNumber === 'number')
            ? ('S' + pad2(item.ParentIndexNumber) + ' E' + pad2(item.IndexNumber))
            : (typeof item.IndexNumber === 'number' ? ('EP ' + pad2(item.IndexNumber)) : '');
        var badge = isEp ? (pos > 0 ? ('RESUME · ' + code) : ('LATEST · ' + (code || 'EP'))) : (libName ? ('FEATURED · ' + libName.toUpperCase()) : 'DOUBLE2 PICK');
        var epSub = isEp ? trimText((code ? (code + ' — ') : '') + (item.Name || ''), 56) : (pos > 0 ? ('RESUME · ' + pct + '% Watched') : (mode === 'movie' ? 'Film · Ready to stream' : 'Series · Select any episode'));
        var playLabel = pos > 0 ? 'Resume' : (isEp ? 'Play Latest' : 'Play');
        var bgInfo = buildBackdropInfo(item);
        return {
            id: item.Id,
            itemType: item.Type || 'Series',
            detailsId: isEp ? (item.SeriesId || item.Id) : item.Id,
            favTargetId: isEp ? (item.SeriesId || item.Id) : item.Id,
            playId: item.Id,
            positionTicks: pos,
            isFav: !!ud.IsFavorite,
            isBd: hasBdFlag(item),
            title: title,
            badge: badge,
            epSub: epSub,
            playLabel: playLabel,
            overview: item.Overview ? trimText(item.Overview, 175) : 'Open Quick View to pick a season or episode immediately.',
            rating: (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) ? item.CommunityRating.toFixed(1) : '',
            cert: item.OfficialRating ? trimText(item.OfficialRating, 10) : '',
            year: item.ProductionYear ? String(item.ProductionYear) : '',
            genres: (item.Genres || []).slice(0, 2),
            backdropUrl: bgInfo.url,
            posterUrl: buildPosterUrl(item) || (item.SeriesId ? getApiUrl('Items/' + item.SeriesId + '/Images/Primary', { maxWidth: 960, quality: 86 }) : ''),
            isPosterFallback: bgInfo.isFallback,
            logoUrl: buildLogoUrl(item)
        };
    }

    function fetchHomeSlides() {
        var fields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,UserData,SeriesName,SeriesId,SeriesPrimaryImageTag,ParentIndexNumber,IndexNumber,ImageTags,BackdropImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag,Path';
        return getJSON('Users/' + getUserId() + '/Items/Latest', { Limit: 16, Fields: fields }).then(function (res) {
            var items = Array.isArray(res) ? res : ((res && res.Items) ? res.Items : []);
            var seen = {}, withBg = [], fallback = [];
            for (var i = 0; i < items.length; i++) {
                var it = items[i];
                if (!it || (it.Type !== 'Episode' && it.Type !== 'Series' && it.Type !== 'Movie')) continue;
                var key = it.SeriesId || it.Id;
                if (seen[key]) continue;
                seen[key] = true;
                var sl = toSlide(it, it.Type === 'Movie' ? 'movie' : 'home', '');
                if (!sl.isPosterFallback && sl.backdropUrl) withBg.push(sl);
                else fallback.push(sl);
            }
            return withBg.concat(fallback).slice(0, HERO_LIMIT);
        }).catch(function () { return []; });
    }

    function fetchLibSlides(lib) {
        var fields = 'Overview,Genres,CommunityRating,OfficialRating,ProductionYear,UserData,SeriesName,SeriesId,SeriesPrimaryImageTag,ParentIndexNumber,IndexNumber,ImageTags,BackdropImageTags,ParentBackdropImageTags,ParentBackdropItemId,ParentLogoItemId,ParentLogoImageTag,Path';
        var params = {
            ParentId: lib.id,
            IncludeItemTypes: isMovieLib(lib) ? 'Movie' : 'Episode',
            Recursive: true,
            SortBy: 'DateCreated,PremiereDate',
            SortOrder: 'Descending',
            Limit: 18,
            Fields: fields
        };
        return getJSON('Users/' + getUserId() + '/Items', params).then(function (res) {
            var items = (res && res.Items) ? res.Items : [];
            var seen = {}, withBg = [], fallback = [];
            for (var i = 0; i < items.length; i++) {
                var it = items[i];
                var key = it.SeriesId || it.Id;
                if (seen[key]) continue;
                seen[key] = true;
                var sl = toSlide(it, isMovieLib(lib) ? 'movie' : 'tv', lib.name);
                if (!sl.isPosterFallback && sl.backdropUrl) withBg.push(sl);
                else fallback.push(sl);
            }
            return withBg.concat(fallback).slice(0, HERO_LIMIT);
        }).catch(function () { return []; });
    }

    function stopHeroTimer() {
        if (state.heroTimer) { window.clearInterval(state.heroTimer); state.heroTimer = null; }
    }
    function startHeroTimer() {
        stopHeroTimer();
        if (state.slides.length <= 1) return;
        state.heroTimer = window.setInterval(function () {
            if (state.heroPaused || state.modalEl || document.hidden || !state.heroEl) return;
            triggerTrainSwap(state.activeIndex + 1, 1);
        }, HERO_ROTATE_MS);
    }

    function renderHeroContent(idx) {
        if (!state.heroEl || !state.slides.length) return;
        var total = state.slides.length;
        state.activeIndex = ((idx % total) + total) % total;
        var s = state.slides[state.activeIndex];

        var bgs = state.heroEl.querySelectorAll('.d2-hero-slide-bg');
        for (var i = 0; i < bgs.length; i++) bgs[i].classList.toggle('is-active', i === state.activeIndex);
        var dots = state.heroEl.querySelectorAll('.d2-hero-dot');
        for (i = 0; i < dots.length; i++) dots[i].classList.toggle('is-active', i === state.activeIndex);

        var counter = state.heroEl.querySelector('.d2-gate-counter');
        if (counter) counter.textContent = pad2(state.activeIndex + 1) + ' / ' + pad2(total);
        var nextTitle = state.heroEl.querySelector('.d2-gate-next-title');
        if (nextTitle) nextTitle.textContent = trimText(state.slides[(state.activeIndex + 1) % total].title, 26);

        var content = state.heroEl.querySelector('.d2-hero-content');
        if (!content) return;

        var meta = [];
        if (s.rating) meta.push('<span class="d2-meta-star">★ ' + escapeHtml(s.rating) + '</span>');
        if (s.year) meta.push('<span>' + escapeHtml(s.year) + '</span>');
        if (s.cert) meta.push('<span class="d2-meta-pill">' + escapeHtml(s.cert) + '</span>');
        if (s.isBd) meta.push('<span class="d2-meta-pill d2-meta-bd">BD</span>');
        for (i = 0; i < s.genres.length; i++) meta.push('<span class="d2-meta-pill">' + escapeHtml(s.genres[i]) + '</span>');

        var titleHtml = s.logoUrl
            ? '<img class="d2-hero-logo" src="' + escapeHtml(s.logoUrl) + '" alt="' + escapeHtml(s.title) + '" /><h1 class="d2-hero-title" style="display:none;">' + escapeHtml(s.title) + '</h1>'
            : '<h1 class="d2-hero-title">' + escapeHtml(s.title) + '</h1>';

        content.innerHTML =
            '<div class="d2-hero-badge"><span class="d2-hero-badge-dot"></span><span>' + escapeHtml(s.badge) + '</span></div>' +
            titleHtml +
            '<div class="d2-hero-meta">' + meta.join('') + '</div>' +
            '<p class="d2-hero-ep-sub">' + escapeHtml(s.epSub) + '</p>' +
            '<p class="d2-hero-overview">' + escapeHtml(s.overview) + '</p>' +
            '<div class="d2-hero-actions">' +
                '<button type="button" class="d2-btn d2-btn-primary d2-h-play">' + ICONS.play + '<span>' + escapeHtml(s.playLabel) + '</span></button>' +
                '<button type="button" class="d2-btn d2-btn-glass d2-h-info">' + ICONS.info + '<span>Quick View</span></button>' +
                '<button type="button" class="d2-btn d2-btn-glass d2-btn-icon d2-h-fav' + (s.isFav ? ' is-fav' : '') + '" aria-label="Favorite">' + (s.isFav ? ICONS.fav : ICONS.favOutline) + '</button>' +
            '</div>';

        var logo = content.querySelector('.d2-hero-logo');
        if (logo) {
            logo.onerror = function () {
                logo.style.display = 'none';
                var h1 = content.querySelector('.d2-hero-title');
                if (h1) h1.style.display = '';
            };
            detectDarkLogo(logo);
        }

        content.querySelector('.d2-h-play').addEventListener('click', function (ev) {
            ev.stopPropagation();
            playItem(s.playId, { type: s.itemType, positionTicks: s.positionTicks });
        });
        content.querySelector('.d2-h-info').addEventListener('click', function (ev) {
            ev.stopPropagation();
            var deck = state.slides.map(function (sl) { return { id: sl.detailsId, type: sl.itemType === 'Movie' ? 'Movie' : 'Series', title: sl.title, posterUrl: sl.backdropUrl }; });
            openQuickView(s.detailsId, s.itemType === 'Movie' ? 'Movie' : 'Series', deck, state.activeIndex);
        });
        content.querySelector('.d2-h-fav').addEventListener('click', function (ev) {
            ev.stopPropagation();
            toggleFavorite(s.favTargetId, s.isFav, ev.currentTarget, function (nv) { s.isFav = nv; });
        });
    }

    function triggerTrainSwap(nextIdx, dir) {
        if (!state.heroEl || state.slides.length <= 1 || state.heroTransitioning) return;
        var total = state.slides.length;
        var target = ((nextIdx % total) + total) % total;
        if (target === state.activeIndex) return;

        if (isReducedMotion()) {
            renderHeroContent(target);
            return;
        }
        state.heroTransitioning = true;
        var stage = state.heroEl.querySelector('.d2-gate-stage');
        var train = state.heroEl.querySelector('.d2-passing-train');
        var content = state.heroEl.querySelector('.d2-hero-content');

        if (train) {
            train.classList.remove('is-passing-right', 'is-passing-left');
            void train.offsetWidth;
            train.classList.add(dir < 0 ? 'is-passing-left' : 'is-passing-right');
        }
        if (stage) {
            stage.classList.remove('is-train-flashing');
            void stage.offsetWidth;
            stage.classList.add('is-train-flashing');
        }
        if (content) content.classList.add('is-swapping');

        /* Notify Morgana mascot! */
        try { window.dispatchEvent(new CustomEvent('d2:train-pass', { detail: { direction: dir } })); } catch (e) { /* ignore */ }

        window.setTimeout(function () {
            renderHeroContent(target);
            if (content) content.classList.remove('is-swapping');
        }, 460);

        window.setTimeout(function () {
            if (stage) stage.classList.remove('is-train-flashing');
            if (train) train.classList.remove('is-passing-right', 'is-passing-left');
            state.heroTransitioning = false;
        }, 1220);
    }

    function removeHero() {
        stopHeroTimer();
        var old = document.querySelectorAll('.d2-hero-gate');
        for (var i = 0; i < old.length; i++) {
            if (old[i].parentNode) old[i].parentNode.removeChild(old[i]);
        }
        state.heroEl = null;
        state.slides = [];
    }

    function mountHeroGate(id, targetEl, slides, libTitle) {
        if (!targetEl || !targetEl.parentNode || !slides.length) return;
        removeHero();
        state.slides = slides;
        state.activeIndex = 0;
        state.heroLibTitle = libTitle || '';

        var hero = document.createElement('section');
        hero.id = id;
        hero.className = 'd2-hero-gate';

        var bgsHtml = slides.map(function (sl, i) {
            var cls = 'd2-hero-slide-bg' + (i === 0 ? ' is-active' : '') + (sl.isPosterFallback ? ' is-poster-fallback' : '');
            var style = sl.backdropUrl ? (' style="background-image:url(\'' + sl.backdropUrl.replace(/'/g, '%27') + '\')"') : '';
            return '<div class="' + cls + '"' + style + '></div>';
        }).join('');

        var dotsHtml = slides.length > 1
            ? '<div class="d2-hero-dots">' + slides.map(function (_, i) {
                return '<button type="button" class="d2-hero-dot' + (i === 0 ? ' is-active' : '') + '" data-didx="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
            }).join('') + '</div>'
            : '';

        var platform = libTitle ? libTitle.toUpperCase() : 'PLATFORM 02';
        hero.innerHTML =
            '<div class="d2-gate-top-rail">' +
                '<div class="d2-gate-top-left">' +
                    '<span class="d2-gate-line-badge">D2</span>' +
                    '<span class="d2-gate-live-dot"></span>' +
                    '<span class="d2-gate-station">TOKYO SUBWAY · ' + escapeHtml(platform) + '</span>' +
                '</div>' +
                '<div class="d2-gate-top-right">' +
                    (slides.length > 1 ? '<span class="d2-gate-next-wrap">NEXT <strong class="d2-gate-next-title"></strong></span>' : '') +
                    '<span class="d2-gate-counter">01 / ' + pad2(slides.length) + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="d2-gate-stage">' +
                '<div class="d2-tunnel-track" aria-hidden="true">' +
                    '<img class="d2-passing-train" src="' + escapeHtml(TRAIN_URL) + '" alt="" />' +
                '</div>' +
                '<div class="d2-gate-frame">' +
                    '<div class="d2-gate-wing d2-gate-wing-left">' +
                        (slides.length > 1 ? '<button type="button" class="d2-gate-nav-btn d2-hero-prev" aria-label="Previous">&#8249;</button>' : '') +
                    '</div>' +
                    '<div class="d2-digital-ad">' +
                        bgsHtml +
                        '<div class="d2-hero-scrim"></div>' +
                        '<div class="d2-train-flash-layer" aria-hidden="true">' +
                            '<div class="d2-train-flash-beam"></div>' +
                            '<div class="d2-train-flash-beam"></div>' +
                            '<div class="d2-train-flash-beam"></div>' +
                            '<div class="d2-train-flash-beam"></div>' +
                        '</div>' +
                        '<div class="d2-hero-content"></div>' +
                        dotsHtml +
                    '</div>' +
                    '<div class="d2-gate-wing d2-gate-wing-right">' +
                        (slides.length > 1 ? '<button type="button" class="d2-gate-nav-btn d2-hero-next" aria-label="Next">&#8250;</button>' : '') +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="d2-gate-bottom-rail" aria-hidden="true"></div>';

        targetEl.parentNode.insertBefore(hero, targetEl);
        state.heroEl = hero;

        /* Probe every hero slide image; auto-swap broken Backdrop URLs to blurred poster fallback */
        var slideBgDivs = hero.querySelectorAll('.d2-hero-slide-bg');
        slides.forEach(function (sl, idx) {
            var bgDiv = slideBgDivs[idx];
            if (!bgDiv) return;
            var testUrl = sl.backdropUrl;
            var fallback = sl.posterUrl;
            function applyFallback() {
                if (fallback && bgDiv.getAttribute('data-fb-applied') !== '1') {
                    bgDiv.setAttribute('data-fb-applied', '1');
                    bgDiv.style.backgroundImage = 'url(\'' + fallback.replace(/'/g, '%27') + '\')';
                    bgDiv.classList.add('is-poster-fallback');
                    sl.backdropUrl = fallback;
                    sl.isPosterFallback = true;
                }
            }
            if (!testUrl) { applyFallback(); return; }
            var probe = new Image();
            probe.onerror = applyFallback;
            probe.src = testUrl;
        });

        hero.addEventListener('mouseenter', function () { state.heroPaused = true; });
        hero.addEventListener('mouseleave', function () { state.heroPaused = false; });

        var prev = hero.querySelector('.d2-hero-prev');
        var next = hero.querySelector('.d2-hero-next');
        if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); triggerTrainSwap(state.activeIndex - 1, -1); });
        if (next) next.addEventListener('click', function (e) { e.stopPropagation(); triggerTrainSwap(state.activeIndex + 1, 1); });

        var ad = hero.querySelector('.d2-digital-ad');
        ad.addEventListener('click', function (e) {
            if (e.target.closest('button')) return;
            var s = state.slides[state.activeIndex];
            if (!s) return;
            var deck = state.slides.map(function (sl) { return { id: sl.detailsId, type: sl.itemType === 'Movie' ? 'Movie' : 'Series', title: sl.title, posterUrl: sl.backdropUrl }; });
            openQuickView(s.detailsId, s.itemType === 'Movie' ? 'Movie' : 'Series', deck, state.activeIndex);
        });

        var dots = hero.querySelectorAll('.d2-hero-dot');
        for (var i = 0; i < dots.length; i++) {
            (function (d) {
                d.addEventListener('click', function (e) {
                    e.stopPropagation();
                    var idx = parseInt(d.getAttribute('data-didx'), 10);
                    if (!isNaN(idx) && idx !== state.activeIndex) triggerTrainSwap(idx, idx > state.activeIndex ? 1 : -1);
                });
            })(dots[i]);
        }

        renderHeroContent(0);
        startHeroTimer();
    }

    /* --- Preserved Ransom-Note Section Titles + Pixel Cat Badge --- */
    function buildRansomHtml(text, interactive) {
        var words = String(text || '').split(/\s+/);
        var idx = 0;
        var out = words.map(function (w) {
            var letters = '';
            for (var i = 0; i < w.length; i++) {
                var ch = w.charAt(i);
                var cls = 'd2-blk d2-t' + (idx % 8);
                if (idx === 0) cls += ' d2-blk-acc';
                else if (idx === 5 && /[A-Za-z]/.test(ch)) cls += ' d2-blk-inv';
                else cls += (idx % 2 === 1) ? ' d2-blk-odd' : ' d2-blk-even';
                letters += '<span class="' + cls + '">' + escapeHtml(ch) + '</span>';
                idx++;
            }
            return '<span class="d2-blk-word">' + letters + '</span>';
        }).join('<span class="d2-blk-sp"> </span>');
        return '<span class="d2-blk-wrap' + (interactive ? ' d2-blk-interactive' : '') + '">' + out + '</span>';
    }
    function enhanceTitles() {
        var nodes = document.querySelectorAll('.homeSectionsContainer .section0 > .sectionTitle, .sectionTitleContainer .sectionTitle, .verticalSection:not(.section0) > .sectionTitle');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.getAttribute('data-d2-blk') === '1' || el.querySelector('a,button,svg,input')) continue;
            var raw = (el.textContent || '').trim();
            if (!raw || raw.length > 34 || !isAscii(raw)) { el.setAttribute('data-d2-blk', '1'); continue; }
            var lower = raw.toLowerCase();
            var isStatic = lower === 'next up' || lower === 'continue watching';
            el.innerHTML = buildRansomHtml(raw, !isStatic);
            el.setAttribute('data-d2-blk', '1');
            if (lower === 'continue watching') {
                var sp = document.createElement('span');
                sp.innerHTML = buildMascotSvg().replace('<svg ', '<svg class="d2-cw-mascot" ');
                if (sp.firstChild) el.appendChild(sp.firstChild);
            }
        }
    }

    /* --- Deduplicate Continue Watching (keep latest SxxExx per show) --- */
    function parseEpOrder(text) {
        var m = String(text || '').match(/S(\d+)\s*:?\s*E(\d+)/i);
        return m ? { s: parseInt(m[1], 10), e: parseInt(m[2], 10) } : null;
    }
    function deduplicateContinueWatching() {
        var cards = document.querySelectorAll('.homeSectionsContainer .section0 .card');
        if (!cards || !cards.length) return;
        var groups = {}, order = [], i, j;
        for (i = 0; i < cards.length; i++) {
            var tEl = cards[i].querySelector('.cardText-first');
            var key = tEl ? (tEl.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() : '';
            if (!key) continue;
            if (!groups[key]) { groups[key] = []; order.push(key); }
            groups[key].push(cards[i]);
        }
        for (i = 0; i < order.length; i++) {
            var list = groups[order[i]];
            if (list.length <= 1) continue;
            var bestIdx = 0, bestEp = null;
            for (j = 0; j < list.length; j++) {
                var secEl = list[j].querySelector('.cardText-secondary');
                var parsed = parseEpOrder(secEl ? secEl.textContent : '');
                if (parsed && (!bestEp || parsed.s > bestEp.s || (parsed.s === bestEp.s && parsed.e > bestEp.e))) {
                    bestEp = parsed;
                    bestIdx = j;
                }
            }
            for (j = 0; j < list.length; j++) {
                list[j].style.display = (j === bestIdx) ? '' : 'none';
            }
        }
    }

    /* --- Smart Badges on Home (`NEW EP`, `RESUME`, `NEXT`) --- */
    function enhanceHomeBadges() {
        if (!isHomePage() || !isApiReady() || state.badgeLoading) return;
        if (state.badgeCache && (Date.now() - state.badgeFetchedAt) < 60000) {
            paintHomeBadges(state.badgeCache);
            return;
        }
        state.badgeLoading = true;
        var uid = getUserId();
        Promise.all([
            getJSON('Users/' + uid + '/Items/Resume', { Limit: 24, MediaTypes: 'Video', Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated' }).catch(function () { return null; }),
            getJSON('Shows/NextUp', { UserId: uid, Limit: 24, Fields: 'SeriesId,ParentIndexNumber,IndexNumber,DateCreated' }).catch(function () { return null; })
        ]).then(function (res) {
            var resumeMap = {}, nextMap = {};
            ((res[0] && res[0].Items) || []).forEach(function (it) { if (it && it.Id) { resumeMap[it.Id] = it; if (it.SeriesId) state.epSeriesCache[it.Id] = it.SeriesId; } });
            ((res[1] && res[1].Items) || []).forEach(function (it) { if (it && it.Id) { nextMap[it.Id] = it; if (it.SeriesId) state.epSeriesCache[it.Id] = it.SeriesId; } });
            state.badgeCache = { resumeMap: resumeMap, nextMap: nextMap };
            state.badgeFetchedAt = Date.now();
            state.badgeLoading = false;
            paintHomeBadges(state.badgeCache);
        }).catch(function () { state.badgeLoading = false; });
    }
    function paintHomeBadges(data) {
        var cw = document.querySelectorAll('.homeSectionsContainer .section0 .card');
        for (var i = 0; i < cw.length; i++) {
            var wrap = cw[i].querySelector('.cardImageContainer');
            if (!wrap || wrap.querySelector('.d2-card-badges')) continue;
            var bar = document.createElement('div');
            bar.className = 'd2-card-badges';
            bar.innerHTML = '<span class="d2-status-pill is-resume">RESUME</span>';
            wrap.appendChild(bar);
        }
        var secs = document.querySelectorAll('.homeSectionsContainer .verticalSection:not(.section0)');
        for (var s = 0; s < secs.length; s++) {
            var t = (secs[s].querySelector('.sectionTitle') || {}).textContent || '';
            if (t.toLowerCase().replace(/\s+/g, ' ').indexOf('next up') === -1) continue;
            var cards = secs[s].querySelectorAll('.card');
            for (var k = 0; k < cards.length; k++) {
                var w = cards[k].querySelector('.cardImageContainer');
                if (!w || w.querySelector('.d2-card-badges')) continue;
                var id = cards[k].getAttribute('data-id') || '';
                var it = data.nextMap[id];
                var b = document.createElement('div');
                b.className = 'd2-card-badges';
                b.innerHTML = (it && isRecentIso(it.DateCreated))
                    ? '<span class="d2-status-pill is-new">NEW EP</span>'
                    : '<span class="d2-status-pill is-next">NEXT</span>';
                w.appendChild(b);
            }
        }
    }

    /* --- Netflix-Style Quick-View Modal with Left/Right SWIPEABLE Show Deck --- */
    function closeQuickView() {
        if (state.modalEl && state.modalEl.parentNode) {
            state.modalEl.parentNode.removeChild(state.modalEl);
        }
        state.modalEl = null;
        state.modalSeriesId = '';
        state.modalDeck = [];
        state.modalDeckIndex = -1;
        if (state.mascotScenario === 'popcorn-watch') setMascotScenario('patrol');
    }

    function pickDefaultSeasonId(seasons, nextUp) {
        if (!seasons || !seasons.length) return '';
        if (nextUp && nextUp.SeasonId) {
            for (var i = 0; i < seasons.length; i++) if (seasons[i].Id === nextUp.SeasonId) return seasons[i].Id;
        }
        for (var j = 0; j < seasons.length; j++) if (typeof seasons[j].IndexNumber === 'number' && seasons[j].IndexNumber >= 1) return seasons[j].Id;
        return seasons[0].Id;
    }

    function paintModalEpisodes(listEl, eps, nextUpId) {
        if (!eps || !eps.length) {
            listEl.innerHTML = '<div class="d2-search-empty">No episodes found for this season.</div>';
            return;
        }
        listEl.innerHTML = eps.map(function (ep, i) {
            var thumb = buildEpisodeThumbUrl(ep);
            var tStyle = thumb ? (' style="background-image:url(\'' + thumb.replace(/'/g, '%27') + '\')"') : '';
            var num = typeof ep.IndexNumber === 'number' ? pad2(ep.IndexNumber) : pad2(i + 1);
            var rt = formatRuntime(ep.RunTimeTicks);
            var ud = ep.UserData || {};
            var played = !!ud.Played;
            var pct = typeof ud.PlayedPercentage === 'number' ? Math.max(0, Math.min(100, Math.round(ud.PlayedPercentage))) : 0;
            var pos = typeof ud.PlaybackPositionTicks === 'number' ? ud.PlaybackPositionTicks : 0;
            var isNext = !!(nextUpId && ep.Id === nextUpId);
            return (
                '<div class="d2-ep-row' + (isNext ? ' is-next-up' : '') + '" data-ep-id="' + escapeHtml(ep.Id) + '" data-pos="' + pos + '">' +
                    '<div class="d2-ep-num">' + escapeHtml(num) + '</div>' +
                    '<div class="d2-ep-thumb"' + tStyle + '>' +
                        (isNext ? '<span class="d2-ep-badge">NEXT UP</span>' : '') +
                        (played ? '<span class="d2-ep-check" title="Watched">&#10003;</span>' : '') +
                        '<div class="d2-ep-play-overlay">&#9654;</div>' +
                        (pct > 0 && !played ? '<div class="d2-ep-progress"><div class="d2-ep-progress-bar" style="width:' + pct + '%"></div></div>' : '') +
                    '</div>' +
                    '<div class="d2-ep-info">' +
                        '<div class="d2-ep-title-line">' +
                            '<div class="d2-ep-title">' + escapeHtml(ep.Name || ('Episode ' + (ep.IndexNumber || i + 1))) + (hasBdFlag(ep) ? ' <span class="d2-meta-pill d2-meta-bd">BD</span>' : '') + '</div>' +
                            (rt ? '<span class="d2-ep-runtime">' + escapeHtml(rt) + '</span>' : '') +
                        '</div>' +
                        (ep.Overview ? '<p class="d2-ep-desc">' + escapeHtml(ep.Overview) + '</p>' : '') +
                    '</div>' +
                    '<button type="button" class="d2-ep-info-btn" data-ep-page="' + escapeHtml(ep.Id) + '" title="Open episode page" aria-label="Open episode page">i</button>' +
                '</div>'
            );
        }).join('');

        var rows = listEl.querySelectorAll('.d2-ep-row');
        for (var r = 0; r < rows.length; r++) {
            (function (row) {
                row.addEventListener('click', function (ev) {
                    if (ev.target.closest('.d2-ep-info-btn')) return;
                    playItem(row.getAttribute('data-ep-id'), { type: 'Episode', positionTicks: parseInt(row.getAttribute('data-pos') || '0', 10) });
                });
            })(rows[r]);
        }
        var infoBtns = listEl.querySelectorAll('.d2-ep-info-btn');
        for (var b = 0; b < infoBtns.length; b++) {
            (function (btn) {
                btn.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    var epId = btn.getAttribute('data-ep-page');
                    closeQuickView();
                    window.location.hash = '#/details?id=' + encodeURIComponent(epId) + '&p5ep=1';
                });
            })(infoBtns[b]);
        }
    }

    function updateDeckChrome() {
        if (!state.modalEl) return;
        var len = state.modalDeck.length;
        var idx = state.modalDeckIndex;
        var counter = state.modalEl.querySelector('.d2-qv-counter');
        var prevBtn = state.modalEl.querySelector('.d2-deck-prev');
        var nextBtn = state.modalEl.querySelector('.d2-deck-next');
        var prevPeek = state.modalEl.querySelector('.d2-deck-peek-prev');
        var nextPeek = state.modalEl.querySelector('.d2-deck-peek-next');

        if (len > 1 && idx >= 0) {
            if (counter) { counter.textContent = (idx + 1) + ' / ' + len; counter.style.display = ''; }
            var pItem = state.modalDeck[(idx - 1 + len) % len];
            var nItem = state.modalDeck[(idx + 1) % len];
            if (prevBtn) { prevBtn.classList.remove('is-hidden'); prevBtn.title = pItem.title || 'Previous show'; }
            if (nextBtn) { nextBtn.classList.remove('is-hidden'); nextBtn.title = nItem.title || 'Next show'; }
            if (prevPeek) prevPeek.style.backgroundImage = pItem.posterUrl ? ('url(\'' + pItem.posterUrl.replace(/'/g, '%27') + '\')') : 'none';
            if (nextPeek) nextPeek.style.backgroundImage = nItem.posterUrl ? ('url(\'' + nItem.posterUrl.replace(/'/g, '%27') + '\')') : 'none';
        } else {
            if (counter) counter.style.display = 'none';
            if (prevBtn) prevBtn.classList.add('is-hidden');
            if (nextBtn) nextBtn.classList.add('is-hidden');
            if (prevPeek) prevPeek.style.opacity = '0';
            if (nextPeek) nextPeek.style.opacity = '0';
        }
    }

    function loadModalItem(itemId, itemType) {
        if (!state.modalEl) return;
        var token = ++state.modalReqToken;
        state.modalSeriesId = itemId;
        var hero = state.modalEl.querySelector('.d2-qv-hero');
        var body = state.modalEl.querySelector('.d2-qv-body');
        if (hero) { hero.style.backgroundImage = 'none'; hero.classList.remove('is-poster-fallback'); }
        if (body) body.innerHTML = '<div class="d2-search-empty" style="padding-top:96px;">Loading...</div>';

        var uid = getUserId();
        var isMovie = String(itemType || '').toLowerCase() === 'movie';
        Promise.all([
            getJSON('Users/' + uid + '/Items/' + itemId).catch(function () { return null; }),
            isMovie ? Promise.resolve(null) : getJSON('Shows/' + itemId + '/Seasons', { UserId: uid, Fields: 'ImageTags' }).catch(function () { return null; }),
            isMovie ? Promise.resolve(null) : getJSON('Shows/NextUp', { SeriesId: itemId, UserId: uid, Limit: 1 }).catch(function () { return null; })
        ]).then(function (results) {
            if (!state.modalEl || token !== state.modalReqToken) return;
            var item = results[0];
            if (!item) {
                body.innerHTML = '<div class="d2-search-empty" style="padding-top:96px;">Could not load details.</div>';
                return;
            }
            var seasons = (results[1] && results[1].Items) ? results[1].Items : [];
            var nextUp = (results[2] && results[2].Items && results[2].Items[0]) ? results[2].Items[0] : null;
            var nextUpId = nextUp ? nextUp.Id : '';

            var bgInfo = buildBackdropInfo(item);
            if (hero && bgInfo.url) {
                hero.style.backgroundImage = 'url(\'' + bgInfo.url.replace(/'/g, '%27') + '\')';
                hero.classList.toggle('is-poster-fallback', bgInfo.isFallback);
                hero.innerHTML = bgInfo.isFallback
                    ? '<div class="d2-qv-poster-art" style="background-image:url(\'' + bgInfo.url.replace(/'/g, '%27') + '\')"></div>'
                    : '';
            } else if (hero) {
                hero.innerHTML = '';
            }
            var posterUrl = buildPosterUrl(item);
            var logoUrl = buildLogoUrl(item);
            var ud = item.UserData || {};
            var isFav = !!ud.IsFavorite;
            var playId = (nextUp && nextUp.Id) ? nextUp.Id : item.Id;
            var playType = (nextUp && nextUp.Id) ? 'Episode' : item.Type;
            var playTicks = (nextUp && nextUp.UserData && nextUp.UserData.PlaybackPositionTicks) ? nextUp.UserData.PlaybackPositionTicks : (ud.PlaybackPositionTicks || 0);
            var playText = playTicks > 0 ? 'Resume' : (nextUp ? 'Play Next' : 'Play');

            var meta = [];
            if (typeof item.CommunityRating === 'number' && item.CommunityRating > 0) meta.push('<span class="d2-meta-star">★ ' + item.CommunityRating.toFixed(1) + '</span>');
            if (item.ProductionYear) meta.push('<span>' + escapeHtml(String(item.ProductionYear)) + '</span>');
            if (item.OfficialRating) meta.push('<span class="d2-meta-pill">' + escapeHtml(item.OfficialRating) + '</span>');
            if (hasBdFlag(item)) meta.push('<span class="d2-meta-pill d2-meta-bd">BD</span>');
            (item.Genres || []).slice(0, 3).forEach(function (g) { meta.push('<span class="d2-meta-pill">' + escapeHtml(g) + '</span>'); });

            var activeSeasonId = seasons.length ? pickDefaultSeasonId(seasons, nextUp) : '';
            var epSectionHtml = '';
            if (item.Type === 'Series') {
                var tabs = seasons.length > 1 ? seasons.map(function (sn) {
                    return '<button type="button" class="d2-season-tab' + (sn.Id === activeSeasonId ? ' is-active' : '') + '" data-sid="' + escapeHtml(sn.Id) + '">' + escapeHtml(sn.Name || ('Season ' + sn.IndexNumber)) + '</button>';
                }).join('') : '';
                epSectionHtml =
                    '<div class="d2-qv-episodes">' +
                        '<div class="d2-qv-ep-head">' +
                            '<div class="d2-qv-ep-title">' + buildRansomHtml('EPISODES', false) + '</div>' +
                            '<div class="d2-season-tabs">' + tabs + '</div>' +
                        '</div>' +
                        '<div class="d2-qv-ep-list"><div class="d2-search-empty">Loading episodes...</div></div>' +
                    '</div>';
            }

            body.innerHTML =
                '<div class="d2-qv-top-row">' +
                    '<div class="d2-qv-poster"' + (posterUrl ? (' style="background-image:url(\'' + posterUrl.replace(/'/g, '%27') + '\')"') : '') + '></div>' +
                    '<div class="d2-qv-info">' +
                        (logoUrl ? '<img class="d2-qv-logo" src="' + escapeHtml(logoUrl) + '" alt="' + escapeHtml(item.Name || '') + '" /><h2 class="d2-qv-title" style="display:none;">' + escapeHtml(item.Name || '') + '</h2>' : '<h2 class="d2-qv-title">' + escapeHtml(item.Name || '') + '</h2>') +
                        '<div class="d2-qv-meta">' + meta.join('') + '</div>' +
                        '<div class="d2-qv-actions">' +
                            '<button type="button" class="d2-btn d2-btn-primary d2-qv-play">' + ICONS.play + '<span>' + escapeHtml(playText) + '</span></button>' +
                            '<button type="button" class="d2-btn d2-btn-glass d2-btn-icon d2-qv-fav' + (isFav ? ' is-fav' : '') + '" aria-label="Favorite">' + (isFav ? ICONS.fav : ICONS.favOutline) + '</button>' +
                            '<button type="button" class="d2-btn d2-btn-glass d2-qv-open-page" title="Open full Jellyfin series page" aria-label="Open full series page">' + ICONS.ext + '</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                (item.Overview ? '<p class="d2-qv-overview">' + escapeHtml(item.Overview) + '</p>' : '') +
                (state.modalDeck.length > 1 ? '<div class="d2-qv-swipe-hint">← → Swipe header or press Arrow keys to switch shows</div>' : '') +
                epSectionHtml;

            var mLogo = body.querySelector('.d2-qv-logo');
            if (mLogo) {
                mLogo.onerror = function () { mLogo.style.display = 'none'; var h = body.querySelector('.d2-qv-title'); if (h) h.style.display = ''; };
                detectDarkLogo(mLogo);
            }
            body.querySelector('.d2-qv-play').addEventListener('click', function () {
                playItem(playId, { type: playType, positionTicks: playTicks });
            });
            var favBtn = body.querySelector('.d2-qv-fav');
            var favState = { v: isFav };
            favBtn.addEventListener('click', function () {
                toggleFavorite(item.Id, favState.v, favBtn, function (nv) { favState.v = nv; });
            });
            body.querySelector('.d2-qv-open-page').addEventListener('click', function () {
                closeQuickView();
                window.location.hash = '#/details?id=' + encodeURIComponent(item.Id);
            });
            var ov = body.querySelector('.d2-qv-overview');
            if (ov) ov.addEventListener('click', function () { ov.classList.toggle('is-expanded'); });

            if (item.Type === 'Series') {
                var listEl = body.querySelector('.d2-qv-ep-list');
                function loadSeason(sid) {
                    listEl.innerHTML = '<div class="d2-search-empty">Loading episodes...</div>';
                    var p = { UserId: uid, Fields: 'Overview,UserData,RunTimeTicks,Path' };
                    if (sid) p.SeasonId = sid;
                    getJSON('Shows/' + item.Id + '/Episodes', p).then(function (r) {
                        if (!state.modalEl || token !== state.modalReqToken) return;
                        paintModalEpisodes(listEl, (r && r.Items) ? r.Items : [], nextUpId);
                    }).catch(function () {
                        if (listEl) listEl.innerHTML = '<div class="d2-search-empty">Could not load episodes.</div>';
                    });
                }
                var tBtns = body.querySelectorAll('.d2-season-tab');
                for (var t = 0; t < tBtns.length; t++) {
                    (function (tb) {
                        tb.addEventListener('click', function () {
                            for (var j = 0; j < tBtns.length; j++) tBtns[j].classList.toggle('is-active', tBtns[j] === tb);
                            loadSeason(tb.getAttribute('data-sid'));
                        });
                    })(tBtns[t]);
                }
                loadSeason(activeSeasonId);
            }
        });
    }

    function stepModalDeck(dir) {
        if (!state.modalEl || state.modalDeck.length <= 1) return;
        var sheet = state.modalEl.querySelector('.d2-qv-sheet');
        var len = state.modalDeck.length;
        state.modalDeckIndex = (state.modalDeckIndex + dir + len) % len;
        var target = state.modalDeck[state.modalDeckIndex];
        updateDeckChrome();
        if (sheet) {
            sheet.classList.add(dir > 0 ? 'is-exit-left' : 'is-exit-right');
            window.setTimeout(function () {
                if (!sheet) return;
                sheet.classList.remove('is-exit-left', 'is-exit-right');
                sheet.scrollTop = 0;
                loadModalItem(target.id, target.type);
            }, 170);
        } else {
            loadModalItem(target.id, target.type);
        }
    }

    function openQuickView(itemId, itemType, deckItems, deckIdx) {
        if (!itemId || !isApiReady() || isVideoPage()) return;
        closeQuickView();
        state.modalDeck = Array.isArray(deckItems) && deckItems.length ? deckItems : [{ id: itemId, type: itemType || 'Series', title: '' }];
        state.modalDeckIndex = (typeof deckIdx === 'number' && deckIdx >= 0) ? deckIdx : 0;

        var bd = document.createElement('div');
        bd.id = 'd2-quickview-backdrop';
        bd.innerHTML =
            '<div class="d2-deck-stage">' +
                '<div class="d2-deck-peek d2-deck-peek-prev" aria-hidden="true"></div>' +
                '<button type="button" class="d2-deck-arrow d2-deck-prev" aria-label="Previous show">&#8249;</button>' +
                '<div class="d2-qv-sheet" role="dialog" aria-modal="true">' +
                    '<div class="d2-qv-topbar">' +
                        '<span class="d2-qv-counter"></span>' +
                        '<button type="button" class="d2-qv-close" aria-label="Close">&times;</button>' +
                    '</div>' +
                    '<div class="d2-qv-hero"></div>' +
                    '<div class="d2-qv-body"></div>' +
                '</div>' +
                '<button type="button" class="d2-deck-arrow d2-deck-next" aria-label="Next show">&#8250;</button>' +
                '<div class="d2-deck-peek d2-deck-peek-next" aria-hidden="true"></div>' +
            '</div>';
        document.body.appendChild(bd);
        state.modalEl = bd;

        setMascotScenario('popcorn-watch');
        updateDeckChrome();

        bd.addEventListener('click', function (ev) { if (ev.target === bd || ev.target.classList.contains('d2-deck-stage')) closeQuickView(); });
        bd.querySelector('.d2-qv-close').addEventListener('click', closeQuickView);
        bd.querySelector('.d2-deck-prev').addEventListener('click', function () { stepModalDeck(-1); });
        bd.querySelector('.d2-deck-next').addEventListener('click', function () { stepModalDeck(1); });

        /* Pointer drag swipe on modal hero header (keeps episode vertical scroll untouched!) */
        var hero = bd.querySelector('.d2-qv-hero');
        var sheet = bd.querySelector('.d2-qv-sheet');
        var dragX0 = 0, dragDX = 0, dragging = false;
        hero.addEventListener('pointerdown', function (ev) {
            if (state.modalDeck.length <= 1) return;
            dragging = true; dragX0 = ev.clientX; dragDX = 0;
            sheet.classList.add('is-dragging');
        });
        window.addEventListener('pointermove', function (ev) {
            if (!dragging) return;
            dragDX = ev.clientX - dragX0;
            sheet.style.transform = 'translateX(' + (dragDX * 0.55) + 'px) rotate(' + (dragDX * 0.012) + 'deg)';
        });
        window.addEventListener('pointerup', function () {
            if (!dragging) return;
            dragging = false;
            sheet.classList.remove('is-dragging');
            sheet.style.transform = '';
            if (Math.abs(dragDX) > 80) {
                stepModalDeck(dragDX < 0 ? 1 : -1);
            }
        });

        if (!state.modalKeyBound) {
            state.modalKeyBound = true;
            document.addEventListener('keydown', function (ev) {
                if (!state.modalEl) return;
                if (ev.key === 'Escape') closeQuickView();
                else if (ev.key === 'ArrowRight') stepModalDeck(1);
                else if (ev.key === 'ArrowLeft') stepModalDeck(-1);
            });
        }

        loadModalItem(itemId, itemType);
    }

    /* --- Universal Card Click Interceptor (builds sibling swipe deck!) --- */
    function initCardInterceptor() {
        if (state.cardInterceptBound) return;
        state.cardInterceptBound = true;
        document.addEventListener('click', function (ev) {
            if (isVideoPage() || isDashboardRoute()) return;
            var node = ev.target;
            var card = null;
            while (node && node !== document.body && node !== document) {
                if (node.id === 'itemDetailPage' || node.id === 'd2-quickview-backdrop' || node.id === 'd2-island-shell' || node.id === 'd2-osd-drawer') return;
                if (node.classList && (node.classList.contains('cardOverlayFab-primary') || node.classList.contains('btnCardOptions') || node.classList.contains('d2-play-bridge'))) return;
                var tag = (node.tagName || '').toUpperCase();
                if (tag === 'EMBY-PLAYSTATEBUTTON' || tag === 'EMBY-RATINGBUTTON') return;
                if (!card && node.classList && node.classList.contains('card')) {
                    var ct = node.getAttribute('data-type') || '';
                    if (ct === 'Series' || ct === 'Movie' || ct === 'Episode' || ct === 'Season' || (!ct && node.querySelector('a[href*="details?id="]'))) {
                        card = node;
                    }
                }
                node = node.parentNode;
            }
            if (!card) return;
            var cType = card.getAttribute('data-type') || 'Series';
            var itemId = card.getAttribute('data-id') || extractIdFromHref((card.querySelector('a[href*="details?id="]') || {}).href || '');
            if (!itemId) return;

            ev.preventDefault();
            ev.stopPropagation();
            if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();

            /* Capture sibling cards in the same carousel/grid as the swipeable show deck! */
            var parentList = card.closest('.itemsContainer') || card.parentNode;
            var siblings = parentList ? parentList.querySelectorAll('.card') : [];
            var deck = [], activeIdx = 0;
            for (var i = 0; i < siblings.length; i++) {
                var sc = siblings[i];
                if (sc.style.display === 'none') continue;
                var sid = sc.getAttribute('data-id') || '';
                var st = sc.getAttribute('data-type') || 'Series';
                if (!sid) continue;
                if (st === 'Episode' || st === 'Season') {
                    sid = state.epSeriesCache[sid] || sid;
                    st = 'Series';
                }
                var imgEl = sc.querySelector('.cardImageContainer');
                var bgMatch = imgEl ? (imgEl.style.backgroundImage || '').match(/url\(["']?([^"')]+)["']?\)/i) : null;
                var titleEl = sc.querySelector('.cardText-first');
                if (sc === card) activeIdx = deck.length;
                deck.push({ id: sid, type: st, title: titleEl ? titleEl.textContent.trim() : '', posterUrl: bgMatch ? bgMatch[1] : '' });
            }

            if (cType === 'Episode' || cType === 'Season') {
                var mapped = state.epSeriesCache[itemId];
                if (mapped) { openQuickView(mapped, 'Series', deck, activeIdx); return; }
                getJSON('Users/' + getUserId() + '/Items/' + itemId).then(function (it) {
                    var targetId = (it && it.SeriesId) ? it.SeriesId : itemId;
                    if (it && it.SeriesId) state.epSeriesCache[itemId] = it.SeriesId;
                    openQuickView(targetId, (it && it.SeriesId) ? 'Series' : (it ? it.Type : 'Episode'), deck, activeIdx);
                }).catch(function () { openQuickView(itemId, 'Series', deck, activeIdx); });
                return;
            }
            openQuickView(itemId, cType, deck, activeIdx);
        }, true);
    }

    /* --- Bottom `My Media` Category Menu: Lively 3D Flipping Cards with Real Artwork --- */
    function fetchLibraryShowcase(views) {
        if (state.libShowcasePromise) return state.libShowcasePromise;
        var uid = getUserId();
        var tasks = views.map(function (lib) {
            return getJSON('Users/' + uid + '/Items', {
                ParentId: lib.id,
                IncludeItemTypes: isMovieLib(lib) ? 'Movie' : 'Series',
                Recursive: true,
                SortBy: 'DateCreated,CommunityRating',
                SortOrder: 'Descending',
                Limit: 6,
                Fields: 'ImageTags,BackdropImageTags,ProductionYear'
            }).then(function (res) {
                var items = (res && res.Items) ? res.Items : [];
                var total = (res && typeof res.TotalRecordCount === 'number') ? res.TotalRecordCount : items.length;
                var frontArt = items[0] ? (buildBackdropInfo(items[0]).url || buildPosterUrl(items[0])) : '';
                var backItem = items[1] || items[0];
                var backArt = backItem ? (buildBackdropInfo(backItem).url || buildPosterUrl(backItem)) : frontArt;
                state.libShowcase[lib.id] = {
                    count: total,
                    unit: isMovieLib(lib) ? 'Films' : 'Series',
                    latest: items[0] ? items[0].Name : '',
                    frontArt: frontArt,
                    backArt: backArt,
                    backTitle: backItem ? backItem.Name : lib.name
                };
            }).catch(function () {
                state.libShowcase[lib.id] = { count: 0, unit: 'Items', latest: '', frontArt: '', backArt: '', backTitle: lib.name };
            });
        });
        state.libShowcasePromise = Promise.all(tasks);
        return state.libShowcasePromise;
    }

    function syncMyMediaFlipDeck() {
        if (!isHomePage() || !isApiReady()) return;
        var sections = document.querySelectorAll('.homeSectionsContainer .verticalSection');
        var myMediaSec = null;
        for (var i = 0; i < sections.length; i++) {
            var h = sections[i].querySelector('.sectionTitle');
            var ht = h ? h.textContent.replace(/\s+/g, '').toLowerCase() : '';
            if (ht.indexOf('mymedia') !== -1) { myMediaSec = sections[i]; break; }
        }
        if (!myMediaSec || myMediaSec.querySelector('.d2-flip-deck')) return;

        ensureViews().then(function () {
            if (!state.viewsOrder.length) return;
            fetchLibraryShowcase(state.viewsOrder).then(function () {
                if (!isHomePage() || myMediaSec.querySelector('.d2-flip-deck')) return;
                var deck = document.createElement('div');
                deck.className = 'd2-flip-deck';
                deck.innerHTML = state.viewsOrder.map(function (lib, idx) {
                    var sc = state.libShowcase[lib.id] || {};
                    var numeral = ROMAN[idx] || String(idx + 1);
                    var fStyle = sc.frontArt ? (' style="background-image:url(\'' + sc.frontArt.replace(/'/g, '%27') + '\')"') : '';
                    var bStyle = sc.backArt ? (' style="background-image:url(\'' + sc.backArt.replace(/'/g, '%27') + '\')"') : '';
                    return (
                        '<button type="button" class="d2-flip-card" data-lib-hash="' + escapeHtml(getLibraryHash(lib)) + '">' +
                            '<div class="d2-flip-inner">' +
                                '<div class="d2-flip-face d2-flip-front">' +
                                    '<div class="d2-flip-art"' + fStyle + '></div>' +
                                    '<div class="d2-flip-scrim"></div>' +
                                    '<span class="d2-arcana-num">' + escapeHtml(numeral) + '</span>' +
                                    '<div class="d2-flip-copy">' +
                                        '<div class="d2-flip-title">' + escapeHtml(lib.name) + '</div>' +
                                        '<div class="d2-flip-sub">' + escapeHtml(sc.count ? (sc.count + ' ' + sc.unit) : 'Explore library') + '</div>' +
                                    '</div>' +
                                '</div>' +
                                '<div class="d2-flip-face d2-flip-back">' +
                                    '<div class="d2-flip-art"' + bStyle + '></div>' +
                                    '<div class="d2-flip-scrim"></div>' +
                                    '<span class="d2-arcana-num">' + escapeHtml(numeral) + '</span>' +
                                    '<div class="d2-flip-copy">' +
                                        '<div class="d2-flip-title">' + escapeHtml(lib.name) + '</div>' +
                                        '<div class="d2-flip-sub">' + escapeHtml(sc.backTitle ? ('Featured: ' + trimText(sc.backTitle, 28)) : 'Enter archive') + '</div>' +
                                        '<span class="d2-flip-cta">Browse &rarr;</span>' +
                                    '</div>' +
                                '</div>' +
                            '</div>' +
                        '</button>'
                    );
                }).join('');

                myMediaSec.classList.add('d2-my-media-replaced');
                myMediaSec.appendChild(deck);

                var cards = deck.querySelectorAll('.d2-flip-card');
                for (var c = 0; c < cards.length; c++) {
                    (function (card) {
                        card.addEventListener('click', function () {
                            window.location.hash = card.getAttribute('data-lib-hash');
                        });
                        card.addEventListener('mouseenter', function () { card.setAttribute('data-hover', '1'); });
                        card.addEventListener('mouseleave', function () { card.removeAttribute('data-hover'); });
                    })(cards[c]);
                }

                /* Staggered lively auto-flip wave every 4.2s */
                if (!state.flipTimer && !isReducedMotion()) {
                    state.flipTimer = window.setInterval(function () {
                        if (document.hidden || state.modalEl) return;
                        var liveCards = document.querySelectorAll('.d2-flip-deck .d2-flip-card');
                        if (!liveCards.length) return;
                        var target = liveCards[state.flipCursor % liveCards.length];
                        state.flipCursor++;
                        if (target && target.getAttribute('data-hover') !== '1') {
                            target.classList.toggle('is-flipped');
                        }
                    }, 4200);
                }
            });
        });
    }

    /* --- Detail Page Blurred Backdrop --- */
    function syncDetailBackdrop() {
        var dp = document.querySelector('#itemDetailPage:not(.hide)');
        var old = document.querySelector('.d2-detail-bg-blur');
        if (!dp || !isApiReady()) {
            if (old && old.parentNode) old.parentNode.removeChild(old);
            document.body.classList.remove('d2-allow-backdrop');
            return;
        }
        document.body.classList.add('d2-allow-backdrop');
        var itemId = getQueryParam('id');
        if (!itemId) return;
        if (old && old.getAttribute('data-id') === itemId) return;
        getJSON('Users/' + getUserId() + '/Items/' + itemId).then(function (item) {
            if (!item || !isDetailPage()) return;
            /* Bypass useless native episode page by default; keep &p5ep=1 escape hatch */
            if (item.Type === 'Episode' && item.SeriesId && getQueryParam('p5ep') !== '1') {
                state.epSeriesCache[item.Id] = item.SeriesId;
                window.location.replace('#/details?id=' + encodeURIComponent(item.SeriesId));
                return;
            }
            var bg = buildBackdropInfo(item);
            if (!bg.url) return;
            var el = document.querySelector('.d2-detail-bg-blur');
            if (!el) { el = document.createElement('div'); el.className = 'd2-detail-bg-blur'; document.body.insertBefore(el, document.body.firstChild); }
            el.setAttribute('data-id', itemId);
            el.style.backgroundImage = 'url(\'' + bg.url.replace(/'/g, '%27') + '\')';
        }).catch(function () { /* ignore */ });
    }

    /* --- In-Video Episode Switcher Close Helper --- */
    function closeOsdDrawer() {
        var d = document.getElementById('d2-osd-drawer');
        if (d && d.parentNode) d.parentNode.removeChild(d);
        state.osdDrawerOpen = false;
    }

    /* --- Mobile Pill Dock (strictly < 900px) --- */
    function syncMobileDock() {
        if (!isApiReady() || isVideoPage() || isDashboardRoute() || isLoginPage()) {
            var old = document.getElementById('d2-mobile-nav');
            if (old) old.style.display = 'none';
            return;
        }
        var nav = document.getElementById('d2-mobile-nav');
        if (!nav) {
            nav = document.createElement('nav');
            nav.id = 'd2-mobile-nav';
            nav.setAttribute('aria-label', 'Mobile navigation');
            nav.innerHTML =
                '<button type="button" class="d2-mnav-btn" data-mnav="home">' + ICONS.home + '<span>Home</span></button>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="search">' + ICONS.search + '<span>Search</span></button>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="fav">' + ICONS.fav + '<span>Favs</span></button>' +
                '<button type="button" class="d2-mnav-btn" data-mnav="lucky">' + ICONS.dice + '<span>Lucky</span></button>';
            document.body.appendChild(nav);
            nav.querySelectorAll('.d2-mnav-btn').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var k = btn.getAttribute('data-mnav');
                    if (k === 'home') window.location.hash = '#/home';
                    else if (k === 'search') window.location.hash = '#/search';
                    else if (k === 'fav') window.location.hash = '#/home?tab=1';
                    else if (k === 'lucky') pickLuckyAndOpen();
                });
            });
        }
        nav.style.display = '';
    }

    /* --- Main Route Synchronizer --- */
    function syncUi() {
        ensureCityBackdrop();
        if (isLoginPage()) { closeQuickView(); closeSearchDropdown(); enhanceLoginPage(); syncDynamicIsland(); return; }
        if (isVideoPage()) { closeQuickView(); closeSearchDropdown(); syncDynamicIsland(); syncMobileDock(); return; }
        if (isDashboardRoute()) { closeQuickView(); closeSearchDropdown(); removeHero(); syncDynamicIsland(); syncMobileDock(); return; }

        syncDynamicIsland();
        syncMobileDock();
        enhanceTitles();
        syncDetailBackdrop();

        if (!isApiReady()) return;

        if (isHomePage()) {
            deduplicateContinueWatching();
            enhanceHomeBadges();
            syncMyMediaFlipDeck();
            var hc = document.querySelector('.homeSectionsContainer');
            if (!hc) return;
            if (state.currentRouteKey === 'home' && document.getElementById('d2-hero-home')) return;
            state.currentRouteKey = 'home';
            fetchHomeSlides().then(function (slides) {
                if (state.currentRouteKey !== 'home' || !slides.length) return;
                var target = document.querySelector('.homeSectionsContainer');
                if (target) mountHeroGate('d2-hero-home', target, slides, '');
            });
            return;
        }

        var libId = getCurrentLibraryId();
        if (libId) {
            var key = 'lib:' + libId;
            if (state.currentRouteKey === key && document.getElementById('d2-hero-lib')) return;
            state.currentRouteKey = key;
            ensureViews().then(function (views) {
                if (state.currentRouteKey !== key) return;
                var lib = views[libId] || { id: libId, name: '', collectionType: '' };
                fetchLibSlides(lib).then(function (slides) {
                    if (state.currentRouteKey !== key || !slides.length) return;
                    var scope = document.querySelector('#tvshowsPage:not(.hide), #moviesPage:not(.hide), .libraryPage:not(.hide)');
                    var target = scope ? (scope.querySelector('.itemsContainer') || scope.querySelector('.padded-top-focusscale')) : null;
                    if (target) mountHeroGate('d2-hero-lib', target, slides, lib.name || '');
                });
            });
            return;
        }

        removeHero();
        state.currentRouteKey = 'other';
    }

    function scheduleSync() {
        if (state.refreshTimer) window.clearTimeout(state.refreshTimer);
        state.refreshTimer = window.setTimeout(syncUi, 220);
    }

    function boot() {
        ensureCityBackdrop();
        initCardInterceptor();
        function onRouteNav() {
            closeQuickView();
            closeSearchDropdown();
            state.currentRouteKey = '';
            try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
            scheduleSync();
        }
        window.addEventListener('hashchange', onRouteNav);
        window.addEventListener('popstate', onRouteNav);
        if (!state.observer && document.body) {
            state.observer = new MutationObserver(scheduleSync);
            state.observer.observe(document.body, { childList: true, subtree: true });
        }
        var tries = 0;
        var poll = window.setInterval(function () {
            tries++;
            if (isApiReady()) {
                window.clearInterval(poll);
                ensureViews().then(scheduleSync);
                scheduleSync();
            } else if (tries >= 60) {
                window.clearInterval(poll);
                scheduleSync();
            }
        }, 400);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
