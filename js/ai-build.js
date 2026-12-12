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

    var DATA = window.SITE_DATA || null;

    function theme() {
        return (root.getAttribute('data-theme') || 'light');
    }

    function delay(ms) {
        return new Promise(function (resolve) {
            window.setTimeout(resolve, ms);
        });
    }

    /* ----------------------------------------------------------------------
       Build steps. Each step targets a real section that already exists in
       index.html. `select` is the element the selection box is drawn around;
       `build` gets a brief shimmer; `resize` gets a real width pulse.
       ---------------------------------------------------------------------- */
    var steps = [
        {
            key: 'canvas',
            label: 'Canvas',
            target: null,
            select: null,
            action: 'Initialising design canvas',
            code: '// building ' + (DATA && DATA.profile ? DATA.profile.name : 'portfolio')
        },
        {
            key: 'hero',
            label: 'Hero Container',
            target: '#home',
            select: '#home .hero-content',
            action: 'Creating hero layout',
            code: '<section id="home" class="hero">',
            resize: '#home .hero-content'
        },
        {
            key: 'type',
            label: 'Typography',
            target: '#home',
            select: '#home .hero-content',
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
            key: 'contact',
            label: 'Contact Panel',
            target: '#contact',
            select: '#contact .contact-container',
            action: 'Wiring contact form',
            code: 'form.addEventListener("submit", send);',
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

    /* Key-based lookup so adding a step can never silently break the order. */
    var stepIndex = {};
    steps.forEach(function (step, index) {
        stepIndex[step.key] = index;
    });
    function idx(key) {
        return stepIndex[key];
    }

    var chrome = {};
    var played = {};
    var started = false;
    var finished = false;
    var queue = Promise.resolve();
    var observer = null;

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

            chrome.code = mk('aside', 'ai-code', doc.body);
            chrome.code.setAttribute('aria-hidden', 'true');
            var head = mk('div', 'ai-code-head', chrome.code);
            head.innerHTML = '<i></i><span>ai-build.log</span>';
            var pre = mk('pre', null, chrome.code);
            chrome.codeOut = mk('code', null, pre);
            chrome.codePre = pre;
        }

        chrome.act = mk('aside', 'ai-activity', doc.body);
        chrome.act.setAttribute('aria-hidden', 'true');
        var title = mk('h2', null, chrome.act);
        title.innerHTML = '<span class="ai-dot"></span>AI Design Engine';
        chrome.actList = mk('ul', null, chrome.act);

        steps.forEach(function (step) {
            var li = mk('li', null, chrome.actList);
            li.setAttribute('data-state', 'todo');
            mk('span', 'ai-st', li);
            var text = mk('span', null, li);
            text.textContent = step.action;
            step._li = li;
        });

        chrome.controls = mk('div', 'ai-controls', doc.body);
        chrome.skip = mk('button', null, chrome.controls);
        chrome.skip.type = 'button';
        chrome.skip.textContent = 'Skip build';
        chrome.skip.setAttribute('aria-label', 'Skip the design animation');
        chrome.replay = mk('button', null, chrome.controls);
        chrome.replay.type = 'button';
        chrome.replay.textContent = 'Replay build';
        chrome.replay.setAttribute('aria-label', 'Replay the design animation');
        chrome.replay.hidden = true;

        positionCursor(cx, cy);

        window.requestAnimationFrame(function () {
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
        if (!chrome.sel || !element) {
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
       The stylesheet keeps every element fully visible. These animations are
       created only in JavaScript, have a finite duration, use fill:'backwards'
       (so no inline style survives the animation) and a safety timer finishes
       them even on a throttled tab. That means:
         - with JS disabled/blocked, nothing is ever hidden;
         - after the reveal there is no residual opacity:0 anywhere;
         - Googlebot (and any crawler) always finds real, visible content.

       Above-the-fold content (header + hero) animates with transform only —
       no opacity change — so LCP is not delayed.
       ---------------------------------------------------------------------- */
    var BLOCK_SELECTOR = [
        'h1', 'h2', 'h3', 'h4',
        'p', 'dt', 'dd',
        '.section-title', '.btn', '.filter-btn', '.filter-status',
        '.project-card', '.timeline-item', '.skill-group',
        '.form-group', '.social-links li', '.contact-info li',
        '.about-facts > div', '.mapbox', '.footer-cta', '.footer-links li',
        '.logo', '.nav-links li', '.theme-toggle', '.accent-picker'
    ].join(',');

    var ALWAYS_SELECTOR = 'img, .skill-tag, .contact-icon';

    var animGeneration = 0;
    var runningAnims = [];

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

    function keyframesFor(element, safe) {
        if (safe) {
            /* Transform-only: content stays painted (good for LCP). */
            if (element.tagName === 'IMG') {
                return [
                    { transform: 'scale(1.04)' },
                    { transform: 'scale(1)' }
                ];
            }
            return [
                { transform: 'translate3d(0, 14px, 0)' },
                { transform: 'translate3d(0, 0, 0)' }
            ];
        }

        if (element.tagName === 'IMG') {
            return [
                { opacity: 0, transform: 'scale(1.06)' },
                { opacity: 1, transform: 'scale(1)' }
            ];
        }
        if (
            element.classList.contains('skill-tag') ||
            element.classList.contains('filter-btn') ||
            element.classList.contains('btn') ||
            element.classList.contains('contact-icon')
        ) {
            return [
                { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.92)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
            ];
        }
        if (
            element.classList.contains('project-card') ||
            element.classList.contains('timeline-item') ||
            element.classList.contains('skill-group')
        ) {
            return [
                { opacity: 0, transform: 'translate3d(0, 26px, 0) scale(0.985)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
            ];
        }
        return [
            { opacity: 0, transform: 'translate3d(0, 16px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ];
    }

    function animateElement(element, order, safe) {
        if (!element || typeof element.animate !== 'function') {
            return null;
        }
        var delay = Math.min(120 + order * 55, 620);
        var duration = element.tagName === 'IMG' ? 620 : 520;
        var animation;
        try {
            animation = element.animate(keyframesFor(element, safe), {
                duration: duration,
                delay: delay,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'backwards'
            });
        } catch (err) {
            return null;
        }
        runningAnims.push(animation);
        animation.onfinish = function () {
            var at = runningAnims.indexOf(animation);
            if (at !== -1) {
                runningAnims.splice(at, 1);
            }
        };
        return animation;
    }

    function animateSection(section, safe) {
        if (!section || reduceMotion) {
            return;
        }
        if (section.__aiGeneration === animGeneration) {
            return;
        }
        section.__aiGeneration = animGeneration;

        var elements = collectAnimatedElements(section);
        if (!elements.length) {
            return;
        }

        var animations = [];
        elements.forEach(function (element, index) {
            var animation = animateElement(element, index, safe);
            if (animation) {
                animations.push(animation);
            }
        });

        /* Safety net: finish every reveal even if rAF/animations are throttled,
           so content can never be left faded out. */
        window.setTimeout(function () {
            animations.forEach(function (animation) {
                try {
                    if (animation.playState === 'running' || animation.playState === 'pending') {
                        animation.finish();
                    }
                } catch (err) {
                    /* ignore */
                }
            });
        }, 1900);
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
        element.classList.add('ai-building');
        return new Promise(function (resolve) {
            window.setTimeout(function () {
                element.classList.remove('ai-building');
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

        return new Promise(function (resolve) {
            window.setTimeout(function () {
                chrome.ghost.style.opacity = '0';
                resolve();
            }, 540);
        });
    }

    /* ----------------------------------------------------------------------
       Step runner
       ---------------------------------------------------------------------- */
    function playStep(index) {
        return new Promise(function (resolve) {
            var step = steps[index];
            if (finished || !step || played[step.key]) {
                resolve();
                return;
            }
            played[step.key] = true;

            setStepState(index, 'active');
            streamCode(step.code);

            var selectEl = step.select ? doc.querySelector(step.select) : null;
            var targetEl = step.target ? doc.querySelector(step.target) : null;

            /* Reveal the real elements inside the section (text, images,
               cards, containers). Hero + header stay transform-only. */
            animateSection(
                targetEl,
                !!(targetEl && (targetEl.id === 'home' || targetEl.tagName === 'HEADER'))
            );

            /* Light mode (mobile): no cursor, just build shimmer. */
            if (isMobile || !chrome.cursor) {
                var lightBuild = step.build
                    ? shimmer(step.build, 520)
                    : Promise.resolve();
                lightBuild.then(function () {
                    setStepState(index, 'done');
                    resolve();
                }).catch(function () {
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
                try {
                    showSelection(selectEl || targetEl, step.label);
                } catch (err) {
                    /* ignore */
                }

                var work = [];

                if (step.build) {
                    work.push(ghostLay(step.build));
                }
                if (step.resize) {
                    work.push(pulseResize(step.resize, selectEl));
                }

                Promise.all(work).then(function () {
                    var build = step.build
                        ? shimmer(step.build, 480)
                        : Promise.resolve();

                    build.then(function () {
                        hideSelection();
                        hideCursorSoon();
                        setStepState(index, 'done');
                        resolve();
                    }).catch(function () {
                        hideSelection();
                        hideCursorSoon();
                        setStepState(index, 'done');
                        resolve();
                    });
                }).catch(function () {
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
    function enqueue(index) {
        queue = queue.then(function () {
            return playStep(index);
        });
        return queue;
    }

    /* ----------------------------------------------------------------------
       Initial sequence: canvas -> hero -> typography
       ---------------------------------------------------------------------- */
    function runInitial() {
        if (started) {
            return;
        }
        started = true;

        enqueue(idx('canvas'))
            .then(function () { return delay(220); })
            .then(function () { return enqueue(idx('hero')); })
            .then(function () { return delay(160); })
            .then(function () { return enqueue(idx('type')); })
            .then(function () {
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
        projects: 'projects',
        skills: 'skills',
        contact: 'contact'
    };

    function attachObservers() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        if (!('IntersectionObserver' in window)) {
            /* Fallback: run the remaining steps on a timer. */
            ['about', 'experience', 'projects', 'skills', 'contact', 'export']
                .forEach(function (key, i) {
                    window.setTimeout(function () {
                        enqueue(idx(key));
                    }, 900 + i * 900);
                });
            window.setTimeout(finish, 900 + 6 * 900 + 700);
            return;
        }

        observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }

                /* Footer is not an AI step; reveal it when it scrolls in. */
                if (entry.target.tagName === 'FOOTER') {
                    animateSection(entry.target, false);
                    observer.unobserve(entry.target);
                    return;
                }

                var id = entry.target.id;
                var key = sectionSteps[id];
                if (key == null) {
                    return;
                }

                /* Reveal the section's elements the moment it enters view, not
                   when the queued AI cursor step eventually runs. This avoids a
                   visible "already seen it, then it fades again" blink. The step
                   runner's own animateSection call is generation-guarded. */
                animateSection(entry.target, false);

                var index = idx(key);
                observer.unobserve(entry.target);

                if (id === 'contact') {
                    enqueue(index)
                        .then(function () { return enqueue(idx('export')); })
                        .then(finish);
                } else {
                    enqueue(index);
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
        steps.forEach(function (step, index) {
            played[step.key] = true;
            setStepState(index, 'done');
        });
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
        played = {};
        started = false;
        finished = false;

        /* Allow every section to reveal again on the next pass. */
        settleAnimations();
        animGeneration += 1;

        steps.forEach(function (step, index) {
            setStepState(index, 'todo');
        });

        if (chrome.codeOut) {
            chrome.codeOut.textContent = '';
        }
        if (chrome.act) { chrome.act.classList.add('is-on'); }
        if (chrome.code) { chrome.code.classList.add('is-on'); }
        if (chrome.cursor) { chrome.cursor.classList.add('is-on'); }
        if (chrome.trail) { chrome.trail.classList.add('is-on'); }
        if (chrome.replay) { chrome.replay.hidden = true; }
        if (chrome.skip) { chrome.skip.hidden = false; }

        hideSelection();
        /* Instant reset so scroll-triggered observers re-arm at the top,
           rather than firing mid smooth-scroll. */
        window.scrollTo(0, 0);

        window.setTimeout(function () {
            runInitial();
            attachObservers();
        }, 520);
    }

    /* ----------------------------------------------------------------------
       Init
       ---------------------------------------------------------------------- */
    function init() {
        buildChrome();

        if (chrome.skip) {
            chrome.skip.addEventListener('click', skip);
        }
        if (chrome.replay) {
            chrome.replay.addEventListener('click', replay);
        }

        /* Keep the overlay honest if the visitor scrolls mid-step. */
        window.addEventListener('scroll', function () {
            if (!finished) {
                hideSelection();
            }
        }, { passive: true });

        /* Let the preloader finish first. */
        window.setTimeout(function () {
            /* Header is above the fold, so animate it transform-only to keep
               LCP intact. */
            animateSection(doc.querySelector('header'), true);
            runInitial();
            attachObservers();
        }, 500);
    }

    if (doc.readyState === 'loading') {
        doc.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
