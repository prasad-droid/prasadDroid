/* ==========================================================================
   ai-build.js — "AI designing the site live" enhancement layer
   --------------------------------------------------------------------------
   Progressive enhancement only. It manipulates the REAL DOM that is already
   in index.html (no content is invented, nothing is hidden without JS).
   If this file fails to load, is blocked, or the visitor prefers reduced
   motion, the portfolio renders exactly as before.

   CSP notes:
   - Loaded as an external same-origin script ('self').
   - Uses CSSOM (element.style.setProperty / .left = ...) for positioning,
     never setAttribute('style', ...) and never injects <style> tags.
   ========================================================================== */
(function () {
    'use strict';

    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }
    if (window.__AI_BUILD_LOADED__) {
        return;
    }
    window.__AI_BUILD_LOADED__ = true;

    var doc = document;
    var root = doc.documentElement;

    var motionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    var reduceMotion = !!(motionQuery && motionQuery.matches);

    var mobileQuery = window.matchMedia
        ? window.matchMedia('(max-width: 767px)')
        : null;
    var isMobile = mobileQuery
        ? mobileQuery.matches
        : window.innerWidth < 768;

    /* Respect reduced motion: do absolutely nothing. */
    if (reduceMotion) {
        return;
    }

    function getProfileName() {
        if (window.SITE_CONTENT && window.SITE_CONTENT.profile && window.SITE_CONTENT.profile.name) {
            return window.SITE_CONTENT.profile.name;
        }
        if (window.SITE_DATA && window.SITE_DATA.profile && window.SITE_DATA.profile.name) {
            return window.SITE_DATA.profile.name;
        }
        return 'portfolio';
    }

    function theme() {
        return (root.getAttribute('data-theme') || 'light');
    }

    function delay(ms) {
        return new Promise(function (resolve) {
            window.setTimeout(resolve, ms);
        });
    }

    /* ----------------------------------------------------------------------
       Build steps. Each step targets a real section that already exists in the
       page. Steps whose target is absent are filtered out so the same engine
       works across Home, About, Projects and Contact.
       ---------------------------------------------------------------------- */
    var ALL_STEPS = [
        {
            key: 'canvas',
            label: 'Canvas',
            target: null,
            select: null,
            action: 'Initialising design canvas',
            code: '// building ' + getProfileName()
        },
        {
            key: 'hero',
            label: 'Hero Container',
            target: '#home, #page-hero',
            select: '#home .hero-content, #page-hero .page-hero-inner',
            action: 'Creating hero layout',
            code: '<section class="page-hero">',
            resize: '#home .hero-content, #page-hero .page-hero-inner'
        },
        {
            key: 'type',
            label: 'Typography',
            target: '#home, #page-hero',
            select: '#home .hero-content, #page-hero .page-hero-inner',
            action: 'Adjusting typography scale',
            code: '--font-display: "Poppins", sans-serif;'
        },
        {
            key: 'about',
            label: 'About Section',
            target: '#about',
            select: '#about .about-container',
            action: 'Building about section',
            code: '<section id="about">...</section>',
            build: '#about'
        },
        {
            key: 'experience',
            label: 'Work Timeline',
            target: '#experience',
            select: '#experience .timeline',
            action: 'Building work timeline',
            code: '<section id="experience">...</section>',
            build: '#experience'
        },
        {
            key: 'featured',
            label: 'Featured Work',
            target: '#featured',
            select: '#featured .projects-grid',
            action: 'Rendering featured projects',
            code: '<section id="featured" class="projects">...</section>',
            build: '#featured'
        },
        {
            key: 'projects',
            label: 'Project Grid',
            target: '#projects',
            select: '#projects .projects-grid',
            action: 'Rendering project cards',
            code: '.projects-grid { display: grid; gap: 2rem; }',
            build: '#projects'
        },
        {
            key: 'skills',
            label: 'Skills Grid',
            target: '#skills',
            select: '#skills .skills',
            action: 'Laying out skills',
            code: 'grid-template-columns: repeat(auto-fit, 1fr);',
            build: '#skills'
        },
        {
            key: 'services',
            label: 'Service Cards',
            target: '#services',
            select: '#services .services-grid',
            action: 'Defining service packages',
            code: '<section id="services">...</section>',
            build: '#services'
        },
        {
            key: 'testimonials',
            label: 'Testimonials',
            target: '#testimonials',
            select: '#testimonials .testimonials-grid',
            action: 'Adding client feedback',
            code: '<section id="testimonials">...</section>',
            build: '#testimonials'
        },
        {
            key: 'policy',
            label: 'Policy Content',
            target: '#privacy, #terms',
            select: '#privacy .policy-body, #terms .policy-body',
            action: 'Laying out policy sections',
            code: '<section class="policy">...</section>',
            build: '#privacy, #terms'
        },
        {
            key: 'contact',
            label: 'Contact Panel',
            target: '#contact',
            select: '#contact .contact-container',
            action: 'Wiring contact section',
            code: '<section id="contact" class="contact">...</section>',
            build: '#contact'
        },
        {
            key: 'export',
            label: 'Responsive',
            target: null,
            select: null,
            action: 'Optimising responsive layout',
            code: '@media (max-width: 768px) { ... }'
        }
    ];
    var steps = ALL_STEPS.slice();

    /* Key-based lookup so adding a step can never silently break the order. */
    var stepIndex = {};
    function buildStepIndex() {
        stepIndex = {};
        steps.forEach(function (step, index) {
            stepIndex[step.key] = index;
        });
    }
    buildStepIndex();
    function idx(key) {
        return stepIndex[key];
    }
    function selectSteps() {
        steps = ALL_STEPS.filter(function (step) {
            return !step.target || !!doc.querySelector(step.target);
        });
        buildStepIndex();
    }

    var chrome = {};
    var played = {};
    var started = false;
    var finished = false;
    var initialReady = false;
    var initialReadyQueue = [];
    var queue = Promise.resolve();
    var observer = null;
    var noScrollTimer = null;
    /* Incremented by skip/replay. Any promise continuation that captured an
       older value must not enqueue work into the new pass. */
    var passId = 0;

    var cx = window.innerWidth * 0.5;
    var cy = window.innerHeight * 0.5;

    /* ----------------------------------------------------------------------
       Tiny DOM helper
       ---------------------------------------------------------------------- */
    function mk(tag, className, parent) {
        var node = doc.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (parent) {
            parent.appendChild(node);
        }
        return node;
    }

    var CURSOR_SVG =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M4 2l14 8-6.2 1.4L15 20l-2.6 1.2-3.2-8.6L4 17z"/>' +
        '</svg>';

    /* ----------------------------------------------------------------------
       Chrome (cursor, ghost, selection, panels, controls)
       ---------------------------------------------------------------------- */
    function buildChrome() {
        if (!isMobile) {
            chrome.cursor = mk('div', 'ai-cursor is-on', doc.body);
            chrome.cursor.setAttribute('aria-hidden', 'true');
            chrome.cursor.innerHTML = CURSOR_SVG;

            chrome.trail = mk('div', 'ai-trail is-on', doc.body);
            chrome.trail.setAttribute('aria-hidden', 'true');

            chrome.ghost = mk('div', 'ai-ghost', doc.body);
            chrome.ghost.setAttribute('aria-hidden', 'true');
            chrome.ghost.innerHTML = CURSOR_SVG;

            chrome.sel = mk('div', 'ai-selection', doc.body);
            chrome.sel.setAttribute('aria-hidden', 'true');
            chrome.selLabel = mk('span', 'ai-selection-label', chrome.sel);
            chrome.selLabel.textContent = 'Element';
            chrome.dim = mk('span', 'ai-dim', chrome.sel);
            chrome.dim.textContent = '';

            ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(function (h) {
                var handle = mk('span', 'ai-handle', chrome.sel);
                handle.setAttribute('data-h', h);
            });
        }

        /* The build controls were developer-facing ("Skip build" / "Replay
           build") and leaked the animation machinery to visitors. The reveal
           still has finite durations and safety timers, so no control is
           needed to escape it. */

        positionCursor(cx, cy);

        window.requestAnimationFrame(function () {
            if (finished) {
                return;
            }
            if (chrome.act) {
                chrome.act.classList.add('is-on');
            }
            if (chrome.code) {
                chrome.code.classList.add('is-on');
            }
        });
    }

    /* ----------------------------------------------------------------------
       Cursor movement
       ---------------------------------------------------------------------- */
    function positionCursor(x, y) {
        cx = x;
        cy = y;
        if (chrome.cursor) {
            chrome.cursor.style.transform =
                'translate3d(' + (x - 2) + 'px,' + (y - 2) + 'px,0)';
        }
        if (chrome.trail) {
            chrome.trail.style.transform =
                'translate3d(' + (x - 6) + 'px,' + (y - 6) + 'px,0)';
        }
    }

    function tweenCursor(x, y, duration) {
        return new Promise(function (resolve) {
            var sx = cx;
            var sy = cy;
            var t0 = window.performance.now();
            var done = false;
            var safety = null;

            function finish() {
                if (done) {
                    return;
                }
                done = true;
                if (safety) {
                    window.clearTimeout(safety);
                }
                positionCursor(x, y);
                resolve();
            }

            if (!duration || reduceMotion) {
                positionCursor(x, y);
                done = true;
                resolve();
                return;
            }

            /* If rAF is throttled (background tab), never leave a step
               stuck "active": snap to target after the budget. */
            safety = window.setTimeout(finish, duration + 500);

            function frame(t) {
                var k = Math.min(1, (t - t0) / duration);
                var e = 1 - Math.pow(1 - k, 3);
                positionCursor(sx + (x - sx) * e, sy + (y - sy) * e);
                if (k < 1) {
                    window.requestAnimationFrame(frame);
                } else {
                    finish();
                }
            }

            window.requestAnimationFrame(frame);
        });
    }

    function pointFor(element) {
        var r = element.getBoundingClientRect();
        var x = r.left + Math.min(r.width * 0.5, 260);
        var y = r.top + Math.min(r.height * 0.4, 140);
        x = Math.max(40, Math.min(window.innerWidth - 40, x));
        y = Math.max(90, Math.min(window.innerHeight - 60, y));
        return { x: x, y: y };
    }

    /* Used on mobile (no cursor) and for the footer: the build still needs a
       believable point of origin for cards and chips. */
    function centerOf(element) {
        if (!element) { return null; }
        var r = element.getBoundingClientRect();
        var x = r.left + r.width * 0.5;
        var y = r.top + Math.min(r.height * 0.5, 180);
        x = Math.max(40, Math.min(window.innerWidth - 40, x));
        y = Math.max(90, Math.min(window.innerHeight - 60, y));
        return { x: x, y: y };
    }

    /* Cursor is shown only while a design step is running. */
    var cursorToken = 0;

    function showCursor() {
        cursorToken += 1;
        if (chrome.cursor) { chrome.cursor.classList.add('is-on'); }
        if (chrome.trail) { chrome.trail.classList.add('is-on'); }
    }

    function hideCursorNow() {
        if (chrome.cursor) { chrome.cursor.classList.remove('is-on'); }
        if (chrome.trail) { chrome.trail.classList.remove('is-on'); }
    }

    function hideCursorSoon(wait) {
        cursorToken += 1;
        var token = cursorToken;
        window.setTimeout(function () {
            if (token === cursorToken) {
                hideCursorNow();
            }
        }, wait || 420);
    }

    /* ----------------------------------------------------------------------
       Selection overlay
       ---------------------------------------------------------------------- */
    function updateSelectionBox(element) {
        if (!chrome.sel || !chrome.sel.classList.contains('is-on') || !element) {
            return;
        }
        var r = element.getBoundingClientRect();
        var left = Math.max(2, r.left);
        var top = Math.max(2, r.top);
        var right = Math.min(window.innerWidth - 2, r.right);
        var bottom = Math.min(window.innerHeight - 2, r.bottom);
        if (right <= left || bottom <= top) {
            return;
        }
        chrome.sel.style.left = left + 'px';
        chrome.sel.style.top = top + 'px';
        chrome.sel.style.width = (right - left) + 'px';
        chrome.sel.style.height = (bottom - top) + 'px';
        if (chrome.dim) {
            chrome.dim.textContent =
                Math.round(r.width) + ' \u00D7 ' + Math.round(r.height);
        }
    }

    function showSelection(element, label) {
        if (finished || !chrome.sel || !element) {
            return;
        }
        var r = element.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) {
            return;
        }
        if (chrome.selLabel) {
            chrome.selLabel.textContent = label || 'Element';
        }
        chrome.sel.classList.add('is-on');
        updateSelectionBox(element);
    }

    function hideSelection() {
        if (chrome.sel) {
            chrome.sel.classList.remove('is-on');
        }
    }

    /* ----------------------------------------------------------------------
       Activity + code
       ---------------------------------------------------------------------- */
    function setStepState(index, state) {
        var step = steps[index];
        if (step && step._li) {
            step._li.setAttribute('data-state', state);
        }
    }

    function streamCode(text) {
        if (!chrome.codeOut) {
            return;
        }
        var line = doc.createElement('span');
        line.className = 'ai-line';
        line.textContent = text;
        chrome.codeOut.appendChild(line);

        while (chrome.codeOut.children.length > 7) {
            chrome.codeOut.removeChild(chrome.codeOut.firstChild);
        }
        if (chrome.codePre) {
            chrome.codePre.scrollTop = chrome.codePre.scrollHeight;
        }
    }

    /* ----------------------------------------------------------------------
       Element-level reveal — crawler-safe by design
       ----------------------------------------------------------------------
       The stylesheet has no pre-hide rule that applies on its own. These
       animations are created only in JavaScript, have a finite duration, use
       fill:'backwards' (so no inline style survives the animation) and a safety
       timer finishes them even on a throttled tab. That means:
         - with JS disabled/blocked, nothing is ever hidden;
         - a crawler that does not scroll never sees a pre-hidden section;
         - after the reveal there is no residual opacity:0 anywhere.
       ---------------------------------------------------------------------- */
    var BLOCK_SELECTOR = [
        'h1', 'h2', 'h3', 'h4',
        'p', 'dt', 'dd',
        '.section-title', '.btn', '.filter-btn', '.filter-status',
        '.project-card', '.timeline-item', '.skill-group',
        '.form-group', '.form-privacy', '.social-links li', '.contact-info li',
        '.about-facts > div', '.mapbox', '.map-caption',
        '.footer-cta', '.footer-links li',
        '.service-card', '.testimonial-card', '.placeholder-block',
        '.policy-section', 'blockquote',
        '.logo', '.nav-links li', '.theme-toggle', '.accent-picker'
    ].join(',');

    var ALWAYS_SELECTOR = 'img, .skill-tag, .contact-icon';

    var animGeneration = 0;
    var runningAnims = [];
    var intentArmed = false;
    var ignoreIntent = false;
    var typewriters = [];

    function isVisibleElement(element) {
        if (!element || !element.getClientRects) {
            return false;
        }
        if (element.closest && element.closest('.form-hp')) {
            return false;
        }
        var rects = element.getClientRects();
        return !!(rects && rects.length);
    }

    function collectAnimatedElements(section) {
        var blocks = Array.prototype.slice.call(
            section.querySelectorAll(BLOCK_SELECTOR)
        ).filter(function (element) {
            if (element.classList.contains('reveal')) {
                return false;
            }
            var parent = element.parentElement;
            while (parent && parent !== section) {
                if (parent.matches && parent.matches(BLOCK_SELECTOR)) {
                    return false;
                }
                parent = parent.parentElement;
            }
            return true;
        });

        var always = Array.prototype.slice.call(
            section.querySelectorAll(ALWAYS_SELECTOR)
        );

        var seen = [];
        return blocks.concat(always).filter(function (element) {
            if (seen.indexOf(element) !== -1) {
                return false;
            }
            seen.push(element);
            return isVisibleElement(element);
        }).sort(function (a, b) {
            return (a.compareDocumentPosition(b) & 4) ? -1 : 1;
        });
    }

    /* ----------------------------------------------------------------------
       Pre-show state
       ----------------------------------------------------------------------
       Nothing is hidden by the stylesheet on its own. The `ai-pending` class
       is added only at runtime while the opaque preloader covers the page, or
       for a replay the visitor asked for. The preloader is dismissed only
       after sections are armed, so the animation can run before content is
       visible. A no-scroll fallback and per-section safety timers release
       anything that never reaches its build step.
       ---------------------------------------------------------------------- */

    var PENDING_CLASS = 'ai-pending';
    var SECTION_SAFETY_MS = 7000;

    function delayFor(order) {
        return Math.min(80 + order * 55, 540);
    }

    function knownSections() {
        var list = [];
        var header = doc.querySelector('header');
        var hero = doc.querySelector('#home, #page-hero');
        if (header) { list.push(header); }
        if (hero) { list.push(hero); }
        Object.keys(sectionSteps).forEach(function (id) {
            var element = doc.getElementById(id);
            if (element) { list.push(element); }
        });
        var footer = doc.querySelector('footer');
        if (footer) { list.push(footer); }
        return list;
    }

    function clearSectionTimer(section) {
        if (section && section.__aiSafeTimer) {
            window.clearTimeout(section.__aiSafeTimer);
            section.__aiSafeTimer = null;
        }
    }

    function startSectionSafety(section) {
        if (!section || !section.__aiPending || section.__aiSafeTimer) {
            return;
        }
        section.__aiSafeTimer = window.setTimeout(function () {
            if (!section.__aiPending) { return; }
            /* Last line of defence: a stalled queue never leaves a visible
               section blank. */
            releasePending(section);
            section.__aiGeneration = animGeneration;
        }, SECTION_SAFETY_MS);
    }

    function releasePending(section) {
        if (!section) { return; }
        var elements = section.__aiElements || [];
        elements.forEach(function (element) {
            element.classList.remove(PENDING_CLASS);
        });
        Array.prototype.forEach.call(
            section.querySelectorAll('.' + PENDING_CLASS),
            function (element) { element.classList.remove(PENDING_CLASS); }
        );
        section.__aiElements = null;
        section.__aiPending = false;
        clearSectionTimer(section);
    }

    function armSection(section, force) {
        if (!section || reduceMotion) { return false; }
        if (section.__aiPending) { return true; }
        if (section.__aiGeneration === animGeneration) { return false; }
        if (!force) {
            var rect = section.getBoundingClientRect();
            /* Hide only what is completely below the viewport. A partially
               visible section is already being looked at and must not blink. */
            if (rect.top < window.innerHeight * 0.98) { return false; }
        }

        var elements = collectAnimatedElements(section);
        if (!elements.length) { return false; }

        elements.forEach(function (element) {
            element.classList.add(PENDING_CLASS);
        });
        section.__aiPending = true;
        section.__aiElements = elements;

        clearSectionTimer(section);
        /* Start the safety timer only when the section is actually in view, so
           offscreen sections stay hidden until the visitor reaches them. */
        if (force) {
            var box = section.getBoundingClientRect();
            if (box.top < window.innerHeight && box.bottom > 0) {
                startSectionSafety(section);
            }
        }

        return true;
    }

    function armEverySection() {
        knownSections().forEach(function (section) {
            armSection(section, true);
        });
    }

    function clearNoScrollFallback() {
        if (noScrollTimer) {
            window.clearTimeout(noScrollTimer);
            noScrollTimer = null;
        }
    }

    function startNoScrollFallback() {
        clearNoScrollFallback();
        noScrollTimer = window.setTimeout(function () {
            noScrollTimer = null;
            if (finished || intentArmed) { return; }
            revealAllPending();
        }, 9000);
    }

    /* Mark the first real scroll intent so the no-scroll fallback does not
       reveal content while the visitor is actively moving through the page. */
    function installScrollIntent() {
        function onIntent() {
            if (ignoreIntent || intentArmed) { return; }
            intentArmed = true;
            clearNoScrollFallback();
        }

        ['wheel', 'touchstart', 'touchmove', 'scroll'].forEach(function (type) {
            window.addEventListener(type, onIntent, { passive: true });
        });

        window.addEventListener('keydown', function (event) {
            var key = event.key;
            if (key === ' ' || key === 'Spacebar' || key === 'PageDown' ||
                key === 'PageUp' || key === 'ArrowDown' || key === 'ArrowUp' ||
                key === 'End' || key === 'Home') {
                onIntent();
            }
        }, { passive: true });

        window.addEventListener('click', function (event) {
            var node = event.target;
            var anchor = node && node.closest
                ? node.closest('a[href^="#"]')
                : null;
            if (anchor) {
                onIntent();
            }
        }, true);
    }

    function revealAllPending() {
        Array.prototype.forEach.call(
            doc.querySelectorAll('.' + PENDING_CLASS),
            function (element) { element.classList.remove(PENDING_CLASS); }
        );
        Array.prototype.forEach.call(
            doc.querySelectorAll('.ai-building'),
            function (element) { element.classList.remove('ai-building'); }
        );
        knownSections().forEach(function (section) {
            clearSectionTimer(section);
            if (section.__aiPending) {
                section.__aiPending = false;
                section.__aiElements = null;
                section.__aiGeneration = animGeneration;
            }
        });
        hideTypeCarets();
    }

    /* ----------------------------------------------------------------------
       Typewriter: short, text-only elements get one span per character. The
       spans are real inline text (crawlers, selection and screen readers keep
       the same characters); only their opacity changes. Long or markup-bearing
       text uses a stepped clip wipe below instead, so a paragraph does not
       create hundreds of animated nodes.
       ---------------------------------------------------------------------- */

    function isTextElement(element) {
        if (!element) { return false; }
        if (/^(H1|H2|H3|H4|H5|H6|P|DT|DD|BLOCKQUOTE)$/.test(element.tagName)) {
            return true;
        }
        return element.classList.contains('logo') ||
            element.classList.contains('section-title') ||
            element.classList.contains('filter-status');
    }

    function canTypewrite(element) {
        if (!element) { return false; }
        if (element.__aiTyped) { return true; }
        if (element.children && element.children.length) { return false; }
        var text = element.textContent || '';
        var trimmed = text.trim();
        if (!trimmed || trimmed.length > 84) { return false; }
        /* Markup-bearing blocks (for example a heading with a gradient <span>)
           go down the clip-wipe path. */
        if (/[\r\n]/.test(text)) { return false; }
        return isTextElement(element);
    }

    function hideTypeCarets() {
        typewriters.forEach(function (element) {
            if (element.__aiCaretTimer) {
                window.clearTimeout(element.__aiCaretTimer);
                element.__aiCaretTimer = null;
            }
            if (element.__aiCaret) {
                element.__aiCaret.style.visibility = 'hidden';
            }
        });
    }

    function typewriteElement(element, order) {
        var base = delayFor(order);
        var spans = element.__aiSpans;
        var caret = element.__aiCaret;

        if (!spans || !spans.length) {
            var text = element.textContent || '';
            element.textContent = '';

            var fragment = doc.createDocumentFragment();
            spans = [];
            for (var i = 0; i < text.length; i += 1) {
                var span = doc.createElement('span');
                span.className = 'ai-type-char';
                span.textContent = text.charAt(i);
                fragment.appendChild(span);
                spans.push(span);
            }
            caret = doc.createElement('span');
            caret.className = 'ai-type-caret';
            caret.setAttribute('aria-hidden', 'true');
            fragment.appendChild(caret);
            element.appendChild(fragment);

            element.__aiSpans = spans;
            element.__aiCaret = caret;
            element.__aiTyped = true;
            typewriters.push(element);
        }

        if (element.__aiCaretTimer) {
            window.clearTimeout(element.__aiCaretTimer);
            element.__aiCaretTimer = null;
        }
        if (caret) {
            caret.style.visibility = '';
        }

        var stagger = spans.length > 40 ? 12 : 18;
        var made = [];
        spans.forEach(function (span, index) {
            if (span.__aiAnimation) {
                try { span.__aiAnimation.cancel(); } catch (err) { /* ignore */ }
            }
            var animation = span.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                {
                    duration: 1,
                    delay: base + index * stagger,
                    easing: 'linear',
                    fill: 'backwards'
                }
            );
            span.__aiAnimation = animation;
            made.push(animation);
        });

        /* The caret keeps its 2px of layout after typing so the last line
           cannot reflow, but stops blinking. */
        element.__aiCaretTimer = window.setTimeout(function () {
            if (caret) { caret.style.visibility = 'hidden'; }
        }, base + (spans.length - 1) * stagger + 80);

        return made;
    }

    /* ----------------------------------------------------------------------
       Animation builders
       ---------------------------------------------------------------------- */

    function safeAnimation(element, order) {
        var frames;
        if (element.tagName === 'IMG') {
            frames = [
                { transform: 'scale(1.04)' },
                { transform: 'scale(1)' }
            ];
        } else {
            frames = [
                { transform: 'translate3d(0, 14px, 0)' },
                { transform: 'translate3d(0, 0, 0)' }
            ];
        }
        return element.animate(frames, {
            duration: 520,
            delay: delayFor(order),
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards'
        });
    }

    function imageAnimation(element, order) {
        /* Reveal top-to-bottom, as if the image were still loading. */
        return element.animate([
            {
                clipPath: 'inset(0 0 100% 0)',
                opacity: 0.3,
                transform: 'scale(1.035)'
            },
            {
                clipPath: 'inset(0 0 0 0)',
                opacity: 1,
                transform: 'scale(1)'
            }
        ], {
            duration: 720,
            delay: delayFor(order),
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards'
        });
    }

    function textWipeAnimation(element, order, length) {
        var steps = Math.max(8, Math.min(26, Math.round(length / 3)));
        return element.animate([
            { clipPath: 'inset(0 100% 0 0)' },
            { clipPath: 'inset(0 0 0 0)' }
        ], {
            duration: Math.min(1200, 520 + length * 3),
            delay: delayFor(order),
            easing: 'steps(' + steps + ', end)',
            fill: 'backwards'
        });
    }

    function popAnimation(element, order, origin) {
        var rect = element.getBoundingClientRect();
        var dx = 0;
        var dy = 0;

        if (origin && rect.width && rect.height) {
            dx = origin.x - (rect.left + rect.width * 0.5);
            dy = origin.y - (rect.top + rect.height * 0.5);
            dx = Math.max(-520, Math.min(520, dx));
            dy = Math.max(-520, Math.min(520, dy));
        }

        var isChip = element.classList.contains('skill-tag') ||
            element.classList.contains('filter-btn') ||
            element.classList.contains('btn') ||
            element.classList.contains('contact-icon') ||
            element.tagName === 'LI';
        var isCard = element.classList.contains('project-card') ||
            element.classList.contains('timeline-item') ||
            element.classList.contains('skill-group');

        var scale = isChip ? 0.34 : (isCard ? 0.62 : 0.5);
        var rotate = isChip
            ? (dx < 0 ? -5 : 5)
            : (isCard ? (dx < 0 ? -1.2 : 1.2) : 0);
        var duration = isChip ? 470 : (isCard ? 680 : 600);

        return element.animate([
            {
                opacity: 0,
                transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' +
                    scale + ') rotate(' + rotate + 'deg)'
            },
            {
                opacity: 1,
                transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)'
            }
        ], {
            duration: duration,
            delay: delayFor(order),
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards'
        });
    }

    function trackAnimation(animation) {
        if (!animation) { return; }
        runningAnims.push(animation);
        animation.onfinish = function () {
            var at = runningAnims.indexOf(animation);
            if (at !== -1) {
                runningAnims.splice(at, 1);
            }
        };
    }

    function animateElement(element, order, safe, origin) {
        if (!element || typeof element.animate !== 'function') {
            return null;
        }
        try {
            if (safe) {
                return safeAnimation(element, order);
            }
            if (element.tagName === 'IMG') {
                return imageAnimation(element, order);
            }
            if (canTypewrite(element)) {
                return typewriteElement(element, order);
            }
            if (isTextElement(element)) {
                var text = (element.textContent || '').trim();
                if (!text) { return null; }
                return textWipeAnimation(element, order, text.length);
            }
            return popAnimation(element, order, origin);
        } catch (err) {
            return null;
        }
    }

    function revealSection(section, origin, safe) {
        if (!section || reduceMotion) {
            return;
        }
        if (section.__aiGeneration === animGeneration) {
            return;
        }
        section.__aiGeneration = animGeneration;

        var wasPending = !!section.__aiPending;
        var elements = section.__aiElements || collectAnimatedElements(section);
        if (!elements.length) {
            if (wasPending) { releasePending(section); }
            return;
        }

        /* A section that was never pre-hidden is already painted; fall back to
           the transform-only reveal so it cannot blink out and back in. */
        var effectiveSafe = !!safe || !wasPending;
        var made = [];

        elements.forEach(function (element, index) {
            var animation = animateElement(element, index, effectiveSafe, origin);
            if (!animation) { return; }
            if (Array.isArray(animation)) {
                animation.forEach(function (item) { made.push(item); });
            } else {
                made.push(animation);
            }
        });

        /* Every element above now holds its hidden first frame
           (fill:'backwards'). Only now is it safe to drop the pre-show class. */
        if (wasPending) {
            releasePending(section);
        } else {
            clearSectionTimer(section);
        }

        made.forEach(trackAnimation);

        /* Safety net: finish every reveal even if rAF/animations are throttled,
           so content can never be left faded out. */
        if (made.length) {
            window.setTimeout(function () {
                made.forEach(function (animation) {
                    try {
                        if (animation.playState === 'running' ||
                            animation.playState === 'pending') {
                            animation.finish();
                        }
                    } catch (err) {
                        /* ignore */
                    }
                });
            }, 2400);
        }
    }

    function settleAnimations() {
        while (runningAnims.length) {
            var animation = runningAnims.pop();
            try {
                if (animation.playState === 'running' || animation.playState === 'pending') {
                    animation.finish();
                }
            } catch (err) {
                /* ignore */
            }
        }
    }

    /* ----------------------------------------------------------------------
       Visual micro-actions on real elements
       ---------------------------------------------------------------------- */
    function shimmer(selector, duration) {
        var element = selector ? doc.querySelector(selector) : null;
        if (!element) {
            return Promise.resolve();
        }
        var activePass = passId;
        element.classList.add('ai-building');
        return new Promise(function (resolve) {
            window.setTimeout(function () {
                if (activePass === passId) {
                    element.classList.remove('ai-building');
                }
                resolve();
            }, duration || 560);
        });
    }

    function pulseResize(selector, measureElement) {
        var element = selector ? doc.querySelector(selector) : null;
        if (!element) {
            return Promise.resolve();
        }

        var start = NaN;
        try {
            start = parseFloat(window.getComputedStyle(element).maxWidth);
        } catch (err) {
            start = NaN;
        }
        if (!isFinite(start) || start <= 0) {
            start = element.getBoundingClientRect().width;
        }
        if (!isFinite(start) || start <= 0) {
            return Promise.resolve();
        }

        var end = Math.max(260, start - Math.min(90, start * 0.16));
        var t0 = window.performance.now();
        var duration = 640;
        var activePass = passId;

        return new Promise(function (resolve) {
            var done = false;
            var safety = null;

            function finish() {
                if (done) {
                    return;
                }
                done = true;
                if (safety) {
                    window.clearTimeout(safety);
                }
                element.style.maxWidth = '';
                updateSelectionBox(measureElement || element);
                resolve();
            }

            /* rAF-throttle safety: restore layout and move on. */
            safety = window.setTimeout(finish, duration + 500);

            function frame(t) {
                if (finished || activePass !== passId) {
                    finish();
                    return;
                }
                var k = Math.min(1, (t - t0) / duration);
                var e = k < 0.5
                    ? 2 * k * k
                    : 1 - Math.pow(-2 * k + 2, 2) / 2;
                var value = start + (end - start) * e;

                /* Real layout change via CSSOM (CSP-safe). */
                element.style.maxWidth = value + 'px';
                updateSelectionBox(measureElement || element);

                if (k < 1) {
                    window.requestAnimationFrame(frame);
                } else {
                    finish();
                }
            }
            window.requestAnimationFrame(frame);
        });
    }

    function ghostLay(selector) {
        var element = selector ? doc.querySelector(selector) : null;
        if (!chrome.ghost || !element) {
            return Promise.resolve();
        }
        var r = element.getBoundingClientRect();
        var x = Math.max(30, Math.min(window.innerWidth - 40, r.left + r.width * 0.72));
        var y = Math.max(80, Math.min(window.innerHeight - 40, r.top + 40));

        chrome.ghost.style.opacity = '1';
        chrome.ghost.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';

        var activePass = passId;
        return new Promise(function (resolve) {
            window.setTimeout(function () {
                if (activePass === passId) {
                    chrome.ghost.style.opacity = '0';
                }
                resolve();
            }, 540);
        });
    }

    /* ----------------------------------------------------------------------
       Step runner
       ---------------------------------------------------------------------- */
    function playStep(index, pass) {
        return new Promise(function (resolve) {
            var step = steps[index];
            if (finished || (pass != null && pass !== passId) || !step || played[step.key]) {
                resolve();
                return;
            }
            played[step.key] = true;

            function current() {
                return !finished && (pass == null || pass === passId);
            }

            setStepState(index, 'active');
            streamCode(step.code);

            var selectEl = step.select ? doc.querySelector(step.select) : null;
            var targetEl = step.target ? doc.querySelector(step.target) : null;

            /* The visitor has already scrolled past this section: build it
               now instead of spending cursor time on it. If only a sliver is
               still visible at the top of the viewport, use the safe
               transform-only reveal so that sliver cannot pop or blink; the
               rest of the section is offscreen anyway. This keeps the queue
               responsive when someone jumps several sections at once. */
            if (targetEl) {
                var targetRect = targetEl.getBoundingClientRect();
                var vh = window.innerHeight;
                if (targetRect.bottom < vh * 0.4) {
                    var partlyVisible = targetRect.bottom > 0;
                    revealSection(targetEl, null, partlyVisible);
                    hideSelection();
                    setStepState(index, 'done');
                    resolve();
                    return;
                }
                /* Fast scroll: if the user is already well into this section
                   before its queued step runs, skip cursor travel to avoid
                   blank/late reveals. Only for post-initial scroll steps. */
                if (initialReady && intentArmed && targetRect.top < vh * 0.45 && targetRect.bottom > vh * 0.1) {
                    revealSection(targetEl, null, true);
                    hideSelection();
                    setStepState(index, 'done');
                    resolve();
                    return;
                }
            }

            /* Light mode (mobile): no cursor, just build shimmer. */
            if (isMobile || !chrome.cursor) {
                if (targetEl) {
                    revealSection(targetEl, centerOf(targetEl), false);
                }
                var lightBuild = step.build
                    ? shimmer(step.build, 520)
                    : Promise.resolve();
                lightBuild.then(function () {
                    if (!current()) {
                        resolve();
                        return;
                    }
                    setStepState(index, 'done');
                    resolve();
                }).catch(function () {
                    if (!current()) {
                        resolve();
                        return;
                    }
                    setStepState(index, 'done');
                    resolve();
                });
                return;
            }

            var anchor = selectEl || targetEl;
            if (!anchor) {
                setStepState(index, 'done');
                resolve();
                return;
            }

            var point = pointFor(anchor);
            showCursor();

            tweenCursor(point.x, point.y, 620).then(function () {
                /* Skip/finish/replay may have landed while the cursor was
                   travelling. Do not resurrect the overlay, touch the current
                   pass's step state, or run a pulse afterwards. */
                if (!current()) {
                    resolve();
                    return;
                }
                try {
                    showSelection(selectEl || targetEl, step.label);
                } catch (err) {
                    /* ignore */
                }

                /* Reveal only after the cursor arrives, so cards and chips are
                   born from its position. */
                if (targetEl) {
                    revealSection(targetEl, { x: point.x, y: point.y }, false);
                }

                var work = [];

                if (step.build) {
                    work.push(ghostLay(step.build));
                }
                if (step.resize) {
                    work.push(pulseResize(step.resize, selectEl));
                }

                Promise.all(work).then(function () {
                    if (!current()) {
                        resolve();
                        return;
                    }
                    var build = step.build
                        ? shimmer(step.build, 480)
                        : Promise.resolve();

                    build.then(function () {
                        if (!current()) {
                            resolve();
                            return;
                        }
                        hideSelection();
                        hideCursorSoon();
                        setStepState(index, 'done');
                        resolve();
                    }).catch(function () {
                        if (!current()) {
                            resolve();
                            return;
                        }
                        hideSelection();
                        hideCursorSoon();
                        setStepState(index, 'done');
                        resolve();
                    });
                }).catch(function () {
                    if (!current()) {
                        resolve();
                        return;
                    }
                    hideSelection();
                    hideCursorSoon();
                    setStepState(index, 'done');
                    resolve();
                });
            });
        });
    }

    /* Serialise steps so overlapping scroll events cannot fight over the
       single cursor / selection overlay. */
    function enqueue(index, pass) {
        if (pass != null && pass !== passId) {
            return queue;
        }
        queue = queue.then(function () {
            if (pass != null && pass !== passId) {
                return;
            }
            return playStep(index, pass);
        });
        return queue;
    }

    function flushInitialReadyQueue(pass) {
        if (!initialReadyQueue.length) { return; }
        var pending = initialReadyQueue.slice();
        initialReadyQueue = [];
        pending.forEach(function (fn) {
            try { fn(pass); } catch (e) { /* ignore */ }
        });
    }

    /* ----------------------------------------------------------------------
       Initial sequence: canvas -> hero -> typography
       ---------------------------------------------------------------------- */
    function runInitial() {
        if (started || finished) {
            return Promise.resolve();
        }
        started = true;
        var pass = passId;

        /* The header was pre-hidden behind the preloader. Reveal it first so
           the chrome settles while the hero cursor travels. */
        var header = doc.querySelector('header');
        if (header) {
            revealSection(header, centerOf(header), false);
        }

        return enqueue(idx('canvas'), pass)
            .then(function () { return delay(120); })
            .then(function () { return enqueue(idx('hero'), pass); })
            .then(function () { return delay(120); })
            .then(function () { return enqueue(idx('type'), pass); })
            .then(function () {
                if (pass !== passId) {
                    return;
                }
                initialReady = true;
                flushInitialReadyQueue(pass);
                if (chrome.replay) {
                    chrome.replay.hidden = false;
                }
                /* Lighter mobile experience: the activity panel steps back
                   after the opening beat instead of covering the page. */
                if (isMobile) {
                    window.setTimeout(function () {
                        if (chrome.act) {
                            chrome.act.classList.remove('is-on');
                        }
                    }, 3200);
                }
            });
    }

    /* ----------------------------------------------------------------------
       Scroll-triggered steps for the remaining sections
       ---------------------------------------------------------------------- */
    var sectionSteps = {
        about: 'about',
        experience: 'experience',
        featured: 'featured',
        projects: 'projects',
        skills: 'skills',
        services: 'services',
        testimonials: 'testimonials',
        contact: 'contact',
        privacy: 'policy',
        terms: 'policy'
    };

    function presentSectionIds() {
        return Object.keys(sectionSteps).filter(function (id) {
            return !!doc.getElementById(id);
        });
    }

    function lastSectionId() {
        var ids = presentSectionIds();
        return ids.length ? ids[ids.length - 1] : null;
    }

    function attachObservers() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        var observerPass = passId;
        var finalId = lastSectionId();
        if (!('IntersectionObserver' in window)) {
            /* Fallback: run the remaining steps on a timer. */
            var ids = presentSectionIds();
            ids.forEach(function (id, i) {
                var key = sectionSteps[id];
                if (key == null) { return; }
                window.setTimeout(function () {
                    enqueue(idx(key), observerPass);
                }, 900 + i * 900);
            });
            window.setTimeout(function () {
                enqueue(idx('export'), observerPass).then(function () {
                    if (observerPass === passId) {
                        finish();
                    }
                });
            }, 900 + ids.length * 900);
            return;
        }

        observer = new IntersectionObserver(function (entries) {
            if (observerPass !== passId) {
                return;
            }
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }

                /* Footer is not an AI step; reveal it when it scrolls in. */
                if (entry.target.tagName === 'FOOTER') {
                    if (entry.target.__aiPending) {
                        startSectionSafety(entry.target);
                    }
                    revealSection(entry.target, centerOf(entry.target), false);
                    observer.unobserve(entry.target);
                    return;
                }

                var id = entry.target.id;
                var key = sectionSteps[id];
                if (key == null) {
                    return;
                }

                /* The section is now visible. Start its last-resort timer, so
                   a stalled queue can never leave it blank. */
                if (entry.target.__aiPending) {
                    startSectionSafety(entry.target);
                }

                /* A section that was pre-hidden stays blank until its AI step
                   plays, so the content is genuinely built from the cursor. A
                   section that was already on screen (because the visitor
                   loaded mid-page, or the viewport is very tall) is revealed
                   immediately with the safe transform-only treatment so it
                   never blinks. */
                if (!entry.target.__aiPending) {
                    revealSection(entry.target, null, true);
                }

                var index = idx(key);
                observer.unobserve(entry.target);

                var runStep = function (p) {
                    if (p !== passId) { return; }
                    if (id === finalId) {
                        enqueue(index, p)
                            .then(function () { return enqueue(idx('export'), p); })
                            .then(function () {
                                if (p === passId) {
                                    finish();
                                }
                            });
                    } else {
                        enqueue(index, p);
                    }
                };

                if (initialReady) {
                    runStep(observerPass);
                } else {
                    initialReadyQueue.push(runStep);
                }
            });
        }, { threshold: 0, rootMargin: '0px 0px -20% 0px' });

        Object.keys(sectionSteps).forEach(function (id) {
            var element = doc.getElementById(id);
            if (element) {
                observer.observe(element);
            }
        });

        var footer = doc.querySelector('footer');
        if (footer) {
            observer.observe(footer);
        }
    }

    /* ----------------------------------------------------------------------
       Finish / skip / replay
       ---------------------------------------------------------------------- */
    function finish() {
        if (finished) {
            return;
        }
        finished = true;

        /* If the visitor jumped ahead, some sections may never have had their
           step. Release them now rather than leaving them pre-hidden until the
           safety timer. */
        revealAllPending();
        intentArmed = true;
        clearNoScrollFallback();

        if (chrome.replay) {
            chrome.replay.hidden = false;
        }
        if (chrome.skip) {
            chrome.skip.hidden = true;
        }

        window.setTimeout(function () {
            if (chrome.cursor) { chrome.cursor.classList.remove('is-on'); }
            if (chrome.trail) { chrome.trail.classList.remove('is-on'); }
            if (chrome.ghost) { chrome.ghost.style.opacity = '0'; }
            if (chrome.code) { chrome.code.classList.remove('is-on'); }
            if (chrome.act) { chrome.act.classList.remove('is-on'); }
            hideSelection();
        }, 1400);
    }

    function skip() {
        /* Mark the pass complete before revealing, so anything still in the
           queue (or a cursor tween in flight) cannot re-hide or re-decorate
           the content the visitor just asked to see. */
        finished = true;
        passId += 1;
        initialReady = true;
        initialReadyQueue = [];
        steps.forEach(function (step, index) {
            played[step.key] = true;
            setStepState(index, 'done');
        });
        revealAllPending();
        intentArmed = true;
        clearNoScrollFallback();
        hideSelection();
        settleAnimations();

        if (chrome.cursor) { chrome.cursor.classList.remove('is-on'); }
        if (chrome.trail) { chrome.trail.classList.remove('is-on'); }
        if (chrome.ghost) { chrome.ghost.style.opacity = '0'; }
        if (chrome.code) { chrome.code.classList.remove('is-on'); }
        if (chrome.act) { chrome.act.classList.remove('is-on'); }
        if (chrome.replay) { chrome.replay.hidden = false; }
        if (chrome.skip) { chrome.skip.hidden = true; }
        if (observer) { observer.disconnect(); }
    }

    function replay() {
        /* Clear the previous pass before re-arming this one. */
        revealAllPending();
        played = {};
        started = false;
        finished = false;
        initialReady = false;
        initialReadyQueue = [];
        intentArmed = false;
        ignoreIntent = true;
        passId += 1;

        /* Allow every section to reveal again on the next pass. */
        settleAnimations();
        animGeneration += 1;
        clearNoScrollFallback();

        steps.forEach(function (step, index) {
            setStepState(index, 'todo');
        });

        if (chrome.codeOut) {
            chrome.codeOut.textContent = '';
        }
        if (chrome.act) { chrome.act.classList.add('is-on'); }
        if (chrome.code) { chrome.code.classList.add('is-on'); }
        showCursor();
        if (chrome.replay) { chrome.replay.hidden = true; }
        if (chrome.skip) { chrome.skip.hidden = false; }

        hideSelection();
        /* Instant reset so scroll-triggered observers re-arm at the top,
           rather than firing mid smooth-scroll. CSS scroll-behavior:smooth
           would otherwise turn this into an animation that passes every
           section on the way up. */
        var previousBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, 0);
        /* Force layout to apply the jump before restoring the stylesheet
           behaviour, then restore on the next frame. */
        void root.offsetHeight;
        window.setTimeout(function () {
            root.style.scrollBehavior = previousBehavior || '';
            ignoreIntent = false;
        }, 80);

        var replayPass = passId;
        window.setTimeout(function () {
            if (replayPass !== passId || finished) {
                return;
            }
            armEverySection();
            startNoScrollFallback();
            attachObservers();
            runInitial();
        }, 520);
    }

    /* ----------------------------------------------------------------------
       Init
       ---------------------------------------------------------------------- */
    function announceReady() {
        window.__AI_REVEALED__ = true;
        try {
            doc.dispatchEvent(new CustomEvent('ai:reveal'));
        } catch (e) {
            /* ignore */
        }
    }

    function init() {
        selectSteps();
        buildChrome();
        armEverySection();

        installScrollIntent();
        startNoScrollFallback();

        /* Keep the overlay honest if the visitor scrolls mid-step. */
        window.addEventListener('scroll', function () {
            if (!finished) {
                hideSelection();
            }
        }, { passive: true });

        /* The preloader fades as the first build step starts, so the animation
           is visible before content appears. */
        announceReady();

        var initPass = passId;
        window.setTimeout(function () {
            if (initPass !== passId || finished) {
                return;
            }
            /* Attach observers early so scroll/intersection tracking starts,
               but section build steps are gated until the hero sequence ends. */
            attachObservers();
            runInitial();
        }, 220);
    }

    /* Pre-hide every section at load while the preloader is opaque. Static
       HTML remains in the DOM for crawlers and no-JS users. */
    (function prehideAll() {
        armEverySection();
    })();

    if (doc.readyState === 'loading') {
        doc.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
