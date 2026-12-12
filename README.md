# prasad-droid

Personal portfolio site for **Prasad Kalvikatti** — full-stack web developer, Mumbai, India.

Static site: plain HTML, CSS and vanilla JavaScript. No build step, no framework,
no dependencies to install. Deploy by pushing the folder to Netlify (or any static host).

## Structure

```
index.html               all page content, one page with in-page anchors
css/style.css            design tokens + all component styles
js/main.js               nav, theme + accent, scroll reveals, project
                         filters and the Show more cap, map, contact form
js/load-css.js           promotes the preloaded font/icon CSS (see Performance below)
_headers                 security headers + caching rules (Netlify)
netlify.toml             publish directory; no build step
manifest.webmanifest     PWA metadata
robots.txt               crawler directives
sitemap.xml              one URL (this is a single-page site)
assets/images/           project screenshots, avatar, PWA icons, OG card
assets/fonts/            self-hosted .woff2 (Inter, Poppins, JetBrains Mono)
tools/csp-hash.js        recomputes the CSP hashes after editing an inline script
```

## Local preview

Any static server works. From this folder:

```bash
npx serve .
# or
python -m http.server 8000
```

Opening `index.html` directly from disk also works; nothing here needs a server.

## Deploying

Netlify serves this folder as-is. There is no build command.

```bash
npm i -g netlify        # once
netlify login
netlify deploy --prod --dir .
```

`_headers` is applied automatically — it sets the security headers and the
caching rules. `netlify.toml` only pins the publish directory.

### After editing a CSS or JS file

`index.html` references `css/style.css`, `js/load-css.js`, `js/data.js`,
`js/main.js` and `js/ai-build.js` with a `?v=` query string, and `_headers`
caches `/css/*` and `/js/*` for a year with `immutable`. **Bump the version
whenever you change one of those files**, or returning visitors will keep the
old copy until the cache expires:

```bash
# edit the file, then bump the references in index.html
# css/style.css?v=1.5.2  ->  ?v=1.5.3
```

### The AI design layer (`js/ai-build.js`)

`js/ai-build.js` is a decorative, progressive-enhancement layer. It draws the
design-canvas grid, an AI cursor + selection overlay, an activity checklist and
a code log over the real sections, then gets out of the way. It:

- only runs when JavaScript is available and `prefers-reduced-motion` is not
  `reduce`;
- manipulates the existing DOM (it never generates or invents content);
- positions things through the CSSOM, so it stays inside the existing CSP;
- exposes **Skip build** and **Replay build** controls.

`js/data.js` loads before it and is available as `window.SITE_DATA`.

### Animations and crawlers (SEO-safe by design)

Every real section is rendered in the static HTML. The scroll build and the
per-element reveals are progressive enhancement only:

- **JS off / crawler without JS:** nothing is hidden. `.ai-pending` is only ever
  added by `js/ai-build.js`; no stylesheet rule hides content on its own. A
  no-JS render shows every section at full opacity, and all 18 project cards and
  text blocks are present in the source.
- **JS on, no scrolling:** only the header and hero are pre-hidden at script
  start, and they sit behind the opaque preloader. Below-the-fold sections are
  armed only after the first real scroll intent (wheel, touch, scroll key, anchor
  click or a scroll event). A renderer that runs JS but never scrolls therefore
  still sees the full page; the header/hero opening build finishes in ~2.8s.
- **Pre-show state:** armed content gets `.ai-pending` (`opacity: 0`,
  `visibility: hidden`, `pointer-events: none`). The class is removed only after
  the element's reveal animation has been created with `fill: 'backwards'`, so a
  human never sees un-animated content first, and no inline `opacity: 0` is left
  behind afterwards.
- **What animates:** short text (hero name/role, logo, contact heading, footer
  CTA) types in per character; long text and headings use a stepped `clip-path`
  wipe; images reveal top-to-bottom with `clip-path`; cards, chips, form groups
  and the map pop from the AI cursor's position. A partly visible section the
  visitor has already scrolled past uses a transform-only reveal instead of
  fading, so that sliver cannot blink.
- **Above the fold (header + hero):** the avatar is painted in the first
  render behind the opaque preloader (it is the LCP entry, ~400–600ms locally);
  the visible hero is then built by the opening sequence, and its top-down
  reveal starts only after the hero cursor arrives. The header/hero are never
  shown un-animated to a human.
