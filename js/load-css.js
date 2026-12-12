/**
 * Promotes preloaded third-party stylesheets to active stylesheets.
 *
 * Google Fonts and Font Awesome are loaded with rel="preload" as="style", which
 * fetches them at high priority without blocking the first paint, and with a
 * <noscript> plain <link rel="stylesheet"> as the no-JS fallback.
 *
 * Flipping rel="preload" to rel="stylesheet" reuses the already-fetched
 * response, so nothing is downloaded twice.
 *
 * This lives in an external file rather than an inline onload="this.media='all'"
 * attribute on purpose: an inline handler would require 'unsafe-inline' (or a
 * brittle hash) in the Content-Security-Policy. This script is same-origin and
 * external, so a strict script-src allows it without caveats.
 *
 * It is loaded without `defer` in <head> so it runs before the body is parsed
 * and the promoted CSS applies on the first paint, i.e. no flash of unstyled
 * text.
 */
(function () {
    'use strict';

    var preloaded = document.querySelectorAll('link[rel="preload"][as="style"]');

    for (var i = 0; i < preloaded.length; i++) {
        preloaded[i].rel = 'stylesheet';
    }
})();
