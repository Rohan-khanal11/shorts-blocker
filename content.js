// No Shorts — content script
// Runs on all YouTube pages

(function () {
    'use strict';

    // ── 1. Redirects ─────────────────────────────────────────────────────────
    function redirectIfShorts() {
        const match = location.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
        if (match) {
            const params = new URLSearchParams(location.search);
            params.set('v', match[1]);
            window.location.replace('https://www.youtube.com/watch?' + params.toString());
        }
    }

    function redirectIfPlayables() {
        if (location.pathname.startsWith('/playables')) {
            window.location.replace('https://www.youtube.com/');
        }
    }

    redirectIfShorts();
    redirectIfPlayables();

    // ── 2. CSS injection ─────────────────────────────────────────────────────
    const STYLE_ID = 'no-shorts-style';

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
      /* Shorts shelves (home, subs, search) */
      ytd-reel-shelf-renderer,
      ytd-rich-shelf-renderer[is-shorts],
      grid-shelf-view-model:has(a[href*="/shorts/"]),
      ytd-shorts,
      ytm-shorts-lockup-view-model,
      ytm-shorts-lockup-view-model-v2,
      ytd-reel-item-renderer,

      /* Any result/card/lockup that links to a Short */
      ytd-video-renderer:has(a[href*="/shorts/"]),
      ytd-rich-item-renderer:has(a[href*="/shorts/"]),
      ytd-grid-video-renderer:has(a[href*="/shorts/"]),
      ytd-compact-video-renderer:has(a[href*="/shorts/"]),
      yt-lockup-view-model:has(a[href*="/shorts/"]),
      ytd-video-renderer[is-shorts],

      /* Sidebar: Shorts button (expanded + mini) */
      ytd-guide-entry-renderer:has(a[href^="/shorts"]),
      ytd-mini-guide-entry-renderer:has(a[href^="/shorts"]),
      ytd-mini-guide-entry-renderer[aria-label="Shorts"],
      ytd-guide-entry-renderer:has(a[title="Shorts"]),

      /* Country tag next to logo */
      #country-code,

      /* Playables */
      ytd-guide-entry-renderer:has(a[href^="/playables"]),
      ytd-mini-guide-entry-renderer:has(a[href^="/playables"]),
      ytd-rich-section-renderer:has(a[href*="/playables"]),
      ytd-rich-shelf-renderer:has(a[href*="/playables"]),
      ytd-rich-item-renderer:has(a[href*="/playables"]),
      ytd-video-renderer:has(a[href*="/playables"]) {
        display: none !important;
      }
    `;
        (document.head || document.documentElement).appendChild(style);
    }

    injectStyle();

    // ── 3. JS fallback — catches anything the CSS misses ─────────────────────
    const CARD_SELECTOR = [
        'ytd-video-renderer',
        'ytd-rich-item-renderer',
        'ytd-grid-video-renderer',
        'ytd-compact-video-renderer',
        'yt-lockup-view-model',
        'ytm-shorts-lockup-view-model',
        'ytm-shorts-lockup-view-model-v2',
        'ytd-reel-item-renderer',
    ].join(',');

    const SHELF_SELECTOR = 'grid-shelf-view-model, ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts]';

    function hide(el) {
        if (el && el.style.display !== 'none') el.style.display = 'none';
    }

    function sweep() {
        // Any card linking to a Short
        document.querySelectorAll('a[href*="/shorts/"]').forEach(a => {
            if (a.closest('ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer')) return;
            hide(a.closest(CARD_SELECTOR));
        });

        // Whole shelves that contain Shorts
        document.querySelectorAll(SHELF_SELECTOR).forEach(shelf => {
            if (
                shelf.matches('ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts]') ||
                shelf.querySelector('a[href*="/shorts/"], ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2')
            ) {
                hide(shelf);
            }
        });

        // Sidebar
        document.querySelectorAll(
            'ytd-guide-entry-renderer a[href^="/shorts"], ytd-mini-guide-entry-renderer a[href^="/shorts"], ytd-mini-guide-entry-renderer[aria-label="Shorts"]'
        ).forEach(el => {
            const entry = el.matches('ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer')
                ? el
                : el.closest('ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer');
            hide(entry);
        });

        hide(document.getElementById('country-code'));
    }

    let scheduled = false;
    const observer = new MutationObserver(() => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
            scheduled = false;
            redirectIfShorts();
            redirectIfPlayables();
            sweep();
        });
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });

    // YouTube SPA navigation event
    window.addEventListener('yt-navigate-finish', () => {
        redirectIfShorts();
        redirectIfPlayables();
        sweep();
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', sweep);
    } else {
        sweep();
    }
})();
