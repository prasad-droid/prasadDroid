/**
 * Portfolio site behaviour.
 *
 * Nothing here is required to read the page: content is visible without JS,
 * and every interactive control degrades to a sensible default.
 */
(function () {
    'use strict';

    var root = document.documentElement;

    /* ---------------------------------------------------------------- Theme */

    var themeToggle = document.getElementById('theme-toggle');
    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function currentTheme() {
        return root.dataset.theme === 'dark' ? 'dark' : 'light';
    }

    function syncToggle() {
        if (!themeToggle) { return; }
        var dark = currentTheme() === 'dark';
        themeToggle.innerHTML = dark
            ? '<i class="fas fa-sun" aria-hidden="true"></i>'
            : '<i class="fas fa-moon" aria-hidden="true"></i>';
        themeToggle.setAttribute('aria-label',
            dark ? 'Switch to light theme' : 'Switch to dark theme');
        themeToggle.setAttribute('title',
            dark ? 'Switch to light theme' : 'Switch to dark theme');
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            root.dataset.theme = next;
            try { localStorage.setItem('theme', next); } catch (e) { }
            syncToggle();
        });
    }

    // Follow the OS only while the visitor has not made an explicit choice.
    if (media) {
        var onSchemeChange = function (e) {
            var stored = null;
            try { stored = localStorage.getItem('theme'); } catch (err) { }
            if (stored) { return; }
            root.dataset.theme = e.matches ? 'dark' : 'light';
            syncToggle();
        };
        if (media.addEventListener) {
            media.addEventListener('change', onSchemeChange);
        } else if (media.addListener) {
            media.addListener(onSchemeChange);
        }
    }

    syncToggle();

    /* -------------------------------------------------------- Accent picker */

    // The <head> bootstrap has already applied data-accent before first paint.
    // This block only wires up the control; it deliberately does not choose a
    // default, so the page and the picker can never disagree.
    var ACCENTS = ['cyan', 'violet', 'emerald', 'amber'];
    var accentToggle = document.getElementById('accent-toggle');
    var accentMenu = document.getElementById('accent-menu');
    var accentSwatches = document.querySelectorAll('.accent-swatch[data-accent]');

    function currentAccent() {
        return ACCENTS.indexOf(root.dataset.accent) > -1 ? root.dataset.accent : 'cyan';
    }

    function syncAccent() {
        var active = currentAccent();
        for (var i = 0; i < accentSwatches.length; i++) {
            var isActive = accentSwatches[i].getAttribute('data-accent') === active;
            accentSwatches[i].setAttribute('aria-pressed', String(isActive));
        }
        if (accentToggle) {
            accentToggle.setAttribute('title', 'Accent: ' + active);
        }
    }

    function setAccent(next) {
        // Re-validate: the value can arrive from localStorage, which is
        // user-editable, and an unrecognised value must not reach the DOM.
        if (ACCENTS.indexOf(next) === -1) { return; }
        root.dataset.accent = next;
        try { localStorage.setItem('accent', next); } catch (e) { }
        syncAccent();
    }

    function closeAccentMenu(refocus) {
        if (!accentMenu || !accentToggle) { return; }
        accentMenu.hidden = true;
        accentToggle.setAttribute('aria-expanded', 'false');
        if (refocus) { accentToggle.focus(); }
    }

    if (accentToggle && accentMenu) {
        accentToggle.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = accentMenu.hidden;
            accentMenu.hidden = !open;
            accentToggle.setAttribute('aria-expanded', String(open));
            if (open) {
                // Move focus into the popover so keyboard and screen-reader
                // users land on the options instead of being left behind the
                // trigger.
                var current = accentMenu.querySelector('.accent-swatch[aria-pressed="true"]')
                    || accentMenu.querySelector('.accent-swatch');
                if (current) { current.focus(); }
            }
        });

        for (var s = 0; s < accentSwatches.length; s++) {
            accentSwatches[s].addEventListener('click', function () {
                setAccent(this.getAttribute('data-accent'));
                // Keep the menu open: the point of a colour picker is to
                // compare options, and closing it on every click makes that
                // impossible. It closes on Escape, outside click and Tab-out.
            });
        }

        // Escape closes and returns focus to the trigger, matching the
        // disclosure pattern screen-reader users expect.
        accentMenu.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' || e.key === 'Esc') {
                e.stopPropagation();
                closeAccentMenu(true);
            }
        });

        // A pointer press anywhere else dismisses the popover.
        document.addEventListener('click', function (e) {
            if (accentMenu.hidden) { return; }
            var picker = document.getElementById('accent-picker');
            if (picker && !picker.contains(e.target)) { closeAccentMenu(false); }
        });

        // Tabbing past the last swatch dismisses the popover so the next Tab
        // lands in the main content rather than cycling through a hidden
        // group. Focus is not pulled back to the trigger here - that would
        // trap the user.
        accentMenu.addEventListener('focusout', function (e) {
            if (e.relatedTarget && accentMenu.contains(e.relatedTarget)) { return; }
            closeAccentMenu(false);
        });
    }

    syncAccent();

    /* ------------------------------------------------------- Mobile nav */

    var navToggle = document.getElementById('nav-toggle');
    var navMenu = document.getElementById('nav-menu');

    function setMenu(open) {
        if (!navToggle || !navMenu) { return; }
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        navMenu.classList.toggle('is-open', open);
    }

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function () {
            setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
        });

        navMenu.addEventListener('click', function (e) {
            if (e.target.closest('a')) { setMenu(false); }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
                setMenu(false);
                navToggle.focus();
            }
        });

        document.addEventListener('click', function (e) {
            if (navToggle.getAttribute('aria-expanded') !== 'true') { return; }
            if (!navMenu.contains(e.target) && !navToggle.contains(e.target)) {
                setMenu(false);
            }
        });

        // Leaving the mobile breakpoint should not leave a menu hanging open.
        window.matchMedia('(min-width: 769px)').addEventListener('change', function (e) {
            if (e.matches) { setMenu(false); }
        });
    }

    /* ------------------------------------------------- Active section link */

    /* Multipage nav uses static aria-current="page". Keep the scroll spy for
       any in-page hash links only so it does not strip page-level current
       markers. */
    var navLinks = Array.prototype.slice.call(
        document.querySelectorAll('.nav-links a[href^="#"]')
    );
    var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));

    function markActive(id) {
        navLinks.forEach(function (link) {
            var match = link.getAttribute('href') === '#' + id;
            if (match) {
                link.setAttribute('aria-current', 'true');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    if (navLinks.length && sections.length && 'IntersectionObserver' in window) {
        var visible = {};

        markActive(sections[0].id);

        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                visible[entry.target.id] = entry.isIntersecting;
            });

            // Highlight the topmost section currently on screen.
            for (var i = 0; i < sections.length; i++) {
                if (visible[sections[i].id]) {
                    markActive(sections[i].id);
                    return;
                }
            }
        }, {
            rootMargin: '-45% 0px -45% 0px',
            threshold: 0
        });

        sections.forEach(function (section) { spy.observe(section); });
    }

    /* ------------------------------------------------------ Scroll reveals */

    var revealTargets = document.querySelectorAll('.reveal');

    if (revealTargets.length) {
        var reduceMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduceMotion || !('IntersectionObserver' in window)) {
            revealTargets.forEach(function (el) { el.classList.add('is-visible'); });
        } else {
            var revealer = new IntersectionObserver(function (entries, obs) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

            revealTargets.forEach(function (el) { revealer.observe(el); });

            // Safety net: never leave content invisible if the observer misbehaves.
            window.setTimeout(function () {
                revealTargets.forEach(function (el) { el.classList.add('is-visible'); });
            }, 3000);
        }
    }

    /* ---------------------------------------------------- Sticky nav state */

    /* The navbar border and shadow are transparent until the page has actually
       scrolled. Toggled from a scroll listener with rAF throttling so a fast
       flick does not fire a style recalculation per scroll event. */
    var navbar = document.querySelector('.navbar');

    if (navbar) {
        var navTicking = false;

        var syncNavScroll = function () {
            navTicking = false;
            navbar.classList.toggle('is-scrolled', window.scrollY > 8);
        };

        var onNavScroll = function () {
            if (!navTicking) {
                navTicking = true;
                window.requestAnimationFrame(syncNavScroll);
            }
        };

        window.addEventListener('scroll', onNavScroll, { passive: true });
        syncNavScroll();
    }

    /* -------------------------------------------------------- Skip link */

    /* Changing the hash scrolls to <main>, but on its own it does not move
       keyboard focus, so the next Tab would jump back into the nav - exactly
       what the skip link exists to prevent. <main> carries tabindex="-1" so it
       can receive focus programmatically. */
    var skipLink = document.querySelector('.skip-link');
    var mainRegion = document.getElementById('main');

    if (skipLink && mainRegion) {
        skipLink.addEventListener('click', function () {
            // Let the hash update and the browser scroll as normal, then take
            // focus. rAF lets the default hash navigation happen first.
            window.requestAnimationFrame(function () {
                mainRegion.focus();
            });
        });
    }

    /* ------------------------------------------------------ Project filters */

    /* The grid is collapsed on the home page so it reads as a shortlist. The
       dedicated Projects page shows every matching card from the start.

       The cap deliberately applies to the *filtered* set, not to the grid as a
       whole. Picking a category that matches the cap or fewer shows all of
       them and retires the button, instead of leaving a visitor to click
       "Show more" to reveal nothing.

       Ordering matters below: a card is tested against the cap before the
       running match total is incremented, so exactly the first
       COLLAPSED_COUNT matches survive. */
    var COLLAPSED_COUNT = document.body.classList.contains('page-projects') ? Infinity : 6;

    var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
    var filterStatus = document.getElementById('filter-status');
    var moreBtn = document.getElementById('projects-more-btn');

    var activeFilter = 'all';
    var expanded = false;

    function renderProjects() {
        var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
        var matching = 0;

        projectCards.forEach(function (card) {
            var match = activeFilter === 'all' ||
                card.getAttribute('data-category') === activeFilter;

            card.hidden = !(match && (expanded || matching < COLLAPSED_COUNT));

            // Counted for every match, including the ones still collapsed:
            // the button label needs the true total to say how many are left.
            if (match) { matching++; }
        });

        var capped = matching > COLLAPSED_COUNT;
        var visible = expanded ? matching : Math.min(matching, COLLAPSED_COUNT);

        if (moreBtn) {
            /* Hidden only when the cap cannot bite and nothing is expanded.
               A short category reached *while* expanded keeps "Show less", so
               the visitor can still get back to the short view. */
            moreBtn.hidden = !capped && !expanded;
            moreBtn.textContent = expanded
                ? 'Show less'
                : 'Show ' + (matching - COLLAPSED_COUNT) + ' more';
            moreBtn.setAttribute('aria-expanded', String(expanded));
        }

        if (filterStatus) {
            // Phrased as "6 of 18 projects" once the cap applies, and a plain
            // "3 projects" when the category already fits, so the number never
            // implies a control that is not there.
            filterStatus.textContent = capped
                ? visible + ' of ' + matching + ' ' +
                    (matching === 1 ? 'project' : 'projects') +
                    (activeFilter === 'all' ? '' : ' in this category')
                : visible + ' ' + (matching === 1 ? 'project' : 'projects') +
                    (activeFilter === 'all' ? '' : ' in this category');
        }
    }

    filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            activeFilter = btn.getAttribute('data-filter');

            filterBtns.forEach(function (b) {
                b.setAttribute('aria-pressed', String(b === btn));
            });

            renderProjects();
        });
    });

    if (moreBtn) {
        moreBtn.addEventListener('click', function () {
            expanded = !expanded;
            renderProjects();
            // Focus stays on the button through both directions: collapsing
            // leaves the control in place, so it never needs to be rescued.
        });
    }

    // Sets the initial state and replaces the hardcoded count in the markup.
    renderProjects();
    // Exposed so site-loader can re-render after rebuilding project cards.
    window.renderProjects = renderProjects;

    /* --------------------------------------------------------- Contact form */

    var form = document.getElementById('contact-form');

    if (form) {
        var CONTACT_EMAIL = 'prasadkalvikatti@gmail.com';
        var statusEl = document.getElementById('form-status');
        var submitBtn = document.getElementById('submit-btn');
        var submitLabel = document.getElementById('submit-label');
        var prefillNote = document.getElementById('form-prefill');
        var prefillName = document.getElementById('form-prefill-name');
        var packageField = form.querySelector('input[name="package"]');

        function setStatus(message, kind) {
            if (!statusEl) { return; }
            statusEl.textContent = message;
            statusEl.className = 'form-status' + (kind ? ' ' + kind : '');
        }

        // Native constraint validation, surfaced to the field itself.
        function validateField(field) {
            var valid = field.checkValidity();
            if (valid) {
                field.removeAttribute('aria-invalid');
            } else {
                field.setAttribute('aria-invalid', 'true');
            }
            return valid;
        }

        form.querySelectorAll('input, textarea').forEach(function (field) {
            field.addEventListener('blur', function () { validateField(field); });
            field.addEventListener('input', function () {
                if (field.getAttribute('aria-invalid') === 'true') { validateField(field); }
            });
        });

        /* Service-card CTAs store their package in sessionStorage and land on
           this form with the message already started. Delegated so it keeps
           working when site-loader rebuilds the cards from site.json. */
        document.addEventListener('click', function (e) {
            var cta = e.target && e.target.closest
                ? e.target.closest('[data-package-cta]')
                : null;
            if (!cta) { return; }
            var payload = {
                name: cta.getAttribute('data-package-name') || '',
                price: cta.getAttribute('data-package-price') || ''
            };
            try { sessionStorage.setItem('contactPrefill', JSON.stringify(payload)); } catch (err) { }
        });

        try {
            var stored = sessionStorage.getItem('contactPrefill');
            if (stored) {
                var picked = JSON.parse(stored);
                if (picked && picked.name) {
                    var messageField = form.querySelector('textarea[name="message"]');
                    var label = picked.name + (picked.price ? ' — ' + picked.price : '');
                    if (messageField && !messageField.value.trim()) {
                        messageField.value = 'Hi Prasad,\n\nI would like to enquire about the ' +
                            label + '.\n\nMy project details:\n\n';
                    }
                    if (packageField) { packageField.value = picked.name; }
                    if (prefillName) { prefillName.textContent = label; }
                    if (prefillNote) { prefillNote.hidden = false; }
                    setStatus('Package selected. Add a few details about your project.', 'info');
                }
                sessionStorage.removeItem('contactPrefill');
            }
        } catch (err) { /* Private mode or malformed value: just skip the prefill. */ }

        function isLocalPreview() {
            return location.protocol === 'file:' ||
                /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
        }

        function openEmailApp(name, email, message, projectType, budgetTimeline) {
            var subject = 'Portfolio enquiry from ' + name;
            var body = 'Name: ' + name + '\nEmail: ' + email;
            if (projectType) body += '\nProject type: ' + projectType;
            if (budgetTimeline) body += '\nBudget / timeline: ' + budgetTimeline;
            body += '\n\n' + message;
            window.location.href = 'mailto:' + CONTACT_EMAIL +
                '?subject=' + encodeURIComponent(subject) +
                '&body=' + encodeURIComponent(body);
            setStatus('Local preview: delivery starts after this site is deployed on Netlify. ' +
                'I opened your email app with the message ready — nothing is sent until you send it there. ' +
                'You can also email ' + CONTACT_EMAIL + ' directly.', 'info');
        }

        /* Netlify Forms recognises the static form in contact.html and accepts
           a URL-encoded POST to this page. Local previews have no Netlify
           backend, so they fall back to the visitor's email app and say so. */
        form.addEventListener('submit', function (e) {
            if (typeof window.fetch !== 'function') { return; }
            e.preventDefault();
            setStatus('');

            // Honeypot: pretend it worked, send nothing.
            var honeypot = form.querySelector('input[name="company"]');
            if (honeypot && honeypot.value) { return; }

            var fields = Array.prototype.slice.call(form.querySelectorAll('input, textarea'))
                .filter(function (f) { return f.name !== 'company' && f.name !== 'form-name'; });
            var valid = fields.map(validateField).every(Boolean);

            if (!valid) {
                setStatus('Please fix the highlighted fields and try again.', 'error');
                var firstBad = form.querySelector('[aria-invalid="true"]');
                if (firstBad) { firstBad.focus(); }
                return;
            }

            var name = (form.querySelector('input[name="name"]') || {}).value || '';
            var email = (form.querySelector('input[name="email"]') || {}).value || '';
            var projectType = (form.querySelector('select[name="project-type"]') || {}).value || '';
            var budgetTimeline = (form.querySelector('input[name="budget-timeline"]') || {}).value || '';
            var message = (form.querySelector('textarea[name="message"]') || {}).value || '';

            if (isLocalPreview()) {
                openEmailApp(name, email, message, projectType, budgetTimeline);
                return;
            }

            var payload = new URLSearchParams();
            payload.append('form-name', 'contact');
            fields.forEach(function (f) {
                if (f.name) { payload.append(f.name, f.value); }
            });

            var originalLabel = submitLabel ? submitLabel.textContent : '';
            if (submitBtn) { submitBtn.disabled = true; }
            if (submitLabel) { submitLabel.textContent = 'Sending…'; }
            setStatus('Sending your enquiry…', 'info');

            fetch(window.location.href, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: payload.toString()
            })
                .then(function (response) {
                    if (!response.ok) { throw new Error('HTTP ' + response.status); }
                    form.reset();
                    if (packageField) { packageField.value = ''; }
                    if (prefillNote) { prefillNote.hidden = true; }
                    setStatus('Thanks — your enquiry has been received. I reply within 24 hours.', 'success');
                })
                .catch(function () {
                    setStatus('I could not send your enquiry right now. Please email ' +
                        CONTACT_EMAIL + ' directly, or try again.', 'error');
                })
                .then(function () {
                    if (submitBtn) { submitBtn.disabled = false; }
                    if (submitLabel) { submitLabel.textContent = originalLabel; }
                });
        });
    }

    /* ------------------------------------------------------------- Map */

    /* The location map is a plain, keyless Google Maps frame in contact.html.
       There is no API key in the source and no click-to-load JavaScript, so
       the same basic map works with JavaScript disabled. */

    /* -------------------------------------------------------------- Footer */

    var yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    /* ---------------------------------------------------------- Preloader */

    // The overlay only exists when the <head> bootstrap proved JS is available,
    // so a script error above cannot leave a visitor stuck behind it. When the
    // AI build is active, the overlay stays in place until ai-build.js has
    // pre-hidden sections and announced it is ready to start the animation.
    // If the AI layer is absent, reduced motion is preferred, or anything
    // fails, the page becomes usable immediately.
    var preloader = document.getElementById('preloader');
    var preloaderHidden = false;

    function dismissPreloader() {
        if (preloaderHidden || !preloader) { return; }
        preloaderHidden = true;
        preloader.classList.add('is-done');
        // The fade is transition-driven, so the node has to outlive it or the
        // overlay is yanked mid-animation.
        window.setTimeout(function () {
            if (preloader.parentNode) { preloader.parentNode.removeChild(preloader); }
        }, 900);
    }

    if (preloader) {
        var reduceMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function handlePreloader() {
            if (reduceMotion || !window.__AI_BUILD_LOADED__) {
                dismissPreloader();
                return;
            }
            if (window.__AI_REVEALED__) {
                dismissPreloader();
            } else {
                document.addEventListener('ai:reveal', dismissPreloader, { once: true });
            }
            // Backstop: if the AI layer stalls, never trap the visitor.
            window.setTimeout(dismissPreloader, 6000);
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', handlePreloader);
        } else {
            handlePreloader();
        }
    }
})();

