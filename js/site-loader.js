/**
 * site-loader.js — loads data/site.json and hydrates pages.
 *
 * Static HTML remains the fallback. If fetch fails or JS is disabled, the
 * page still renders the content already present in the markup.
 *
 * Updates are in-place where possible to avoid breaking AI build prehide.
 */
(function () {
  'use strict';

  var JSON_URL = 'data/site.json';

  function byId(id) { return document.getElementById(id); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function txt(el, value) { if (el && typeof value === 'string' && value !== el.textContent) { el.textContent = value; } }
  function attr(el, name, value) { if (el && typeof value === 'string' && value) { el.setAttribute(name, value); } }
  function get(obj, path) {
    var cur = obj;
    for (var i = 0; i < path.length; i++) {
      if (!cur || typeof cur !== 'object' || !(path[i] in cur)) { return undefined; }
      cur = cur[path[i]];
    }
    return cur;
  }

  function setMeta(data) {
    if (data.profile && data.profile.name) {
      qa('[data-site="brand"]').forEach(function (el) { txt(el, data.profile.name); });
      var logo = q('.logo');
      if (logo) { txt(logo, data.profile.name); }
    }
    if (data.profile && data.profile.identity) {
      qa('[data-site="identity"]').forEach(function (el) { txt(el, data.profile.identity); });
    }
    if (data.profile && data.profile.responseTime) {
      qa('[data-site="response-time"]').forEach(function (el) { txt(el, data.profile.responseTime); });
    }
  }

  function renderAvailability(data) {
    var av = data.profile && data.profile.availability;
    qa('[data-availability]').forEach(function (el) {
      if (!av || !av.show) { el.hidden = true; return; }
      el.hidden = false;
      txt(q('.availability-text', el), av.text);
    });
  }

  function isPending(el) {
    return !!(el && el.classList && el.classList.contains('ai-pending'));
  }

  function renderNav(data) {
    var nav = byId('nav-menu');
    if (!nav || !Array.isArray(data.navigation)) { return; }
    var current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var wasPending = isPending(q('li', nav));
    while (nav.firstChild) { nav.removeChild(nav.firstChild); }
    data.navigation.forEach(function (item) {
      if (!item || !item.href || !item.label) { return; }
      var li = document.createElement('li');
      if (wasPending) { li.className = 'ai-pending'; }
      var a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      if (item.href.toLowerCase() === current) { a.setAttribute('aria-current', 'page'); }
      li.appendChild(a);
      nav.appendChild(li);
    });
  }

  function renderFooter(data) {
    var footerNav = q('.footer-nav');
    var current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var footerNavItems = (data.footer && Array.isArray(data.footer.navigation)) ? data.footer.navigation : data.navigation;
    if (footerNav && Array.isArray(footerNavItems)) {
      var pending = isPending(footerNav) || isPending(q('a', footerNav));
      while (footerNav.firstChild) { footerNav.removeChild(footerNav.firstChild); }
      footerNavItems.forEach(function (item) {
        if (!item || !item.href || !item.label) { return; }
        var a = document.createElement('a');
        a.href = item.href;
        a.textContent = item.label;
        if (pending) { a.className = 'ai-pending'; }
        if (item.href.toLowerCase() === current) { a.setAttribute('aria-current', 'page'); }
        footerNav.appendChild(a);
      });
    }
    var cta = q('.footer-cta');
    if (cta && data.footer && data.footer.cta) { txt(cta, data.footer.cta); }
    var copy = q('.footer-copy');
    if (copy && data.footer && data.footer.copyrightName) {
      // Preserve year span if present.
      var year = byId('year');
      var y = year ? year.textContent : String(new Date().getFullYear());
      copy.textContent = '';
      copy.appendChild(document.createTextNode('© '));
      var span = document.createElement('span');
      span.id = 'year';
      span.textContent = y;
      copy.appendChild(span);
      copy.appendChild(document.createTextNode(' ' + data.footer.copyrightName + '. All rights reserved.'));
    }

    var socialLinks = qa('footer .social-links a');
    if (data.profile && socialLinks.length) {
      var map = {
        'github': data.profile.githubUrl,
        'linkedin': data.profile.linkedinUrl,
        'instagram': data.profile.instagramUrl
      };
      socialLinks.forEach(function (a) {
        var href = (a.getAttribute('href') || '').toLowerCase();
        if (href.indexOf('github.com') > -1 && map.github) { a.href = map.github; }
        if (href.indexOf('linkedin.com') > -1 && map.linkedin) { a.href = map.linkedin; }
        if (href.indexOf('instagram.com') > -1 && map.instagram) { a.href = map.instagram; }
      });
    }
  }

  function renderHome(data) {
    if (!document.body.classList.contains('page-home')) { return; }
    var hero = data.home && data.home.hero;
    if (hero) {
      txt(q('#home .hero-role'), hero.eyebrow);
      txt(q('#home h1'), hero.title);
      txt(q('#home .hero-summary'), hero.summary);
      var ctas = qa('#home .cta-group a');
      if (ctas[0] && hero.primaryCta) { txt(ctas[0], hero.primaryCta.label); attr(ctas[0], 'href', hero.primaryCta.href); }
      if (ctas[1] && hero.secondaryCta) { txt(ctas[1], hero.secondaryCta.label); attr(ctas[1], 'href', hero.secondaryCta.href); }
    }
    var teaser = data.home && data.home.aboutTeaser;
    if (teaser) {
      if (teaser.title) {
        var aboutTitle = q('#about .section-title');
        if (aboutTitle) {
          var parts = String(teaser.title).split(' ');
          if (parts.length > 1) {
            aboutTitle.textContent = '';
            aboutTitle.appendChild(document.createTextNode(parts.slice(0, -1).join(' ') + ' '));
            var span = document.createElement('span');
            span.textContent = parts.slice(-1)[0];
            aboutTitle.appendChild(span);
          } else {
            aboutTitle.textContent = teaser.title;
          }
        }
      }
      var aboutText = q('#about .about-text');
      var desired = teaser.paragraphs || [];
      if (aboutText) {
        var ps = qa('p', aboutText);
        var ctaGroup = q('.cta-group', aboutText);
        if (ps.length !== desired.length) {
          ps.forEach(function (p) { p.remove(); });
          desired.forEach(function (p, i) {
            var el = document.createElement('p');
            el.textContent = p;
            if (ctaGroup) { aboutText.insertBefore(el, ctaGroup); }
            else { aboutText.appendChild(el); }
          });
          if (sectionIsPending(aboutText)) { markPendingWithin(aboutText); }
          ps = qa('p', aboutText);
        }
        desired.forEach(function (p, i) { if (ps[i]) { txt(ps[i], p); } });
      }
      var aboutCta = q('#about .about-text .cta-group a');
      if (aboutCta && teaser.cta) { txt(aboutCta, teaser.cta.label); attr(aboutCta, 'href', teaser.cta.href); }
    }
    var featured = data.home && data.home.featuredProjects;
    if (featured) {
      var fCta = q('#featured .projects-more a');
      if (fCta && featured.cta) { txt(fCta, featured.cta.label); attr(fCta, 'href', featured.cta.href); }
      var grid = q('#featured .projects-grid');
      var projects = Array.isArray(data.projects) ? data.projects : [];
      var wanted = (featured.slugs || []).map(function (slug) {
        for (var i = 0; i < projects.length; i++) { if (projects[i].slug === slug) { return projects[i]; } }
        return null;
      }).filter(Boolean);
      if (grid) {
        var cards = qa('.project-card', grid);
        var pending = sectionIsPending(grid);
        if (cards.length !== wanted.length) {
          while (grid.firstChild) { grid.removeChild(grid.firstChild); }
          wanted.forEach(function (p) { grid.appendChild(buildProjectCard(p)); });
          if (pending) { markPendingWithin(grid); }
          cards = qa('.project-card', grid);
        }
        wanted.forEach(function (p, i) {
          var card = cards[i];
          if (!card) { return; }
          card.setAttribute('data-category', p.category || '');
          var img = q('img', card); if (img) { img.src = p.image || img.src; img.alt = p.imageAlt || img.alt; }
          txt(q('h3', card), p.title);
          txt(q('.project-category', card), p.categoryLabel || p.category);
          txt(q('.project-desc', card), p.description);
          var stack = q('.project-stack', card);
          if (stack && Array.isArray(p.stack)) {
            var lis = qa('li', stack);
            if (lis.length !== p.stack.length) {
              while (stack.firstChild) { stack.removeChild(stack.firstChild); }
              p.stack.forEach(function (s) { var li = document.createElement('li'); li.className = 'skill-tag'; li.textContent = s; stack.appendChild(li); });
              if (pending) { markPendingWithin(stack); }
            } else {
              p.stack.forEach(function (s, j) { if (lis[j]) { txt(lis[j], s); } });
            }
          }
          var todo = q('.project-desc .todo-inline', card);
          if (p.roleOutcome && String(p.roleOutcome).trim()) {
            if (todo) { txt(todo, p.roleOutcome); }
            else {
              var descEl = q('.project-desc', card);
              if (descEl) { descEl.appendChild(document.createTextNode(' ')); var span = document.createElement('span'); span.className = 'todo-inline'; span.textContent = p.roleOutcome; descEl.appendChild(span); }
            }
          } else if (todo) {
            var prev = todo.previousSibling; if (prev && prev.nodeType === 3 && !prev.textContent.trim()) { prev.remove(); } todo.remove();
          }
          renderProjectActions(q('.project-actions', card), p);
        });
      }
    }
    var contactCta = data.home && data.home.contactCta;
    if (contactCta) {
      var ct = q('#contact-cta-title, #contact .section-title');
      if (ct && contactCta.title) {
        var parts = String(contactCta.title).split(' ');
        if (parts.length > 2) {
          ct.textContent = '';
          ct.appendChild(document.createTextNode(parts.slice(0, -1).join(' ') + ' '));
          var span2 = document.createElement('span');
          span2.textContent = parts.slice(-1)[0];
          ct.appendChild(span2);
        } else {
          ct.textContent = contactCta.title;
        }
      }
      txt(q('#contact .contact-info h3'), contactCta.heading);
      txt(q('#contact [data-contact="intro"]'), contactCta.text);
      var links = qa('#contact .cta-group a');
      if (links[0] && contactCta.primaryCta) { txt(links[0], contactCta.primaryCta.label); attr(links[0], 'href', contactCta.primaryCta.href); }
      if (links[1] && contactCta.secondaryCta) { txt(links[1], contactCta.secondaryCta.label); attr(links[1], 'href', contactCta.secondaryCta.href); }
    }
  }

  function renderAbout(data) {
    if (!document.body.classList.contains('page-about')) { return; }
    var hero = data.about && data.about.hero;
    if (hero) {
      txt(q('#page-hero .hero-role'), hero.eyebrow);
      txt(q('#page-title'), hero.title);
      txt(q('.page-hero-summary'), hero.summary);
    }
    var aboutText = q('#about .about-text');
    var aboutParagraphs = (data.about && data.about.paragraphs) || [];
    if (aboutText) {
      var ps = qa('p', aboutText);
      var ctaGroup = q('.cta-group', aboutText);
      if (ps.length !== aboutParagraphs.length) {
        ps.forEach(function (p) { p.remove(); });
        aboutParagraphs.forEach(function (p) {
          var el = document.createElement('p');
          el.textContent = p;
          if (ctaGroup) { aboutText.insertBefore(el, ctaGroup); }
          else { aboutText.appendChild(el); }
        });
        if (sectionIsPending(aboutText)) { markPendingWithin(aboutText); }
        ps = qa('p', aboutText);
      }
      aboutParagraphs.forEach(function (p, i) { if (ps[i]) { txt(ps[i], p); } });
    }
    var factsWrap = q('.about-facts');
    var factsData = (data.about && data.about.facts) || [];
    if (factsWrap) {
      var facts = qa(':scope > div', factsWrap);
      if (!facts.length) { facts = qa('.about-facts > div'); }
      var pending = sectionIsPending(factsWrap);
      if (facts.length !== factsData.length) {
        while (factsWrap.firstChild) { factsWrap.removeChild(factsWrap.firstChild); }
        factsData.forEach(function (fact) {
          var row = document.createElement('div');
          var dt = document.createElement('dt'); dt.textContent = fact.label || '';
          var dd = document.createElement('dd');
          if (fact.href) { var a = document.createElement('a'); a.href = fact.href; a.textContent = fact.value || ''; if (/^https?:/.test(fact.href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } dd.appendChild(a); }
          else { dd.textContent = fact.value || ''; }
          row.appendChild(dt); row.appendChild(dd); factsWrap.appendChild(row);
        });
        if (pending) { markPendingWithin(factsWrap); }
        facts = qa(':scope > div', factsWrap);
      }
      factsData.forEach(function (fact, i) {
        var row = facts[i];
        if (!row) { return; }
        txt(q('dt', row), fact.label);
        var dd = q('dd', row);
        if (!dd) { return; }
        var a = q('a', dd);
        if (fact.href) {
          if (!a) { dd.textContent = ''; a = document.createElement('a'); dd.appendChild(a); }
          a.href = fact.href; txt(a, fact.value);
          if (/^https?:/.test(fact.href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        } else {
          if (a) { a.remove(); }
          txt(dd, fact.value);
        }
      });
    }
    var timeline = q('.timeline');
    var exps = (data.about && data.about.experience) || [];
    if (timeline) {
      var items = qa('.timeline-item', timeline);
      var pending = sectionIsPending(timeline);
      if (items.length !== exps.length) {
        while (timeline.firstChild) { timeline.removeChild(timeline.firstChild); }
        exps.forEach(function (exp) {
          var item = document.createElement('article');
          item.className = 'timeline-item';
          var head = document.createElement('div'); head.className = 'timeline-head';
          var h3 = document.createElement('h3'); h3.textContent = exp.title || '';
          var org = document.createElement('p'); org.className = 'timeline-org'; org.textContent = exp.org || '';
          head.appendChild(h3); head.appendChild(org);
          var meta = document.createElement('p'); meta.className = 'timeline-meta';
          meta.appendChild(document.createTextNode(exp.meta || ''));
          if (exp.type) { var badge = document.createElement('span'); badge.className = 'timeline-badge'; badge.textContent = exp.type; meta.appendChild(document.createTextNode(' ')); meta.appendChild(badge); }
          item.appendChild(head); item.appendChild(meta);
          if (exp.description) { var d = document.createElement('p'); d.className = 'timeline-desc'; d.textContent = exp.description; item.appendChild(d); }
          timeline.appendChild(item);
        });
        if (pending) { markPendingWithin(timeline); }
        items = qa('.timeline-item', timeline);
      }
      exps.forEach(function (exp, i) {
        var item = items[i];
        if (!item) { return; }
        txt(q('h3', item), exp.title);
        txt(q('.timeline-org', item), exp.org);
        var meta = q('.timeline-meta', item);
        if (meta) {
          var badge = q('.timeline-badge', meta);
          meta.textContent = exp.meta || '';
          if (exp.type) {
            meta.appendChild(document.createTextNode(' '));
            var b = badge || document.createElement('span');
            b.className = 'timeline-badge';
            b.textContent = exp.type;
            meta.appendChild(b);
          }
        }
        var desc = q('.timeline-desc', item);
        if (desc && exp.description) { txt(desc, exp.description); }
        else if (!desc && exp.description) {
          var p = document.createElement('p'); p.className = 'timeline-desc'; p.textContent = exp.description; item.appendChild(p);
        }
      });
    }
    var skillsWrap = q('.skills');
    var skillsData = (data.about && data.about.skills) || [];
    if (skillsWrap) {
      var groups = qa('.skill-group', skillsWrap);
      var pending = sectionIsPending(skillsWrap);
      if (groups.length !== skillsData.length) {
        while (skillsWrap.firstChild) { skillsWrap.removeChild(skillsWrap.firstChild); }
        skillsData.forEach(function (group) {
          var g = document.createElement('div'); g.className = 'skill-group';
          var h3 = document.createElement('h3'); h3.textContent = group.group || '';
          var tags = document.createElement('div'); tags.className = 'skill-tags';
          (group.items || []).forEach(function (s) { var span = document.createElement('span'); span.className = 'skill-tag'; span.textContent = s; tags.appendChild(span); });
          g.appendChild(h3); g.appendChild(tags); skillsWrap.appendChild(g);
        });
        if (pending) { markPendingWithin(skillsWrap); }
        groups = qa('.skill-group', skillsWrap);
      }
      skillsData.forEach(function (group, i) {
        var g = groups[i];
        if (!g) { return; }
        txt(q('h3', g), group.group);
        var tagsWrap = q('.skill-tags', g);
        if (tagsWrap) {
          var tags = qa('.skill-tag', tagsWrap);
          if (tags.length !== (group.items || []).length) {
            while (tagsWrap.firstChild) { tagsWrap.removeChild(tagsWrap.firstChild); }
            (group.items || []).forEach(function (s) { var span = document.createElement('span'); span.className = 'skill-tag'; span.textContent = s; tagsWrap.appendChild(span); });
            if (pending) { markPendingWithin(tagsWrap); }
          } else {
            (group.items || []).forEach(function (s, j) { if (tags[j]) { txt(tags[j], s); } });
          }
        }
      });
    }
  }

  /* Project cards can offer a case study, a live site, or both. The note is
     only used when neither link exists, so nobody sees a dead action. */
  function renderProjectActions(actions, p) {
    if (!actions) { return; }
    while (actions.firstChild) { actions.removeChild(actions.firstChild); }

    if (p.caseStudyUrl) {
      var caseLink = document.createElement('a');
      caseLink.href = p.caseStudyUrl;
      caseLink.className = 'btn btn-small btn-secondary';
      caseLink.textContent = 'Case study';
      actions.appendChild(caseLink);
    }

    if (p.liveUrl) {
      var liveLink = document.createElement('a');
      liveLink.href = p.liveUrl;
      liveLink.target = '_blank';
      liveLink.rel = 'noopener noreferrer';
      liveLink.className = 'btn btn-small';
      liveLink.textContent = 'Live site';
      actions.appendChild(liveLink);
    }

    if (!p.caseStudyUrl && !p.liveUrl) {
      var note = document.createElement('span');
      note.className = 'project-note';
      note.textContent = p.note || 'Not publicly available';
      actions.appendChild(note);
    }
  }

  function buildProjectCard(p) {
    var card = document.createElement('article');
    card.className = 'project-card glass-panel';
    card.setAttribute('data-category', p.category || '');
    var imgWrap = document.createElement('div'); imgWrap.className = 'project-img';
    var img = document.createElement('img');
    if (p.image) { img.src = p.image; }
    img.alt = p.imageAlt || p.title || '';
    img.loading = 'lazy'; img.decoding = 'async'; img.width = 1200; img.height = 675;
    if (!p.image) { img.style.display = 'none'; }
    imgWrap.appendChild(img); card.appendChild(imgWrap);
    var info = document.createElement('div'); info.className = 'project-info';
    var h3 = document.createElement('h3'); h3.textContent = p.title || ''; info.appendChild(h3);
    var cat = document.createElement('p'); cat.className = 'project-category'; cat.textContent = p.categoryLabel || p.category || ''; info.appendChild(cat);
    var desc = document.createElement('p'); desc.className = 'project-desc'; desc.textContent = p.description || ''; info.appendChild(desc);
    if (p.roleOutcome && String(p.roleOutcome).trim()) {
      desc.appendChild(document.createTextNode(' '));
      var todo = document.createElement('span'); todo.className = 'todo-inline'; todo.textContent = p.roleOutcome; desc.appendChild(todo);
    }
    var stack = document.createElement('ul'); stack.className = 'project-stack'; stack.setAttribute('aria-label', 'Technologies used');
    (p.stack || []).forEach(function (s) { var li = document.createElement('li'); li.className = 'skill-tag'; li.textContent = s; stack.appendChild(li); });
    info.appendChild(stack);
    var actions = document.createElement('div'); actions.className = 'project-actions';
    renderProjectActions(actions, p);
    info.appendChild(actions);
    card.appendChild(info);
    return card;
  }

  function renderProjectsPage(data) {
    if (!document.body.classList.contains('page-projects')) { return; }
    var hero = data.projectsPage && data.projectsPage.hero;
    if (hero) {
      txt(q('#page-hero .hero-role'), hero.eyebrow);
      txt(q('#page-title'), hero.title);
      txt(q('.page-hero-summary'), hero.summary);
    }
    var grid = q('.projects-grid');
    var projects = Array.isArray(data.projects) ? data.projects : [];
    if (!grid) { return; }

    var cards = qa('.project-card', grid);
    var pending = sectionIsPending(grid);
    if (cards.length !== projects.length) {
      while (grid.firstChild) { grid.removeChild(grid.firstChild); }
      projects.forEach(function (p) { grid.appendChild(buildProjectCard(p)); });
      if (pending) { markPendingWithin(grid); }
      cards = qa('.project-card', grid);
      // Re-render filters/cap with new cards
      if (typeof window.renderProjects === 'function') { window.renderProjects(); }
    }
    projects.forEach(function (p, i) {
      var card = cards[i];
      if (!card) { return; }
      card.setAttribute('data-category', p.category || '');
      var img = q('img', card); if (img) { img.src = p.image || img.src; img.alt = p.imageAlt || img.alt; }
      txt(q('h3', card), p.title);
      txt(q('.project-category', card), p.categoryLabel || p.category);
      txt(q('.project-desc', card), p.description);
      var todo = q('.project-desc .todo-inline', card);
      if (p.roleOutcome && String(p.roleOutcome).trim()) {
        if (todo) {
          txt(todo, p.roleOutcome);
        } else {
          var descEl = q('.project-desc', card);
          if (descEl) {
            descEl.appendChild(document.createTextNode(' '));
            var span = document.createElement('span');
            span.className = 'todo-inline';
            span.textContent = p.roleOutcome;
            descEl.appendChild(span);
          }
        }
      } else {
        if (todo) {
          // Remove the placeholder span (and any trailing/leading whitespace node left behind).
          var prev = todo.previousSibling;
          if (prev && prev.nodeType === 3 && !prev.textContent.trim()) { prev.remove(); }
          todo.remove();
        }
      }
      var stack = qa('.project-stack li', card);
      (p.stack || []).forEach(function (s, j) { if (stack[j]) { txt(stack[j], s); } });
      renderProjectActions(q('.project-actions', card), p);
    });
  }

  function buildServiceCard(pkg) {
    var card = document.createElement('article');
    card.className = 'service-card glass-panel';
    var label = document.createElement('p'); label.className = 'service-status'; label.textContent = pkg.status || '';
    var h3 = document.createElement('h3'); h3.textContent = pkg.name || '';
    var price = document.createElement('p'); price.className = 'service-price'; price.textContent = pkg.startingPrice || '';
    var timeline = document.createElement('p'); timeline.className = 'service-timeline'; timeline.textContent = pkg.timeline || '';
    var summary = document.createElement('p'); summary.textContent = pkg.summary || '';
    var ul = document.createElement('ul');
    (pkg.includes || []).forEach(function (line) { var li = document.createElement('li'); li.textContent = line; ul.appendChild(li); });
    var terms = document.createElement('p'); terms.className = 'service-terms'; terms.textContent = pkg.terms || '';
    var cta = document.createElement('a');
    cta.className = 'btn btn-small btn-primary service-cta';
    cta.href = 'contact.html#contact-form';
    cta.setAttribute('data-package-cta', '');
    cta.setAttribute('data-package-name', pkg.name || '');
    cta.setAttribute('data-package-price', pkg.startingPrice || '');
    cta.setAttribute('data-package-terms', pkg.terms || '');
    cta.textContent = pkg.ctaLabel || 'Request this package';

    card.appendChild(label);
    card.appendChild(h3);
    if (pkg.startingPrice) { card.appendChild(price); }
    if (pkg.timeline) { card.appendChild(timeline); }
    card.appendChild(summary);
    card.appendChild(ul);
    card.appendChild(terms);
    card.appendChild(cta);
    return card;
  }

  function renderServices(data) {
    if (!document.body.classList.contains('page-services')) { return; }
    var hero = data.services && data.services.hero;
    if (hero) {
      txt(q('#page-hero .hero-role'), hero.eyebrow);
      txt(q('#page-title'), hero.title);
      txt(q('.page-hero-summary'), hero.summary);
    }
    qa('[data-services-intro]').forEach(function (el) {
      txt(el, data.services && data.services.intro);
    });

    var root = q('#services-root');
    var categories = (data.services && Array.isArray(data.services.categories) && data.services.categories.length)
      ? data.services.categories
      : [{ name: '', packages: (data.services && data.services.packages) || [] }];

    if (root) {
      var pending = sectionIsPending(root);
      // Rebuild for simplicity when categories are used.
      while (root.firstChild) { root.removeChild(root.firstChild); }
      categories.forEach(function (cat) {
        var block = document.createElement('div');
        block.className = 'service-category';
        if (cat.name) {
          var h = document.createElement('h3');
          h.className = 'section-title service-category-title';
          h.textContent = cat.name;
          block.appendChild(h);
        }
        var grid = document.createElement('div');
        grid.className = 'services-grid';
        (cat.packages || []).forEach(function (pkg) { grid.appendChild(buildServiceCard(pkg)); });
        block.appendChild(grid);
        root.appendChild(block);
      });
      if (pending) { markPendingWithin(root); }
      return;
    }

    // Backward compat: flat grid
    var grid = q('.services-grid');
    var pkgs = (data.services && data.services.packages) || [];
    if (grid) {
      var cards = qa('.service-card', grid);
      var pendingFlat = sectionIsPending(grid);
      if (cards.length !== pkgs.length) {
        while (grid.firstChild) { grid.removeChild(grid.firstChild); }
        pkgs.forEach(function (pkg) { grid.appendChild(buildServiceCard(pkg)); });
        if (pendingFlat) { markPendingWithin(grid); }
        cards = qa('.service-card', grid);
      }
      pkgs.forEach(function (pkg, i) {
        var card = cards[i];
        if (!card) { return; }
        txt(q('.service-status', card), pkg.status);
        txt(q('h3', card), pkg.name);
        var summary = q('p:not(.service-status):not(.service-price):not(.service-timeline):not(.service-terms)', card);
        if (summary) { txt(summary, pkg.summary); }
        txt(q('.service-terms', card), pkg.terms);
      });
    }
  }

  function renderFaq(data) {
    var root = q('#faq-root');
    if (!root) { return; }
    var items = (data.services && data.services.faq) || [];
    var pending = sectionIsPending(root);
    while (root.firstChild) { root.removeChild(root.firstChild); }
    items.forEach(function (item) {
      var wrap = document.createElement('div');
      wrap.className = 'faq-item';
      var h3 = document.createElement('h3');
      h3.textContent = item.question || '';
      var p = document.createElement('p');
      p.textContent = item.answer || '';
      wrap.appendChild(h3);
      wrap.appendChild(p);
      root.appendChild(wrap);
    });
    if (pending) { markPendingWithin(root); }
  }

  function markPendingWithin(root) {
    if (!root) { return; }
    var selector = 'h1,h2,h3,h4,p,dt,dd,.section-title,.btn,.filter-btn,.filter-status,.project-card,.timeline-item,.skill-group,.form-group,.form-privacy,.social-links li,.contact-info li,.about-facts > div,.mapbox,.map-caption,.footer-cta,.footer-links li,.service-card,.testimonial-card,.placeholder-block,.policy-section,blockquote,.logo,.nav-links li,.theme-toggle,.accent-picker,.skill-tag,.contact-icon,img';
    qa(selector, root).forEach(function (el) { el.classList.add('ai-pending'); });
    if (root.matches && root.matches(selector)) { root.classList.add('ai-pending'); }

    // Safety: if the AI build already revealed this section (or never will),
    // don't leave newly injected nodes hidden forever.
    var revealIfDone = function () {
      var sec = root.closest ? root.closest('section, header, footer') : null;
      if (!sec) { return; }
      if (sec.__aiPending === false || sec.dataset.aiBuilt === 'true' || window.__AI_REVEALED__) {
        qa('.ai-pending', sec).forEach(function (el) { el.classList.remove('ai-pending'); el.classList.add('ai-built'); });
        if (sec.classList.contains('ai-pending')) { sec.classList.remove('ai-pending'); sec.classList.add('ai-built'); }
        return true;
      }
      return false;
    };
    if (revealIfDone()) { return; }
    document.addEventListener('ai:reveal', function () { setTimeout(revealIfDone, 0); }, { once: false });
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (revealIfDone() || tries > 120) { clearInterval(timer); }
    }, 250);
  }

  function sectionIsPending(container) {
    if (!container) { return false; }
    if (container.classList && container.classList.contains('ai-pending')) { return true; }
    if (q('.ai-pending', container)) { return true; }
    var section = container.closest ? container.closest('section, header, footer') : null;
    return !!(section && section.__aiPending);
  }

  function testimonialHost(url) {
    if (!url) { return ''; }
    try { return new URL(url, location.href).hostname.replace(/^www\./, ''); }
    catch (e) { return url; }
  }

  function buildTestimonialCard(item) {
    var card = document.createElement('article');
    card.className = 'testimonial-card glass-panel';

    var project = document.createElement('p');
    project.className = 'testimonial-project';
    project.textContent = item.project || '';
    if (!project.textContent) { project.hidden = true; }

    var quote = document.createElement('blockquote');
    quote.textContent = item.quote || '';

    var meta = document.createElement('p');
    meta.className = 'testimonial-meta';
    var name = item.name || '';
    var company = item.company || '';
    var person = document.createElement('span');
    person.className = 'testimonial-person';
    person.textContent = name || company || 'Client';
    meta.appendChild(person);

    var contextParts = [];
    if (company && company !== name) { contextParts.push(company); }
    if (item.project && item.project !== company) { contextParts.push(item.project); }
    if (contextParts.length) {
      var context = document.createElement('span');
      context.className = 'testimonial-context';
      context.textContent = contextParts.join(' · ');
      meta.appendChild(context);
    }

    if (item.url) {
      var link = document.createElement('a');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = testimonialHost(item.url);
      meta.appendChild(link);
    }

    card.appendChild(project);
    card.appendChild(quote);
    card.appendChild(meta);
    return card;
  }

  function renderTestimonials(data) {
    var items = (data.testimonials && data.testimonials.items) || [];
    qa('.testimonials-grid').forEach(function (grid) {
      var pending = sectionIsPending(grid);
      while (grid.firstChild) { grid.removeChild(grid.firstChild); }
      items.forEach(function (item) { grid.appendChild(buildTestimonialCard(item)); });
      if (pending) { markPendingWithin(grid); }
    });
    qa('[data-testimonials-intro]').forEach(function (el) {
      txt(el, data.testimonials && data.testimonials.intro);
    });
  }

  function renderContact(data) {
    if (!document.body.classList.contains('page-contact')) { return; }
    var hero = data.contact && data.contact.hero;
    if (hero) {
      txt(q('#page-hero .hero-role'), hero.eyebrow);
      txt(q('#page-title'), hero.title);
      txt(q('.page-hero-summary'), hero.summary);
    }
    txt(q('[data-contact="intro"]'), data.contact && data.contact.intro);
    txt(q('[data-contact="form-privacy"]'), data.contact && data.contact.formPrivacyNote);
    var emailLink = q('.contact-info a[href^="mailto:"]');
    if (emailLink && data.profile && data.profile.email) { emailLink.href = 'mailto:' + data.profile.email; txt(emailLink, data.profile.email); }
    var phoneLink = q('.contact-info a[href^="tel:"]');
    if (phoneLink && data.profile) { phoneLink.href = data.profile.phoneHref || ('tel:' + (data.profile.phone || '')); txt(phoneLink, data.profile.phone || ''); }
    var loc = q('[data-contact="location"]');
    if (loc && data.profile && data.profile.location) {
      // Preserve/refresh location note span only when a note exists.
      var existingTodo = q('.todo-inline', loc);
      var noteText = (data.profile.locationNote && String(data.profile.locationNote).trim()) ? data.profile.locationNote : '';
      loc.textContent = data.profile.location + (noteText ? ' ' : '');
      if (noteText) {
        var t = existingTodo || document.createElement('span');
        t.className = 'todo-inline';
        t.textContent = noteText;
        loc.appendChild(t);
      } else if (existingTodo) {
        existingTodo.remove();
      }
    }
    var map = data.contact && data.contact.map;
    if (map) {
      var iframe = q('.mapbox iframe');
      if (iframe) { if (map.title) iframe.title = map.title; if (map.embedUrl) iframe.src = map.embedUrl; }
      var caption = q('.map-caption');
      if (caption) {
        var mapNote = (map.locationNote && String(map.locationNote).trim()) ? map.locationNote : '';
        caption.textContent = (map.caption || '') + (mapNote ? ' ' : '');
        if (mapNote) {
          var todo2 = document.createElement('span');
          todo2.className = 'todo-inline';
          todo2.textContent = mapNote;
          caption.appendChild(todo2);
        }
      }
    }
  }

  function renderPolicy(data, key, pageClass) {
    if (!document.body.classList.contains(pageClass)) { return; }
    var policy = data[key];
    if (!policy) { return; }
    if (policy.hero) {
      txt(q('#page-hero .hero-role'), policy.hero.eyebrow);
      txt(q('#page-title'), policy.hero.title);
      txt(q('.page-hero-summary'), policy.hero.summary);
    }
    var notice = q('.placeholder-block p');
    if (notice && policy.notice) { txt(notice, policy.notice); }
    var body = q('.policy-body');
    var pdata = policy.sections || [];
    if (body) {
      var sections = qa('.policy-section', body);
      var pending = sectionIsPending(body);
      if (sections.length !== pdata.length) {
        while (body.firstChild) { body.removeChild(body.firstChild); }
        pdata.forEach(function (section) {
          var wrap = document.createElement('div'); wrap.className = 'policy-section';
          var h2 = document.createElement('h2'); h2.textContent = section.heading || ''; wrap.appendChild(h2);
          (section.paragraphs || []).forEach(function (p) { var el = document.createElement('p'); el.textContent = p; wrap.appendChild(el); });
          body.appendChild(wrap);
        });
        if (pending) { markPendingWithin(body); }
        sections = qa('.policy-section', body);
      }
      pdata.forEach(function (section, i) {
        var wrap = sections[i];
        if (!wrap) { return; }
        txt(q('h2', wrap), section.heading);
        var ps = qa('p', wrap);
        if (ps.length !== (section.paragraphs || []).length) {
          // keep h2, rebuild paragraphs
          qa('p', wrap).forEach(function (p) { p.remove(); });
          (section.paragraphs || []).forEach(function (p) { var el = document.createElement('p'); el.textContent = p; wrap.appendChild(el); });
          if (pending) { markPendingWithin(wrap); }
        } else {
          (section.paragraphs || []).forEach(function (p, j) { if (ps[j]) { txt(ps[j], p); } });
        }
      });
    }
  }

  function apply(data) {
    window.SITE_CONTENT = data;
    setMeta(data);
    renderAvailability(data);
    renderNav(data);
    renderFooter(data);
    renderHome(data);
    renderAbout(data);
    renderProjectsPage(data);
    renderServices(data);
    renderFaq(data);
    renderTestimonials(data);
    renderContact(data);
    renderPolicy(data, 'privacy', 'page-privacy');
    renderPolicy(data, 'terms', 'page-terms');
    document.dispatchEvent(new CustomEvent('sitecontent:loaded', { detail: data }));
  }

  function load() {
    var inline = window.SITE_CONTENT_DATA;
    if (inline && typeof inline === 'object') {
      // Use inline/JS data immediately (works on file://), then refresh from JSON when possible.
      try { apply(inline); } catch (e) { /* ignore */ }
    }

    fetch(JSON_URL, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
      .then(apply)
      .catch(function (err) {
        if (window.SITE_CONTENT_DATA && typeof window.SITE_CONTENT_DATA === 'object') {
          // Already applied inline fallback.
          return;
        }
        if (window.console && console.warn) { console.warn('site-loader: using static content', err); }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
