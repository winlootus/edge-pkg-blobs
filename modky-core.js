if('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
function normalizeGameData(game) {
if (!game || typeof game !== 'object') return null;
const normalized = { ...game };
normalized.id = normalized.id || normalized.slug || '';
normalized.slug = normalized.slug || (normalized.shortName || normalized.fullName || normalized.id || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
normalized.fullName = normalized.fullName || normalized.shortName || '';
normalized.shortName = normalized.shortName || normalized.fullName || '';
normalized.icon = normalized.icon || '';
normalized.background = normalized.background || normalized.icon || '';
normalized.category = normalized.category || 'Game';
normalized.version = normalized.version || '1.0';
normalized.rating = normalized.rating || '4.8';
normalized.downloads = normalized.downloads || '500K+';
normalized.modFeatures = normalized.modFeatures || normalized.features || '';
normalized.description = normalized.description || '';
normalized.whyThisMod = normalized.whyThisMod || '';
normalized.screenshots = normalized.screenshots || [];
normalized.status = normalized.status || 'new';
normalized.order = normalized.order || 99;
return normalized;
}
function normalizeGamesFromCache(rawGames) {
return (Array.isArray(rawGames) ? rawGames : []).map((game) => normalizeGameData(game)).filter(Boolean);
}
class TrendingSlider {
constructor(containerId, dotsId, games) {
this.container = document.getElementById(containerId);
this.dotsContainer = document.getElementById(dotsId);
this.games = games;
this.currentIndex = 1;
this.transitioning = false;
this.slideWidth = 0;
this.startX = 0;
this.currentX = 0;
this.isDragging = false;
this.autoplayTimer = null;
this.ticking = false;
this.autoplayDelay = 5500;
this.prefersReducedMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
this.init();
}
init() {
this.render();
this.updateWidth();
this.setupInfinite();
this.setupEvents();
if (!this.prefersReducedMotion) this.startAutoplay();
}
render() {
const ssrFirst = this.container.querySelector('[data-ssr-lcp="1"]');
const renderSlide = (g, idx) => {
const verClean = (g.version || '1.0').replace(/^v/i, '');
const featSummary = g.modFeatures ? (typeof g.modFeatures === 'string' ? g.modFeatures.split(',')[0] : g.modFeatures[0]) : 'Premium Unlocks';
const secondFeat = g.modFeatures && typeof g.modFeatures === 'string' && g.modFeatures.split(',')[1] ? g.modFeatures.split(',')[1].trim() : '';
const displayFeats = secondFeat ? `${featSummary} • ${secondFeat}` : featSummary;
const isIos = window.gameHasIosIpa(g);
const isAnd = window.gameHasAndroidApk(g);
const osSvg = (isAnd ? window.WL_ICONS.android('w-3 h-3 text-[#3ddc84]') : '') + (isIos ? window.WL_ICONS.apple('w-3 h-3 text-white') : '');
const bgLoadAttr = idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
const heroBgSrc = idx === 0 && window.MODKY_HERO_LCP && (!window.MODKY_HERO_SLUG || g.slug === window.MODKY_HERO_SLUG) ? window.MODKY_HERO_LCP : optimizeMediaUrl(g.background || g.icon, 'shot');
const heroIconSrc = optimizeMediaUrl(g.icon, 'icon');
return `
<a href="/${g.slug}" class="trending-slide-card block no-underline shrink-0 px-2 box-border select-none cursor-pointer" onclick="event.preventDefault(); window.goToGame('${g.id}', '${g.slug}')">
<div class="w-full h-[240px] sm:h-[280px] md:h-[320px] rounded-2xl relative overflow-hidden bg-[#0a0b0e] border border-appborder shadow-lg group">
<!-- Background Cover Layer -->
<img src="${heroBgSrc}" width="560" height="315" ${bgLoadAttr} decoding="async" class="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] pointer-events-none" alt="${g.shortName}" onerror="this.src='https://via.placeholder.com/380x220/12141a/fff?text=GAME'">
<!-- Guaranteed High-Contrast Editorial Scrim Overlay -->
<div class="absolute inset-0 p-4 sm:p-5 flex flex-col justify-end z-20" style="background:linear-gradient(to top, rgba(8,9,13,0.97) 0%, rgba(8,9,13,0.78) 44%, rgba(8,9,13,0.12) 100%);">
<div class="flex items-center justify-between gap-3.5">
<div class="flex items-center gap-3 min-w-0 flex-1">
<img src="${heroIconSrc}" width="48" height="48" alt="${g.shortName} Icon" loading="${idx === 0 ? 'eager' : 'lazy'}" decoding="async" class="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0 border border-white/15 shadow-md bg-[#12141a]" onerror="this.style.display='none'">
<div class="flex-1 min-w-0">
<div class="inline-flex items-center gap-1.5 bg-black/70 backdrop-blur-md border border-white/15 text-[10px] font-semibold px-2 py-0.5 rounded-md w-max mb-1 font-mono" style="color:#e5e7eb !important;">
${osSvg}<span>v${verClean}</span><span style="color:#9ca3af !important;">·</span><span class="font-sans">${g.category}</span>
</div>
<h2 class="font-display font-bold text-base sm:text-xl tracking-tight truncate leading-tight" style="color:#ffffff !important;">${g.shortName}</h2>
<p class="text-[11px] sm:text-xs font-normal line-clamp-1" style="color:#d1d5db !important;">${displayFeats}</p>
</div>
</div>
<span class="bg-rose-600 hover:bg-rose-500 transition-colors px-4 py-2 text-xs font-bold rounded-lg shrink-0 font-display shadow-md" style="color:#ffffff !important;">Get</span>
</div>
</div>
</div>
</a>`;
};
this.games = (this.games || []).slice(0, 10);
if (ssrFirst && this.games.length > 0 && ssrFirst.getAttribute('href') === '/' + this.games[0].slug) {
Array.from(this.container.children).forEach(el => { if (el !== ssrFirst) el.remove(); });
this.container.insertAdjacentHTML('beforeend', this.games.slice(1).map((g, i) => renderSlide(g, i + 1)).join(''));
} else {
this.container.innerHTML = this.games.map(renderSlide).join('');
}
this.container.className = "flex transition-transform duration-500 ease-out cursor-grab active:cursor-grabbing";
if (this.dotsContainer) {
this.dotsContainer.innerHTML = this.games.slice(0, 6).map((_, idx) => `
<span class="w-3 h-1.5 rounded-full bg-white/25 scale-x-50 origin-center transition-transform duration-300" data-idx="${idx}"></span>
`).join('');
this.updateDots();
}
}
updateWidth() {
if (!this.container || !this.container.firstElementChild) return;
this.slideWidth = this.container.firstElementChild.getBoundingClientRect().width;
}
setupInfinite() {
const children = Array.from(this.container.children);
if (children.length === 0) return;
const firstClone = children[0].cloneNode(true);
const lastClone = children[children.length - 1].cloneNode(true);
this.container.appendChild(firstClone);
this.container.insertBefore(lastClone, this.container.firstChild);
this.currentIndex = 1;
this.container.style.transition = 'none';
this.container.style.transform = `translate3d(-${this.currentIndex * this.slideWidth}px, 0, 0)`;
}
setupEvents() {
const onResize = () => {
this.updateWidth();
this.goToIndex(this.currentIndex, false);
};
window.addEventListener('resize', onResize);
this.container.addEventListener('touchstart', (e) => this.dragStart(e), { passive: true });
this.container.addEventListener('touchmove', (e) => this.dragMove(e), { passive: true });
this.container.addEventListener('touchend', () => this.dragEnd());
this.container.addEventListener('mousedown', (e) => this.dragStart(e));
window.addEventListener('mousemove', (e) => this.dragMove(e));
window.addEventListener('mouseup', () => this.dragEnd());
this.container.addEventListener('transitionend', (e) => this.handleTransitionEnd(e));
}
dragStart(e) {
if (this.transitioning) return;
this.stopAutoplay();
this.isDragging = true;
this.startX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
this.container.style.transition = 'none';
}
dragMove(e) {
if (!this.isDragging) return;
const x = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
const diff = x - this.startX;
this.currentX = diff;
if (!this.ticking) {
window.requestAnimationFrame(() => {
if (this.isDragging) {
this.container.style.transform = `translate3d(${- (this.currentIndex * this.slideWidth) + this.currentX}px, 0, 0)`;
}
this.ticking = false;
});
this.ticking = true;
}
}
dragEnd() {
if (!this.isDragging) return;
this.isDragging = false;
const threshold = this.slideWidth * 0.15;
if (Math.abs(this.currentX) > threshold) {
if (this.currentX > 0) {
this.goToIndex(this.currentIndex - 1);
} else {
this.goToIndex(this.currentIndex + 1);
}
} else {
this.goToIndex(this.currentIndex);
}
this.currentX = 0;
this.startAutoplay();
}
goToIndex(index, animate = true) {
this.updateWidth();
if (animate) {
this.transitioning = true;
this.container.style.transition = 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)';
} else {
this.container.style.transition = 'none';
this.container.offsetHeight; // force reflow
}
this.currentIndex = index;
this.container.style.transform = `translate3d(-${index * this.slideWidth}px, 0, 0)`;
if (!animate) {
this.container.offsetHeight; // force reflow
this.transitioning = false;
}
this.updateDots();
}
handleTransitionEnd(e) {
if (e && e.target !== this.container) return;
this.transitioning = false;
const totalSlides = this.games.length;
if (this.currentIndex === 0) {
this.goToIndex(totalSlides, false);
} else if (this.currentIndex === totalSlides + 1) {
this.goToIndex(1, false);
}
}
updateDots() {
if (!this.dotsContainer) return;
const totalSlides = this.games.length;
let activeIdx = (this.currentIndex - 1) % totalSlides;
if (activeIdx < 0) activeIdx += totalSlides;
activeIdx = activeIdx % 6;
Array.from(this.dotsContainer.children).forEach((dot, idx) => {
if (idx === activeIdx) {
dot.className = "w-3 h-1.5 rounded-full bg-white scale-x-100 origin-center transition-transform duration-300";
} else {
dot.className = "w-3 h-1.5 rounded-full bg-white/25 scale-x-50 origin-center transition-transform duration-300";
}
});
}
startAutoplay() {
this.stopAutoplay();
this.autoplayTimer = setInterval(() => {
if (!document.hidden) this.goToIndex(this.currentIndex + 1);
}, this.autoplayDelay);
}
stopAutoplay() {
if (this.autoplayTimer) {
clearInterval(this.autoplayTimer);
this.autoplayTimer = null;
}
}
}
let fullCatalogGames = [];
let allGames = [];
let visibleCount = 12;
let activeCategory = "All";
let currentSelectedGame = null;
let leadPollingInterval = null;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
window.LEAD_TOKEN = (sessionStorage.getItem('modky_tok')||(()=>{const t=(crypto.randomUUID?crypto.randomUUID().replace(/-/g,''):Math.random().toString(36).slice(2)+Date.now().toString(36));sessionStorage.setItem('modky_tok',t);return t;})());
window.INITIAL_GAME_DATA = (window.__SSR_GAME_DATA__ || null);
window.INITIAL_CATEGORY_SEO = (window.__SSR_CAT_SEO__ || null);
(function() {
const uParams = new URLSearchParams(window.location.search);
const forcedOs = (uParams.get('os') || '').toLowerCase();
const ua = navigator.userAgent || '';
const isIpadOS = (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (forcedOs === 'ios' || forcedOs === 'android' || forcedOs === 'all') {
window.ACTIVE_OS = forcedOs;
} else if (/iPhone|iPad|iPod/i.test(ua) || isIpadOS) {
window.ACTIVE_OS = 'ios';
} else if (/Android/i.test(ua)) {
window.ACTIVE_OS = 'android';
} else {
window.ACTIVE_OS = 'all';
}
})();
window.gameHasIosIpa = (g) => {
if (!g || g.hasIosIpa === false) return false;
return Boolean(g.ipaUrl || g.hasIosIpa === true || g.hi || String(g.platform || '').toLowerCase() === 'ios');
};
window.gameHasAndroidApk = (g) => Boolean(g && String(g.platform || 'Android').toLowerCase() !== 'ios');
window.isGameInIosMode = (g) => {
if (!g) return window.ACTIVE_OS === 'ios';
if (String(g.platform || '').toLowerCase() === 'ios') return true;
return window.ACTIVE_OS === 'ios' && window.gameHasIosIpa(g);
};
window.wlOsInlineBadge = (g) => {
const hasIos = window.gameHasIosIpa(g);
const hasAnd = window.gameHasAndroidApk(g);
const iosOn = window.isGameInIosMode(g);
let out = '';
if (hasAnd && !iosOn) {
out += `<span class="inline-flex items-center gap-0.5 text-[#3ddc84]" title="Android APK">${window.WL_ICONS.android('w-3 h-3')}</span>`;
}
if (hasIos) {
out += `<span class="inline-flex items-center gap-0.5 ${iosOn ? 'text-sky-400' : 'text-appsecondary'}" title="iOS IPA">${window.WL_ICONS.apple('w-3 h-3')}</span>`;
}
if (hasAnd && iosOn) {
out += `<span class="inline-flex items-center gap-0.5 text-[#3ddc84]/75" title="Android APK">${window.WL_ICONS.android('w-2.5 h-2.5')}</span>`;
}
return out ? `<span class="inline-flex items-center gap-1 mr-1">${out}</span>` : '';
};
window.applyPlatformFilterToCatalog = () => {
if (window.ACTIVE_OS === 'ios') {
allGames = fullCatalogGames.filter(window.gameHasIosIpa);
} else if (window.ACTIVE_OS === 'android') {
allGames = fullCatalogGames.filter(window.gameHasAndroidApk);
} else {
allGames = [...fullCatalogGames];
}
window.allGames = allGames;
for (let i = 0; i < allGames.length; i++) {
const g = allGames[i];
if (g._ts === undefined) g._ts = Date.parse(g.updatedAt || '') || 0;
if (g._rat === undefined) g._rat = parseFloat(g.rating || '0') || 0;
}
window._mkByRating = [...allGames].sort((a, b) => b._rat - a._rat);
window._mkByRecent = [...allGames].sort((a, b) => b._ts - a._ts);
['all', 'android', 'ios'].forEach(mode => {
const btn = document.getElementById('os-pill-' + mode);
if (!btn) return;
const active = window.ACTIVE_OS === mode;
btn.setAttribute('aria-selected', active ? 'true' : 'false');
if (active) {
btn.className = "flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-transform inline-flex items-center justify-center gap-1.5 cursor-pointer bg-appsurface2 text-apptext border border-rose-500/45 shadow-sm";
} else {
btn.className = "flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-transform inline-flex items-center justify-center gap-1.5 cursor-pointer text-appsecondary hover:text-apptext border border-transparent";
}
});
const hint = document.getElementById('os-detected-hint');
if (hint) {
hint.textContent = window.ACTIVE_OS === 'ios'
? 'Verified iPhone & iPad (.IPA) releases'
: (window.ACTIVE_OS === 'android' ? 'Verified Android (.APK) releases' : 'All Android APK & iPhone IPA releases');
}
};
window.getTrendingPool = (gamesList) => {
const raw = Array.isArray(gamesList) ? gamesList : allGames;
const list = raw.filter(g => !(g && (g.itemType === 'app' || g.category === 'Apps')));
const tier1Slugs = new Set(['minecraft','roblox','brawl-stars','subway-surfers','clash-of-clans','clash-royale','8-ball-pool','car-parking-multiplayer','stardew-valley','bloons-td-6','geometry-dash','terraria','among-us','toca-boca-world','monopoly-go','pubg-mobile','free-fire']);
return [...list].sort((a, b) => {
const aTop = (tier1Slugs.has(a.slug) ? 3 : 0) + (a.sliderStatus === 'ON' ? 2 : 0) + ((a.status === 'popular' || a.status === 'hot') ? 1 : 0) + ((a.background && a.background !== a.icon) ? 1 : 0);
const bTop = (tier1Slugs.has(b.slug) ? 3 : 0) + (b.sliderStatus === 'ON' ? 2 : 0) + ((b.status === 'popular' || b.status === 'hot') ? 1 : 0) + ((b.background && b.background !== b.icon) ? 1 : 0);
if (bTop !== aTop) return bTop - aTop;
return (a.order != null ? a.order : 99) - (b.order != null ? b.order : 99);
}).slice(0, 8);
};
window.setPlatformFilter = (mode) => {
window.ACTIVE_OS = mode;
window.applyPlatformFilterToCatalog();
requestAnimationFrame(() => {
if (typeof renderEditorialSections === 'function') renderEditorialSections();
const slider = document.getElementById('featured-carousel');
if (slider && allGames.length > 0) {
new TrendingSlider('featured-carousel', 'trending-slider-dots', window.getTrendingPool(allGames));
}
if (typeof window.populateGamesTabCategories === 'function') window.populateGamesTabCategories();
renderGrid();
if (typeof window.renderAppsLibrary === 'function') window.renderAppsLibrary();
const sInp = document.getElementById('search-input');
if (sInp && sInp.value.trim().length > 0) window.handleTabSearch(sInp.value);
if (currentSelectedGame && document.getElementById('detail-modal')?.classList.contains('open')) {
window.openGameDetails(currentSelectedGame.id || currentSelectedGame.slug, true);
}
});
};
window.wlUnpackCompact = (arr) => {
if (!Array.isArray(arr) || !arr.length) return [];
if (!arr[0].s || arr[0].slug) return arr;
const _MZ = 'https://is1-ssl.mzstatic.com/image/thumb/';
const _u = (v, sz) => {
if (typeof v !== 'string' || !v) return '';
const url = v.startsWith('~mz/') ? (_MZ + v.slice(4)) : v;
if (sz && url.startsWith(_MZ)) return url.replace(/\/\d+x\d+bb\.(?:png|jpe?g|webp)$/i, `/${sz}bb.webp`);
if (sz && url.includes('googleusercontent.com')) {
const [w, h] = sz.split('x');
return url.replace(/=[ws]\d+(?:-h\d+)?(?:-[a-z0-9]+)*$/i, `=w${w}-h${h}-rw`);
}
return url;
};
return arr.map(p => {
const ic = _u(p.i, (typeof p.i === 'string' && p.i.includes('googleusercontent.com')) ? '74x74' : '96x96');
const bg = p.bg ? _u(p.bg, '384x216') : _u(p.i, '384x216');
const sn = p.n || p.s;
const g = {
id: p.id || p.s,
slug: p.s,
shortName: sn,
fullName: p.fn || sn,
icon: ic,
background: bg,
category: p.c || '',
rating: p.r != null ? String(p.r) : '0',
version: p.v || '',
size: p.sz || '',
modFeatures: p.mf || '',
updatedAt: p.u || '',
status: p.st || 'active'
};
if (p.ss) g.sliderStatus = p.ss;
if (p.o !== undefined) g.order = p.o;
if (p.t) g.itemType = p.t;
if (p.sc) g.appSubCategory = p.sc;
if (p.p) g.platform = p.p;
if (p.ps) g.platforms = p.ps;
if (p.hi) g.hasIosIpa = true;
if (p.iv) g.ipaVersion = p.iv;
if (p.is) g.ipaSize = p.is;
return g;
});
};
window.WL_GAMES = window.wlUnpackCompact((window.WL_GAMES || []));
window._moreCatalogPromise = null;
window.ensureFullCatalogLoaded = () => {
if (window._moreCatalogPromise) return window._moreCatalogPromise;
if (!window.WL_MORE_CATALOG_URL) return Promise.resolve();
window._moreCatalogPromise = fetch(window.WL_MORE_CATALOG_URL)
.then(r => r.ok ? r.json() : [])
.then(raw => {
const extra = window.wlUnpackCompact(raw);
if (!extra.length) return;
const seen = new Set(fullCatalogGames.map(x => x.slug));
for (const g of extra) {
if (g.slug && !seen.has(g.slug)) {
seen.add(g.slug);
fullCatalogGames.push(g);
}
}
window.applyPlatformFilterToCatalog();
if (typeof window.renderAppsLibrary === 'function') window.renderAppsLibrary();
if (typeof renderGrid === 'function') renderGrid();
const sInp = document.getElementById('search-input');
if (sInp && sInp.value.trim().length > 0 && typeof window.handleTabSearch === 'function') {
window.handleTabSearch(sInp.value);
}
})
.catch(() => {});
return window._moreCatalogPromise;
};
window.BLOG_ARTICLES = [{"slug":"how-to-open-ipa-files-on-iphone-2027","title":"How to Open & Install IPA Files on iPhone Without Jailbreak (2027 SideStore & LocalDevVPN Guide)","category":"iOS IPA Guides","meta_description":"Learn how to open & install .IPA files on iPhone/iPad in 2027 with no jailbreak. Step-by-step SideStore + LocalDevVPN, AltStore & Sideloadly guide.","featured_image":"https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-29T22:30:00+00:00","date_modified":"2027-01-01T13:19:05+00:00"},{"slug":"how-to-install-ipa-files-on-iphone-no-jailbreak-2026","title":"How to Sideload & Install .IPA Files on iPhone and iPad Without Jailbreak (2027 Guide)","category":"iOS IPA Guides","meta_description":"Step-by-step technical walkthrough and video tutorial for signing and installing .IPA games on iOS 16, iOS 17, and iOS 18+ using Sideloadly, AltStore.","featured_image":"https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-12T12:00:00+00:00","date_modified":"2026-12-18T06:01:09+00:00"},{"slug":"how-to-install-mod-apk","title":"How to Install MOD APK, XAPK & OBB Files on Android (Step-by-Step + Video)","category":"Android APK Guides","meta_description":"Complete 2027 Android installation guide with video tutorials covering standalone .APK packages, Android/obb cache folders in ZArchiver, and Split .XAPK.","featured_image":"https://images.unsplash.com/photo-1607252650355-f7fd0460ccdb?auto=format&fit=crop&w=1200&q=82","date_published":"2026-06-19T12:00:00+00:00","date_modified":"2026-12-15T06:01:02+00:00"},{"slug":"best-mod-apps-android-ios-2026","title":"15 Best Verified MOD Apps for Android APK & iPhone IPA (2027 Edition)","category":"MOD Apps","meta_description":"Discover the top 15 verified MOD Apps for Android (.APK) and iOS (.IPA) in 2027 — including Spotify Premium, YouTube Ad-Free, CapCut Pro, Lightroom, and.","featured_image":"https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T18:00:00+00:00","date_modified":"2027-01-01T13:19:05+00:00"},{"slug":"best-new-trending-mobile-games-2026-ios-android","title":"Top 10 Most Trending Mobile Games Worldwide Right Now (iOS & Android 2027)","category":"Best Games Lists","meta_description":"Discover the top-charting viral mobile games dominating US, UK, and European App Store & Google Play charts right now — including BALL x PIT, Petit.","featured_image":"https://images.unsplash.com/photo-1552820728-8b83bb6b773f?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T12:15:00+00:00","date_modified":"2027-01-01T13:19:05+00:00"},{"slug":"how-to-install-youtube-spotify-ipa-iphone-no-jailbreak","title":"How to Install YouTube & Spotify MOD .IPA on iPhone Without Jailbreak (2027)","category":"MOD Apps","meta_description":"Step-by-step guide to sideloading ad-free YouTube, YouTube Music, Instagram, and Spotify tweaked .IPA apps on iOS 17, iOS 18, and iOS 19 using SideStore.","featured_image":"https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T18:10:00+00:00","date_modified":"2027-01-01T13:19:05+00:00"},{"slug":"capcut-pro-lightroom-mod-apk-ipa-creator-pack-2026","title":"CapCut Pro, Lightroom & PicsArt MOD APK/IPA: 2027 Mobile Creator Toolkit","category":"MOD Apps","meta_description":"Unlock 4K watermark-free video editing, RAW photo presets, and AI design tools on Android and iPhone with our verified Photo & Video MOD Apps guide.","featured_image":"https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T18:20:00+00:00","date_modified":"2026-12-30T06:01:55+00:00"},{"slug":"fix-ios-ipa-unable-to-verify-app-revoked-certificate-2026","title":"How to Fix 'Unable to Verify App' & Revoked iOS IPA Certificates on iPhone (2027)","category":"iOS IPA Guides","meta_description":"Solve iPhone 'Unable to Verify App', 'Integrity Could Not Be Verified', and revoked enterprise certificates without losing your game saves. Step-by-step.","featured_image":"https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T12:05:00+00:00","date_modified":"2026-12-30T06:01:55+00:00"},{"slug":"fix-untrusted-enterprise-developer-ios-ipa-guide","title":"How to Fix 'Untrusted Developer' & Enable Developer Mode on iOS 16–18 (2027)","category":"Troubleshooting & Safety","meta_description":"Exact steps to resolve 'Untrusted Developer', 'Developer Mode Required', and 'Unable to Verify App' errors when launching sideloaded .IPA games on iPhone.","featured_image":"https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-14T12:00:00+00:00","date_modified":"2026-12-30T06:01:55+00:00"},{"slug":"roblox-mod-ipa-apk-guide-2026","title":"Roblox on iOS (.IPA) & Android (.APK) in 2027: Performance, FPS & Safety Notes","category":"Game Setup Guides","meta_description":"Honest technical breakdown of Roblox client tweaks on iPhone (.IPA) and Android (.APK), Hyperion/Byfron detection risks, alt-account safety, and 60/120.","featured_image":"https://images.unsplash.com/photo-1614680376593-902f74cf0d41?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-20T12:00:00+00:00","date_modified":"2026-12-30T06:01:55+00:00"},{"slug":"fix-mobile-gaming-lag-120fps-stutter-android-ios-2026","title":"How to Fix Mobile Gaming Lag, FPS Drops & Stutter on Android & iOS (2027 Guide)","category":"Troubleshooting & Safety","meta_description":"Eliminate frame drops, micro-stutter, and high ping in Zenless Zone Zero, PUBG Mobile, Blood Strike, and COD Mobile. 6 proven 2027 fixes including RAM.","featured_image":"https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T12:00:00+00:00","date_modified":"2026-12-24T06:01:29+00:00"},{"slug":"football-mod-apk-games-2026","title":"Best Football & Soccer Games on Mobile (2027): EA FC, eFootball, DLS 26 & FM27 Compared","category":"Curated Rankings","meta_description":"Technical comparison of EA FC Mobile, eFootball, Dream League Soccer 2027, and Football Manager 27 across offline modes, controller support, and mod.","featured_image":"https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=82","date_published":"2026-07-15T12:00:00+00:00","date_modified":"2026-12-24T06:01:29+00:00"},{"slug":"best-puzzle-casual-mod-games-no-ads-2026","title":"10 Best Ad-Free Puzzle & Casual Games for iOS (.IPA) & Android (.APK)","category":"Curated Rankings","meta_description":"Play top puzzle, deckbuilding, and casual mobile games without 30-second forced video ads or 5-life wait timers on iPhone and Android.","featured_image":"https://images.unsplash.com/photo-1611996575749-79a3a250f948?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-17T12:00:00+00:00","date_modified":"2026-12-21T06:01:12+00:00"},{"slug":"monopoly-go-free-dice-rolls-mod-tips-2026","title":"MONOPOLY GO! Technical Guide (2027): Server-Side Dice Math, 6-7-8 Rule & Event Timing","category":"Game Setup Guides","meta_description":"Why MONOPOLY GO! dice balances are server-authoritative, how client speed/clean builds work, and the exact 6-7-8 probability math used to gain.","featured_image":"https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-25T12:00:00+00:00","date_modified":"2026-12-21T06:01:12+00:00"},{"slug":"how-to-install-xapk-apks-obb-games-android-2026","title":"How to Install XAPK, APKS & OBB Games on Android 14/15/16 (Scoped Storage Fix)","category":"Android Guides","meta_description":"Fix 'Access Denied' in Android/obb and install large XAPK & Split APKS game bundles cleanly using ZArchiver and SAI without root in 2027.","featured_image":"https://images.unsplash.com/photo-1607252650355-f7fd0460ccdb?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T12:10:00+00:00","date_modified":"2026-12-18T06:01:09+00:00"},{"slug":"minecraft-pocket-edition-ios-ipa-android-apk-guide","title":"Minecraft Bedrock Mobile Setup Guide (2027): iOS .IPA, Android .APK, Add-Ons & 120 FPS","category":"Game Setup Guides","meta_description":"Complete technical guide to installing Minecraft on iPhone (.IPA) and Android (.APK), preserving External world saves across updates, and importing.","featured_image":"https://images.unsplash.com/photo-1607853202273-797f1c22a38e?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-18T12:00:00+00:00","date_modified":"2026-12-18T06:01:09+00:00"},{"slug":"mod-apk-vs-original-apk","title":"Modified Packages vs Official Store Builds: Performance, Saves & Updates Compared","category":"Android APK Guides","meta_description":"Side-by-side technical comparison of modified .APK / tweaked .IPA builds versus stock Google Play and App Store versions across cloud sync, FPS, and.","featured_image":"https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=82","date_published":"2026-06-21T12:00:00+00:00","date_modified":"2026-12-18T06:01:09+00:00"},{"slug":"is-mod-apk-safe","title":"Are MOD APKs & Sideloaded .IPA Files Safe? How to Audit Mobile Packages","category":"Troubleshooting & Safety","meta_description":"Practical security checklist for verifying Android .APK permissions, VirusTotal false positives, SHA-256 checksums, and iOS .IPA sandbox boundaries.","featured_image":"https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=82","date_published":"2026-06-20T12:00:00+00:00","date_modified":"2026-12-15T06:01:02+00:00"},{"slug":"subway-surfers-unlimited-coins-keys-hoverboards-2026","title":"Subway Surfers Setup Guide (2027): Unlocked Surfers, Hoverboards & 120 Hz Tuning","category":"Game Setup Guides","meta_description":"Get unlocked characters, Super Jump + Smooth Drift hoverboards, and ad-free offline runs in Subway Surfers on iPhone (.IPA) and Android (.APK).","featured_image":"https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-24T15:00:00+00:00","date_modified":"2026-12-15T06:01:02+00:00"},{"slug":"best-ios-mod-ipa-games-iphone-ipad-2026","title":"15 Best Tweaked iOS .IPA Games for iPhone & iPad (Tested on iOS 17 & iOS 18)","category":"Curated Rankings","meta_description":"Curated list of verified 64-bit iOS .IPA games that sideload cleanly via Sideloadly, AltStore, and SideStore on iPhone and iPad without jailbreak.","featured_image":"https://images.unsplash.com/photo-1556656793-08538906a9f8?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-15T12:00:00+00:00","date_modified":"2026-12-13T21:01:27+00:00"},{"slug":"best-simulation-mod-games-android-ios-2026","title":"12 Best Simulation MOD APK & iOS .IPA Games for Mobile in 2027","category":"Curated Rankings","meta_description":"From Stardew Valley 1.6 and BitLife to Car Parking Multiplayer and Football Manager, explore the deepest simulation games on iPhone (.IPA) and Android.","featured_image":"https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-16T12:00:00+00:00","date_modified":"2026-12-13T21:01:27+00:00"},{"slug":"bitlife-god-mode-boss-pack-unlocked-guide-2026","title":"BitLife Unlocked Guide (2027): Boss Mode, God Mode & Expansion Packs on iOS & Android","category":"Game Setup Guides","meta_description":"Everything included in unlocked BitLife Simulator builds on Android (.APK) and iPhone (.IPA), plus how to keep your multi-generation family legacy saves.","featured_image":"https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-22T12:00:00+00:00","date_modified":"2026-12-13T21:01:27+00:00"},{"slug":"nulls-brawl-stars-ios-ipa-android-apk-2026","title":"Brawl Stars Private Server Guide (2027): How Null's Brawl Works on iOS .IPA & Android .APK","category":"Game Setup Guides","meta_description":"Understand how Brawl Stars private server builds (.IPA & .APK) unlock all Brawlers, Hypercharges, and skins on isolated servers without risking your.","featured_image":"https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-21T12:00:00+00:00","date_modified":"2026-12-13T21:01:27+00:00"},{"slug":"bloons-td-6-unlocked-ios-ipa-android-apk-2026","title":"Bloons TD 6 Setup & Paragon Guide (2027): iOS .IPA & Android .APK Notes","category":"Game Setup Guides","meta_description":"Run Bloons TD 6 smoothly on iPhone (.IPA) and Android (.APK), understand offline vs Flagged-pool co-op matchmaking, and optimize Round 100+ FPS.","featured_image":"https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-23T12:00:00+00:00","date_modified":"2026-12-10T18:00:46+00:00"},{"slug":"mod-apps-safe-install-fix-app-not-installed-android-ios","title":"How to Safely Install MOD Apps & Fix 'App Not Installed' or Revoked IPA Errors","category":"MOD Apps","meta_description":"Complete troubleshooting guide for Android 'App Not Installed' signature conflicts, Play Protect warnings, and iOS revoked certificate errors on MOD Apps.","featured_image":"https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1200&q=82","date_published":"2026-12-05T18:30:00+00:00","date_modified":"2026-12-05T23:00:00+00:00"},{"slug":"car-parking-multiplayer-ios-ipa-android-mod-2026","title":"Car Parking Multiplayer Setup & W16 Tuning Guide (2027): iOS .IPA & Android .APK","category":"Game Setup Guides","meta_description":"Unlock W16 engines, police lights, and custom vinyl liveries in Car Parking Multiplayer on Android (.APK) and iPhone (.IPA), plus clean vs mod server.","featured_image":"https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-24T12:00:00+00:00","date_modified":"2026-11-29T13:27:50+00:00"},{"slug":"mod-apk-not-installing-fix","title":"How to Fix 'App Not Installed' & Package Parsing Errors on Android (7 Fixes)","category":"Troubleshooting & Safety","meta_description":"Diagnose and fix 'App not installed as package conflicts with an existing package', 'Problem parsing the package', and CPU architecture mismatches on.","featured_image":"https://images.unsplash.com/photo-1597839219216-a773cb2473e4?auto=format&fit=crop&w=1200&q=82","date_published":"2026-06-19T12:00:00+00:00","date_modified":"2026-11-28T00:35:00+00:00"},{"slug":"stardew-valley-mobile-mod-apk-save-editor-guide-2026","title":"Stardew Valley 1.6 Mobile Guide: iOS .IPA, Android .APK, SMAPI & Save Editing","category":"Game Setup Guides","meta_description":"How to run Stardew Valley 1.6 on iPhone (.IPA) and Android (.APK), transfer PC worlds, edit XML save files safely, and use SMAPI Android mods.","featured_image":"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=82","date_published":"2026-11-19T12:00:00+00:00","date_modified":"2026-11-28T00:10:00+00:00"},{"slug":"what-is-mod-apk","title":"How Modified .APK and Tweaked .IPA Game Packages Work Under the Hood","category":"Android APK Guides","meta_description":"Technical explanation of Android .APK bytecode patching, Unity IL2CPP / Smali modifications, iOS .IPA dylib injection, and what mods can and cannot alter.","featured_image":"https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=1200&q=82","date_published":"2026-06-19T12:00:00+00:00","date_modified":"2026-11-27T22:00:00+00:00"},{"slug":"best-offline-mod-apk-games-2026","title":"12 Best Offline MOD APK & iOS .IPA Games That Need Zero Wi-Fi (2027)","category":"Curated Rankings","meta_description":"Tested offline mobile games for flights, commutes, and zero-data play across Android (.APK) and iPhone (.IPA) — no server checks or forced login walls.","featured_image":"https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=82","date_published":"2026-07-02T12:00:00+00:00","date_modified":"2026-11-27T20:30:00+00:00"},{"slug":"mod-apk-unlimited-money-games-2026","title":"10 Best Sandbox & Unlimited-Resource Mobile Mods That Actually Work (2027)","category":"Curated Rankings","meta_description":"Verified mobile games where unlocked currency, cars, towers, and sandbox items work reliably client-side on Android (.APK) and iPhone (.IPA).","featured_image":"https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1200&q=82","date_published":"2026-07-10T12:00:00+00:00","date_modified":"2026-11-27T20:15:00+00:00"}];
window.selectCategory = (categoryName, skipHistory = false) => {
if (!document.getElementById('screen-games') || !document.getElementById('game-cards-grid')) {
const cs = String(categoryName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
window.location.href = cs && cs !== 'all' ? '/category/' + ((cs === 'board' || cs === 'card') ? 'board-card' : cs) : '/';
return;
}
activeCategory = categoryName;
visibleCount = 12;
window.activeSectionFilter = null; // Clear section filter when selecting category
window.switchTab('games', false);
if (!skipHistory) {
try {
const url = new URL(window.location.href);
if (categoryName === "All") {
url.searchParams.delete('category');
} else {
url.searchParams.set('category', categoryName);
}
history.pushState({ category: categoryName }, '', url.pathname + url.search);
} catch(e) {}
}
const pillsContainer = document.getElementById('games-tab-category-pills');
if (pillsContainer) {
Array.from(pillsContainer.children).forEach(pill => {
const cat = pill.getAttribute('data-category');
if (cat === categoryName) {
pill.className = "btn-category snap-center px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors shrink-0 select-none cursor-pointer bg-rose-600 text-white border-rose-600";
} else {
pill.className = "btn-category snap-center px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors shrink-0 select-none cursor-pointer bg-appsurface border-appborder text-appsecondary hover:text-apptext hover:bg-appsurface2";
}
});
}
const filterHeader = document.getElementById('category-filter-header');
const filterTitle = document.getElementById('category-filter-title');
const filterCount = document.getElementById('category-filter-count');
if (categoryName === "All") {
if (filterHeader) filterHeader.classList.add('hidden');
const libraryTitle = document.getElementById('library-title');
if (libraryTitle) libraryTitle.innerText = "Games";
} else {
if (filterHeader) {
filterHeader.classList.remove('hidden');
filterTitle.innerText = categoryName;
if (filterCount) filterCount.innerText = 'Verified Android APK & iOS IPA releases';
}
const libraryTitle = document.getElementById('library-title');
if (libraryTitle) libraryTitle.innerText = `Games in ${categoryName}`;
}
renderGrid();
};
window.populateGamesTabCategories = () => {
const pillsContainer = document.getElementById('games-tab-category-pills');
if (!pillsContainer) return;
const categories = ["All", ...new Set(allGames.map(g => g.category).filter(Boolean))];
pillsContainer.innerHTML = categories.map(cat => {
const isActive = cat === activeCategory;
return `
<button onclick="window.selectCategory('${cat}')" data-category="${cat}" class="btn-category snap-center px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors shrink-0 select-none cursor-pointer ${isActive ? 'bg-rose-600 text-white border-rose-600' : 'bg-appsurface border-appborder text-appsecondary hover:text-apptext hover:bg-appsurface2'}">
${cat}
</button>
`;
}).join('');
};
let recentSearches = [];
try {
const stored = localStorage.getItem('wl_recent_searches');
if (stored) recentSearches = JSON.parse(stored);
} catch(e) {}
window.loadRecentSearches = () => {
const listEl = document.getElementById('recent-searches-list');
if (!listEl) return;
if (recentSearches.length === 0) {
listEl.innerHTML = `<p class="text-zinc-600 text-xs italic py-2 font-medium">No recent searches</p>`;
return;
}
listEl.innerHTML = recentSearches.map(term => `
<button onclick="window.fillTabSearch('${term.replace(/'/g, "\\'")}')" class="flex items-center gap-2 text-appsecondary hover:text-apptext transition py-2 text-xs font-semibold text-left w-full border-b border-appborder bg-transparent cursor-pointer">
${window.WL_ICONS.search('w-3.5 h-3.5 text-appmuted')}<span>${term}</span>
</button>
`).join('');
};
window.loadSuggestedGames = () => {
const listEl = document.getElementById('suggested-searches-list');
if (!listEl) return;
const suggestions = ['Roblox', 'Minecraft', 'Brawl Stars', 'CarX Street', 'Subway Surfers', 'GTA 5'];
listEl.innerHTML = suggestions.map(name => `
<button onclick="window.fillTabSearch('${name.replace(/'/g, "\\'")}')" class="flex items-center gap-2 text-appsecondary hover:text-apptext transition py-2 text-xs font-semibold text-left w-full border-b border-appborder bg-transparent cursor-pointer">
${window.WL_ICONS.trending('w-3.5 h-3.5 text-rose-500')}<span>${name}</span>
</button>
`).join('');
};
window.fillTabSearch = (name) => {
if (typeof window.handleSearch === 'function') {
window.handleSearch(name);
}
};
window.clearRecentSearches = () => {
recentSearches = [];
try { localStorage.setItem('wl_recent_searches', JSON.stringify([])); } catch(e) {}
window.loadRecentSearches();
};
window.saveRecentSearch = (term) => {
term = term.trim();
if (!term) return;
recentSearches = recentSearches.filter(t => t.toLowerCase() !== term.toLowerCase());
recentSearches.unshift(term);
if (recentSearches.length > 5) recentSearches.pop();
try { localStorage.setItem('wl_recent_searches', JSON.stringify(recentSearches)); } catch(e) {}
window.loadRecentSearches();
};
window.handleTabSearch = (val) => {
const q = String(val || '').trim();
const defaultState = document.getElementById('search-default-state');
const resultsState = document.getElementById('search-results-state');
const countBadge = document.getElementById('search-results-count');
const grid = document.getElementById('search-games-grid');
if (q.length === 0) {
if (defaultState) defaultState.classList.remove('hidden');
if (resultsState) resultsState.classList.add('hidden');
return;
}
if (defaultState) defaultState.classList.add('hidden');
if (resultsState) resultsState.classList.remove('hidden');
const matches = typeof window.wlMatchGames === 'function'
? window.wlMatchGames(q, allGames)
: allGames.filter(g =>
(g.shortName || '').toLowerCase().includes(q.toLowerCase()) ||
(g.fullName || '').toLowerCase().includes(q.toLowerCase()) ||
(g.slug || '').toLowerCase().includes(q.toLowerCase())
);
if (countBadge) countBadge.textContent = matches.length;
if (window.searchSaveTimeout) clearTimeout(window.searchSaveTimeout);
window.searchSaveTimeout = setTimeout(() => {
window.saveRecentSearch(q);
}, 1200);
const renderSearchCards = (list) => list.map(g => {
const iosMode = window.isGameInIosMode(g);
const verClean = String((iosMode ? (g.ipaVersion || g.version) : g.version) || '1.0').replace(/^v/i, '');
const osIcons = window.wlOsInlineBadge(g);
const badgeLive = g.isGlobalLive ? '<span class="ml-1.5 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[9px] font-bold uppercase">Global</span>' : '';
return `
<div class="flex items-center justify-between gap-3 cursor-pointer p-3.5 bg-appsurface border border-appborder rounded-xl hover:border-white/20 transition-transform duration-150 hover:-translate-y-0.5" onclick="window.goToGame('${g.id}', '${g.slug}')">
<div class="flex items-center gap-3 min-w-0 flex-grow">
<img src="${optimizeMediaUrl(g.icon, 'icon')}" width="52" height="52" class="app-squircle-icon shrink-0" style="width:52px;height:52px" alt="${g.shortName} Icon" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/52x52/12141a/fff?text=APP'">
<div class="min-w-0">
<h3 class="text-apptext text-sm font-bold truncate leading-tight flex items-center">${g.shortName}${badgeLive}</h3>
<p class="text-appsecondary text-[11px] font-medium mt-0.5 truncate flex items-center">${osIcons}<span>${g.category || 'Game'} · v${verClean}</span></p>
${g.modFeatures ? `<p class="text-emerald-400 text-[10.5px] font-medium line-clamp-1 mt-0.5">${g.modFeatures}</p>` : ''}
</div>
</div>
<button class="btn-download" onclick="event.stopPropagation(); window.goToGame('${g.id}', '${g.slug}')">Get</button>
</div>
`;
}).join('');
if (matches.length === 0) {
grid.innerHTML = `<div class="col-span-full text-center py-8 px-4"><p class="text-appsecondary text-sm font-semibold">Searching worldwide catalog for "${q.replace(/[<>&"]/g, '')}"...</p></div>`;
} else {
grid.innerHTML = renderSearchCards(matches.slice(0, 60));
}
if (window._globalSearchTimer) clearTimeout(window._globalSearchTimer);
if (matches.length < 4 && q.length >= 3) {
window._globalSearchTimer = setTimeout(async () => {
const existingSlugs = new Set(allGames.map(x => x.slug));
const fresh = [];
const addItem = (item) => {
if (item && item.slug && !existingSlugs.has(item.slug)) {
allGames.push(item);
fullCatalogGames.push(item);
existingSlugs.add(item.slug);
fresh.push(item);
}
};
try {
const r = await fetch('/api/global-search?q=' + encodeURIComponent(q));
const j = await r.json();
(Array.isArray(j.results) ? j.results : []).forEach(addItem);
} catch (_) {}
if (matches.length + fresh.length < 5) {
try {
const ir = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(q) + '&country=us&entity=software&limit=10');
const ij = await ir.json();
for (const it of (ij.results || [])) {
const fn = String(it.trackName || '').trim();
if (!fn) continue;
const sn = fn.split(':')[0].split(' - ')[0].trim() || fn;
const sl = sn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
if (!sl || sl.length < 2) continue;
const genres = Array.isArray(it.genres) ? it.genres : [];
const isGame = genres.includes('Games') || it.primaryGenreName === 'Games';
const icon = String(it.artworkUrl512 || it.artworkUrl100 || '').replace('100x100bb', '512x512bb');
const shots = Array.isArray(it.screenshotUrls) ? it.screenshotUrls.slice(0, 4) : [];
const sizeMb = Math.max(12, Math.round(Number(it.fileSizeBytes || 95000000) / (1024 * 1024)));
addItem({
id: sl, slug: sl, shortName: sn, fullName: fn, icon, background: shots[0] || icon, screenshots: shots,
category: isGame ? (genres.find(g => g !== 'Games') || 'Action') : 'Apps',
itemType: isGame ? 'game' : 'app', appSubCategory: isGame ? '' : (it.primaryGenreName || 'Apps'),
rating: String(Number(it.averageUserRating || 4.6).toFixed(1)), version: String(it.version || '2.0'),
size: sizeMb + ' MB', modFeatures: isGame ? 'Mod Menu · Unlocked · Ad-Free' : 'Pro Unlocked · Ad-Free · Full Access',
developer: String(it.artistName || 'Verified Release'),
description: String(it.description || (sn + ' verified Android .APK & iOS .IPA build.')).slice(0, 700),
platform: 'Android, iOS', platforms: ['android', 'ios'], hasIosIpa: true, isGlobalLive: true
});
}
} catch (_) {}
}
const combined = [...matches, ...fresh];
if (countBadge) countBadge.textContent = combined.length;
if (combined.length > 0) {
grid.innerHTML = renderSearchCards(combined.slice(0, 60));
} else {
grid.innerHTML = `<div class="col-span-full text-center py-10 px-4"><p class="text-zinc-400 text-sm font-bold">No games or apps matched "${q.replace(/[<>&"]/g, '')}"</p><p class="text-zinc-500 text-xs mt-1">Try searching by title (e.g. Minecraft, Spotify, CapCut, Brawl Stars)</p></div>`;
}
}, 420);
}
};
function startLiveActivity() {
const users = ['UserX23', 'ProGamer', 'Shadow1', 'NinjaZx', 'KingKong', 'AppleFan', 'Modder99'];
const feed = document.getElementById('live-activity-feed');
if(!feed) return;
setInterval(() => {
const game = allGames.length ? allGames[Math.floor(Math.random() * allGames.length)].shortName : 'Brawl Stars Mod';
const user = users[Math.floor(Math.random() * users.length)];
const item = document.createElement('div');
item.className = 'flex items-center gap-3 p-2.5 rounded-xl bg-appsurface2 border border-appborder text-[11px] animate-fade-in mb-2';
item.innerHTML = `
<div class="w-6 h-6 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 shrink-0 border border-rose-500/20">
<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
</div>
<div>
<p class="text-appsecondary font-medium"><strong class="text-apptext">${user}</strong> verified <span class="text-appaccent font-bold">${game}</span></p>
</div>
<span class="text-[9px] text-appmuted ml-auto font-bold uppercase">Just now</span>
`;
feed.prepend(item);
if(feed.children.length > 5) feed.lastChild.remove();
}, 5000);
}
function startReviewsActivity() {
const reviews = [
{ u: 'GamerGirl99', r: '★★★★★', t: "Fast downloads and no viruses. Scanned it with Norton and it's clean!", img: 8 },
{ u: 'DarkKnightX', r: '★★★★★', t: "Awesome stuff. The PC hack works perfectly on Windows 11.", img: 12 },
{ u: 'NinjaZx', r: '★★★★★', t: "Been looking for this everywhere! Finally a working version.", img: 33 },
{ u: 'Sarah_xo', r: '★★★★★', t: "Mod menu is crazy OP. Thanks ModKy!", img: 44 },
{ u: 'Mohamed_Dz', r: '★★★★', t: "Worked on my Android perfectly, highly recommend.", img: 60 }
];
const feed = document.getElementById('recent-reviews-feed');
if(!feed) return;
let idx = 0;
setInterval(() => {
const r = reviews[idx % reviews.length];
idx++;
const item = document.createElement('div');
item.className = 'p-3 rounded-xl bg-appsurface2 border border-appborder animate-fade-in mb-3';
item.innerHTML = `
<div class="flex items-center gap-2 mb-2">
<img src="https://i.pravatar.cc/100?img=${r.img}" alt="User" class="w-5 h-5 rounded-full" loading="lazy" />
<span class="text-apptext text-xs font-bold">${r.u}</span>
<span class="text-amber-500 text-[10px] tracking-tighter">${r.r}</span>
<span class="text-appaccent text-[10px] ml-auto font-bold uppercase tracking-tighter">Just now</span>
</div>
<p class="text-[11px] text-appsecondary">${r.t}</p>
`;
feed.prepend(item);
if(feed.children.length > 3) feed.lastChild.remove();
}, 6500);
}
window.activeSectionFilter = null;
function getGamesForSection(title, limit = 12) {
if (!allGames || allGames.length === 0) return [];
const onlyGames = allGames.filter(g => !(g && (g.itemType === 'app' || g.category === 'Apps')));
const byRating = (window._mkByRating || onlyGames).filter(g => !(g && (g.itemType === 'app' || g.category === 'Apps')));
const byRecent = (window._mkByRecent || onlyGames).filter(g => !(g && (g.itemType === 'app' || g.category === 'Apps')));
switch(title) {
case "What We're Playing": {
const tagged = onlyGames.filter(g => g.status === 'popular' || g.status === 'hot' || g.sliderStatus === 'ON');
return (tagged.length >= 12 ? tagged : [...tagged, ...byRating]).slice(0, limit);
}
case "Must-Play Games":
return byRating.slice(0, limit);
case "Last Downloads":
return onlyGames.slice(36, 36 + limit);
case "Popular Games": {
const pop = onlyGames.filter(g => g.status === 'popular' || (g._rat ?? parseFloat(g.rating || '0')) >= 4.7);
return (pop.length >= limit ? pop : byRating.slice(12)).slice(0, limit);
}
case "Top Free Games":
return onlyGames.slice(110, 110 + limit);
case "Top Paid Games For Free":
return onlyGames.slice(210, 210 + limit);
case "The Best Of What's Hot": {
const hot = onlyGames.filter(g => g.status === 'hot' || g.status === 'new');
return (hot.length >= limit ? hot : [...hot, ...byRecent]).slice(0, limit);
}
case "New Games We Love": {
const nw = onlyGames.filter(g => g.status === 'new');
return (nw.length >= limit ? nw : [...nw, ...byRecent]).slice(0, limit);
}
case "Updated Games":
return byRecent.slice(0, limit);
case "Top Played Games":
return onlyGames.slice(410, 410 + limit);
case "Explore More Games":
return onlyGames.slice(510, 510 + limit);
case "The Best Games To Play Offline":
const offlineGames = onlyGames.filter(g =>
['offline', 'wifi', 'no-wifi', 'puzzle', 'sudoku', 'run', 'gta', 'minecraft', 'cards', 'board'].some(kw =>
(g.fullName || g.shortName || '').toLowerCase().includes(kw)
)
);
return offlineGames.slice(0, limit);
case "Simulation Games For You":
const simGames = onlyGames.filter(g =>
['simulation', 'racing', 'drive', 'car', 'truck', 'flight', 'simulator'].some(kw =>
(g.category || g.fullName || '').toLowerCase().includes(kw)
)
);
return simGames.slice(0, limit);
default:
return onlyGames.slice(0, limit);
}
}
window.filterByCarouselSection = (title) => {
window.activeSectionFilter = title;
window.activeCategory = "All";
window.switchTab('games');
const screen = document.getElementById('screen-games');
if (screen) screen.scrollIntoView({ behavior: 'smooth', block: 'start' });
const filterHeader = document.getElementById('category-filter-header');
const filterTitle = document.getElementById('category-filter-title');
const filterCount = document.getElementById('category-filter-count');
if (filterHeader) {
filterHeader.classList.remove('hidden');
filterTitle.innerHTML = `${title} <button onclick="window.clearSectionFilter(); event.stopPropagation();" class="text-xs text-rose-500 ml-3 hover:underline font-bold cursor-pointer">Clear Filter</button>`;
if (filterCount) filterCount.innerText = 'Verified releases';
}
renderGrid();
};
window.clearSectionFilter = () => {
window.activeSectionFilter = null;
const filterHeader = document.getElementById('category-filter-header');
if (filterHeader) filterHeader.classList.add('hidden');
renderGrid();
};
function buildCarouselSectionHtml(title, games, containerId, customAction) {
if (!games || games.length === 0) return '';
const isEditorial = [
"What We're Playing", "Must-Play Games", "Last Downloads",
"Must-Have Apps", "Last App Downloads", "Featured MOD Apps"
].includes(title);
let cardsHtml = '';
if (isEditorial) {
cardsHtml = games.map(g => {
const iosMode = window.isGameInIosMode(g);
const verClean = String((iosMode ? (g.ipaVersion || g.version) : g.version) || '1.0').replace(/^v/i, '');
return `
<a href="/${g.slug}" class="block no-underline snap-start shrink-0 w-[240px] sm:w-[276px] bg-appsurface border border-appborder rounded-xl overflow-hidden hover:border-white/20 transition-colors duration-200 group cursor-pointer" onclick="event.preventDefault(); window.goToGame('${g.id}', '${g.slug}')">
<div class="relative w-full h-[116px] bg-appbg overflow-hidden shrink-0">
<img src="${optimizeMediaUrl(g.background || g.icon, 'shot')}" width="276" height="116" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" alt="${g.shortName} Cover" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/280x120/12141a/fff?text=GAME'">
<div class="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent"></div>
</div>
<div class="p-3 flex items-center gap-3">
<img src="${optimizeMediaUrl(g.icon, 'icon')}" width="40" height="40" class="app-squircle-icon w-10 h-10 shrink-0" alt="${g.shortName} Icon" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/40x40/12141a/fff?text=APP'">
<div class="flex-grow min-w-0 text-left">
<h3 class="text-apptext text-xs font-bold truncate leading-tight">${g.shortName}</h3>
<p class="text-appsecondary text-[10px] font-medium mt-0.5 truncate flex items-center">${window.wlOsInlineBadge(g)}<span>${g.category || 'Game'} · v${verClean}</span></p>
</div>
<span class="btn-download">Get</span>
</div>
</a>
`;
}).join('');
} else {
const stackedList = games.slice(0, 6);
const columns = [];
for (let i = 0; i < stackedList.length; i += 3) {
columns.push(stackedList.slice(i, i + 3));
}
cardsHtml = columns.map(col => {
const colItemsHtml = col.map(g => {
const iosMode = window.isGameInIosMode(g);
const verClean = String((iosMode ? (g.ipaVersion || g.version) : g.version) || '1.0').replace(/^v/i, '');
return `
<a href="/${g.slug}" class="flex no-underline items-center justify-between gap-3 cursor-pointer bg-appsurface hover:bg-appsurface2 transition-colors border border-appborder hover:border-white/20 rounded-xl p-3 sm:p-3.5" onclick="event.preventDefault(); window.goToGame('${g.id}', '${g.slug}')">
<div class="flex items-center gap-3 min-w-0 flex-grow">
<img src="${optimizeMediaUrl(g.icon, 'icon')}" width="54" height="54" class="app-squircle-icon w-13 h-13 sm:w-[56px] sm:h-[56px] shrink-0" style="width:54px;height:54px" alt="${g.shortName} Icon" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/64x64/12141a/fff?text=APP'">
<div class="min-w-0">
<h3 class="text-apptext text-sm font-bold truncate leading-tight">${g.shortName}</h3>
<p class="text-appsecondary text-[11px] font-medium mt-1 truncate flex items-center">${window.wlOsInlineBadge(g)}<span>${g.category || 'Game'} · v${verClean}</span></p>
</div>
</div>
<span class="btn-download shrink-0">Get</span>
</a>
`;
}).join('');
return `
<div class="snap-start shrink-0 w-[calc(100vw-32px)] md:w-[calc(50%-8px)] flex flex-col gap-2.5">
${colItemsHtml}
</div>
`;
}).join('');
}
const headerClick = customAction || `window.filterByCarouselSection('${title.replace(/'/g, "\\'")}')`;
return `
<div class="mb-6">
<div class="flex justify-between items-baseline mb-4">
<button onclick="${headerClick}" class="text-lg sm:text-xl font-bold text-apptext tracking-tight flex items-center gap-1 group hover:text-rose-500 transition-colors text-left cursor-pointer">
${title} <span class="text-appmuted text-sm font-normal group-hover:text-rose-500 transition-colors">&gt;</span>
</button>
<button onclick="${headerClick}" class="text-xs font-semibold text-rose-500 hover:text-rose-400 transition-colors cursor-pointer">See All</button>
</div>
<div class="flex overflow-x-auto gap-4 pb-4 scrollbar-hide snap-x snap-mandatory scroll-smooth px-4 scroll-pl-4" style="scrollbar-width: none; -ms-overflow-style: none;">
${cardsHtml}
</div>
</div>
`;
}
function renderEditorialSections() {
if (!allGames || allGames.length === 0) return;
const virtualArticles = [
{
slug: 'top-10-best-mod-games-2026',
title: 'Top 10 Best MOD Games in 2027',
desc: 'Discover the top modified mobile games with unlocked features, clean installs, and setup guides for Android & iOS in 2027.',
cat: 'Collection',
bg: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=800&q=80',
readTime: '12 min read'
},
{
slug: 'top-10-offline-mod-apk-games',
title: 'Top 10 Offline MOD APK Games (No Wi-Fi)',
desc: 'Looking to play games on the go? Here are the best offline modified games for Android with verified unlimited cheats.',
cat: 'Collection',
bg: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80',
readTime: '10 min read'
},
{
slug: 'most-downloaded-mod-games',
title: 'Most Downloaded MOD Games of All Time',
desc: 'These are the most popular, highly-downloaded modified Android games with millions of active users worldwide.',
cat: 'Popular',
bg: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
readTime: '9 min read'
},
{
slug: 'best-action-mod-games',
title: 'Best Action MOD Games with Unlocked Features',
desc: 'Unleash full action gameplay with modified menus, unlimited health, and maximum currency unlocks.',
cat: 'Action',
bg: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
readTime: '8 min read'
}
];
const newsGrid = document.getElementById('home-news-slider');
if (newsGrid) {
const articlesToRender = (window.BLOG_ARTICLES && window.BLOG_ARTICLES.length > 0)
? window.BLOG_ARTICLES.slice(0, 4).map(art => ({
slug: art.slug,
title: art.title,
desc: art.meta_description,
cat: art.category,
bg: art.featured_image,
readTime: '8 min read'
}))
: virtualArticles;
newsGrid.innerHTML = articlesToRender.map(art => {
return `
<a href="/blog/${art.slug}" class="group relative block overflow-hidden rounded-xl border border-appborder bg-appsurface transition-colors duration-200 hover:border-white/20 flex flex-col h-full w-[280px] sm:w-[310px] snap-center shrink-0">
<div class="relative w-full aspect-[16/10] overflow-hidden bg-appbg border-b border-appborder shrink-0">
<img src="${art.bg}" width="310" height="194" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" alt="${art.title}" loading="lazy" decoding="async">
<div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent"></div>
<!-- Badges -->
<div class="absolute top-3 left-3 flex gap-2">
<span class="bg-black/70 border border-white/15 text-white font-semibold text-[10px] px-2.5 py-0.5 rounded-md backdrop-blur-md">
${art.cat}
</span>
</div>
<div class="absolute bottom-3 right-3">
<span class="bg-black/65 backdrop-blur-sm text-zinc-300 font-mono text-[10px] px-2 py-0.5 rounded">
${art.readTime}
</span>
</div>
</div>
<div class="p-4 flex flex-col flex-grow">
<h4 class="text-apptext font-display font-bold text-sm tracking-tight leading-snug group-hover:text-rose-400 transition-colors line-clamp-2 mb-1.5">
${art.title}
</h4>
<p class="text-appsecondary text-xs mt-1 line-clamp-2 font-normal leading-relaxed flex-grow">
${art.desc}
</p>
<div class="mt-3.5 text-[11px] text-rose-500 font-semibold group-hover:text-rose-400 flex items-center gap-1">
Read guide <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
</div>
</div>
</a>`;
}).join('');
if (typeof window.initArticlesSlider === 'function') {
window.initArticlesSlider();
}
}
const featuredSections = [
"What We're Playing",
"Must-Play Games"
];
const featContainer = document.getElementById('featured-sections-container');
if (featContainer) {
featContainer.dataset.rendered = '1';
featContainer.innerHTML = featuredSections.map((title, idx) => {
const id = `carousel-feat-${idx}`;
const sectionGames = getGamesForSection(title, 10);
return buildCarouselSectionHtml(title, sectionGames, id);
}).join('');
}
const gameSections = [
"Last Downloads",
"Popular Games",
"Top Free Games",
"Top Paid Games For Free",
"The Best Of What's Hot",
"New Games We Love",
"Updated Games",
"Top Played Games",
"Explore More Games",
"The Best Games To Play Offline",
"Simulation Games For You"
];
const gameContainer = document.getElementById('game-sections-container');
if (gameContainer) {
gameContainer.innerHTML = gameSections.map((title, idx) => {
if (idx < 2) return buildCarouselSectionHtml(title, getGamesForSection(title, 9), `carousel-game-${idx}`);
return `<div id="lazy-section-${idx}" class="lazy-carousel-section min-h-[346px] mb-6" data-shelf-idx="${idx}" aria-hidden="true"></div>`;
}).join('');
window.hydrateDeferredShelves(gameContainer, '.lazy-carousel-section', (idx) => {
const title = gameSections[idx];
return title ? buildCarouselSectionHtml(title, getGamesForSection(title, 9), `carousel-game-${idx}`) : '';
});
}
const homeAppsShelf = document.getElementById('home-apps-shelf');
if (homeAppsShelf) {
const appsOnly = allGames.filter(g => g && (g.itemType === 'app' || g.category === 'Apps'));
if (appsOnly.length > 0) {
const creatorApps = appsOnly.filter(g => ['Photo & Video', 'Music & Audio', 'Streaming'].includes(g.appSubCategory || ''));
const toolApps = appsOnly.filter(g => ['VPN & Tools', 'Productivity', 'Education', 'Lifestyle'].includes(g.appSubCategory || ''));
const homeAppBlocks = [
buildCarouselSectionHtml('Popular MOD Apps', appsOnly.slice(0, 9), 'carousel-home-apps', "window.navMenuGo('apps')"),
creatorApps.length ? buildCarouselSectionHtml('Photo, Video & Music Apps', creatorApps.slice(0, 9), 'carousel-home-apps-media', "window.navMenuGo('apps')") : '',
toolApps.length ? buildCarouselSectionHtml('VPN, AI & Productivity Apps', toolApps.slice(0, 9), 'carousel-home-apps-tools', "window.navMenuGo('apps')") : ''
].filter(Boolean);
homeAppsShelf.innerHTML = `<div class="space-y-8">${homeAppBlocks.join('')}</div>`;
} else {
homeAppsShelf.innerHTML = '';
}
}
const categories = [...new Set(allGames.filter(g => !isAppItem(g)).map(g => g.category).filter(Boolean))];
const categoriesGrid = document.getElementById('browse-categories-grid');
if (categoriesGrid) {
categoriesGrid.innerHTML = categories.map(cat => {
return `
<button onclick="window.selectCategory('${cat}'); document.getElementById('game-cards-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });" class="flex items-center justify-between text-appsecondary hover:text-apptext transition py-2 text-left w-full border border-appborder rounded-xl px-3.5 hover:bg-appsurface2 cursor-pointer">
<span class="font-semibold">${cat}</span>
<svg class="w-3.5 h-3.5 text-appmuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
</button>`;
}).join('');
}
}
window.hydrateDeferredShelves = (rootEl, selector, getSectionFn) => {
if (!rootEl) return;
const fill = (el) => {
if (!el || !el.isConnected) return;
const idx = Number(el.getAttribute('data-shelf-idx'));
const html = getSectionFn(idx);
if (html) el.outerHTML = html;
else el.remove();
};
if ('IntersectionObserver' in window) {
const obs = new IntersectionObserver((entries) => {
entries.forEach((entry) => {
if (!entry.isIntersecting) return;
obs.unobserve(entry.target);
requestAnimationFrame(() => fill(entry.target));
});
}, { rootMargin: '250px 0px', threshold: 0.01 });
rootEl.querySelectorAll(selector).forEach((el) => obs.observe(el));
}
const drainIdle = () => {
const pending = Array.from(rootEl.querySelectorAll(selector));
if (!pending.length) return;
pending.slice(0, 3).forEach(fill);
if (pending.length > 3) setTimeout(drainIdle, 75);
};
setTimeout(drainIdle, 120);
};
async function init() {
try {
fullCatalogGames = normalizeGamesFromCache(window.WL_GAMES || []);
if (fullCatalogGames.length === 0) {
console.warn('No cached games available.');
}
fullCatalogGames.forEach(g => {
if(!g.slug) g.slug = (g.shortName||g.fullName||"").toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
});
fullCatalogGames.sort((a,b) => (a.order || 99) - (b.order || 99));
const initPathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
const urlParams = new URLSearchParams(window.location.search);
const catParam = window.INITIAL_CATEGORY_SEO || urlParams.get('category');
const searchParam = urlParams.get('search') || urlParams.get('q');
const tabParam = urlParams.get('tab');
const initialTab = tabParam || (initPathSlug === 'apps' ? 'apps' : (catParam ? 'games' : (initPathSlug === 'categories' ? 'categories' : 'home')));
window.applyPlatformFilterToCatalog();
window.populateGamesTabCategories();
if (initialTab === 'home') renderEditorialSections();
['pointerdown', 'keydown', 'focusin'].forEach(ev => window.addEventListener(ev, () => window.ensureFullCatalogLoaded(), { once: true, passive: true }));
const slider = document.getElementById('featured-carousel');
if (initialTab === 'home' && slider && allGames.length > 0) {
slider.dataset.initDone = '1';
const popularPool = window.getTrendingPool(allGames);
new TrendingSlider('featured-carousel', 'trending-slider-dots', popularPool);
}
const _isDetailSsr = Boolean(
(window.INITIAL_GAME_DATA && window.INITIAL_GAME_DATA.id) ||
(window.__SSR_GAME_DATA__ && window.__SSR_GAME_DATA__.slug) ||
(document.getElementById('detail-modal') && document.getElementById('detail-modal').classList.contains('open'))
);
if (!_isDetailSsr && document.getElementById('screen-' + initialTab)) {
window.switchTab(initialTab, false);
}
if (catParam) {
window.selectCategory(catParam, window.location.pathname.startsWith('/category/'));
} else if (searchParam) {
window.switchTab('search', false);
const tabInput = document.getElementById('tab-search-input');
if (tabInput) tabInput.value = searchParam;
window.handleTabSearch(searchParam);
} else {
if (!_isDetailSsr && initialTab === 'games') {
renderGrid();
}
}
document.addEventListener('keydown', (e) => {
if (e.key !== 'Escape') return;
const st = document.getElementById('modky-sub-toast');
if (st && !st.classList.contains('hidden')) {
const cb = document.getElementById('sub-toast-close');
if (cb) cb.click();
return;
}
const dm = document.getElementById('detail-modal');
if (dm && dm.classList.contains('open')) window.closeModal('detail-modal');
});
const pathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '');
const autoDl = urlParams.get('dl') === '1';
if (window.INITIAL_GAME_DATA && window.INITIAL_GAME_DATA.id) {
window.openGameDetails(window.INITIAL_GAME_DATA.id, true);
if (autoDl) setTimeout(() => window.startLocker(true), 250);
}
else if (pathSlug && pathSlug !== 'index.php' && !pathSlug.startsWith('category/')) {
const matchedPath = fullCatalogGames.find(x => x.slug === pathSlug || String(x.id) === String(pathSlug));
if(matchedPath) {
window.openGameDetails(matchedPath.id, true);
if (autoDl) setTimeout(() => window.startLocker(true), 250);
}
}
} catch(e) {
console.error("Initialization error:", e);
const _errGrid = document.getElementById('game-cards-grid');
if (_errGrid) _errGrid.innerHTML = `<p class='col-span-full text-center text-rose-500 text-sm'>Database Connection Error: ${e.message}<br><small class='text-zinc-500'>${e.stack || ''}</small></p>`;
}
}
let activeSort = "default";
let activeAppSubcat = "All";
let activeAppsSort = "default";
let visibleAppsCount = 30;
window.activeLibrary = (location.pathname.replace(/\/+$/, '') === '/apps') ? 'apps' : 'games';
const isAppItem = (g) => Boolean(g && (g.itemType === 'app' || g.category === 'Apps'));
window.syncLibraryPills = (mode) => {
const isApps = mode === 'apps';
const gBtn = document.getElementById('lib-pill-games');
const aBtn = document.getElementById('lib-pill-apps');
if (gBtn && aBtn) {
gBtn.className = !isApps
? 'flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer bg-rose-600 text-white'
: 'flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer text-appsecondary hover:text-apptext';
aBtn.className = isApps
? 'flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer bg-rose-600 text-white'
: 'flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer text-appsecondary hover:text-apptext';
}
};
window.setLibraryMode = (mode) => {
if (mode === 'apps') {
window.activeLibrary = 'apps';
window.switchTab('apps', true);
} else {
window.activeLibrary = 'games';
window.switchTab('home', true);
}
};
window.setAppSubcat = (sub, el) => {
activeAppSubcat = sub || 'All';
visibleAppsCount = 30;
document.querySelectorAll('.apps-sub-pill').forEach(b => {
b.className = 'apps-sub-pill shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-appsecondary hover:text-apptext hover:bg-appsurface transition-colors cursor-pointer';
});
if (el) {
el.className = 'apps-sub-pill shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-apptext text-appbg transition-colors cursor-pointer';
} else {
const targetBtn = Array.from(document.querySelectorAll('.apps-sub-pill')).find(b => (b.textContent || '').trim() === (sub === 'All' ? 'All' : sub));
if (targetBtn) targetBtn.className = 'apps-sub-pill shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-apptext text-appbg transition-colors cursor-pointer';
}
window.renderAppsLibrary();
const dir = document.getElementById('apps-directory-header');
if (sub && sub !== 'All' && dir) dir.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
window.handleAppsSortChange = (sortVal) => {
activeAppsSort = sortVal || 'default';
window.renderAppsLibrary();
};
window.renderAppsArticles = () => {
const artGrid = document.getElementById('apps-articles-grid');
if (!artGrid) return;
const arts = (window.BLOG_ARTICLES || []).filter(a =>
(a.category || '').toLowerCase() === 'mod apps' ||
(a.slug || '').includes('mod-apps') ||
(a.slug || '').includes('youtube-spotify') ||
(a.slug || '').includes('capcut-pro')
);
if (!arts.length) {
artGrid.innerHTML = `<p class="col-span-full text-xs text-appmuted py-4">App guides coming soon.</p>`;
return;
}
artGrid.innerHTML = arts.slice(0, 6).map(a => `
<a href="/blog/${a.slug}" class="group flex flex-col sm:flex-row gap-3.5 p-3 rounded-xl bg-appsurface border border-appborder hover:border-white/20 transition-colors">
<img src="${a.featured_image || ''}" width="112" height="80" alt="${a.title}" loading="lazy" decoding="async" class="w-full sm:w-28 h-32 sm:h-20 rounded-lg object-cover shrink-0 bg-appsurface2">
<div class="min-w-0 flex-1 flex flex-col justify-between">
<div>
<h3 class="text-sm font-bold text-apptext group-hover:text-rose-400 transition-colors line-clamp-2 leading-snug">${a.title}</h3>
<p class="text-xs text-appsecondary line-clamp-2 mt-1">${a.meta_description || ''}</p>
</div>
</div>
</a>
`).join('');
};
window.renderAppsEditorialSections = (appsPool) => {
const container = document.getElementById('apps-editorial-sections');
if (!container) return;
const showCarousels = activeAppSubcat === 'All' && activeAppsSort === 'default' && appsPool.length > 0;
container.style.display = showCarousels ? 'block' : 'none';
if (!showCarousels) {
container.innerHTML = '';
return;
}
const byRating = [...appsPool].sort((a, b) => parseFloat(b.rating || '0') - parseFloat(a.rating || '0'));
const byRecent = [...appsPool].sort((a, b) => (b.updatedAt ? new Date(b.updatedAt).getTime() : 0) - (a.updatedAt ? new Date(a.updatedAt).getTime() : 0));
const bySub = (subs) => appsPool.filter(g => subs.includes(g.appSubCategory || g.category || ''));
const sections = [
{ title: 'Must-Have Apps', items: byRating.slice(0, 14), action: "window.handleAppsSortChange('rating'); document.getElementById('apps-sort-select').value='rating';" },
{ title: 'Popular Apps', items: appsPool.slice(0, 24), action: "document.getElementById('apps-directory-header').scrollIntoView({behavior:'smooth'});" },
{ title: 'Last App Downloads', items: byRecent.slice(0, 14), action: "window.handleAppsSortChange('updated'); document.getElementById('apps-sort-select').value='updated';" },
{ title: 'Photo & Video Editors', items: bySub(['Photo & Video']).slice(0, 18), action: "window.setAppSubcat('Photo & Video')" },
{ title: 'Music & Audio', items: bySub(['Music & Audio']).slice(0, 18), action: "window.setAppSubcat('Music & Audio')" },
{ title: 'Streaming & Media', items: bySub(['Streaming', 'Entertainment']).slice(0, 18), action: "window.setAppSubcat('Streaming')" },
{ title: 'VPN, Privacy & Tools', items: bySub(['VPN & Tools']).slice(0, 18), action: "window.setAppSubcat('VPN & Tools')" },
{ title: 'AI, Productivity & Education', items: bySub(['Productivity', 'Education']).slice(0, 18), action: "window.setAppSubcat('Productivity')" },
{ title: 'Social & Lifestyle', items: bySub(['Social & Lifestyle', 'Lifestyle', 'Personalization']).slice(0, 18), action: "window.setAppSubcat('Social & Lifestyle')" }
];
const validSections = sections.filter(s => s.items && s.items.length > 0);
container.innerHTML = validSections.map((s, idx) => {
if (idx < 3) return buildCarouselSectionHtml(s.title, s.items, `carousel-apps-${idx}`, s.action);
return `<div class="lazy-app-shelf min-h-[346px]" data-shelf-idx="${idx}" aria-hidden="true"></div>`;
}).join('');
if (typeof window.hydrateDeferredShelves === 'function') {
window.hydrateDeferredShelves(container, '.lazy-app-shelf', (idx) => {
const s = validSections[idx];
return s ? buildCarouselSectionHtml(s.title, s.items, `carousel-apps-${idx}`, s.action) : '';
});
}
};
window.renderAppsLibrary = () => {
const grid = document.getElementById('apps-cards-grid');
if (!grid) return;
const appsPool = allGames.filter(g => isAppItem(g));
window.renderAppsEditorialSections(appsPool);
let data = activeAppSubcat === 'All'
? appsPool
: appsPool.filter(g => {
const sc = g.appSubCategory || g.category || '';
if (activeAppSubcat === 'Social & Lifestyle') return ['Social & Lifestyle', 'Lifestyle', 'Personalization'].includes(sc);
if (activeAppSubcat === 'Streaming') return ['Streaming', 'Entertainment'].includes(sc);
return sc === activeAppSubcat;
});
if (activeAppsSort === 'rating') {
data = [...data].sort((a, b) => parseFloat(b.rating || '0') - parseFloat(a.rating || '0'));
} else if (activeAppsSort === 'name') {
data = [...data].sort((a, b) => (a.shortName || '').localeCompare(b.shortName || ''));
} else if (activeAppsSort === 'updated') {
data = [...data].sort((a, b) => (b.updatedAt ? new Date(b.updatedAt).getTime() : 0) - (a.updatedAt ? new Date(a.updatedAt).getTime() : 0));
}
const countEl = document.getElementById('apps-filter-count');
if (countEl) countEl.textContent = `${data.length} apps`;
const dirTitle = document.getElementById('apps-directory-title');
if (dirTitle) dirTitle.textContent = activeAppSubcat === 'All' ? 'All MOD Apps' : activeAppSubcat;
if (data.length === 0) {
grid.innerHTML = `<p class="col-span-full text-center text-appmuted text-sm py-10">No apps found in this filter.</p>`;
const lm = document.getElementById('apps-load-more-container');
if (lm) lm.classList.add('hidden');
} else {
grid.innerHTML = data.slice(0, visibleAppsCount).map((g) => {
const iosMode = window.isGameInIosMode(g);
const verClean = String((iosMode ? (g.ipaVersion || g.version) : g.version) || '1.0').replace(/^v/i, '');
const featText = g.modFeatures || '';
const subTag = g.appSubCategory || 'App';
return `
<a href="/${g.slug}" class="flex no-underline items-center justify-between gap-3 cursor-pointer p-3 bg-appsurface hover:bg-appsurface2 border border-appborder hover:border-white/20 rounded-xl transition-colors" onclick="event.preventDefault(); window.goToGame('${g.id}', '${g.slug}')">
<div class="flex items-center gap-3 min-w-0 flex-grow">
<img src="${optimizeMediaUrl(g.icon, 'icon')}" width="52" height="52" class="app-squircle-icon shrink-0" style="width:52px;height:52px" alt="${g.shortName} Icon" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/56x56/12141a/fff?text=APP'">
<div class="min-w-0">
<h3 class="text-apptext text-sm font-bold truncate leading-tight">${g.shortName}</h3>
<p class="text-appsecondary text-[11px] font-medium mt-0.5 truncate flex items-center">${window.wlOsInlineBadge(g)}<span>${subTag} · v${verClean}</span></p>
${featText ? `<p class="text-appmuted text-[10.5px] line-clamp-1 mt-0.5">${featText}</p>` : ''}
</div>
</div>
<span class="btn-download shrink-0">Get</span>
</a>`;
}).join('');
const lm = document.getElementById('apps-load-more-container');
const btn = document.getElementById('apps-load-more-btn');
if (lm && btn) {
if (data.length <= 30) {
lm.classList.add('hidden');
} else if (visibleAppsCount < data.length) {
lm.classList.remove('hidden');
btn.innerText = `Show More (${data.length - visibleAppsCount})`;
} else {
lm.classList.remove('hidden');
btn.innerText = 'Show Less';
}
}
}
window.renderAppsArticles();
};
window.toggleShowMoreApps = () => {
const total = allGames.filter(g => isAppItem(g) && (activeAppSubcat === 'All' || g.appSubCategory === activeAppSubcat || g.category === activeAppSubcat)).length;
visibleAppsCount = visibleAppsCount >= total ? 30 : visibleAppsCount + 30;
window.renderAppsLibrary();
};
window.handleSortChange = (sortVal) => {
activeSort = sortVal;
renderGrid();
};
function renderGrid() {
const grid = document.getElementById('game-cards-grid');
const libPool = window.activeLibrary === 'apps'
? allGames.filter(g => isAppItem(g))
: allGames.filter(g => !isAppItem(g));
let data = activeCategory === "All" ? libPool : libPool.filter(g => g.category === activeCategory || g.appSubCategory === activeCategory);
if (window.activeLibrary === 'games' && activeCategory === "All" && window.activeSectionFilter) {
data = getGamesForSection(window.activeSectionFilter, 36).filter(g => !isAppItem(g));
}
if (activeSort === "rating") {
data = [...data].sort((a, b) => parseFloat(b.rating || '0') - parseFloat(a.rating || '0'));
} else if (activeSort === "name") {
data = [...data].sort((a, b) => (a.shortName || '').localeCompare(b.shortName || ''));
} else if (activeSort === "updated") {
data = [...data].sort((a, b) => {
const da = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
const db = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
return db - da;
});
}
const trendingSec = document.getElementById('trending-mods-section');
const featContainer = document.getElementById('featured-sections-container');
const gameContainer = document.getElementById('game-sections-container');
const searchInp = document.getElementById('search-input');
const isSearching = searchInp && searchInp.value.trim().length > 0;
const hasFilter = window.activeLibrary === 'apps' || activeCategory !== "All" || window.activeSectionFilter || isSearching;
if (trendingSec) trendingSec.style.display = hasFilter ? 'none' : 'block';
if (featContainer) featContainer.style.display = hasFilter ? 'none' : 'block';
if (gameContainer) gameContainer.style.display = hasFilter ? 'none' : 'block';
if(data.length === 0) {
grid.innerHTML = `<p class="col-span-full text-center text-zinc-500 text-sm py-10">No entries matched in this category.</p>`;
const _lmc = document.getElementById('load-more-container');
if (_lmc) _lmc.classList.add('hidden');
return;
}
grid.innerHTML = data.slice(0, visibleCount).map((g) => {
const iosMode = window.isGameInIosMode(g);
const verClean = String((iosMode ? (g.ipaVersion || g.version) : g.version) || '1.0').replace(/^v/i, '');
const featText = g.modFeatures || '';
return `
<div class="flex items-center justify-between gap-3 cursor-pointer p-3.5 bg-appsurface border border-appborder rounded-xl hover:border-white/20 transition-transform duration-150 hover:-translate-y-0.5" onclick="window.goToGame('${g.id}', '${g.slug}')">
<div class="flex items-center gap-3 min-w-0 flex-grow">
<img src="${optimizeMediaUrl(g.icon, 'icon')}" width="52" height="52" class="app-squircle-icon shrink-0" style="width:52px;height:52px" alt="${g.shortName} Icon" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/56x56/12141a/fff?text=APP'">
<div class="min-w-0">
<h3 class="text-apptext text-sm font-bold truncate leading-tight">${g.shortName}</h3>
<p class="text-appsecondary text-[11px] font-medium mt-0.5 truncate flex items-center">${window.wlOsInlineBadge(g)}<span>${g.category || 'Game'} · v${verClean}</span></p>
${featText ? `<p class="text-emerald-400 text-[10.5px] font-medium line-clamp-1 mt-0.5">${featText}</p>` : ''}
</div>
</div>
<button class="btn-download" onclick="event.stopPropagation(); window.goToGame('${g.id}', '${g.slug}')">Get</button>
</div>`;
}).join('');
const container = document.getElementById('load-more-container');
const btn = document.getElementById('load-more-btn');
if(data.length <= 10) {
container.classList.add('hidden');
} else if(visibleCount < data.length) {
container.classList.remove('hidden');
btn.innerText = "Show More Entries";
btn.className = "bg-rose-600 hover:bg-rose-500 border border-rose-600 text-white px-7 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer";
} else {
container.classList.remove('hidden');
btn.innerText = "Show Less";
btn.className = "bg-appsurface border border-appborder text-apptext px-7 py-2.5 rounded-xl text-xs font-semibold hover:bg-appsurface2 transition-colors cursor-pointer";
}
}
window.toggleShowMore = () => {
const btn = document.getElementById('load-more-btn');
const grid = document.getElementById('game-cards-grid');
const libPool = window.activeLibrary === 'apps'
? allGames.filter(g => isAppItem(g))
: allGames.filter(g => !isAppItem(g));
const data = activeCategory === "All" ? libPool : libPool.filter(g => g.category === activeCategory || g.appSubCategory === activeCategory);
const STEP = 6;
if(visibleCount >= data.length) {
visibleCount = 12;
btn.innerText = "Show More Entries";
btn.className = "bg-appaccent hover:bg-appaccentHover text-white px-10 py-3.5 rounded-full text-xs font-bold tracking-wide transition-colors cursor-pointer";
renderGrid();
grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
} else {
const prevCount = visibleCount;
visibleCount = Math.min(visibleCount + STEP, data.length);
renderGrid();
setTimeout(() => {
const cards = grid.children;
if(cards[prevCount]) cards[prevCount].scrollIntoView({ behavior: 'smooth', block: 'center' });
}, 80);
if(visibleCount >= data.length) {
btn.innerText = "Show Less ↑";
btn.className = "bg-appsurface2 border border-appborder text-apptext px-10 py-3.5 rounded-full text-xs font-bold tracking-wide hover:border-appaccent transition-colors cursor-pointer";
} else {
btn.innerText = "Load More";
}
}
}
window._prevTabBeforeSearch = 'home';
window.handleSearch = (val) => {
const raw = String(val || '');
const q = raw.toLowerCase().trim();
const hdrInp = document.getElementById('search-input');
if (hdrInp && hdrInp.value !== raw) hdrInp.value = raw;
const cancelBtn = document.getElementById('search-cancel-btn');
if (cancelBtn) cancelBtn.classList.toggle('hidden', raw.trim().length === 0);
const tabInp = document.getElementById('tab-search-input');
if (tabInp && tabInp.value !== raw) tabInp.value = raw;
if (q.length > 0) {
const dm = document.getElementById('detail-modal');
if (dm && dm.classList.contains('open')) window.closeModal('detail-modal');
const pm = document.getElementById('pages-modal');
if (pm && pm.classList.contains('open')) window.closePageModal();
const searchScreen = document.getElementById('screen-search');
if (searchScreen && searchScreen.classList.contains('hidden')) {
const activeScreen = ['home', 'games', 'categories', 'profile'].find(t => {
const s = document.getElementById('screen-' + t);
return s && !s.classList.contains('hidden');
});
if (activeScreen) window._prevTabBeforeSearch = activeScreen;
['home', 'games', 'categories', 'search', 'profile'].forEach(t => {
const s = document.getElementById('screen-' + t);
if (s) s.classList.toggle('hidden', t !== 'search');
});
}
window.handleTabSearch(raw);
} else {
window.handleTabSearch('');
const restoreTab = window._prevTabBeforeSearch || 'home';
window.switchTab(restoreTab, false);
}
};
window.goToHome = () => {
history.pushState(null, '', '/');
window.closeModal('detail-modal');
}
window.goToGame = (id, slug) => {
if (!document.getElementById('detail-modal') || !document.getElementById('detail-title')) {
window.location.href = '/' + slug;
return;
}
history.pushState({id: id}, '', '/' + slug);
window.openGameDetails(id);
if (window.wlTrack) window.wlTrack('page_view', { page_path: '/' + slug, page_title: document.title });
}
window.__MK_GAME_CACHE__ = window.__MK_GAME_CACHE__ || {};
function mergeRichGameFields(dst, src) {
if (!dst || !src || typeof src !== 'object') return;
[
'screenshots', 'description', 'whyThisMod', 'features', 'modFeatures', 'ogImage',
'developer', 'publisher', 'androidRequired', 'downloads', 'modVersion',
'packageId', 'package_name', 'bundle_id', 'installation_guide', 'troubleshooting',
'overviewAnswer', 'officialFeatures', 'versionHistory', 'compatibility', 'securityNote', 'faq',
'seoTitle', 'seoDescription', 'itemType', 'appSubCategory', 'hasIosIpa', 'ipaVersion', 'ipaSize',
'platform', 'platforms', 'size', 'version', 'updatedAt'
].forEach((k) => {
if (src[k] !== undefined && src[k] !== null && src[k] !== '') {
dst[k] = src[k];
}
});
dst._hydrated = true;
}
function optimizeMediaUrl(rawUrl, kind = 'shot') {
const u = String(rawUrl || '').trim();
if (!u) return '';
if (u.includes('googleusercontent.com')) {
const sz = kind === 'icon' ? '=w176-rw' : '=w720-rw';
return u.replace(/=[ws]\d+(?:-h\d+)?(?:-[a-z]+)?$/i, sz);
}
if (u.includes('mzstatic.com/image/thumb/')) {
const sz = kind === 'icon' ? '/180x180bb.' : '/800x800bb.';
return u.replace(/\/\d+x\d+(?:bb|bf|sr)?\.(jpg|png|webp)$/i, `${sz}$1`);
}
return u;
}
function upgradeShotUrl(rawUrl) {
return optimizeMediaUrl(rawUrl, 'shot');
}
function escSafeText(v) {
return String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function sanitizeClientClaims(raw) {
return String(raw || '')
.replace(/\s*\[confirm[^\]]*\]/gi, '')
.replace(/https?:\/\/modky\.site/gi, 'https://modky.com')
.replace(/\bBuy Anything on ModKy\b/gi, 'Unlocked In-App Store')
.replace(/\bno-root setup notes,\s*included\.?/gi, 'includes compatibility and setup instructions.')
.replace(/,?\s*100%\s*safe\s*,?\s*tested\s*&?\s*no\s*root\s*(?:required)?/gi, ' with compatibility & setup notes')
.replace(/\b100%\s*safe\b/gi, 'compatibility-checked')
.replace(/\bvirus[- ]?free\b/gi, 'checksum-tracked')
.replace(/,?\s*\banti[- ]?ban(?:\s+protection)?\b/gi, '')
.replace(/\s+for free\b/gi, ' on ModKy')
.replace(/✓/g, '')
.replace(/\s{2,}/g, ' ')
.trim();
}
const CLIENT_GAME_GENRE_GUIDE = {
Action: 'Built for low-latency touch combat and quick camera panning. Keep frame-rate cap unlocked only on 90Hz/120Hz panels with thermal headroom, and keep backup saves before updating major client patches.',
Racing: 'Requires predictable frame pacing and responsive gyroscope or on-screen steering input. Large asset packs with car liveries and tracks use split APK or OBB storage; keep 1.5x archive size free during extraction.',
RPG: 'Combines multi-chapter quests, inventory progression, and server-synced events. Offline campaign missions retain client adjustments cleanly, while co-op dungeons validate account state remotely.',
Strategy: 'Demands clear battlefield visibility, unit cooldown clarity, and stable memory retention across long matches. Enable 60 FPS lock when recording replays or running large base layouts.',
Puzzle: 'Designed for offline stage progression, quick restart loops, and low battery draw on portrait and tablet displays without forced ad interruptions between puzzles.',
Simulation: 'Uses persistent local sandbox state and large item catalogs; back up local world/city folders before overwriting client APKs so progression transfers smoothly.',
Sports: 'Optimized for career mode, squad presets, and stadium frame stability. Match-day online leagues verify opponent data over publisher servers.'
};
const CLIENT_APP_SUBCAT_WORKFLOW = {
'Photo & Video': 'Built for mobile timeline editing, RAW/LUT grading, keyframe layers, and clean local video exports. Export pipelines run directly on device GPU without watermark overlays.',
'Music & Audio': 'Tailored for uninterrupted audio playback UI, lossless/high-bitrate streams where cached locally, EQ presets, and offline library organization without display ads.',
Streaming: 'Optimizes video player buffering controls, background playback UI, and external subtitle loading for Android phones, tablets, TVs, and sideloaded iOS devices.',
'VPN & Tools': 'Focuses on protocol selection (WireGuard/OpenVPN), split-tunneling per app, DNS leak hygiene, and batch document or storage utilities without intrusive banners.',
Productivity: 'Covers OCR PDF scanning, offline document editing, multi-tab workspace organization, and markup export cleanly without account nag dialogs.',
Education: 'Supports structured offline lesson packs, spaced repetition reviews, step-by-step math solvers, and interruption-free study sessions.'
};
function renderStructuredDetailHtml(gObj, cleanName, rawDesc, isAppItem, catSlug, catName) {
const chunks = [];
const verRaw = String(gObj.version || '').trim().replace(/^[vV]/, '');
const verStr = (!verRaw || verRaw === '0' || verRaw === '0.0') ? '1.0' : verRaw;
const szStr = String(gObj.size || 'Varies by device');
const devLabel = String(gObj.developer || gObj.publisher || 'Independent Studio');
const hasIpa = gObj.hasIosIpa === true;
const osLabel = hasIpa ? 'Android 8.0+ (.APK) & iOS 15+ (.IPA)' : `Android ${String(gObj.androidRequired || '6.0+')} (.APK)`;
const modText = sanitizeClientClaims(Array.isArray(gObj.features) && gObj.features.length ? gObj.features.slice(0, 3).join(', ') : (gObj.modFeatures || (isAppItem ? 'Unlocked Pro tools & Ad-Free UI' : 'Unlocked gameplay build')));
const overviewText = gObj.overviewAnswer
? sanitizeClientClaims(gObj.overviewAnswer)
: (isAppItem
? `${cleanName} Pro Client Build v${verStr} is a ${catName} mobile utility published by ${devLabel} (${szStr}, ${osLabel}). Local build additions focus on ${modText}, while cloud AI quotas and encrypted DRM stay governed by remote servers.`
: `${cleanName} MOD ${hasIpa ? 'APK & iOS IPA' : 'APK'} v${verStr} is a ${catName} release from ${devLabel} packaged at ${szStr} for ${osLabel}. Key build highlights include ${modText} with no root or jailbreak required.`);
chunks.push(`<div id="detail-answer-box" class="p-3.5 rounded-xl bg-appsurface2/60 border border-appborder mb-4"><p class="text-[11.5px] font-medium text-apptext leading-relaxed">${escSafeText(overviewText)}</p></div>`);
const cleanedRawDesc = sanitizeClientClaims(rawDesc || '');
const isSyntheticDesc = /is cataloged on modky|is one of the most popular/i.test(cleanedRawDesc);
if (cleanedRawDesc && !isSyntheticDesc) {
const descParas = cleanedRawDesc.split(/\n+/).map(s => s.trim()).filter(Boolean);
chunks.push(descParas.map(p => `<p class="mb-3 text-[11.5px] text-appsecondary leading-relaxed">${escSafeText(p)}</p>`).join(''));
}
if (isAppItem) {
const subNote = CLIENT_APP_SUBCAT_WORKFLOW[catName] || 'Streamlines daily mobile workflows with an ad-free client interface, custom export presets, and offline tool availability without device root.';
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-1.5">${escSafeText(catName)} Workflow &amp; Export Architecture</h3><p class="text-[11px] text-appsecondary leading-relaxed">${escSafeText(subNote)}</p>`);
chunks.push(
`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">Official Free Plan vs Client MOD Scope</h3>` +
`<div class="overflow-x-auto rounded-xl border border-appborder mb-3"><table class="w-full text-left text-[11px]"><thead class="bg-appsurface2 text-apptext"><tr><th class="p-2.5">Capability</th><th class="p-2.5">Official Free Tier</th><th class="p-2.5">ModKy Client v${escSafeText(verStr)}</th></tr></thead><tbody class="divide-y divide-appborder text-appsecondary">` +
`<tr><td class="p-2.5 font-semibold text-apptext">Interface &amp; Banners</td><td class="p-2.5">Paywalls &amp; ad banners</td><td class="p-2.5 text-emerald-400 font-semibold">Clean client UI</td></tr>` +
`<tr><td class="p-2.5 font-semibold text-apptext">Local Presets &amp; Export</td><td class="p-2.5">Limited resolution / watermark</td><td class="p-2.5">Client presets unlocked locally</td></tr>` +
`<tr><td class="p-2.5 font-semibold text-apptext">Cloud AI / Account DRM</td><td class="p-2.5">Paid subscription required</td><td class="p-2.5">Server-validated (not bypassed)</td></tr>` +
`<tr><td class="p-2.5 font-semibold text-apptext">Authentication</td><td class="p-2.5">Play Store / Apple SSO</td><td class="p-2.5">Email login recommended</td></tr>` +
`</tbody></table></div>`
);
if (Array.isArray(gObj.officialFeatures) && gObj.officialFeatures.length) {
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">Included Workflow Modules</h3><ul class="list-disc pl-5 space-y-1 text-[11px] text-appsecondary">${gObj.officialFeatures.map(f => `<li>${escSafeText(sanitizeClientClaims(f))}</li>`).join('')}</ul>`);
}
const compatStr = sanitizeClientClaims(gObj.compatibility || '') || `Requires ${osLabel}, ${szStr} storage space, and Android 14–16 or iOS 15–18 sideload permissions${gObj.packageId ? ` (${gObj.packageId})` : ''}.`;
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-1.5">OS Compatibility &amp; Package Notes</h3><p class="text-[11px] text-appsecondary leading-relaxed">${escSafeText(compatStr)}</p>`);
const tipsArr = (Array.isArray(gObj.troubleshooting) && gObj.troubleshooting.length)
? gObj.troubleshooting
: [
'Google Login Fails: re-signed APKs cannot pass Google Play OAuth SHA-1 checks — log in using email or username instead.',
'Cloud AI / Encrypted Streams Disabled: server-billed render credits remain tied to remote accounts; use local offline tools cleanly.',
hasIpa ? 'iOS 7-Day Refresh: sideload via SideStore or Sideloadly and refresh certificates weekly over Wi-Fi.' : 'Play Protect Prompt: tap More Details > Install Anyway only after checking app permissions.'
];
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">App Permissions &amp; Sign-In Fixes</h3><ul class="list-disc pl-5 space-y-1 text-[11px] text-appsecondary">${tipsArr.map(t => `<li>${escSafeText(sanitizeClientClaims(t))}</li>`).join('')}</ul>`);
const secStr = sanitizeClientClaims(gObj.securityNote || '') || `Modified productivity and media client builds use a re-signed certificate outside Google Play${hasIpa ? ' and Apple App Store' : ''}. Google Sign-In OAuth can fail under custom signatures — use email/password login and keep project files backed up.`;
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-1.5">Transparency &amp; Privacy Disclosure</h3><p class="text-[11px] text-appsecondary leading-relaxed">${escSafeText(secStr)}</p>`);
chunks.push(
`<div class="mt-4 pt-4 border-t border-appborder text-[10px] text-appsecondary font-bold uppercase tracking-wider flex flex-wrap items-center gap-4">` +
`<span>App Directory:</span>` +
`<a href="/apps" class="text-appaccent hover:underline">Browse All MOD Apps</a>` +
`<a href="/blog/best-mod-apps-android-ios-2026" class="text-appaccent hover:underline">Top Creator &amp; Tool Apps</a>` +
`<a href="/blog/mod-apps-safe-install-fix-app-not-installed-android-ios" class="text-appaccent hover:underline">Fix App Install Errors</a>` +
(hasIpa ? `<a href="/blog/how-to-install-youtube-spotify-ipa-iphone-no-jailbreak" class="text-appaccent hover:underline">iOS App Sideload Guide</a>` : '') +
`</div>`
);
} else {
const genreNote = CLIENT_GAME_GENRE_GUIDE[catName] || 'Balanced for smooth touch controls, clean frame pacing, and portable offline or local play without root access or jailbreak tweaks.';
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-1.5">${escSafeText(catName)} Gameplay &amp; Performance Notes</h3><p class="text-[11px] text-appsecondary leading-relaxed">${escSafeText(genreNote)}</p>`);
if (Array.isArray(gObj.officialFeatures) && gObj.officialFeatures.length) {
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">Core Game Systems</h3><ul class="list-disc pl-5 space-y-1 text-[11px] text-appsecondary">${gObj.officialFeatures.map(f => `<li>${escSafeText(sanitizeClientClaims(f))}</li>`).join('')}</ul>`);
}
chunks.push(
`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">APK, OBB &amp; Device Readiness Matrix</h3>` +
`<div class="overflow-x-auto rounded-xl border border-appborder mb-3"><table class="w-full text-left text-[11px]"><thead class="bg-appsurface2 text-apptext"><tr><th class="p-2.5">Spec</th><th class="p-2.5">Android Build</th><th class="p-2.5">${hasIpa ? 'iOS Sideload' : 'Split XAPK / OBB'}</th></tr></thead><tbody class="divide-y divide-appborder text-appsecondary">` +
`<tr><td class="p-2.5 font-semibold text-apptext">Package</td><td class="p-2.5 font-mono">.APK (v${escSafeText(verStr)})</td><td class="p-2.5 font-mono">${hasIpa ? '.IPA (AltStore / SideStore)' : 'Android/obb/ + ZArchiver'}</td></tr>` +
`<tr><td class="p-2.5 font-semibold text-apptext">Root / Jailbreak</td><td class="p-2.5">No root required</td><td class="p-2.5">${hasIpa ? 'No jailbreak required' : 'Standard storage permission'}</td></tr>` +
`<tr><td class="p-2.5 font-semibold text-apptext">OS &amp; ABI</td><td class="p-2.5">${escSafeText(String(gObj.androidRequired || '6.0+'))} · arm64-v8a</td><td class="p-2.5">${hasIpa ? 'iOS 15.0+ (7-day refresh)' : escSafeText(szStr)}</td></tr>` +
`</tbody></table></div>`
);
const compatStr = sanitizeClientClaims(gObj.compatibility || '') || `Targeted at ${osLabel} hardware with ${gObj.packageId ? `package ID ${gObj.packageId}, ` : ''}arm64-v8a / universal ABI support, and ${szStr} storage headroom.`;
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-1.5">Hardware &amp; Storage Requirements</h3><p class="text-[11px] text-appsecondary leading-relaxed">${escSafeText(compatStr)}</p>`);
if (Array.isArray(gObj.versionHistory) && gObj.versionHistory.length) {
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">Release Changelog</h3><ul class="list-disc pl-5 space-y-1 text-[11px] text-appsecondary">${gObj.versionHistory.map(v => `<li>${escSafeText(v)}</li>`).join('')}</ul>`);
}
const tipsArr = (Array.isArray(gObj.troubleshooting) && gObj.troubleshooting.length)
? gObj.troubleshooting
: [
'App Not Installed: remove any Play Store build first so package signatures do not clash (back up cloud saves first).',
hasIpa ? 'iOS Untrusted Profile: open Settings > Privacy & Security > Developer Mode and trust your Apple ID certificate.' : 'Missing Assets / Black Screen: extract OBB folders into Internal Storage/Android/obb/ via ZArchiver before launching.'
];
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-2">Game Troubleshooting &amp; OBB Fixes</h3><ul class="list-disc pl-5 space-y-1 text-[11px] text-appsecondary">${tipsArr.map(t => `<li>${escSafeText(sanitizeClientClaims(t))}</li>`).join('')}</ul>`);
const secStr = sanitizeClientClaims(gObj.securityNote || '') || `ModKy lists re-signed ${hasIpa ? '.ipa and .apk' : '.apk'} builds outside Google Play and Apple App Store. Keep local save backups and test online modes on a secondary account.`;
chunks.push(`<h3 class="text-xs font-black text-apptext uppercase tracking-wider mt-4 mb-1.5">Save Safety Notice</h3><p class="text-[11px] text-appsecondary leading-relaxed">${escSafeText(secStr)}</p>`);
chunks.push(
`<div class="mt-4 pt-4 border-t border-appborder text-[10px] text-appsecondary font-bold uppercase tracking-wider flex flex-wrap items-center gap-4">` +
`<span>Game Silos:</span>` +
`<a href="/category/${escSafeText(catSlug)}" class="text-appaccent hover:underline">${escSafeText(catName)} MOD Games</a>` +
`<a href="/blog/how-to-install-mod-apk" class="text-appaccent hover:underline">Android APK &amp; OBB Guide</a>` +
`<a href="/blog/fix-mobile-gaming-lag-120fps-stutter-android-ios-2026" class="text-appaccent hover:underline">120 FPS Optimization</a>` +
(hasIpa ? `<a href="/blog/how-to-install-ipa-files-on-iphone-no-jailbreak-2026" class="text-appaccent hover:underline">iOS IPA Sideload Guide</a>` : '') +
`</div>`
);
}
return chunks.join('');
}
function renderDetailRichMedia(gObj, cleanName, isHydrating = false) {
const rawDesc = gObj.description || (isHydrating ? 'Loading verified build overview...' : `Overview and verified package specifications for ${cleanName} on ModKy.`);
const isAppItem = gObj.itemType === 'app' || String(gObj.category || '').toLowerCase() === 'apps';
const catName = String(gObj.appSubCategory || gObj.category || (isAppItem ? 'Apps' : 'Games')).trim();
const catSlug = String(gObj.category || 'action').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'action';
const hasRichStructured = Boolean(gObj.overviewAnswer || (Array.isArray(gObj.versionHistory) && gObj.versionHistory.length) || (Array.isArray(gObj.officialFeatures) && gObj.officialFeatures.length) || gObj.securityNote);
const descBox = document.getElementById('desc-box');
const descToggle = document.getElementById('desc-toggle-btn');
if (descBox) {
if (!hasRichStructured && rawDesc.length > 650) {
descBox.classList.add('max-h-[260px]', 'overflow-hidden');
} else {
descBox.classList.remove('max-h-[260px]', 'max-h-[120px]', 'overflow-hidden');
}
descBox.innerHTML = renderStructuredDetailHtml(gObj, cleanName, rawDesc, isAppItem, catSlug, catName);
}
if (descToggle) {
descToggle.innerText = 'Read more ↓';
descToggle.style.display = (!hasRichStructured && rawDesc.length > 650) ? '' : 'none';
}
const whyEl = document.getElementById('detail-why-text');
if (whyEl) {
whyEl.innerText = sanitizeClientClaims(gObj.whyThisMod || '') || `${cleanName} archive entry tracks package version specifications and transparent platform requirements before download.`;
}
const shotBox = document.getElementById('screenshots-container');
if (shotBox) {
shotBox.innerHTML = '';
const shots = (Array.isArray(gObj.screenshots) ? gObj.screenshots.map(upgradeShotUrl).filter(Boolean) : []).slice(0, 6);
if (shots.length > 0) {
shotBox.parentElement.style.display = '';
shots.forEach((s, idx) => {
const wrap = document.createElement('div');
wrap.className = "mk-shot-wrap w-[124px] h-[186px]";
wrap.oncontextmenu = () => false;
wrap.onclick = () => window.openShotLightbox(s, idx, shots);
const img = document.createElement('img');
img.src = s;
img.alt = `${cleanName} Preview ${idx + 1} — ModKy`;
img.width = 124;
img.height = 186;
img.loading = 'lazy';
img.decoding = 'async';
img.draggable = false;
img.className = "w-full h-full object-cover pointer-events-none select-none";
img.onload = () => {
if (img.naturalWidth > img.naturalHeight) {
wrap.className = "mk-shot-wrap w-[328px] h-[186px] shadow-lg";
img.width = 328;
} else {
wrap.className = "mk-shot-wrap w-[112px] h-[186px] shadow-lg";
img.width = 112;
}
};
img.onerror = () => { wrap.style.display = 'none'; };
const wmPill = document.createElement('span');
wmPill.className = 'mk-shot-wm-pill';
wmPill.setAttribute('aria-hidden', 'true');
wmPill.innerHTML = '<span class="mk-shot-wm-dot"></span><span>MODKY</span>';
wrap.appendChild(img);
wrap.appendChild(wmPill);
shotBox.appendChild(wrap);
});
} else if (isHydrating) {
shotBox.innerHTML = [0, 1, 2, 3].map(() => `<div class="w-[120px] h-[180px] flex-shrink-0 rounded-lg bg-appsurface border border-appborder animate-pulse"></div>`).join('');
shotBox.parentElement.style.display = '';
} else {
shotBox.innerHTML = '';
shotBox.parentElement.style.display = 'none';
}
}
const featsArr = [];
const seenFeats = new Set();
const addFeat = (rawItem) => {
const f = String(rawItem || '').trim();
if (!f) return;
if (gObj._hydrated && f.endsWith('...')) return;
const key = f.toLowerCase();
if (seenFeats.has(key)) return;
seenFeats.add(key);
featsArr.push(f);
};
if (Array.isArray(gObj.features) && gObj.features.length) {
gObj.features.forEach(addFeat);
} else if (Array.isArray(gObj.modFeatures)) {
gObj.modFeatures.forEach(addFeat);
} else if (typeof gObj.modFeatures === 'string' && gObj.modFeatures.trim()) {
gObj.modFeatures.split(/[,•|\n]+/).forEach(addFeat);
}
if (featsArr.length === 0) {
addFeat(`Standard release build with compatibility & setup notes`);
}
const featsListEl = document.getElementById('mod-features-list');
if (featsListEl) {
featsListEl.innerHTML = featsArr.map(f =>
`<li class="flex items-start gap-1.5"><span class="text-[#00ff88] mt-px text-[8px]">●</span> <span>${escSafeText(sanitizeClientClaims(f))}</span></li>`
).join('');
}
return featsArr;
}
window.syncDetailOsView = (g) => {
const isIosVisitor = window.ACTIVE_OS === 'ios';
const isAndroidVisitor = window.ACTIVE_OS === 'android';
const hasIos = window.gameHasIosIpa(g);
const useIosMode = window.isGameInIosMode(g);
const showIosOnly = isIosVisitor || (useIosMode && !isAndroidVisitor);
const showAndOnly = isAndroidVisitor || (!hasIos && !isIosVisitor);
const iosKit = document.getElementById('install-kit-ios');
const andKit = document.getElementById('install-kit-android');
const kitGrid = document.getElementById('install-kit-grid');
const kitTitle = document.getElementById('install-kit-title');
const vidLink = document.getElementById('install-kit-video-link');
const osTag = document.getElementById('why-tag-os');
if (iosKit && andKit && kitGrid) {
if (showIosOnly) {
iosKit.classList.remove('hidden');
andKit.classList.add('hidden');
kitGrid.className = 'grid grid-cols-1 gap-4';
if (kitTitle) kitTitle.textContent = 'How to Install iOS (.IPA) + Required Sideloading Tools';
if (vidLink) vidLink.href = '/blog/how-to-install-ipa-files-on-iphone-no-jailbreak-2026';
if (osTag) osTag.textContent = 'No Jailbreak';
} else if (showAndOnly) {
iosKit.classList.add('hidden');
andKit.classList.remove('hidden');
kitGrid.className = 'grid grid-cols-1 gap-4';
if (kitTitle) kitTitle.textContent = 'How to Install Android (.APK & OBB) + Helper Tools';
if (vidLink) vidLink.href = '/blog/how-to-install-mod-apk';
if (osTag) osTag.textContent = 'No Root Required';
} else {
iosKit.classList.remove('hidden');
andKit.classList.remove('hidden');
kitGrid.className = 'grid grid-cols-1 md:grid-cols-2 gap-4';
if (kitTitle) kitTitle.textContent = 'How to Install (.IPA & .APK) + Required Files';
if (vidLink) vidLink.href = '/blog/how-to-install-ipa-files-on-iphone-no-jailbreak-2026';
if (osTag) osTag.textContent = 'No Root Required';
}
}
};
window.openGameDetails = (id, initialLoad=false) => {
currentSelectedGame = fullCatalogGames.find(g => String(g.id) === String(id)) || allGames.find(g => String(g.id) === String(id));
if(!currentSelectedGame && window.INITIAL_GAME_DATA && String(id) === String(window.INITIAL_GAME_DATA.id)) {
currentSelectedGame = window.INITIAL_GAME_DATA;
if(!fullCatalogGames.find(g => String(g.id) === String(id))) {
fullCatalogGames.push(currentSelectedGame);
}
}
if(!currentSelectedGame) return;
const g = currentSelectedGame;
if (!g._hydrated) {
if (window.__SSR_GAME_DATA__ && window.__SSR_GAME_DATA__.slug === g.slug) {
mergeRichGameFields(g, window.__SSR_GAME_DATA__);
} else if (g.slug && window.__MK_GAME_CACHE__[g.slug]) {
mergeRichGameFields(g, window.__MK_GAME_CACHE__[g.slug]);
}
}
const isAppItem = g.itemType === 'app' || String(g.category || '').toLowerCase() === 'apps';
const optBanner = optimizeMediaUrl(g.background || g.icon, 'shot');
const optIcon = optimizeMediaUrl(g.icon, 'icon');
const bannerBg = document.getElementById('detail-banner-bg');
if(bannerBg && optBanner) {
bannerBg.style.backgroundImage = `url('${optBanner}')`;
}
const iconEl = document.getElementById('detail-icon');
if (iconEl) iconEl.src = optIcon || g.icon || '';
const stickyIcon = document.getElementById('sticky-detail-icon');
if(stickyIcon) stickyIcon.src = optIcon || g.icon || '';
const stickyTitle = document.getElementById('sticky-detail-title');
if(stickyTitle) stickyTitle.innerText = g.shortName || g.fullName || '';
let rawName = g.shortName || g.fullName || "Game";
let modInfoMatch = rawName.match(/\((.*?)\)/);
let modInfoText = modInfoMatch && modInfoMatch[1] ? modInfoMatch[1] : '';
if (!modInfoText && g.modFeatures) {
let f = typeof g.modFeatures === 'string' ? g.modFeatures.split(',')[0] : '';
if (f) modInfoText = f.trim();
}
let cleanName = rawName.replace(/download/ig, '')
.replace(/mod apk/ig, '')
.replace(/\(.*?\)/g, '')
.replace(/\[.*?\]/g, '')
.replace(/\b(?:v|ver|version)\.?\s*\d+(?:\.\d+)*[a-z0-9\-\_]*/ig, '') // Remove v1.0, version 2
.replace(/\b\d+\.\d+(?:\.\d+)*[a-z0-9\-\_]*/ig, '') // Remove 1.2.3
.trim();
cleanName = cleanName.replace(/\s+/g, ' ');
if (cleanName.endsWith('-')) cleanName = cleanName.slice(0, -1).trim();
const isIos = window.gameHasIosIpa(g);
const isAnd = window.gameHasAndroidApk(g);
const useIosMode = window.isGameInIosMode(g);
const pkgType = useIosMode ? 'IPA' : 'APK';
const isApp = g.itemType === 'app' || String(g.category || '').toLowerCase() === 'apps';
const platLabel = useIosMode ? 'MOD IPA' : (isApp ? (isIos ? 'Pro APK & IPA' : 'MOD APK') : (isIos ? 'MOD APK & IPA' : 'MOD APK'));
const platTarget = useIosMode ? 'iOS' : (isIos ? 'Android & iOS' : 'Android');
let gVer = String((useIosMode ? (g.ipaVersion || g.version) : g.version) || "1.0").replace(/^v/i, '');
const activeSize = (useIosMode ? (g.ipaSize || g.size) : g.size) || "Varies";
const rawFeats = Array.isArray(g.features) && g.features.length
? g.features.map(x => String(x || '').trim()).filter(Boolean)
: String(g.modFeatures || '').split(/[,•|\n]+/).map(x => x.trim()).filter(Boolean);
const top2Feats = rawFeats.slice(0, 2).join(', ');
const firstFeat = rawFeats[0] || '';
const featParen = top2Feats ? `(${top2Feats})` : '';
const seoTitle = cleanName
? (featParen
? `${cleanName} v${gVer} ${platLabel} ${featParen} for ${platTarget}`
: `Download ${cleanName} v${gVer} ${platLabel} for ${platTarget}`)
: '';
document.getElementById('detail-title').innerText = seoTitle || (g.fullName || "");
if (cleanName) {
const customDocTitle = g.seoTitle && g.seoTitle.length >= 25 && g.seoTitle.length <= 72 ? g.seoTitle : '';
if (customDocTitle) {
document.title = customDocTitle;
} else if (top2Feats && `Download ${cleanName} v${gVer} ${platLabel} (${top2Feats}) — ModKy`.length <= 70) {
document.title = `Download ${cleanName} v${gVer} ${platLabel} (${top2Feats}) — ModKy`;
} else if (firstFeat && `${cleanName} v${gVer} ${platLabel} (${firstFeat}) for ${platTarget} — ModKy`.length <= 70) {
document.title = `${cleanName} v${gVer} ${platLabel} (${firstFeat}) for ${platTarget} — ModKy`;
} else {
document.title = `Download ${cleanName} v${gVer} ${platLabel} for ${platTarget} — ModKy`;
}
}
const _h1El = document.querySelector('h1');
if (_h1El && cleanName) {
if (!window._homeH1Text) window._homeH1Text = _h1El.textContent;
_h1El.textContent = seoTitle || `${cleanName} MOD ${pkgType} v${gVer}`;
}
const platFromG = (isIos && isAnd) ? "Android, iOS (.IPA)" : (isIos ? "iOS (iPhone / iPad .IPA)" : "Android (.APK)");
let tagsHTML = '';
if(useIosMode) {
tagsHTML += `<span class="inline-flex items-center gap-1 text-sky-300 bg-sky-500/15 border border-sky-400/25 px-2 py-0.5 rounded-md font-semibold">${window.WL_ICONS.apple('w-3 h-3')}<span>iOS IPA · No Jailbreak</span></span> `;
if(isAnd) tagsHTML += `<span class="inline-flex items-center gap-1 text-[#3ddc84] bg-[#3ddc84]/10 border border-[#3ddc84]/25 px-2 py-0.5 rounded-md font-semibold">${window.WL_ICONS.android('w-3 h-3')}<span>Android</span></span> `;
} else {
if(isAnd) tagsHTML += `<span class="inline-flex items-center gap-1 text-[#3ddc84] bg-[#3ddc84]/10 border border-[#3ddc84]/25 px-2 py-0.5 rounded-md font-semibold">${window.WL_ICONS.android('w-3 h-3')}<span>Android APK</span></span> `;
if(isIos) tagsHTML += `<span class="inline-flex items-center gap-1 text-sky-300 bg-sky-500/15 border border-sky-400/25 px-2 py-0.5 rounded-md font-semibold">${window.WL_ICONS.apple('w-3 h-3')}<span>iOS IPA</span></span> `;
}
tagsHTML += `<span class="text-appsecondary bg-appsurface2 border border-appborder px-2 py-0.5 rounded-md font-mono">v${gVer}</span>`;
document.getElementById('detail-tags').innerHTML = tagsHTML;
let realDateStr = 'Recently Updated';
if (g.updatedAt) {
try {
const d = new Date(g.updatedAt);
if (!isNaN(d.getTime())) {
const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
realDateStr = m[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}
} catch(e) {}
}
const rScoreEl = document.getElementById('detail-rating-score');
if (rScoreEl && g.rating) rScoreEl.innerText = parseFloat(g.rating).toFixed(1);
document.getElementById('detail-version-date').innerText = `v${gVer} · ${realDateStr}`;
const aReq = useIosMode ? "iOS 15.0+ (iPhone / iPad)" : (g.androidRequired || g.androidReq || "Android 6.0+");
const statRating = document.getElementById('stat-rating');
if(statRating && g.rating) statRating.innerText = parseFloat(g.rating).toFixed(1);
document.getElementById('stat-size').innerText = activeSize;
document.getElementById('stat-req').innerText = aReq;
const dlBtn = document.getElementById('detail-download-btn');
const dlPrep = document.getElementById('dl-prep-box');
const safeNote = document.getElementById('dl-safe-note');
if (dlPrep) dlPrep.classList.add('hidden');
if (safeNote) {
safeNote.innerText = useIosMode
? 'Verified .IPA package · No jailbreak · Feather, ESign & AltStore ready'
: 'Verified .APK checksum · No root required';
}
if (dlBtn) {
dlBtn.classList.remove('hidden');
dlBtn.disabled = false;
const szLabel = activeSize && activeSize !== 'Varies' ? ` (${activeSize})` : '';
const btnLabel = useIosMode ? `Download iOS IPA v${gVer}${szLabel}` : `Download APK v${gVer}${szLabel}`;
dlBtn.innerHTML = `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg><span>${btnLabel}</span>`;
}
const devEl = document.getElementById('detail-developer');
if (devEl) devEl.innerText = g.publisher || g.developer || 'ModKy MOD';
const needsHydration = Boolean(!g._hydrated && g.slug);
const featsArr = renderDetailRichMedia(g, cleanName, needsHydration) || [];
if (needsHydration) {
const targetSlug = g.slug;
let cachedMeta = null;
try {
const rawSS = sessionStorage.getItem('mk_g_' + targetSlug);
if (rawSS) cachedMeta = JSON.parse(rawSS);
} catch(e) {}
const hydrateWith = (fullMeta) => {
if (fullMeta && typeof fullMeta === 'object') {
window.__MK_GAME_CACHE__[targetSlug] = fullMeta;
mergeRichGameFields(g, fullMeta);
} else {
g._hydrated = true;
}
if (currentSelectedGame && currentSelectedGame.slug === targetSlug) {
renderDetailRichMedia(g, cleanName, false);
const _devEl = document.getElementById('detail-developer');
if (_devEl) _devEl.innerText = g.publisher || g.developer || 'Independent Studio';
const _pubEl = document.getElementById('info-pub');
if (_pubEl) _pubEl.innerText = g.publisher || g.developer || 'Independent Studio';
const _reqEl = document.getElementById('info-req');
if (_reqEl && g.androidRequired) _reqEl.innerText = g.androidRequired;
}
};
if (cachedMeta) {
hydrateWith(cachedMeta);
} else {
fetch('/cache/games/' + encodeURIComponent(targetSlug) + '.json')
.then(r => r.ok ? r.json() : null)
.then(fullMeta => {
if (fullMeta && typeof fullMeta === 'object') {
try { sessionStorage.setItem('mk_g_' + targetSlug, JSON.stringify(fullMeta)); } catch(e) {}
}
hydrateWith(fullMeta);
})
.catch(() => {
g._hydrated = true;
if (currentSelectedGame && currentSelectedGame.slug === targetSlug) {
renderDetailRichMedia(g, cleanName, false);
}
});
}
}
const catDisplay = g.appSubCategory || g.category || (isAppItem ? 'Apps' : 'Game');
const rawCatSlug = String(g.category || 'action').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'action';
const catSlugVal = (rawCatSlug === 'board' || rawCatSlug === 'card') ? 'board-card' : rawCatSlug;
document.getElementById('info-name').innerText = cleanName;
document.getElementById('info-ver').innerText = gVer;
document.getElementById('info-upd').innerText = realDateStr;
document.getElementById('info-pub').innerText = g.publisher || g.developer || "Independent Studio";
document.getElementById('info-req').innerText = aReq;
document.getElementById('info-cat').innerText = catDisplay;
document.getElementById('info-size').innerText = activeSize;
document.getElementById('info-plat').innerText = platFromG;
const nameLblEl = document.getElementById('info-name-label');
if (nameLblEl && nameLblEl.lastChild) nameLblEl.lastChild.textContent = isAppItem ? ' App Title' : ' Game Title';
const secHeadingMap = isAppItem ? {
'sec-h-specs': 'Software Package & License Specs',
'sec-h-mods': 'Unlocked Client Tools & Export Capabilities',
'sec-h-mods-sub': 'Local Client vs Cloud Scope',
'sec-h-shots': 'App Interface Preview',
'sec-h-overview': 'Workflow Features, Free vs MOD Comparison & Limits',
'sec-h-why': 'Client Build Transparency & Account Privacy',
'sec-h-install': 'App Sideloading & Signature Setup',
'sec-h-faq': `${cleanName || 'App'} Questions & Fixes`,
'sec-h-related': `Alternative ${catDisplay} Apps`,
'sec-h-guides': 'App Setup & Sideload Guides'
} : {
'sec-h-specs': 'Game Build & Hardware Specs',
'sec-h-mods': 'Gameplay Mechanics & Mod Features',
'sec-h-mods-sub': 'Unlocked Gameplay Changes & Frame Rate',
'sec-h-shots': 'In-Game Screenshots',
'sec-h-overview': 'Gameplay Overview, Controls & Device Matrix',
'sec-h-why': 'Save Safety, Fair Play & Build Notes',
'sec-h-install': 'APK, OBB & Sideload Installation Guide',
'sec-h-faq': `${cleanName || 'Game'} Gameplay & Install FAQ`,
'sec-h-related': `Similar ${catDisplay} Games`,
'sec-h-guides': 'Game OBB & Frame-Rate Guides'
};
Object.entries(secHeadingMap).forEach(([id, txt]) => {
const el = document.getElementById(id);
if (el) el.innerText = txt;
});
const bcTypeEl = document.getElementById('breadcrumb-type-link');
if (bcTypeEl) {
bcTypeEl.innerText = isAppItem ? 'MOD Apps' : `${g.category || 'Action'} Games`;
bcTypeEl.href = isAppItem ? '/apps' : `/category/${catSlugVal}`;
}
const installAcc = document.getElementById('install-acc');
if (installAcc) {
installAcc.innerHTML = useIosMode
? `<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">1</span> <p class="pt-0.5">Tap <strong class="text-apptext">Download iOS IPA</strong> above and save the <code>.ipa</code> file to your iPhone Files app.</p></div>
<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">2</span> <p class="pt-0.5">Open your iOS signer (<strong class="text-apptext">Feather, ESign, Scarlet, SideStore, AltStore, or Sideloadly</strong> — No Jailbreak needed).</p></div>
<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">3</span> <p class="pt-0.5">Import the downloaded <code>.ipa</code> package and tap <strong class="text-apptext">Sign &amp; Install</strong>.</p></div>
<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">4</span> <p class="pt-0.5">Launch ${cleanName} from your Home Screen with all premium features unlocked!</p></div>`
: `<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">1</span> <p class="pt-0.5">Download the MOD APK using the button above</p></div>
<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">2</span> <p class="pt-0.5">Go to <strong class="text-apptext">Settings → Security → Enable Unknown Sources</strong></p></div>
<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">3</span> <p class="pt-0.5">Open the downloaded APK and tap Install</p></div>
<div class="flex items-start gap-2.5 text-[11px] text-appsecondary"><span class="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-[10px]">4</span> <p class="pt-0.5">Launch and enjoy all premium features for free</p></div>`;
}
const catGames = allGames.filter(x => (isAppItem ? (x.itemType === 'app' || x.category === 'Apps') : x.category === g.category) && String(x.id) !== String(g.id)).slice(0, 5);
let simHTML = '';
if(catGames.length > 0) {
simHTML = catGames.map(cg => `<a href="/${cg.slug}" onclick="event.preventDefault(); window.goToGame('${cg.id}', '${cg.slug}')" class="block no-underline w-[90px] flex-shrink-0 cursor-pointer group"><img src="${optimizeMediaUrl(cg.icon, 'icon')}" width="90" height="90" alt="${cg.shortName} Icon" loading="lazy" decoding="async" class="w-[90px] h-[90px] rounded-[14px] mb-1.5 border border-white/10 group-hover:border-[#00ff88]/50 transition shadow-md object-cover"><p class="text-[9px] font-bold text-white truncate text-center">${cg.shortName}</p><p class="text-[8px] font-bold text-[#00ff88] text-center border border-[#00ff88]/20 bg-[#00ff88]/5 rounded mx-auto w-fit px-1.5 mt-0.5">${isAppItem ? 'APP' : 'MOD'}</p></a>`).join('');
} else {
simHTML = '<p class="text-[10px] text-zinc-500 italic px-1">No related titles listed.</p>';
}
document.getElementById('similar-games-container').innerHTML = simHTML;
const breadcrumbGameName = document.getElementById('breadcrumb-game-name');
if (breadcrumbGameName) {
breadcrumbGameName.innerText = cleanName;
}
const versionInfoEl = document.getElementById('detail-version-info');
if (versionInfoEl) {
versionInfoEl.innerText = `Version ${gVer} • ${realDateStr}`;
}
if (typeof window.syncDetailOsView === 'function') {
window.syncDetailOsView(g);
}
const gameName = cleanName || g.shortName || (isAppItem ? "this app" : "this game");
const faqIos = window.ACTIVE_OS === 'ios' || (useIosMode && window.ACTIVE_OS !== 'android');
const customFaq = Array.isArray(g.faq) ? g.faq.filter(x => x && x.q && x.a) : [];
const faqItems = customFaq.length ? customFaq : (isAppItem ? [
{
q: `What differs between ${gameName} Free Store app and ModKy v${gVer}?`,
a: `Client builds aim to remove banner ads and unlock local presets or exports without root. Server-side AI credits, encrypted DRM streams, and publisher cloud accounts remain restricted.`
},
{
q: `Why does Google Sign-In fail inside modified ${gameName} APKs?`,
a: `Re-signed packages carry a custom signature outside Google Play, so Google OAuth rejects sign-in. Sign in with an email address or username instead.`
},
{
q: `Does ${gameName} v${gVer} install safely on modern Android${faqIos ? ' and iOS' : ''}?`,
a: `Yes, without root${faqIos ? ' or jailbreak (via SideStore or Sideloadly on iOS)' : ''}. Remove any conflicting official store install after backing up local projects.`
}
] : (faqIos ? [
{
q: `How do I install ${gameName} .IPA on iPhone or iPad without jailbreak?`,
a: `Download the .IPA package after one quick step, then sideload it with AltStore, SideStore, or Sideloadly using an Apple ID and trust the Developer profile in iOS Settings.`
},
{
q: `Why do free-account sideloaded iOS games expire after 7 days?`,
a: `Apple limits free personal signing certificates to 7 days and 3 active sideloaded apps. SideStore refreshes certificates wirelessly over Wi-Fi while preserving saves.`
},
{
q: `Are online multiplayer currencies unlocked server-side?`,
a: `No. Remote publisher servers validate online leaderboards, PvP currencies, and purchases. Offline modes and local client settings apply directly.`
}
] : [
{
q: `Does ${gameName} MOD APK v${gVer} require root or OBB folders?`,
a: `No root access is needed (${aReq}, ${activeSize}). Standalone APKs install directly; extract any optional OBB cache into Internal Storage/Android/obb/ via ZArchiver.`
},
{
q: `How do I fix "App not installed" and preserve saves?`,
a: `Back up local progress first, uninstall any Play Store build with a conflicting signature, enable Install Unknown Apps, and reinstall v${gVer}.`
},
{
q: `Are online multiplayer currencies unlocked server-side?`,
a: `No. Remote publisher servers validate online leaderboards, PvP currencies, and purchases. Offline modes and local client settings apply directly.`
}
]));
const faqContainer = document.getElementById('detail-faq-accordion');
if (faqContainer) {
faqContainer.innerHTML = faqItems.map((item, idx) => `
<div class="bg-appsurface border border-appborder rounded-2xl overflow-hidden mb-3">
<button onclick="document.getElementById('faq-ans-${idx}').classList.toggle('hidden'); this.querySelector('.faq-arrow').classList.toggle('rotate-180');" class="w-full flex justify-between items-center p-4 text-xs font-black text-apptext uppercase tracking-wider text-left transition hover:bg-appsurface-2/40">
<span>${escSafeText(item.q)}</span>
<svg class="faq-arrow ${idx === 0 ? 'rotate-180 ' : ''}w-4 h-4 text-appaccent transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"></path></svg>
</button>
<div id="faq-ans-${idx}" class="${idx === 0 ? '' : 'hidden '}p-4 pt-0 border-t border-appborder/30 text-[11px] text-appsecondary leading-relaxed">
${escSafeText(item.a)}
</div>
</div>
`).join('');
}
const relatedContainer = document.getElementById('related-articles-container');
if (relatedContainer) {
let related = [];
const gameShort = (g.shortName || g.fullName || '');
if (window.BLOG_ARTICLES && window.BLOG_ARTICLES.length > 0) {
const gameShortLower = gameShort.toLowerCase();
const gameCatLower = (g.category || '').toLowerCase();
for (const art of window.BLOG_ARTICLES) {
const artCat = (art.category || '').toLowerCase();
const artTitle = (art.title || '').toLowerCase();
const artDesc = (art.meta_description || '').toLowerCase();
const matchesName = gameShortLower && (artTitle.includes(gameShortLower) || artDesc.includes(gameShortLower));
const matchesCategory = gameCatLower && (artCat.includes(gameCatLower) || gameCatLower.includes(artCat));
if (matchesName || matchesCategory) {
related.push(art);
}
}
}
const finalGuides = [];
related.forEach(art => {
finalGuides.push({
isVirtual: false,
slug: art.slug,
title: art.title,
bg: art.featured_image,
cat: art.category || 'Article'
});
});
if (finalGuides.length < 2 && window.BLOG_ARTICLES && window.BLOG_ARTICLES.length > 0) {
const seenSlugs = new Set(finalGuides.map(a => a.slug));
const prefOrder = useIosMode
? ['how-to-install-ipa-files-on-iphone-no-jailbreak-2026', 'is-mod-apk-safe', 'how-to-install-mod-apk']
: ['how-to-install-mod-apk', 'is-mod-apk-safe', 'mod-apk-not-installing-fix'];
for (const prefSlug of prefOrder) {
if (finalGuides.length >= 2) break;
const found = window.BLOG_ARTICLES.find(a => a.slug === prefSlug && !seenSlugs.has(a.slug));
if (found) {
seenSlugs.add(found.slug);
finalGuides.push({ isVirtual: false, slug: found.slug, title: found.title, bg: found.featured_image, cat: found.category || 'Guide' });
}
}
for (const art of window.BLOG_ARTICLES) {
if (finalGuides.length >= 2) break;
if (!seenSlugs.has(art.slug)) {
seenSlugs.add(art.slug);
finalGuides.push({ isVirtual: false, slug: art.slug, title: art.title, bg: art.featured_image, cat: art.category || 'Guide' });
}
}
}
relatedContainer.innerHTML = finalGuides.slice(0, 2).map(art => {
if (art.isVirtual) {
return `
<div onclick="window.openVirtualGuide('${art.title.replace(/'/g, "\\'")}', '${gameShort.replace(/'/g, "\\'")}', '${art.cat}')" class="flex items-center justify-between gap-3 p-3 rounded-2xl border border-appborder bg-appsurface hover:border-red-500/30 transition-all duration-300 group cursor-pointer w-full">
<div class="flex items-center gap-3 min-w-0 flex-grow">
<div class="w-16 h-12 rounded-xl overflow-hidden bg-zinc-950 border border-white/10 shrink-0 relative">
<img src="${art.bg}" width="64" height="48" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt="${art.title}" loading="lazy">
<div class="absolute inset-0 bg-black/40 flex items-center justify-center">
<span class="text-xs">✨</span>
</div>
</div>
<div class="flex-1 min-w-0">
<div class="flex items-center gap-1.5">
<span class="text-[7.5px] font-black bg-yellow-500 text-black px-1.5 py-0.5 rounded uppercase tracking-wider">${art.cat}</span>
<span class="text-[7px] font-bold text-zinc-500 uppercase tracking-widest">Interactive</span>
</div>
<h3 class="text-apptext font-black text-xs tracking-tight truncate group-hover:text-red-400 transition-colors mt-1">${art.title}</h3>
</div>
</div>
<svg class="w-4 h-4 text-red-500 shrink-0 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
</div>
`;
} else {
return `
<a href="/blog/${art.slug}" class="flex items-center justify-between gap-3 p-3 rounded-2xl border border-appborder bg-appsurface hover:border-red-500/30 transition-all duration-300 group w-full">
<div class="flex items-center gap-3 min-w-0 flex-grow">
<div class="w-16 h-12 rounded-xl overflow-hidden bg-zinc-950 border border-white/10 shrink-0 relative">
<img src="${art.bg}" width="64" height="48" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt="${art.title}" loading="lazy">
</div>
<div class="flex-grow min-w-0">
<div class="flex items-center gap-1.5">
<span class="text-[7.5px] font-black bg-red-600 text-white px-1.5 py-0.5 rounded uppercase tracking-wider">${art.cat}</span>
</div>
<h3 class="text-apptext font-black text-xs tracking-tight truncate group-hover:text-red-400 transition-colors mt-1">${art.title}</h3>
</div>
</div>
<svg class="w-4 h-4 text-red-500 shrink-0 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
</a>
`;
}
}).join('');
}
window.openModal('detail-modal');
if(!initialLoad) {
const modalBody = document.querySelector('#detail-modal .modal-full-page-container');
if(modalBody) modalBody.scrollTo({top:0, behavior:'smooth'});
}
}
window.shareGame = () => {
const url = window.location.href;
if (navigator.share) {
navigator.share({
title: document.title,
url: url
}).catch(() => {});
} else {
navigator.clipboard.writeText(url).then(() => {
alert('Game link copied to clipboard!');
});
}
};
window.openVirtualGuide = (guideTitle, gameName, category) => {
const body = document.getElementById('vg-reader-body');
const titleEl = document.getElementById('vg-reader-title');
if (titleEl) titleEl.innerText = guideTitle;
let htmlContent = '';
if (category.toLowerCase() === 'performance') {
htmlContent = `
<div class="bg-yellow-500/5 border border-yellow-500/10 rounded-2xl p-4 mb-4">
<h4 class="text-yellow-400 font-bold text-xs uppercase mb-1">Performance Optimization Notice</h4>
<p class="text-[11px] text-zinc-400">Get the best performance on your device with our recommended setup for <strong>${gameName} MOD</strong>.</p>
</div>
<h4 class="text-white font-bold text-sm uppercase mt-4 mb-2">1. Graphics & Framerate Tuning</h4>
<p class="text-[11px] text-zinc-400 mb-3">To ensure a steady 60 FPS while running the modified version of ${gameName}, navigate to in-game settings and set graphics to medium. Disable post-processing and motion blur to reduce GPU overhead.</p>
<h4 class="text-white font-bold text-sm uppercase mt-4 mb-2">2. Battery Saver & Background Limits</h4>
<p class="text-[11px] text-zinc-400 mb-3">Modified applications can consume additional resources due to built-in overlays. We recommend disabling battery saver mode while playing, and closing all other background applications prior to launching the game.</p>
<h4 class="text-white font-bold text-sm uppercase mt-4 mb-2">3. Storage & Cache Cleaning</h4>
<p class="text-[11px] text-zinc-400 mb-3">If you experience crashes or freezes during startup, go to Android Settings &gt; Apps &gt; ${gameName} &gt; Storage, and tap "Clear Cache". Do not click "Clear Data" as it might reset your offline progress.</p>
`;
} else {
htmlContent = `
<div class="bg-red-500/5 border border-red-500/10 rounded-2xl p-4 mb-4">
<h4 class="text-rose-400 font-bold text-xs uppercase mb-1">Gameplay Mod Guide</h4>
<p class="text-[11px] text-zinc-400">Learn how to effectively utilize your modified features in <strong>${gameName}</strong>.</p>
</div>
<h4 class="text-white font-bold text-sm uppercase mt-4 mb-2">1. Checking Modified Menu Options</h4>
<p class="text-[11px] text-zinc-400 mb-3">Launch ${escSafeText(gameName)} in an offline or local session first to see which client toggles are active. Server-side currencies and multiplayer entitlements remain controlled by publisher servers.</p>
<h4 class="text-white font-bold text-sm uppercase mt-4 mb-2">2. Account &amp; Risk Precautions</h4>
<p class="text-[11px] text-zinc-400 mb-3">Because third-party packages bypass Google Play Protect and Apple App Store signing, avoid logging in with primary personal accounts and avoid modified builds in ranked online matches.</p>
<h4 class="text-white font-bold text-sm uppercase mt-4 mb-2">3. Transferring Save Data</h4>
<p class="text-[11px] text-zinc-400 mb-3">Since modified games cannot connect to official Google Play Services cloud saves, your progress will be stored locally. We recommend regularly backing up the game data directory using file management software.</p>
`;
}
if (body) body.innerHTML = htmlContent;
window.openModal('pages-modal');
window.switchTab('virtual-guide', false);
};
window.closeVirtualGuide = () => {
const pagesModal = document.getElementById('pages-modal');
if (pagesModal) pagesModal.classList.remove('open');
window.openModal('detail-modal');
};
window.initArticlesSlider = () => {
const slider = document.getElementById('home-news-slider');
if (!slider) return;
let autoplayTimer = null;
const startAutoplay = () => {
stopAutoplay();
autoplayTimer = setInterval(() => {
const cardWidth = slider.firstElementChild ? slider.firstElementChild.getBoundingClientRect().width + 24 : 300; // width + gap
const maxScroll = slider.scrollWidth - slider.clientWidth;
if (slider.scrollLeft >= maxScroll - 5) {
slider.scrollTo({ left: 0, behavior: 'smooth' });
} else {
slider.scrollBy({ left: cardWidth, behavior: 'smooth' });
}
}, 4500);
};
const stopAutoplay = () => {
if (autoplayTimer) {
clearInterval(autoplayTimer);
autoplayTimer = null;
}
};
slider.addEventListener('mouseenter', stopAutoplay);
slider.addEventListener('mouseleave', startAutoplay);
slider.addEventListener('touchstart', stopAutoplay, { passive: true });
slider.addEventListener('touchend', startAutoplay);
startAutoplay();
};
window._lbShots = [];
window._lbIdx = 0;
window.openShotLightbox = (src, idx = 0, list = null) => {
window._lbShots = Array.isArray(list) && list.length ? list : [src];
window._lbIdx = Math.max(0, Math.min(idx, window._lbShots.length - 1));
let lb = document.getElementById('wl-shot-lightbox');
if (!lb) {
lb = document.createElement('div');
lb.id = 'wl-shot-lightbox';
lb.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(5,6,8,0.94);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;user-select:none;';
lb.onclick = (e) => { if (e.target === lb) lb.style.display = 'none'; };
lb.innerHTML = `
<button type="button" onclick="window.stepShotLightbox(-1)" aria-label="Previous" style="position:fixed;left:14px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:999px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;font-size:22px;cursor:pointer;z-index:2;">&#8249;</button>
<div style="position:relative;display:inline-flex;align-items:center;justify-content:center;max-width:92vw;max-height:86vh;" oncontextmenu="return false">
<img id="wl-shot-lightbox-img" draggable="false" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Screenshot Preview" style="max-width:90vw;max-height:84vh;border-radius:16px;box-shadow:0 24px 64px rgba(0,0,0,0.85);border:1px solid rgba(255,255,255,0.16);object-fit:contain;pointer-events:none;">
<span class="mk-shot-wm-center" style="font-size:24px;">MODKY.COM</span>
<span class="mk-shot-wm-pill" style="right:14px;bottom:14px;font-size:11px;padding:5px 11px;"><span class="mk-shot-wm-dot"></span><span>MODKY.COM</span></span>
</div>
<button type="button" onclick="window.stepShotLightbox(1)" aria-label="Next" style="position:fixed;right:14px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:999px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;font-size:22px;cursor:pointer;z-index:2;">&#8250;</button>
<div id="wl-lb-counter" style="position:fixed;bottom:18px;left:50%;transform:translateX(-50%);font-family:'JetBrains Mono',monospace;font-size:11px;color:#e5e7eb;background:rgba(15,17,24,0.85);padding:4px 12px;border-radius:99px;border:1px solid rgba(255,255,255,0.14);"></div>
<button type="button" onclick="document.getElementById('wl-shot-lightbox').style.display='none'" aria-label="Close" style="position:fixed;top:16px;right:16px;width:36px;height:36px;border-radius:999px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;font-size:18px;cursor:pointer;">&times;</button>`;
document.body.appendChild(lb);
}
const cur = window._lbShots[window._lbIdx] || src;
document.getElementById('wl-shot-lightbox-img').src = cur;
const ctr = document.getElementById('wl-lb-counter');
if (ctr) ctr.textContent = `${window._lbIdx + 1} / ${window._lbShots.length}`;
lb.style.display = 'flex';
};
window.stepShotLightbox = (delta) => {
if (!window._lbShots.length) return;
window._lbIdx = (window._lbIdx + delta + window._lbShots.length) % window._lbShots.length;
window.openShotLightbox(window._lbShots[window._lbIdx], window._lbIdx, window._lbShots);
};
window._cachedLockerOffers = null;
window._offersInFlight = null;
window.wlRenderLockerOffers = (offers, gSlug) => {
const box = document.getElementById('lk-cpi-section');
if (!box) return;
if (!Array.isArray(offers) || offers.length === 0) {
box.innerHTML = `<div style="text-align:center;color:#9ca3af;padding:18px 14px;font-size:12px;">
<div style="margin-bottom:10px;">No verification tasks available for your network/VPN right now. Disable VPN and tap retry.</div>
<button type="button" onclick="window._cachedLockerOffers=null;window.ensureLiveOffers('${(gSlug||'home').replace(/'/g,'')}')" style="background:#e11d48;color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:11px;font-weight:700;cursor:pointer;">Retry Tasks</button>
</div>`;
return;
}
const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const badges = [
'<span class="lk-badge lk-badge-rec">RECOMMENDED</span>',
'<span class="lk-badge lk-badge-fast">FAST 30S</span>'
];
box.innerHTML = offers.slice(0, 2).map((o, idx) => {
let href = String(o.url || '');
if (href.indexOf('aff_sub5=') !== -1) {
href = href.replace(/aff_sub5=[^&]*/, 'aff_sub5=' + encodeURIComponent(gSlug || 'home'));
} else if (href) {
href += (href.indexOf('?') !== -1 ? '&' : '?') + 'aff_sub5=' + encodeURIComponent(gSlug || 'home');
}
const fc = idx === 0 ? ' first-offer' : '';
const safeTitleJs = String(o.title || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const safeDescJs  = String(o.desc || o.adcopy || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const iconHtml = o.pic
? `<img src="${esc(o.pic)}" alt="${esc(o.title)}" class="lk-offer-img" loading="eager">`
: `<div class="lk-offer-icon-fb">APP</div>`;
return `<div class="lk-offer-row">
${badges[idx] || ''}
<a href="${esc(href)}" target="_blank" rel="noopener" onclick="window.checkCompletion('${safeTitleJs}','${safeDescJs}')" class="lk-offer-btn${fc}">
${iconHtml}
<div class="lk-offer-info">
<div class="lk-offer-title">${esc(o.title)}</div>
<div class="lk-offer-adcopy">${esc(o.adcopy)}</div>
</div>
<span class="lk-offer-action">${idx === 0 ? 'FREE' : 'GET'}</span>
</a>
</div>`;
}).join('');
};
window.ensureLiveOffers = async (gSlug = 'home') => {
if (Array.isArray(window._cachedLockerOffers) && window._cachedLockerOffers.length > 0) {
window.wlRenderLockerOffers(window._cachedLockerOffers, gSlug);
return window._cachedLockerOffers;
}
if (!window._offersInFlight) {
window._offersInFlight = fetch('/?ajax_offers=1&slug=' + encodeURIComponent(gSlug || 'home'), { credentials: 'same-origin' })
.then(r => r.json())
.then(d => {
if (d && d.token) window.LEAD_TOKEN = d.token;
window._cachedLockerOffers = (d && Array.isArray(d.offers)) ? d.offers : [];
return window._cachedLockerOffers;
})
.catch(() => [])
.finally(() => { window._offersInFlight = null; });
}
const res = await window._offersInFlight;
window.wlRenderLockerOffers(res, gSlug);
return res;
};
window._prepTimers = [];
window._launchLockerNow = (g) => {
const gSlug = (g && (g.slug || g.id)) ? String(g.slug || g.id) : 'home';
if (g) {
var lockIcon = document.getElementById('lock-icon');
if (lockIcon) lockIcon.src = g.icon || '';
var lockName = document.getElementById('lock-name');
if (lockName) lockName.innerText = (g.shortName || (g.fullName || '').split(' ')[0] || 'Game');
}
window.ensureLiveOffers(gSlug);
var qrBar = document.getElementById('lk-desktop-qr-bar');
var qrImg = document.getElementById('lk-qr-img');
if (qrBar && qrImg) {
var isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
if (!isMobileDevice && gSlug && gSlug !== 'home') {
var mobUrl = window.location.origin + '/' + encodeURIComponent(gSlug) + '?dl=1';
qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=132x132&margin=6&data=' + encodeURIComponent(mobUrl);
qrBar.style.display = 'block';
} else {
qrBar.style.display = 'none';
}
}
var lkFill = document.getElementById('lk-fill');
var lkPct  = document.getElementById('lk-pct');
if (lkFill) { lkFill.style.width = '85%'; lkFill.style.background = 'linear-gradient(90deg,#e11d48,#f43f5e)'; }
if (lkPct)  { lkPct.textContent = '85%'; lkPct.style.color = '#fb7185'; }
window.openModal('locker-overlay');
if (window.wlTrack && g) window.wlTrack('locker_open', { game_slug: g.slug || g.id || '', game_name: g.shortName || '' });
if (typeof _lkVoicePlayed !== 'undefined') _lkVoicePlayed = true;
if (window._lkVoiceTimer) clearTimeout(window._lkVoiceTimer);
};
window.startLocker = (skipPrep = false) => {
const g = currentSelectedGame;
const gSlug = (g && (g.slug || g.id)) ? String(g.slug || g.id) : 'home';
window.ensureLiveOffers(gSlug);
if (g && (g.slug || g.id)) {
if (window.wlTrack) window.wlTrack('click_download', { game_slug: g.slug || g.id || '', game_name: g.shortName || '', version: g.version || '' });
}
(window._prepTimers || []).forEach(clearTimeout);
window._prepTimers = [];
const dlBtn    = document.getElementById('detail-download-btn');
const stickyDl = document.getElementById('sticky-detail-download-btn');
const prepBox  = document.getElementById('dl-prep-box');
const prepFill = document.getElementById('dl-prep-fill');
const prepPct  = document.getElementById('dl-prep-pct');
const prepStep = document.getElementById('dl-prep-step');
const prepSub  = document.getElementById('dl-prep-sub');
const detailOpen = document.getElementById('detail-modal')?.classList.contains('open');
if (skipPrep || !detailOpen || !prepBox || !dlBtn) {
window._launchLockerNow(g);
return;
}
const dlCard = document.getElementById('detail-dl-card');
if (dlCard) dlCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
const verClean = String(g?.version || '1.0').replace(/^v/i, '');
const szText   = (g?.size && g.size !== 'Varies') ? g.size : 'MOD APK';
const gTitle   = g?.shortName || 'Game';
dlBtn.classList.add('hidden');
if (stickyDl) { stickyDl.disabled = true; stickyDl.innerText = 'Preparing...'; }
prepBox.classList.remove('hidden');
const setStep = (pct, label, sub) => {
if (prepFill) prepFill.style.width = pct + '%';
if (prepPct)  prepPct.textContent = pct + '%';
if (prepStep) prepStep.innerHTML = `<svg class="w-3.5 h-3.5 text-red-500 animate-spin shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg><span>${label}</span>`;
if (prepSub && sub) prepSub.textContent = sub;
};
setStep(35, 'Connecting to high-speed CDN mirror...', `Locating ${gTitle} v${verClean} (${szText})...`);
window._prepTimers.push(setTimeout(() => {
setStep(75, `Verifying v${verClean} MOD signature...`, 'Clean checksum & quick verification ready ✓');
}, 320));
window._prepTimers.push(setTimeout(() => {
prepBox.classList.add('hidden');
dlBtn.classList.remove('hidden');
if (stickyDl) { stickyDl.disabled = false; stickyDl.innerText = 'Download'; }
window._launchLockerNow(g);
}, 700));
};
let checkMsgInterval = null;
function getOfferInstruction(offerName, offerDesc) {
const text = ((offerName || '') + ' ' + (offerDesc || '')).toLowerCase();
if (text.includes('install') || text.includes('download') || text.includes('app')) {
return {
icon: '<svg style="width:16px;height:16px;color:#007aff;display:inline-block;vertical-align:middle;" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2zM12 7v6m0 0l-3-3m3 3l3-3"></path></svg>',
title: 'Store Verification Required',
steps: [
'Go back to the task window and verify your device',
'Open the sponsor application for 30 seconds',
'Return here — verification will complete automatically'
]
};
} else if (text.includes('email') || text.includes('submit') || text.includes('sign up') || text.includes('signup') || text.includes('register')) {
return {
icon: '<svg style="width:16px;height:16px;color:#007aff;display:inline-block;vertical-align:middle;" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>',
title: 'Email Submission Required',
steps: [
'Go back to the form and enter your email address',
'Submit the form with valid details',
'Return here — verification will complete automatically'
]
};
} else if (text.includes('survey') || text.includes('questionnaire') || text.includes('quiz')) {
return {
icon: '<svg style="width:16px;height:16px;color:#007aff;display:inline-block;vertical-align:middle;" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>',
title: 'Survey Completion Required',
steps: [
'Go back and answer the survey questions',
'Ensure you reach the confirmation screen at the end',
'Return here — verification will complete automatically'
]
};
} else if (text.includes('lead') || text.includes('form') || text.includes('info') || text.includes('details')) {
return {
icon: '<svg style="width:16px;height:16px;color:#007aff;display:inline-block;vertical-align:middle;" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>',
title: 'Form Submission Required',
steps: [
'Go back to the task page and open the form',
'Fill out all required details accurately',
'Return here — verification will complete automatically'
]
};
} else {
return {
icon: '<svg style="width:16px;height:16px;color:#007aff;display:inline-block;vertical-align:middle;" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>',
title: 'Verification Step Required',
steps: [
'Go back and complete the selected task completely',
'Avoid closing or skipping the offer',
'Return here — verification will complete automatically'
]
};
}
}
window.checkCompletion = (offerName = '', offerDesc = '') => {
if (window.wlTrack) {
const g = currentSelectedGame;
window.wlTrack('offer_click', { offer_name: offerName, game_slug: g ? (g.slug || g.id || '') : '' });
}
if (leadPollingInterval) { clearTimeout(leadPollingInterval); clearInterval(leadPollingInterval); leadPollingInterval = null; }
if (checkMsgInterval) clearInterval(checkMsgInterval);
const notBox    = document.getElementById('not-completed-box');
const statusBox = document.getElementById('verify-status-box');
if(notBox) { notBox.style.display = 'none'; }
const messages = [
"Scanning offers...",
"Checking completion...",
"Verifying requirements...",
"Finalizing verification..."
];
let msgIdx = 0;
const updateStatusMsg = () => {
if (statusBox && statusBox.style.display !== 'none') {
const msg = messages[msgIdx];
statusBox.innerHTML = `
<div style="background:var(--app-surface-2); border:1px solid var(--app-border); border-radius:10px; padding:10px 16px; display:flex; align-items:center; justify-content:center; gap:8px;">
<svg style="width:14px;height:14px;animation:spin 1s linear infinite;flex-shrink:0;" fill="none" stroke="#ef4444" viewBox="0 0 24 24">
<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
</svg>
<span style="font-size:10px;font-weight:700;color:var(--app-text-secondary);text-transform:uppercase;letter-spacing:1px;">${msg}</span>
</div>`;
msgIdx = (msgIdx + 1) % messages.length;
}
};
if(statusBox) {
statusBox.style.display = 'block';
updateStatusMsg();
checkMsgInterval = setInterval(updateStatusMsg, 2000);
}
var lkFill = document.getElementById('lk-fill');
var lkPct = document.getElementById('lk-pct');
if(lkFill) { lkFill.style.width = '90%'; lkFill.style.background = 'linear-gradient(90deg, #007aff, #5856d6)'; }
if(lkPct) { lkPct.textContent = '90%'; lkPct.style.color = '#007aff'; }
function unlockDownload() {
if (typeof window.lkStopVoice === 'function') window.lkStopVoice();
clearTimeout(leadPollingInterval); clearInterval(leadPollingInterval);
if (checkMsgInterval) clearInterval(checkMsgInterval);
window.removeEventListener('focus', onReturnFocus);
if (window._visCheckHandler) {
document.removeEventListener('visibilitychange', window._visCheckHandler);
window._visCheckHandler = null;
}
if(notBox) notBox.style.display = 'none';
if(statusBox) {
statusBox.style.display = 'block';
statusBox.innerHTML = `<div style="background:rgba(0,255,136,0.08); border:1px solid rgba(0,255,136,0.3); border-radius:10px; padding:10px 16px; display:flex; align-items:center; justify-content:center; gap:8px;"><svg style="width:14px;height:14px;color:#00ff88;flex-shrink:0;" fill="none" stroke="#00ff88" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg><span style="font-size:10px;font-weight:700;color:#00ff88;text-transform:uppercase;letter-spacing:1px;">VERIFIED! Starting download...</span></div>`;
}
if(lkFill) { lkFill.style.width = '100%'; lkFill.style.background = 'linear-gradient(90deg, #10b981, #34d399)'; }
if(lkPct) { lkPct.textContent = '100%'; lkPct.style.color = '#10b981'; }
setTimeout(() => {
if (currentSelectedGame && (currentSelectedGame.slug || currentSelectedGame.id)) {
const dlSlug = encodeURIComponent(currentSelectedGame.slug || currentSelectedGame.id);
const dlTok  = encodeURIComponent(window.LEAD_TOKEN || '');
const osParam = window.isGameInIosMode(currentSelectedGame) ? '&os=ios' : '';
window.location.href = `/download.php?slug=${dlSlug}&token=${dlTok}${osParam}`;
}
}, 250);
}
let _leadCheckBusy = false;
let _leadUnlocked = false;
const checkLeadNow = async () => {
if (_leadCheckBusy || _leadUnlocked) return _leadUnlocked;
_leadCheckBusy = true;
try {
const res = await fetch(`/lead_callback.php?check=1&token=${encodeURIComponent(window.LEAD_TOKEN || '')}`, { cache: 'no-store' });
const data = await res.json();
if (data && (data.verified === true || data.unlocked === true)) {
_leadUnlocked = true;
if (window.wlTrack) {
const g = currentSelectedGame;
window.wlTrack('cpa_lead_verified', {
value: parseFloat(data.payout || 0) || 1.0,
currency: 'USD',
offer_name: offerName,
game_slug: g ? (g.slug || g.id || '') : ''
});
}
unlockDownload();
return true;
}
} catch(e) {}
finally { _leadCheckBusy = false; }
return false;
};
const onReturnFocus = async () => {
window.removeEventListener('focus', onReturnFocus);
if (await checkLeadNow()) return;
const instr = getOfferInstruction(offerName, offerDesc);
const msgEl = document.getElementById('not-completed-msg');
if(msgEl) {
msgEl.innerHTML = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">${instr.icon}<strong style="color:#fff;font-size:12.5px;letter-spacing:-0.1px;">${instr.title} (Auto-checking...)</strong></div>
<ul style="margin-top:6px; list-style:none; padding:0; text-align:left;">
${instr.steps.map((s,i) => `<li style="display:flex;gap:6px;margin-top:4px;font-size:11px;color:var(--app-text-secondary);"><span style="color:#38bdf8;font-weight:700;flex-shrink:0;">${i+1}.</span><span>${s}</span></li>`).join('')}
</ul>`;
}
if(statusBox) statusBox.style.display = 'block';
if(notBox) notBox.style.display = 'block';
setTimeout(() => { if (!_leadUnlocked) window.addEventListener('focus', onReturnFocus); }, 1800);
};
if (window._visCheckHandler) document.removeEventListener('visibilitychange', window._visCheckHandler);
window._visCheckHandler = () => { if (!document.hidden) onReturnFocus(); };
document.addEventListener('visibilitychange', window._visCheckHandler);
setTimeout(() => { if (!_leadUnlocked) window.addEventListener('focus', onReturnFocus); }, 1000);
let pollCount = 0;
const MAX_POLLS = 28; // ~7 min visible window; hidden tabs pause and verify immediately on return
const scheduleNextPoll = () => {
if (_leadUnlocked || pollCount >= MAX_POLLS) return;
const delayMs = pollCount < 6 ? 5000 : (pollCount < 16 ? 12000 : 25000);
leadPollingInterval = setTimeout(async () => {
if (_leadUnlocked) return;
if (!document.hidden) {
pollCount++;
await checkLeadNow();
}
scheduleNextPoll();
}, delayMs);
};
scheduleNextPoll();
};
window.openModal = (id) => { document.getElementById(id).classList.add('open'); document.body.style.overflow='hidden'; };
window.closeLocker = () => {
if (typeof window.lkStopVoice === 'function') window.lkStopVoice();
(window._prepTimers || []).forEach(clearTimeout);
window._prepTimers = [];
if (leadPollingInterval) { clearTimeout(leadPollingInterval); clearInterval(leadPollingInterval); leadPollingInterval = null; }
if (checkMsgInterval) clearInterval(checkMsgInterval);
document.getElementById('locker-overlay').classList.remove('open');
const detailOpen = document.getElementById('detail-modal')?.classList.contains('open');
document.body.style.overflow = detailOpen ? 'hidden' : 'auto';
}
window.currentRating = 5;
window.hasRated = false;
window.renderStars = (rating) => {
const container = document.getElementById('interactive-stars');
if(!container) return;
let html = '';
for(let i=1; i<=5; i++) {
const color = i <= rating ? 'text-yellow-500' : 'text-zinc-700';
html += `<svg class="w-4 h-4 sm:w-[18px] sm:h-[18px] transition-all duration-200 ${color} hover:scale-125 drop-shadow-sm" onmouseover="window.hoverStar(${i})" onclick="window.submitRating(${i})" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>`;
}
container.innerHTML = html;
};
window.hoverStar = (n) => {
if(!window.hasRated) window.renderStars(n);
};
window.resetStars = () => {
if(!window.hasRated) window.renderStars(Math.round(window.currentRating));
};
window.submitRating = (n) => {
if(window.hasRated) return;
window.hasRated = true;
window.renderStars(n);
const ratingEl = document.getElementById('detail-rating');
ratingEl.innerText = n.toFixed(1);
ratingEl.classList.replace('text-zinc-400', 'text-yellow-400');
document.getElementById('rating-msg').classList.remove('hidden');
if(currentSelectedGame) localStorage.setItem('rated_' + currentSelectedGame.id, true);
};
window.closeModal = (id) => {
if (id === 'locker-overlay' || id === 'detail-modal') {
if (typeof window.lkStopVoice === 'function') window.lkStopVoice();
(window._prepTimers || []).forEach(clearTimeout);
window._prepTimers = [];
}
const el = document.getElementById(id);
if (el) el.classList.remove('open');
document.body.style.overflow = 'auto';
if(id === 'detail-modal') {
if (!document.getElementById('screen-home')) {
window.location.href = '/';
return;
}
const _h1El = document.querySelector('h1');
if (_h1El && window._homeH1Text) _h1El.textContent = window._homeH1Text;
const stickyHeader = document.getElementById('detail-sticky-header');
if(stickyHeader) {
stickyHeader.classList.remove('translate-y-0', 'opacity-100');
stickyHeader.classList.add('-translate-y-full', 'opacity-0', 'pointer-events-none');
}
if(window.location.pathname !== '/') {
history.pushState(null, '', '/');
}
}
};
window.openPage = (pageName) => {
if (!document.getElementById('pages-modal')) {
window.location.href = '/' + encodeURIComponent(pageName);
return;
}
window.closeModal('detail-modal');
window.closeLocker();
window.openModal('pages-modal');
window.switchTab(pageName);
};
window.closePageModal = () => {
if (!document.getElementById('screen-home')) {
window.location.href = '/';
return;
}
const modal = document.getElementById('pages-modal');
if (modal) modal.classList.remove('open');
document.body.style.overflow = 'auto';
if (window.location.pathname !== '/') {
history.pushState(null, '', '/');
}
};
window.switchTab = (tabName, pushState = true) => {
const pageMeta = {
'terms': { title: 'Terms of Service' },
'privacy': { title: 'Privacy Policy' },
'dmca': { title: 'DMCA Copyright Disclaimer' },
'cookie': { title: 'Cookie Policy' },
'how-it-works': { title: 'How It Works' },
'faq': { title: 'Frequently Asked Questions' },
'contact': { title: 'Contact Us' },
'report': { title: 'Report an Issue / Request Mod' }
};
const spaTabs = ['home', 'games', 'apps', 'categories', 'search', 'profile'];
if (spaTabs.includes(tabName)) {
const targetCheck = document.getElementById('screen-' + tabName);
if (!targetCheck) {
if (pushState) {
window.location.href = tabName === 'home' ? '/' : (tabName === 'apps' ? '/apps' : '/?tab=' + encodeURIComponent(tabName));
}
return;
}
const pagesModal = document.getElementById('pages-modal');
if (pagesModal && pagesModal.classList.contains('open')) {
pagesModal.classList.remove('open');
}
const detailModal = document.getElementById('detail-modal');
if (detailModal && detailModal.classList.contains('open')) {
detailModal.classList.remove('open');
}
document.body.style.overflow = 'auto';
spaTabs.forEach(tab => {
const screen = document.getElementById('screen-' + tab);
if (screen) {
screen.classList.add('hidden');
}
});
const targetScreen = document.getElementById('screen-' + tabName);
if (targetScreen) {
targetScreen.classList.remove('hidden');
}
spaTabs.forEach(t => {
const btn = document.getElementById('btn-tab-' + t);
if (btn) {
if (t === tabName) {
btn.classList.remove('text-zinc-500', 'hover:text-white');
btn.classList.add('text-[#ef4444]');
} else {
btn.classList.remove('text-[#ef4444]');
btn.classList.add('text-zinc-500', 'hover:text-white');
}
}
});
['home', 'games', 'apps', 'categories'].forEach(t => {
const hdrBtn = document.getElementById('hdr-tab-' + t);
if (hdrBtn) hdrBtn.classList.toggle('active', t === tabName);
const drwBtn = document.getElementById('drw-tab-' + t);
if (drwBtn) drwBtn.classList.toggle('active', t === tabName);
});
if (typeof window.syncLibraryPills === 'function') {
window.syncLibraryPills(tabName === 'apps' ? 'apps' : 'games');
}
const hdrBlog = document.getElementById('hdr-tab-blog');
if (hdrBlog) hdrBlog.classList.remove('active');
const drwBlog = document.getElementById('drw-tab-blog');
if (drwBlog) drwBlog.classList.remove('active');
if (tabName === 'home') {
const fc = document.getElementById('featured-sections-container');
if (fc && !fc.dataset.rendered && typeof renderEditorialSections === 'function') renderEditorialSections();
const sl = document.getElementById('featured-carousel');
if (sl && !sl.dataset.initDone && typeof TrendingSlider === 'function' && allGames.length > 0) {
sl.dataset.initDone = '1';
new TrendingSlider('featured-carousel', 'trending-slider-dots', window.getTrendingPool(allGames));
}
}
if (tabName !== 'home' && typeof window.ensureFullCatalogLoaded === 'function') window.ensureFullCatalogLoaded();
if (tabName === 'search') {
if (typeof window.loadSuggestedGames === 'function') window.loadSuggestedGames();
if (typeof window.loadRecentSearches === 'function') window.loadRecentSearches();
setTimeout(() => {
const input = document.getElementById('search-input');
if (input) input.focus();
}, 100);
} else if (tabName === 'apps') {
window.activeLibrary = 'apps';
if (typeof window.renderAppsLibrary === 'function') window.renderAppsLibrary();
if (pushState && history.pushState && location.pathname !== '/apps') {
history.pushState({ tab: 'apps' }, '', '/apps');
}
} else if (tabName === 'games') {
window.activeLibrary = 'games';
if (typeof window.populateGamesTabCategories === 'function') window.populateGamesTabCategories();
renderGrid();
} else if (tabName === 'home') {
window.activeLibrary = 'games';
if (pushState && history.pushState && location.pathname === '/apps') {
history.pushState({ tab: 'home' }, '', '/');
}
} else if (tabName === 'categories') {
const categories = [...new Set(allGames.map(g => g.category).filter(Boolean))];
const categoriesGrid = document.getElementById('categories-tab-grid');
if (categoriesGrid && (!categoriesGrid.children || categoriesGrid.children.length === 0)) {
categoriesGrid.innerHTML = categories.map(cat => {
return `
<button onclick="window.selectCategory('${cat}');" class="flex items-center justify-between text-appsecondary hover:text-apptext transition py-2.5 text-left w-full border border-appborder rounded-xl px-3.5 hover:bg-appsurface2 bg-appsurface cursor-pointer">
<span class="font-semibold">${cat}</span>
<svg class="w-3.5 h-3.5 text-appmuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
</button>`;
}).join('');
}
}
if (pushState) {
const url = new URL(window.location.href);
if (tabName === 'home') {
url.searchParams.delete('tab');
} else {
url.searchParams.set('tab', tabName);
}
if (window.location.search !== url.search) {
history.pushState({ tab: tabName }, '', url.pathname + url.search);
}
}
} else {
const meta = pageMeta[tabName];
if (meta) {
const titleEl = document.getElementById('pages-modal-title');
if (titleEl) titleEl.textContent = meta.title;
}
document.querySelectorAll('.tab-content').forEach(el => {
el.classList.remove('active');
el.classList.add('hidden');
});
document.querySelectorAll('.btn-tab-pill').forEach(el => el.classList.remove('active'));
const targetContent = document.getElementById('content-' + tabName);
if (targetContent) {
targetContent.classList.remove('hidden');
targetContent.classList.add('active');
}
const targetBtn = document.getElementById('tab-' + tabName);
if (targetBtn) {
targetBtn.classList.add('active');
const container = document.getElementById('pages-tabs-container');
if (container) {
const offset = targetBtn.offsetLeft - (container.clientWidth / 2) + (targetBtn.clientWidth / 2);
container.scrollTo({ left: offset, behavior: 'smooth' });
}
}
if (pushState && window.location.pathname !== '/' + tabName) {
history.pushState({ page: tabName }, '', '/' + tabName);
}
if (tabName === 'report') {
const reportForm = document.getElementById('issue-report-form');
const successMsg = document.getElementById('report-success-msg');
if (reportForm) reportForm.classList.remove('hidden');
if (successMsg) successMsg.classList.add('hidden');
}
}
};
window.copyContactEmail = (btn) => {
const email = "contact@modky.com";
navigator.clipboard.writeText(email).then(() => {
const oldText = btn.innerHTML;
btn.innerHTML = "✓ Copied!";
btn.style.borderColor = "#22c55e";
btn.style.color = "#22c55e";
setTimeout(() => {
btn.innerHTML = oldText;
btn.style.borderColor = "";
btn.style.color = "";
}, 2000);
}).catch(() => {
alert("Failed to copy. Please manually copy: " + email);
});
};
window.submitIssueReport = async (e) => {
e.preventDefault();
const form = e.target;
const btn = document.getElementById('report-submit-btn');
const successMsg = document.getElementById('report-success-msg');
const origText = btn.innerHTML;
const formData = {
email: form.email.value,
type: form.type.value,
game: form.game.value,
message: form.message.value
};
btn.disabled = true;
btn.innerHTML = `<svg class="w-4 h-4 animate-spin text-white inline-block mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg> Sending...`;
try {
const res = await fetch('/submit_report.php', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(formData)
});
const data = await res.json();
if (data.success) {
form.classList.add('hidden');
successMsg.classList.remove('hidden');
form.reset();
if (typeof confetti === 'function') {
confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: ['#ef4444', '#f43f5e', '#ffffff'] });
}
} else {
alert("Error: " + (data.error || "Failed to submit report."));
}
} catch(err) {
alert("Failed to send report. Please try again.");
} finally {
btn.disabled = false;
btn.innerHTML = origText;
}
};
window.addEventListener('popstate', (e) => {
if(e.state && e.state.id) {
window.closePageModal();
window.openGameDetails(e.state.id, true);
} else if (e.state && e.state.page) {
window.closeModal('detail-modal');
window.openModal('pages-modal');
window.switchTab(e.state.page);
} else if (e.state && e.state.tab) {
window.closeModal('detail-modal');
window.closeLocker();
window.closePageModal();
window.switchTab(e.state.tab, false);
} else if (e.state && e.state.category) {
window.closeModal('detail-modal');
window.closeLocker();
window.closePageModal();
window.selectCategory(e.state.category);
} else {
window.closeModal('detail-modal');
window.closeLocker();
window.closePageModal();
const urlParams = new URLSearchParams(window.location.search);
const tabParam = urlParams.get('tab');
const catParam = urlParams.get('category');
if (catParam) {
window.selectCategory(catParam, window.location.pathname.startsWith('/category/'));
} else {
window.switchTab(tabParam || 'home', false);
}
}
});
const modalContainer = document.getElementById('detail-modal-container');
const stickyHeader = document.getElementById('detail-sticky-header');
if (modalContainer && stickyHeader) {
modalContainer.addEventListener('scroll', () => {
if (modalContainer.scrollTop > 180) {
stickyHeader.classList.remove('-translate-y-full', 'opacity-0', 'pointer-events-none');
stickyHeader.classList.add('translate-y-0', 'opacity-100');
} else {
stickyHeader.classList.remove('translate-y-0', 'opacity-100');
stickyHeader.classList.add('-translate-y-full', 'opacity-0', 'pointer-events-none');
}
}, { passive: true });
}
document.querySelectorAll('.btn-category').forEach(b => {
b.onclick = () => {
window.selectCategory(b.dataset.category);
};
});
const pathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '');
const pageParams = new URLSearchParams(window.location.search);
const activePage = pageParams.get('page') || pathSlug;
const specialPagesList = ['privacy', 'terms', 'dmca', 'cookie', 'how-it-works', 'faq', 'report', 'contact'];
if (specialPagesList.includes(activePage)) {
setTimeout(() => window.openPage(activePage), 150);
} else if (['apps', 'download-android-apps', 'categories', 'games', 'download-android-games', 'mods'].includes(activePage)) {
} else if (window.INITIAL_GAME_DATA && window.INITIAL_GAME_DATA.id) {
if (window.INITIAL_GAME_DATA.description || (Array.isArray(window.INITIAL_GAME_DATA.screenshots) && window.INITIAL_GAME_DATA.screenshots.length)) {
window.INITIAL_GAME_DATA._hydrated = true;
}
allGames.push(window.INITIAL_GAME_DATA);
window.openGameDetails(window.INITIAL_GAME_DATA.id, true);
}
init();
(function startFloatingNotifications() { const el = document.getElementById('floating-notif'); if (el) el.style.display = 'none'; })();