/* Interactive background particles (mouse-reactive) */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (coarse && window.innerWidth < 1024) return;

  var c = document.createElement('canvas');
  c.className = 'bg-particles';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  var ctx = c.getContext('2d');
  if (!ctx) return;

  var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var particles = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var raf = 0;
  var rgbCache = '97,86,226';
  var rgbCacheAt = 0;

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function makeParticles() {
    var count = Math.round(Math.min(90, Math.max(30, (w * h) / 18000)));
    if (coarse) count = Math.round(count * 0.6);
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push({
        x: rand(0, w),
        y: rand(0, h),
        vx: rand(-0.22, 0.22),
        vy: rand(-0.22, 0.22),
        r: rand(1.2, 2.2)
      });
    }
  }

  function primaryRgb() {
    var now = Date.now();
    if (now - rgbCacheAt < 500) return rgbCache;
    rgbCacheAt = now;
    try {
      var css = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#6156e2';
      var tmp = document.createElement('canvas').getContext('2d');
      tmp.fillStyle = '#6156e2';
      tmp.fillStyle = css;
      var m = String(tmp.fillStyle).match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
      if (m) rgbCache = parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16);
    } catch (e) { /* keep cache */ }
    return rgbCache;
  }

  function rgba(a) { return 'rgba(' + primaryRgb() + ',' + a + ')'; }

  function step() {
    ctx.clearRect(0, 0, w, h);
    var dot = rgba(0.35);
    var linkDist = 140;
    var mouseRadius = 150;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (mouse.active) {
        var dx = p.x - mouse.x;
        var dy = p.y - mouse.y;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < mouseRadius) {
          var force = (mouseRadius - dist) / mouseRadius;
          p.x += (dx / dist) * force * 1.4;
          p.y += (dy / dist) * force * 1.4;
        }
      }
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;
      if (p.y < -20) p.y = h + 20;
      if (p.y > h + 20) p.y = -20;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = dot;
      ctx.fill();
    }

    var rgb = primaryRgb();
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var a = particles[i];
        var b = particles[j];
        var dx = a.x - b.x;
        var dy = a.y - b.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < linkDist * linkDist) {
          var alpha = (1 - d2 / (linkDist * linkDist)) * 0.16;
          if (mouse.active) {
            var mx = (a.x + b.x) / 2 - mouse.x;
            var my = (a.y + b.y) / 2 - mouse.y;
            if (mx * mx + my * my < 180 * 180) alpha += 0.14;
          }
          ctx.strokeStyle = 'rgba(' + rgb + ',' + alpha + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    if (mouse.active && mouse.x > -100) {
      var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 170);
      g.addColorStop(0, 'rgba(' + rgb + ',0.10)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(mouse.x - 170, mouse.y - 170, 340, 340);
    }

    raf = requestAnimationFrame(step);
  }

  function onMove(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  }
  function onLeave() {
    mouse.active = false;
  }

  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('mouseleave', onLeave, { passive: true });
  window.addEventListener('resize', function () { resize(); makeParticles(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      raf = requestAnimationFrame(step);
    }
  });

  resize();
  makeParticles();
  raf = requestAnimationFrame(step);
})();
