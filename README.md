# prasad-droid

Personal portfolio site for **Prasad Kalvikatti — Freelance Developer** (full-stack developer, Mumbai, India).

Static site: plain HTML, CSS and vanilla JavaScript. No build step, no framework,
no dependencies to install. Deploy by pushing the folder to Netlify (or any static host).

> **Publication status:** all content was reviewed locally and no placeholder copy,
> developer controls or conflicting locations remain. This folder has **not** been
> deployed as part of that review. Keep the HTTPS URLs in `sitemap.xml` and the
> canonical/OG tags pointed at the real domain before publishing.

## Pages

| File | Content |
| --- | --- |
| `index.html` | Home: hero, about teaser, featured projects, testimonials, contact CTA |
| `about.html` | About, experience, skills |
| `projects.html` | All projects with filter buttons and case-study links |
| `case-studies/*.html` | Four role-and-process case studies (no invented metrics) |
| `services.html` | Service packages, starting prices, request CTA, proof and FAQ |
| `contact.html` | Netlify contact form, contact details, availability proof, map |
| `thanks.html` | Confirmation page for no-JS form submissions |
| `privacy.html` | Privacy policy (content from JSON) |
| `terms.html` | Terms & conditions (content from JSON) |

## Structure

```
index.html               Home
about.html               About
projects.html            All projects
case-studies/            Case-study pages
services.html            Services, packages and FAQ
contact.html             Netlify form, details and map
thanks.html              Form confirmation
privacy.html             Privacy policy
terms.html               Terms & conditions
css/style.css            Design tokens + component styles
data/site.json           Single editable content source for the whole site
data/site-data.js        Generated inline fallback, kept in sync with site.json
js/site-loader.js        Loads data/site.json and hydrates HTML pages
js/main.js               Theme, accent, nav, filters, Netlify form, preloader
js/ai-build.js           Scroll-driven build animation
js/load-css.js           Promotes the preloaded icon CSS
_headers                 Netlify security headers + caching rules
netlify.toml             Publish directory; no build step
manifest.webmanifest     PWA metadata
robots.txt               Crawler directives
sitemap.xml              Page URLs
assets/images/           Project screenshots, avatar, PWA icons, OG card
assets/fonts/            Self-hosted .woff2 files
tools/csp-hash.js        Recomputes CSP hashes after editing an inline script
```

## Editable content

`data/site.json` is the single editable file for site content (profile, navigation,
home, about, projects, services/pricing, FAQ, case studies, testimonials, contact,
privacy, terms, footer).

- Edit `data/site.json` to change content.
- Regenerate `data/site-data.js` from it so the no-fetch fallback stays in sync:
  `window.SITE_CONTENT_DATA = <JSON>;`.
- `js/site-loader.js` fetches `data/site.json` and updates the page in place on
  JS-enabled visits.
- Static HTML remains a fallback when JavaScript is disabled.
- Use `footer.navigation` to set footer links separately from the main `navigation`.

## Contact form and map

`contact.html` declares a static Netlify Form (`name="contact"`,
`data-netlify="true"`, honeypot `company`, hidden `form-name`, `action="thanks.html"`).
On a Netlify deployment the JS handler POSTs to the same page and shows an inline
success or error message. Local previews (`localhost`, `127.0.0.1`, `[::1]`, `file:`)
have no Netlify backend, so they open a prefilled `mailto:` draft and say clearly
that delivery starts after deployment. Nothing is falsely reported as sent.

The map is a keyless Google Maps iframe showing Mumbai, India as a general area,
not a precise address. No developer note about API keys is shown to visitors.

## Run locally

```bash
npx serve .
# or
python -m http.server 8000
```

Then open `http://127.0.0.1:5500/` (or whatever port your server reports).

## Edit and publish

```bash
git add <files>
git commit -m "Describe the change"
git push origin main
```

No deploy was performed during the trust/conversion review. Publishing is a
separate decision.

### Cache versions

All HTML pages reference `css/style.css`, `js/load-css.js`,
`js/site-loader.js`, `js/main.js` and `js/ai-build.js` with `?v=2.0.0`. `_headers`
caches `/css/*` and `/js/*` for a year with `immutable`, so bump the query string in
every HTML page when you change one of those files.

### CSP hashes

`_headers` ships a CSP with SHA-256 hashes for the inline `<head>` scripts.
Every page reuses the exact theme-bootstrap script from `index.html`, so it is
already covered by the allow-listed hash. If you edit that inline script, run
`node tools/csp-hash.js` and update the policy.