- **Skip / Replay:** Skip marks the pass complete and releases every pending
  section. Replay invalidates any in-flight queue continuation with a pass
  token before re-arming, so a slow step from the previous pass cannot mark the
  new pass done, re-show the cursor/selection, or finish it early.
- **Safety timers:** a visible section gets 7s to reach its step; if the queue
  stalls, it is released. Every created animation is also force-finished after
  2.4s, so content can never be left faded out.
- **Reduced motion:** `prefers-reduced-motion: reduce` makes the whole system a
  no-op; content is shown as-is and the AI chrome is not built.
- **No content is generated by JS.** The AI chrome (grid, cursor, activity
  panel) is decorative, `aria-hidden`, and absent from the static HTML, so
  crawlers see only the real page.

To spot-check it, disable JavaScript in DevTools and reload: every section
should render fully. With JS on, the same content ends at `opacity: 1` once the
build settles. A renderer that runs JS but never scrolls also sees the content:
below-the-fold sections are not armed until a scroll intent, and the header/hero
are revealed by the opening sequence.

Images under `/assets/` are cached for 30 days *without* `immutable`, so replacing
a screenshot needs no version bump.

### The CSS token system

`css/style.css` is organised so that a change is made in one place, not in thirty.
The design tokens in `:root` are the only place raw values live:

| Group | Tokens | Notes |
| --- | --- | --- |
| Spacing | `--space-1` … `--space-10` | 4px base rhythm. Prefer these over one-off `rem` values so the vertical rhythm stays consistent. |
| Radius | `--radius-sm` … `--radius-pill` | `sm` buttons, `md` icons, `lg` cards and the map, `xl` reserved for future hero surfaces. |
| Elevation | `--shadow-sm/md/lg` | Two-layer (contact + ambient). Override the `sm`/`md`/`lg` set inside `[data-theme="dark"]`; the light values are the defaults. |
| Motion | `--ease-out`, `--ease-spring`, `--dur-fast/base/slow` | |
| Type | `--fs-xs` … `--fs-2xl` | Fluid via `clamp()` between a 360px phone and a 1440px desktop. |
| Surfaces | `--glass-bg`, `--glass-border`, `--tag-bg`, `--surface-sheen`, `--scrim` | |

Three contrast rules are load-bearing and easy to undo by accident:

- **Never put gradient-clipped text on `--secondary`.** `.section-title span` uses
  `--heading-grad-to` (darkened per theme) because the vivid cyan fails 3:1 on the
  light page background.
- **Never use `--primary` as text on a translucent fill.** Use `--on-tint` instead.
  The brand blue composites to only 4.50:1 on `--primary-tint` in light and 4.25:1
  in dark, which fails the 4.5:1 needed for small text. A contrast checker that
  resolves colours against the nearest *opaque* background will not catch this,
  because it never composites the translucency; axe composites real pixels and
  does.
- **Any white ink on a gradient uses `--btn-grad-from`/`--btn-grad-to`, never
  `--edge-gradient`.** `--edge-gradient` ends on `--secondary` (`#06b6d4` in light),
  where white measures 2.43:1 — under even the 3:1 that WCAG 1.4.11 allows for a
  graphic. `.btn-primary`, `.project-category`'s siblings and the preloader tile all
  use the button stops (5.17:1 / 5.36:1). This one is easy to miss because the
  preloader is `aria-hidden` and gone within a second, so **no automated check
  inspects it** — re-measure by hand if you change either stop.

### After editing an inline script

`index.html` contains two inline `<script>` blocks (the pre-paint theme bootstrap
and the analytics config). The Content-Security-Policy in `_headers` authorises
them by SHA-256 hash rather than by `unsafe-inline`, so **editing either one will
break the page** until the hashes are refreshed:

```bash
node tools/csp-hash.js
# copy the two sha256-... values into the script-src in _headers
```

If you ever need to debug the policy, temporarily rename the header to
`Content-Security-Policy-Report-Only` — the rest of the file is unaffected.

## The projects section

Eighteen cards in `#projects`, split by `data-category` into five filter groups:
Web Development (6), Web Design (4), WordPress (3), Side Project (4),
Application (1).

The grid is **collapsed to its first six cards**. `COLLAPSED_COUNT` at the top of
the project-filter block in `js/main.js` is the single knob. Two details worth
knowing before you change it:

