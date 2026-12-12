/**
 * Portfolio site behaviour.
 *
 * Nothing here is required to read the page: content is visible without JS,
 * and every interactive control degrades to a sensible default.
 */
(function () {
    'use strict';

    // EmailJS credentials. These are publishable keys (designed to be public);
    // just keep the account restricted to your own domain in the EmailJS dashboard.
    var EMAILJS = {
        publicKey: 'ApgIcbqwp4oQpT8IK',
        serviceId: 'service_m4p07fk',
        templateId: 'template_8s7a4ua'
    };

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

    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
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

    if (sections.length && 'IntersectionObserver' in window) {
        var visible = {};

        markActive('home');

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

    /* The grid is collapsed to its first COLLAPSED_COUNT cards and grown with
       the Show more disclosure, so the section reads as a shortlist rather than
       an eighteen-card wall.

       The cap deliberately applies to the *filtered* set, not to the grid as a
       whole. Picking a category that matches six cards or fewer shows all of
       them and retires the button, instead of leaving a visitor to click
       "Show more" to reveal nothing.

       Ordering matters below: a card is tested against the cap before the
       running match total is incremented, so exactly the first
       COLLAPSED_COUNT matches survive. */
    var COLLAPSED_COUNT = 6;

    var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
    var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
    var filterStatus = document.getElementById('filter-status');
    var moreBtn = document.getElementById('projects-more-btn');

    var activeFilter = 'all';
    var expanded = false;

    function renderProjects() {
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

    /* --------------------------------------------------------- Contact form */

    var form = document.getElementById('contact-form');

    if (form) {
        var submitBtn = document.getElementById('submit-btn');
        var submitLabel = document.getElementById('submit-label');
        var statusEl = document.getElementById('form-status');

        function setStatus(message, kind) {
            if (!statusEl) { return; }
            statusEl.textContent = message;
            statusEl.className = 'form-status' + (kind ? ' ' + kind : '');
        }

        function setBusy(busy) {
            if (!submitBtn) { return; }
            submitBtn.disabled = busy;
            if (submitLabel) {
                submitLabel.textContent = busy ? 'Sending...' : 'Send Message';
            }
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

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            setStatus('');

            // Honeypot: pretend it worked, send nothing.
            var honeypot = form.querySelector('input[name="company"]');
            if (honeypot && honeypot.value) { return; }

            var fields = Array.prototype.slice.call(form.querySelectorAll('input, textarea'))
                .filter(function (f) { return f.name !== 'company'; });
            var valid = fields.map(validateField).every(Boolean);

            if (!valid) {
                setStatus('Please fix the highlighted fields and try again.', 'error');
                var firstBad = form.querySelector('[aria-invalid="true"]');
                if (firstBad) { firstBad.focus(); }
                return;
            }

            if (typeof window.emailjs === 'undefined') {
                setStatus('The form could not load. Please email me directly at ' +
                    'prasadkalvikatti@gmail.com', 'error');
                return;
            }

            setBusy(true);
            setStatus('Sending your message...');

            window.emailjs.init(EMAILJS.publicKey);

            window.emailjs.sendForm(EMAILJS.serviceId, EMAILJS.templateId, form)
                .then(function () {
                    setStatus('Thanks - your message is on its way. I usually reply within a day.', 'success');
                    form.reset();
                    setBusy(false);
                })
                .catch(function (err) {
                    setStatus('Sorry, that did not go through. Please email me directly at ' +
                        'prasadkalvikatti@gmail.com', 'error');
                    if (window.console) { console.error('EmailJS error:', err); }
                    setBusy(false);
                });
        });
    }

    /* ------------------------------------------------------------- Map */

    /* The Google embed is ~3s and ~900KB for a static location pin, so it is
       not requested until the visitor asks for it. The map is deferred, never
       removed. The public embed key is a client-side credential by design; it
       is held here rather than in the HTML so it stays out of the initial
       document, and it must be restricted by HTTP referrer in the Google Cloud
       console. */
    var MAPS_KEY = 'AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8';
    var mapLoadBtn = document.getElementById('map-load-btn');
    var mapFacade = document.getElementById('map-facade');
    var mapRegion = document.getElementById('map-region');

    function loadMap() {
        if (!mapRegion || mapRegion.getAttribute('data-loaded') === 'true') { return; }
        mapRegion.setAttribute('data-loaded', 'true');

        var frame = document.createElement('iframe');
        frame.title = 'Map showing Prasad Kalvikatti\'s location in Mumbai, India';
        frame.src = 'https://www.google.com/maps/embed/v1/place?q=Mumbai,+India&key=' +
            encodeURIComponent(MAPS_KEY);
        frame.width = '100%';
        frame.height = '350';
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer-when-downgrade';
        frame.setAttribute('allowfullscreen', '');
        mapRegion.appendChild(frame);

        if (mapFacade) {
            mapFacade.hidden = true;
        }
    }

    if (mapLoadBtn) {
        mapLoadBtn.addEventListener('click', loadMap);
    }

    /* -------------------------------------------------------------- Footer */

    var yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    /* ---------------------------------------------------------- Preloader */

    // The overlay only exists when the <head> bootstrap proved JS is available,
    // so a script error above cannot leave a visitor stuck behind it. Removal is
    // keyed off DOMContentLoaded, NOT window.load: holding the hero until every
    // image had finished would move the largest-contentful paint to the load
    // event for no benefit.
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
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', dismissPreloader);
        } else {
            dismissPreloader();
        }
        // Backstop. If a late error, a stalled resource or an exception above
        // ever prevents DOMContentLoaded from doing its job, the page still
        // becomes usable.
        window.setTimeout(dismissPreloader, 3000);
    }
})();
