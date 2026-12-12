/**
 * data.js — single source of truth for all portfolio content.
 * -----------------------------------------------------------------------------
 * This file contains ONLY site information (copy, links, images, skills,
 * projects, packages, etc.). Behaviour and rendering live in js/main.js and
 * js/ai-build.js and read from window.SITE_DATA.
 *
 * Rules baked into this file:
 *   - Every fact here is taken from the existing site. Nothing is invented.
 *   - Anything not yet supplied by the owner is a null / empty value with a
 *     "TODO:" comment. Fill these in; do not fabricate them.
 *   - Image paths are site-root relative (resolve from "/"), e.g.
 *     "assets/images/project-1.jpg" -> "/assets/images/project-1.jpg".
 *
 * Load order in index.html (classic scripts, deferred):
 *   <script src="js/data.js?v=1.5.1" defer></script>
 *   <script src="js/main.js?v=1.5.1" defer></script>
 *   <script src="js/ai-build.js?v=1.5.1" defer></script>
 *
 * CSP note: this is an external same-origin script, so it is allowed by the
 * existing `script-src 'self'` policy. No inline script and no CSP hash change.
 * -----------------------------------------------------------------------------
 */
(function () {
    'use strict';

    var SITE_DATA = {

        /* ---------------------------------------------------------------- Meta */

        meta: {
            version: '1.0.0',
            lastUpdated: '2026-12-13',
            // Bump this whenever data.js changes materially.
            contentStatus: 'verified-core, pending-owner-input'
        },

        /* ------------------------------------------------------------ Profile */

        profile: {
            name: 'Prasad Kalvikatti',
            shortName: 'Prasad',
            handle: 'prasad-droid',
            role: 'Full-Stack Developer',
            locationShort: 'Mumbai, India',
            // TODO(owner): publish a specific locality (e.g. "Andheri West, Mumbai").
            locationFull: null,
            summary:
                "I'm a full-stack developer based in Mumbai, building production web apps " +
                'with React, Node.js, Python and Firebase.',
            focus: 'Full-Stack Development',
            avatar: {
                src: 'assets/images/my-avatar.png',
                alt: 'Portrait of Prasad Kalvikatti',
                width: 200,
                height: 196
            },
            // TODO(owner): set show:true if you are currently open to work.
            availability: {
                show: false,
                text: 'Available for freelance work'
            }
        },

        /* -------------------------------------------------------------- About */

        about: {
            paragraphs: [
                "I'm Prasad Kalvikatti, a full-stack developer based in Mumbai. I build complete " +
                'products end to end - interface, API and database - and I care about shipping them ' +
                'in a way that stays fast and maintainable after launch.',
                'Most of my work sits in the React / Node.js and Python / Django range, with SQL ' +
                'and Firebase behind them. You can follow along on GitHub as prasad-droid.'
            ],
            facts: [
                { label: 'Based in', value: 'Mumbai, India' },
                { label: 'Email', value: 'prasadkalvikatti@gmail.com', href: 'mailto:prasadkalvikatti@gmail.com' },
                { label: 'Phone', value: '+91 90224 28111', href: 'tel:+919022428111' },
                { label: 'Focus', value: 'Full-Stack Development' },
                { label: 'GitHub', value: 'github.com/prasad-droid', href: 'https://github.com/prasad-droid' }
            ]
        },

        /* --------------------------------------------------------- Experience */

        experience: [
            {
                title: 'Full-Stack Developer',
                org: 'PSMCodes',
                meta: '2023 - Present',
                type: 'Web Agency',
                description: 'Build and ship client web applications.'
            },
            {
                title: 'Programming Instructor',
                org: 'Advantech',
                meta: '2020 - 2023',
                type: null,
                // TODO(owner): add one factual line describing this role.
                description: null
            }
        ],

        /* ----------------------------------------------------------- Projects */

        // Category filter keys map to the buttons in the Projects section.
        projectFilters: [
            { key: 'all', label: 'All' },
            { key: 'web-development', label: 'Web Development' },
            { key: 'web-design', label: 'Web Design' },
            { key: 'application', label: 'Application' },
            { key: 'wordpress', label: 'WordPress' },
            { key: 'side-projects', label: 'Side Project' }
        ],

        projects: [
            {
                title: 'Solar System',
                slug: 'solar-system',
                category: 'web-development',
                description:
                    'Interactive planet picker built with SVG and CSS animation. An arc navigator ' +
                    'steps through the eight planets, each with its own facts and imagery, and ' +
                    'headings animate in with a text-scramble effect.',
                stack: ['HTML5', 'CSS3', 'SVG', 'JavaScript'],
                image: 'assets/images/project-1.jpg',
                imageAlt: 'Solar System web application interface',
                liveUrl: 'https://solar-system-azure.vercel.app/',
                note: null,
                role: null,   // TODO(owner): your role on this build.
                outcome: null // TODO(owner): one defensible outcome.
            },
            {
                title: 'CX Card Scanner',
                slug: 'cx-card-scanner',
                category: 'application',
                description:
                    'Cross-platform mobile app that scans customer ID cards and logs the scans. ' +
                    'Firebase Authentication handles sign-in and account creation, and a ' +
                    'Firestore-backed leaderboard ranks companies by month.',
                stack: ['React Native', 'Expo', 'Firebase', 'JavaScript'],
                image: 'assets/images/project-4.jpg',
                imageAlt: 'CX Card Scanner app screens',
                liveUrl: null,
                note: 'Not publicly available',
                role: null,
                outcome: null
            },
            {
                title: 'Bohoo99',
                slug: 'bohoo99',
                category: 'wordpress',
                description:
                    'Website for a boutique guest house, with pages for the property, gallery and ' +
                    'services. Enquiries route straight to a WhatsApp chat from a floating widget, ' +
                    'so guests can reach the team without a contact form.',
                stack: ['WordPress', 'HTML5', 'CSS3', 'JavaScript'],
                image: 'assets/images/project-bohoo99.jpg',
                imageAlt: 'Bohoo99 WordPress site',
                liveUrl: 'https://thebohoo99.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Dev Shelter',
                slug: 'dev-shelter',
                category: 'wordpress',
                description:
                    'Website for a Mumbai serviced-apartment and aparthotel operator. An ' +
                    'availability search takes location, check-in and check-out dates and guest ' +
                    'counts, then lists matching properties; individual locations have their own ' +
                    'detail pages.',
                stack: ['PHP', 'Bootstrap 5', 'jQuery', 'Owl Carousel', 'Google Tag Manager'],
                image: 'assets/images/project-devshelter.jpg',
                imageAlt: 'Dev Shelter serviced-apartment booking website',
                liveUrl: 'https://devshelter.in/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'DesiBiz',
                slug: 'desibiz',
                category: 'wordpress',
                description:
                    'Business directory for the Indian community in the Netherlands, letting ' +
                    'people find verified local trades and service providers. Built as a ' +
                    'server-rendered React app with hand-rolled organisation structured data.',
                stack: ['Next.js', 'React', 'Tailwind CSS', 'JSON-LD'],
                image: 'assets/images/project-desibiz.jpg',
                imageAlt: 'DesiBiz business directory website',
                liveUrl: 'https://desibiz.nl/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Weather Web App',
                slug: 'weather-web-app',
                category: 'side-projects',
                description:
                    'City-search weather app. Type a city to pull the current conditions and ' +
                    'temperature, with a details panel covering cloud cover, humidity, wind, ' +
                    'pressure and the daily min/max, plus shortcuts for recent searches.',
                stack: ['HTML5', 'CSS3', 'JavaScript', 'jQuery', 'REST API'],
                image: 'assets/images/project-7.jpg',
                imageAlt: 'Weather web app showing a forecast',
                liveUrl: 'https://weather4cast.vercel.app/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Quiz Web App',
                slug: 'quiz-web-app',
                category: 'side-projects',
                description:
                    'Trivia quiz with a category and difficulty picker before play starts. ' +
                    'Questions pull from a public question API, the player tracks their score ' +
                    'across the round, and the game can be restarted at any point.',
                stack: ['HTML5', 'CSS3', 'JavaScript', 'jQuery', 'REST API'],
                image: 'assets/images/project-9.png',
                imageAlt: 'Quiz application question screen',
                liveUrl: 'https://quiz-app-psi-gules.vercel.app/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'WhatsApp Message Generator',
                slug: 'whatsapp-message-generator',
                category: 'side-projects',
                description:
                    'Single-page tool that opens a WhatsApp chat from a typed number without ' +
                    'saving the contact first. Validation is inline, and the send button hands ' +
                    'off to the WhatsApp web link.',
                stack: ['HTML5', 'CSS3', 'JavaScript'],
                image: 'assets/images/project-5.png',
                imageAlt: 'WhatsApp message generator interface',
                liveUrl: 'https://sendmessage0.netlify.app',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Morse Code Converter',
                slug: 'morse-code-converter',
                category: 'side-projects',
                description:
                    'Morse code typing trainer in the style of a speed test. Live speed and ' +
                    'accuracy readouts run against a timer, with time and word-count modes, ' +
                    'adjustable 15 to 120 second rounds, and toggles for letters, numbers and ' +
                    'punctuation alongside a tap-to-hear input area.',
                stack: ['HTML5', 'CSS3', 'JavaScript'],
                image: 'assets/images/project-morsetype.png',
                imageAlt: 'Morse code converter interface',
                liveUrl: 'https://morse-type.netlify.app/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Kesarkar Overseas',
                slug: 'kesarkar-overseas',
                category: 'web-design',
                description:
                    'Export website for an Indian trading company, covering product sourcing, ' +
                    'quality assurance and worldwide shipping.',
                stack: ['WordPress', 'Elementor', 'jQuery', 'Google Analytics'],
                image: 'assets/images/project-kesarkar-overseas.jpg',
                imageAlt: 'Kesarkar Overseas export company website',
                liveUrl: 'https://kesarkaroverseas.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Lydia Linens',
                slug: 'lydia-linens',
                category: 'web-development',
                description:
                    'Marketing site for a hospitality linen manufacturer and exporter - cotton ' +
                    'terry towels, bathrobes, bath mats and private-label hotel linen.',
                stack: ['React', 'Vite', 'CSS3'],
                image: 'assets/images/project-lydia-linens.jpg',
                imageAlt: 'Lydia Linens hospitality linen website',
                liveUrl: 'https://lydialinens.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Triveda Exports',
                slug: 'triveda-exports',
                category: 'web-development',
                description:
                    'Export website for a terry towel and hospitality textile manufacturer, with ' +
                    'a product catalogue and a bulk-inquiry path.',
                stack: ['React', 'React Router', 'Vite', 'Netlify'],
                image: 'assets/images/project-triveda-exports.jpg',
                imageAlt: 'Triveda Exports terry towel exporter website',
                liveUrl: 'https://trivedaexports.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Aavira Global Axis',
                slug: 'aavira-global-axis',
                category: 'web-development',
                description:
                    'Product-led agro export site covering turmeric, dry fruits, vermicompost and ' +
                    'fresh produce, with a founder section and enquiry routes.',
                stack: ['React', 'Vite', 'Font Awesome', 'Google Analytics'],
                image: 'assets/images/project-aavira-global-axis.jpg',
                imageAlt: 'Aavira Global Axis agro export website',
                liveUrl: 'https://aaviraglobalaxis.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Prime Route Agencies',
                slug: 'prime-route-agencies',
                category: 'web-design',
                description:
                    'Single-page export site for a trading agency, presenting turmeric, makhana, ' +
                    'fennel seed and pineapple alongside buyer-facing trust signals.',
                stack: ['React', 'Tailwind CSS', 'Vite', 'Lucide Icons'],
                image: 'assets/images/project-primeroute-agencies.jpg',
                imageAlt: 'Prime Route Agencies export website',
                liveUrl: 'https://primerouteagencies.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'SevenKNC Global Exim',
                slug: 'sevenknc-global-exim',
                category: 'web-design',
                description:
                    'B2B site for a dehydrated onion, garlic, ginger and moringa exporter, ' +
                    'listing the product portfolio, industries served and the export process.',
                stack: ['React', 'Vite', 'Google Maps'],
                image: 'assets/images/project-sevenknc-global-exim.jpg',
                imageAlt: 'SevenKNC Global Exim dehydrated food products website',
                liveUrl: 'https://sevenkncglobalexim.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Vinexa Global Enterprises',
                slug: 'vinexa-global-enterprises',
                category: 'web-development',
                description:
                    'Merchant exporter and sourcing site spanning cereals, pulses, spices and ' +
                    'engineering products, with a downloadable product catalogue.',
                stack: ['React', 'React Router', 'Vite', 'Netlify'],
                image: 'assets/images/project-vinexa-global-enterprises.jpg',
                imageAlt: 'Vinexa Global Enterprises merchant exporter website',
                liveUrl: 'https://vinexaglobalenterprises.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Satbhai Exim',
                slug: 'satbhai-exim',
                category: 'web-development',
                description:
                    'Multi-page tote bag exporter site with a product range, custom-printing and ' +
                    'private-label sections, plus an industries-served page.',
                stack: ['React', 'React Router', 'Vite'],
                image: 'assets/images/project-satbhai-exim.jpg',
                imageAlt: 'Satbhai Exim tote bag exporter website',
                liveUrl: 'https://satbhaiexim.com/',
                note: null,
                role: null,
                outcome: null
            },
            {
                title: 'Varidian Exim',
                slug: 'varidian-exim',
                category: 'web-design',
                description:
                    'Agricultural export site for onions, tomatoes and other produce, walking the ' +
                    'sourcing-to-delivery process and who the exporter serves.',
                stack: ['React', 'Vite', 'CSS3'],
                image: 'assets/images/project-varidian-exim.jpg',
                imageAlt: 'Varidian Exim agricultural products website',
                liveUrl: 'https://varidianexim.com/',
                note: null,
                role: null,
                outcome: null
            }
        ],

        /* ------------------------------------------------------------- Skills */

        skills: [
            {
                group: 'Frontend',
                items: ['React', 'JavaScript (ES6+)', 'HTML5', 'CSS3', 'Bootstrap']
            },
            {
                group: 'Backend',
                items: ['Node.js', 'Python', 'Django', 'PHP', 'REST APIs']
            },
            {
                group: 'Data & Services',
                items: ['SQL', 'Firebase', 'MongoDB']
            },
            {
                group: 'UI / UX & Design',
                items: ['Figma', 'Photoshop', 'Illustrator']
            },
            {
                group: 'Tooling & Workflow',
                items: ['Git', 'GitHub', 'Netlify', 'Vercel']
            }
        ],

        /* ----------------------------------------------------------- Services */
        // DRAFT: structure proposed from the owner's real skills and past work.
        // Not yet approved; no prices or delivery promises are implied.
        services: {
            isDraft: true,
            intro: null, // TODO(owner): one short sentence introducing services.
            items: [
                {
                    title: 'Landing pages',
                    description: 'Single-page sites for a product, launch or campaign.',
                    icon: 'fa-window-maximize'
                },
                {
                    title: 'Business websites',
                    description: 'Multi-page marketing sites with a CMS-backed catalogue or content.',
                    icon: 'fa-building'
                },
                {
                    title: 'Web apps',
                    description: 'Full-stack apps with authentication, a database and an API.',
                    icon: 'fa-code'
                },
                {
                    title: 'WordPress builds',
                    description: 'Theme setup and customisation for content-managed sites.',
                    icon: 'fa-blog'
                },
                {
                    title: 'Maintenance & fixes',
                    description: 'Bug fixes, performance passes and ongoing support.',
                    icon: 'fa-screwdriver-wrench'
                }
            ]
        },

        /* ----------------------------------------------------------- Packages */
        // DRAFT tiers for owner approval. Prices and delivery times are null on
        // purpose - set them before this ships. Do not show unapproved numbers.
        packages: {
            isDraft: true,
            currency: 'INR',
            note: 'Final pricing and scope to be confirmed after a short project discussion.',
            tiers: [
                {
                    name: 'Starter',
                    tagline: 'A focused single-page website.',
                    startingAt: null,       // TODO(owner): e.g. 15000
                    deliveryWeeks: null,    // TODO(owner): e.g. 1
                    includes: [
                        'One-page responsive site',
                        'Contact form',
                        'Basic SEO setup',
                        'One round of revisions'
                    ],
                    featured: false
                },
                {
                    name: 'Business',
                    tagline: 'A multi-page site for a growing business.',
                    startingAt: null,       // TODO(owner)
                    deliveryWeeks: null,    // TODO(owner)
                    includes: [
                        'Up to 6 pages',
                        'Content-managed sections',
                        'Contact + enquiry flow',
                        'On-page SEO and analytics',
                        'Two rounds of revisions'
                    ],
                    featured: true
                },
                {
                    name: 'Custom App',
                    tagline: 'A full-stack web application.',
                    startingAt: null,       // TODO(owner)
                    deliveryWeeks: null,    // TODO(owner)
                    includes: [
                        'Discovery and scoping',
                        'Frontend + backend + database',
                        'Authentication and roles',
                        'Deployment and handover',
                        'Post-launch support window'
                    ],
                    featured: false
                }
            ]
        },

        /* ------------------------------------------------------- Testimonials */
        // TODO(owner): paste real client quotes. Shape shown; do not invent.
        // {
        //   quote: '...',
        //   name: '...',
        //   role: '...',
        //   company: '...',
        //   projectSlug: '...' | null,
        //   sourceUrl: '...' | null
        // }
        testimonials: [],

        /* --------------------------------------------------- Education & Certs */
        // TODO(owner): add real records. Shape shown; do not invent.
        // { institution, qualification, field, startYear, endYear }
        education: [],

        // { name, issuer, year, url | null }
        certificates: [],

        /* -------------------------------------------------------------- Contact */

        contact: {
            intro:
                'Happy to talk about full-stack roles, freelance work, or a project you have in mind.',
            email: 'prasadkalvikatti@gmail.com',
            phone: '+91 90224 28111',
            phoneHref: 'tel:+919022428111',
            location: 'Mumbai, India',
            // TODO(owner): publish an address/area you are comfortable sharing.
            address: null,
            mapQuery: 'Mumbai, India',
            mapGoogleUrl: 'https://www.google.com/maps/search/?api=1&query=Mumbai%2C+India'
        },

        socials: [
            {
                label: 'GitHub',
                url: 'https://github.com/prasad-droid',
                icon: 'fab fa-github'
            },
            {
                label: 'LinkedIn',
                url: 'https://www.linkedin.com/in/prasad-kalvikatti/',
                icon: 'fab fa-linkedin'
            },
            {
                label: 'Instagram',
                url: 'https://www.instagram.com/justt.prasad',
                icon: 'fab fa-instagram'
            }
        ],

        /* ---------------------------------------------------------- Navigation */

        navigation: [
            { label: 'Home', href: '#home' },
            { label: 'About', href: '#about' },
            { label: 'Experience', href: '#experience' },
            { label: 'Projects', href: '#projects' },
            { label: 'Services', href: '#services' },
            { label: 'Pricing', href: '#pricing' },
            { label: 'Skills', href: '#skills' },
            { label: 'Contact', href: '#contact' }
        ],

        /* ---------------------------------------------------------------- SEO */

        seo: {
            title: 'Prasad Kalvikatti | Full-Stack Developer',
            description:
                'Full-stack developer in Mumbai building production web apps with React, ' +
                'Node.js, Python and Firebase. View projects, services and contact details.',
            canonical: 'https://prasad-droid.netlify.app/',
            ogImage: 'https://prasad-droid.netlify.app/assets/images/og-image.jpg',
            themeColors: {
                dark: '#0B0F19',
                light: '#f8fafc'
            }
        },

        /* -------------------------------------------------------------- Legal */

        legal: {
            privacy: 'privacy.html',
            terms: 'terms.html',
            // TODO(owner): confirm these exist before linking them in the footer.
            available: false
        },

        /* --------------------------------------------------------- Resume */

        resume: {
            // TODO(owner): drop the PDF in and set the path + filename.
            // e.g. 'assets/resume/Prasad-Kalvikatti-Resume.pdf'
            href: null,
            filename: null,
            available: false
        },

        copyright: {
            holder: 'Prasad Kalvikatti',
            // Year is rendered dynamically; this is only a static fallback.
            fallbackYear: 2026
        }
    };

    // Expose globally for classic scripts and, if ever imported, for CommonJS.
    window.SITE_DATA = SITE_DATA;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = SITE_DATA;
    }
})();