- **The cap applies to the filtered set, not the whole grid.** Picking a category
  that matches six cards or fewer shows all of them and hides the button, so a
  visitor is never invited to click "Show more" to reveal nothing. Right now no
  single category exceeds six, so the cap only engages on the "All" view.
- **The cards ship visible and the button ships `hidden`**, so without JavaScript
  a visitor still gets all eighteen and is never shown a control that cannot
  work. This matches the site's rule that content is readable with JS disabled.

Printing shows all eighteen regardless of the cap: the print block has
`.project-card[hidden] { display: flex !important; }` so a filtered or collapsed
view cannot silently print an incomplete portfolio. The button itself is hidden
when printing.

## Before you publish

- [ ] **Category accuracy — two cards are filed wrongly.** Both were verified
      against their deployed bundles:
      - *Dev Shelter* is **not WordPress**. It is PHP with Bootstrap 5
        (`index.php`, `service.php`, `room.php`, `booking.php`), jQuery, Owl
        Carousel, WOW.js and counterUp. Its own footer credits
        "Designed by psmcodes" — the agency in the `#experience` timeline — so
        frame it as agency work, not a solo build.
      - *DesiBiz* is **not WordPress**. It is Next.js (Turbopack) with React and
        Tailwind, and it serves `<meta name="robots" content="noindex, nofollow">`.
      - Both currently sit under the WordPress filter. Moving them to
        Web Development leaves WordPress with only Bohoo99, at which point the
        WordPress filter button should probably go too.
- [ ] **Solar System may not be yours to show.** The live URL
      (`solar-system-azure.vercel.app`) serves a CodePen demo verbatim — it loads
      `codepen.io/shshaw/pen/QmZYMG.js` and pulls planet imagery from CodePen's
      CDN. The card is written descriptively rather than as a claim of authorship.
      Confirm what you actually built before publishing it as a portfolio piece.
- [ ] **Bohoo99.** The card reads "Not publicly available" because the only URL
      on record, `bohoo99.com`, has no DNS record (re-checked: NXDOMAIN for both
      the apex and `www`). Add a working URL when you have one; do not restore
      the dead link. Its `wordpress` tag is unverified for the same reason — the
      site cannot be inspected.
- [ ] **Project source links.** Add a "Source" link per project if the repo is public.
- [ ] **Experience copy.** The Programming Instructor entry under `#experience`
      has a title, company and dates but no description — the empty
      `.timeline-desc` was removed rather than invented. Add one line per role,
      and check the titles, dates and company names against your real CV.
- [ ] **Your role and outcomes.** The nine client-site cards describe what each
      site *is* but not what you personally did. Add your role plus one defensible
      outcome to each; the `<!-- CONTENT: your role on this build and one outcome
      you can defend. -->` comment after each `.project-desc` marks the spot.
- [ ] **Availability.** Add the `.availability` badge in the hero so recruiters
      know you are looking (markup is in the HTML comment above the CTAs).
- [ ] **Resume PDF.** Export a PDF and add a download button in the hero.
- [ ] **Measurable outcomes.** Add 2–4 real numbers to `#about` (page-load
      improvements, users, projects shipped, revenue).
- [ ] **Skills honesty.** Only list what you could be interviewed on. The 89
      `.skill-tag` entries across the cards are the largest set of claims on the
      page; prune any you would rather not be quizzed on.
- [ ] **Custom domain.** A real domain reads far more professionally than a
      `netlify.app` subdomain. When you have one, update all four places:
      canonical link, `og:url`, `og:image` / `twitter:image` in `index.html`,
      plus `robots.txt` and `sitemap.xml`. Then add the domain to the
      Google Maps key restriction and the EmailJS domain allowlist.
- [ ] **Google Maps key.** Restrict the key in Google Cloud Console by HTTP
      referrer to your own domain. The key lives in `js/main.js` and is a
      client-side credential by design — restriction is what protects it.
- [ ] **EmailJS.** In the EmailJS dashboard, restrict the account to your own
      domain under Account → Security. The publishable key in `js/main.js` is
      designed to be public, so this is about spam, not secrecy.
- [ ] **Fonts.** Self-host Inter / Poppins / JetBrains Mono if you care about the
      third-party request and the GDPR question of loading from Google. They are
      already six self-hosted `.woff2` files in `assets/fonts/` (108 KB) — the
      point would be dropping the Google request, not the files.
