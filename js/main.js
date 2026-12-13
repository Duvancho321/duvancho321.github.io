(function () {
  var UI = {
    es: {
      eyebrow: 'Del dato al pronóstico', cta1: 'Investigación', cta2: 'Proyectos', hint: 'Mueve el cursor para agitar el flujo.',
      nav: ['Perfil', 'Investigación', 'Publicaciones', 'Trayectoria', 'Proyectos', 'Charlas', 'Comunidad', 'Habilidades'],
      secs: ['Perfil', 'Líneas de investigación', 'Publicaciones y presentaciones', 'Trayectoria', 'Proyectos', 'Slides y charlas', 'Docencia y comunidad', 'Habilidades técnicas'],
      current: 'En curso', awards: 'Distinciones', ops: 'Sistemas operativos y capacidades', all: 'Repositorios públicos',
      all_f: 'Todos', filt: { all: 'Todas', air: 'Calidad del aire', tropical: 'Ciclones tropicales', other: 'Otros' },
      types: { poster: 'Póster', talk: 'Charla', contribution: 'Contribución', abstract: 'Resumen', paper: 'Artículo' },
      more: 'Ver detalle', foot: 'Hecho a mano · Mapa: Natural Earth · Actualizado dic 2026', updated: 'actualizado', none: 'Sin descripción'
    },
    en: {
      eyebrow: 'From data to forecast', cta1: 'Research', cta2: 'Projects', hint: 'Move your cursor to stir the flow.',
      nav: ['About', 'Research', 'Publications', 'Career', 'Projects', 'Talks', 'Community', 'Skills'],
      secs: ['About', 'Research interests', 'Publications & presentations', 'Career', 'Projects', 'Slides & talks', 'Teaching & community', 'Technical skills'],
      current: 'In progress', awards: 'Distinctions', ops: 'Operational systems & capabilities', all: 'Public repositories',
      all_f: 'All', filt: { all: 'All', air: 'Air quality', tropical: 'Tropical cyclones', other: 'Other' },
      types: { poster: 'Poster', talk: 'Talk', contribution: 'Contribution', abstract: 'Abstract', paper: 'Paper' },
      more: 'Details', foot: 'Handmade · Map: Natural Earth · Updated Dec 2026', updated: 'updated', none: 'No description'
    }
  };
  var IDS = ['about', 'research', 'publications', 'career', 'projects', 'talks', 'community', 'skills'];
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var tr = function (v, l) { return (v && typeof v === 'object' && !Array.isArray(v)) ? (v[l] || v.en || '') : v; };
  var md = function (s) { return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>'); };

  var lang = localStorage.getItem('lang') || ((navigator.language || 'es').toLowerCase().indexOf('es') === 0 ? 'es' : 'en');
  var theme = localStorage.getItem('theme') || 'dark';
  var C, P = [], pubFilter = 'all', projFilter = 'all';

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    $('theme').textContent = theme === 'dark' ? '☀' : '☾';
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = theme === 'dark' ? '#0B1020' : '#F6F8FD';
  }

  function render() {
    var u = UI[lang];
    document.documentElement.lang = lang;
    $('lang').textContent = lang === 'es' ? 'EN' : 'ES';
    $('h-eyebrow').textContent = u.eyebrow; $('h-name').textContent = C.name; $('h-tag').textContent = tr(C.tagline, lang);
    $('h-roles').innerHTML = C.roles[lang].map(function (r) { return '<span class="chip">' + esc(r) + '</span>'; }).join('');
    $('h-cta1').textContent = u.cta1; $('h-cta2').textContent = u.cta2; $('h-hint').textContent = u.hint;
    $('menu').innerHTML = IDS.map(function (id, i) { return '<a href="#' + id + '">' + esc(u.nav[i]) + '</a>'; }).join('');
    IDS.forEach(function (id, i) {
      var h = document.querySelector('#' + id + ' .sec');
      h.innerHTML = '<span class="n">' + String(i + 1).padStart(2, '0') + '</span>' + esc(u.secs[i]);
    });

    $('about-body').innerHTML = C.about[lang].map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    $('links').innerHTML = C.links.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + (l.icon ? '<img src="' + esc(l.icon) + '" alt="" width="20" height="20">' : '') + esc(l.label) + ' ↗</a>'; }).join('');

    $('research-body').innerHTML = C.research.map(function (r, i) {
      return '<div class="card"><div class="num">' + String(i + 1).padStart(2, '0') + '</div><h3>' + esc(tr(r.title, lang)) + '</h3><ul>' + r.points[lang].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    $('current').innerHTML = C.current.map(function (c) {
      return '<div class="card"><div class="kicker">' + esc(u.current) + '</div><h3>' + esc(tr(c.title, lang)) + '</h3><p>' + esc(tr(c.text, lang)) + '</p>' + (c.links ? '<div class="row-links">' + c.links.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>'; }).join('') + '</div>' : '') + '</div>';
    }).join('');

    renderPubs(); renderTimeline();
    $('awards-h').textContent = u.awards;
    $('awards').innerHTML = C.awards.map(function (a) { return '<li><b>' + esc(a.year) + '</b><span>' + esc(tr(a.text, lang)) + '</span></li>'; }).join('');

    $('featured').innerHTML = C.featured.map(function (f) {
      return '<article class="card"><div class="kicker">' + esc(tr(f.kicker, lang)) + '</div><h3>' + esc(f.name) + '</h3><p>' + esc(tr(f.text, lang)) + '</p><div class="tags">' +
        f.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div><div class="row-links">' +
        f.links.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>'; }).join('') + '</div></article>';
    }).join('');
    $('ops-h').textContent = u.ops;
    $('ops').innerHTML = C.operational.map(function (o) { return '<div class="card"><h3>' + esc(tr(o.title, lang)) + '</h3><p>' + esc(tr(o.text, lang)) + '</p></div>'; }).join('');
    $('all-h').textContent = u.all;
    renderRepos();

    $('slides').innerHTML = C.slides.map(function (s, i) {
      return '<details class="slides"' + (i === 0 ? ' open' : '') + '><summary>' + esc(s.year) + '</summary><ul>' +
        s.items.map(function (x) { return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.title) + ' ↗</a></li>'; }).join('') + '</ul></details>';
    }).join('');
    $('community-body').innerHTML = C.community.map(function (x) { return '<li>' + esc(tr(x, lang)) + '</li>'; }).join('');
    $('community-links').innerHTML = C.communityLinks.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>'; }).join('');
    $('skills-body').innerHTML = C.skills.map(function (s) {
      return '<div class="card"><h3>' + esc(tr(s.area, lang)) + '</h3><div class="tags">' + s.items.map(function (i) { return '<span class="tag">' + esc(i) + '</span>'; }).join('') + '</div></div>';
    }).join('');
    $('foot').textContent = '© ' + new Date().getFullYear() + ' ' + C.name + ' · ' + u.foot;
  }

  function filters(el, keys, current, labels, onPick) {
    el.innerHTML = keys.map(function (k) { return '<button class="f' + (k === current ? ' on' : '') + '" data-k="' + esc(k) + '">' + esc(labels[k] || k) + '</button>'; }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('button'), function (b) { b.onclick = function () { onPick(b.getAttribute('data-k')); }; });
  }

  function renderPubs() {
    var u = UI[lang];
    filters($('pub-filters'), ['all', 'air', 'tropical', 'other'], pubFilter, u.filt, function (k) { pubFilter = k; renderPubs(); });
    var list = C.publications.filter(function (p) { return pubFilter === 'all' || p.topic === pubFilter; });
    var years = []; list.forEach(function (p) { if (years.indexOf(p.year) < 0) years.push(p.year); });
    $('pub-body').innerHTML = years.map(function (y) {
      return '<div class="yr"><b>' + y + '</b><div>' + list.filter(function (p) { return p.year === y; }).map(function (p) {
        var t = p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.title) + ' ↗</a>' : esc(p.title);
        return '<div class="pub"><div class="t">' + t + '</div><div class="m"><span class="ty">' + esc(u.types[p.type]) + '</span>' + esc(p.venue) + ' · ' + esc(p.date) + '</div></div>';
      }).join('') + '</div></div>';
    }).join('');
  }

  function renderTimeline() {
    var u = UI[lang];
    $('timeline').innerHTML = C.timeline.map(function (t) {
      var b = t.bullets[lang] || [];
      var body = '';
      if (b.length) {
        var first = b.slice(0, 2), rest = b.slice(2);
        body = '<ul>' + first.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>' +
          (rest.length ? '<details><summary>' + esc(u.more) + ' (+' + rest.length + ')</summary><ul>' + rest.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul></details>' : '');
      }
      return '<div class="tl ' + esc(t.kind) + '"><div class="p">' + esc(t.period) + '</div><h4>' + esc(tr(t.role, lang)) + '</h4><div class="o">' + esc(t.org) + '</div>' + body + '</div>';
    }).join('');
  }

  function renderRepos() {
    var u = UI[lang];
    var langs = ['all']; P.forEach(function (p) { if (p.language && langs.indexOf(p.language) < 0) langs.push(p.language); });
    var labels = { all: u.all_f };
    filters($('proj-filters'), langs, projFilter, labels, function (k) { projFilter = k; renderRepos(); });
    var list = P.filter(function (p) { return projFilter === 'all' || p.language === projFilter; });
    $('repos').innerHTML = list.map(function (p) {
      return '<a class="card" href="' + esc(p.homepage || p.url) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none"><h3>' + esc(p.name.replace(/_/g, ' ')) + '</h3><p>' + esc(p.description || u.none) + '</p><div class="tags">' +
        (p.language ? '<span class="tag">' + esc(p.language) + '</span>' : '') + '<span class="tag">' + esc(u.updated) + ' ' + esc(p.pushed) + '</span>' + (p.stars ? '<span class="tag">★ ' + p.stars + '</span>' : '') + '</div></a>';
    }).join('');
  }

  // scroll spy
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { Array.prototype.forEach.call(document.querySelectorAll('#menu a'), function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); }); } });
  }, { rootMargin: '-45% 0px -50% 0px' });
  IDS.forEach(function (id) { io.observe($(id)); });

  $('lang').onclick = function () { lang = lang === 'es' ? 'en' : 'es'; localStorage.setItem('lang', lang); render(); };
  $('theme').onclick = function () { theme = theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', theme); applyTheme(); };
  applyTheme();

  Promise.all([
    fetch('data/content.json').then(function (r) { return r.json(); }),
    fetch('data/projects.json').then(function (r) { return r.json(); }).catch(function () { return []; })
  ]).then(function (r) { C = r[0]; P = r[1]; render(); })
    .catch(function (e) { document.getElementById('about-body').textContent = 'Error loading content: ' + e; });
})();