- [ ] **Avatar.** `my-avatar.png` is only 200×196 and is displayed at 340px, so
      it upsamples. Export a ~600px version for a crisp hero.
- [ ] **Third-party placeholders on the live sites.** Two of the linked builds
      still ship obvious filler: `morse-type.netlify.app` has
      `<meta name="author" content="Your Name" />`, and the Dev Shelter source
      carries a commented-out premium-template link. Harmless, but visible in
      view-source.

## Accessibility and performance notes

- Content is readable with JavaScript disabled: the scroll-reveal animation is
  scoped to `.js .reveal`, so a script failure can never leave content stuck at
  opacity 0, the project cards render in full, and the contact form shows a
  `mailto:` fallback inside `<noscript>`.
- `prefers-reduced-motion` disables the blob, morph and reveal animations and
  forces revealed content visible.
- Theme resolves before first paint (inline script in `<head>`), defaults to the
  OS `prefers-color-scheme`, and can be toggled manually. The accent picker works
  the same way. Overrides live in `localStorage` under the `theme` and `accent`
  keys — clear them to fall back to the OS preference and the default cyan. Both
  values are re-validated against a whitelist before reaching the DOM, since
  `localStorage` is user-editable.
- The skip link moves keyboard focus into `<main>`, not just the scroll position,
  so the next Tab continues from the content instead of jumping back to the nav.
  `<main>` carries `tabindex="-1"`, which keeps it out of the tab sequence while
  still allowing it to be focused programmatically.
- All project images are `loading="lazy"`, `decoding="async"` and carry explicit
  `width`/`height` to avoid layout shift. The hero avatar is the one eager,
  `fetchpriority="high"` image.
- Eighteen project screenshots, stored as JPEG where the source allows, total
  1.35 MB and average 77 KB. If page weight ever matters, converting the set to
  WebP with a JPEG fallback is the lever, not re-encoding the JPEGs — they are
  already at or below the quality of the originals.
- `assets/images/icon-512.png` is palette-quantised to 256 colours with a full
  alpha channel: 169 KB → 24 KB at PSNR 35.3 dB over the opaque area, which is
  below the visible threshold. `manifest.webmanifest` references it twice, as
  both an `any` and a `maskable` icon, so do not delete it — that would break
  PWA install on Android. Note the avatar artwork only occupies the central
  ~264×356 of the 512×512 canvas; the padding is what keeps it inside the
  maskable safe zone, so do not crop it to fill the frame.
- Google Fonts and Font Awesome are loaded with `rel="preload" as="style"` and
  promoted to real stylesheets by `js/load-css.js` before the body is parsed, so
  they are off the critical path without a flash of unstyled text. A `<noscript>`
  block provides them as plain stylesheets when JavaScript is unavailable.
- The Google map is a lightweight placeholder until the visitor presses "Load
  map", which keeps ~900 KB and ~3 s off the initial page load. The map is
  deferred, never removed.
- The preloader shows a stroke-only SVG monogram, inlined so it costs no request and
  paints with the overlay. Its strokes are `currentColor`, so the accent picker and both
  themes apply without a second declaration. **The P bowl is a 7.5-unit semicircle** — it
  bulges 7.5 past its arc endpoint, so the arc starts at `x=22` to end at `x=29.5` and
  clear the K stem. Moving it back to `x=28` makes the two letters overlap into a blob.
- The preloader's tile takes its background from `--btn-grad-from`/`--btn-grad-to` rather
  than `--edge-gradient`; see the third contrast rule above. The overlay is `aria-hidden`
  and removed by `main.js` in under a second, so **nothing automated measures it** — check
  it by hand if you change it.
- Reveal animations can be staggered per element with `--reveal-delay`, but set it
  from a stylesheet rule (as the `.project-card:nth-child(2) .reveal` selectors
  in `css/style.css` do) rather than an inline `style` attribute — the enforced
  CSP has no `style-src 'unsafe-inline'`, so an inline style would be silently
  dropped.
- Interactive controls carry an explicit 24×24 minimum hit area (`.logo`,
  `.nav-links a`, `.map-facade-link`, `.about-facts a`, `.social-links a`) so target
  size does not depend on font metrics. `prefers-reduced-motion` also zeroes
  `transition-delay`, so a staggered element cannot be held invisible.

## Licence

Code is yours to reuse. The project screenshots and the written content are not.
