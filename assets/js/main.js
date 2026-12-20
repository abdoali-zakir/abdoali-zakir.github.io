/* Abdoali Mazhar Zakir, portfolio. Plain JavaScript, no build step.
   Everything here is an enhancement: the page reads fine without it. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduceMotion = function () { return motionQuery.matches; };
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  var supports = function (rule) { return !!(window.CSS && CSS.supports && CSS.supports(rule)); };

  /* ---------- Theme ---------- */
  function initTheme() {
    var btn = $('.theme-toggle');
    if (!btn) return;
    var meta = $$('meta[name="theme-color"]');
    var stored = null;
    try { stored = localStorage.getItem('az-theme'); } catch (e) {}

    function apply(theme) {
      root.setAttribute('data-theme', theme);
      var next = theme === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      var color = theme === 'dark' ? '#0F0F12' : '#F9F9F8';
      meta.forEach(function (m) { m.setAttribute('content', color); });
      // Edges in the tech graph depend on layout only, colours come from CSS.
    }

    apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    btn.hidden = false;

    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('az-theme', next); stored = next; } catch (e) {}
      if (doc.startViewTransition && !reduceMotion()) {
        doc.startViewTransition(function () { apply(next); });
      } else {
        apply(next);
      }
    });

    // Follow the device setting until the visitor makes a choice.
    var sys = window.matchMedia('(prefers-color-scheme: dark)');
    var onSys = function (e) { if (!stored) apply(e.matches ? 'dark' : 'light'); };
    if (sys.addEventListener) sys.addEventListener('change', onSys);
  }

  /* ---------- Header: frosted glass on scroll, and the reading progress line ---------- */
  function initScrollChrome() {
    var header = $('.site-header');
    var bar = $('.progress__bar');
    var nativeProgress = supports('animation-timeline: scroll()') && !reduceMotion();
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle('is-scrolled', y > 8);
      if (bar && !nativeProgress) {
        var max = root.scrollHeight - window.innerHeight;
        bar.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      }
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ---------- Mobile menu ---------- */
  function initNav() {
    var nav = $('.site-nav');
    var toggle = $('.nav-toggle');
    if (!nav || !toggle) return;
    toggle.hidden = false;
    var label = $('.nav-toggle__label', toggle);

    function setOpen(open, returnFocus) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Close' : 'Menu';
      if (!open && returnFocus) toggle.focus();
    }
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('.site-nav__list a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) setOpen(false, true);
    });
    doc.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
    });
    // Close the menu when focus leaves it, so it never covers content.
    nav.addEventListener('focusout', function (e) {
      if (nav.classList.contains('is-open') && e.relatedTarget && !nav.contains(e.relatedTarget)) setOpen(false);
    });
  }

  /* ---------- Highlight the section you are in ---------- */
  function initActiveSection() {
    if (!('IntersectionObserver' in window)) return;
    var links = {};
    $$('.site-nav__list a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var sections = $$('main > section');
    var current = null;

    function set(id) {
      if (id === current) return;
      current = id;
      Object.keys(links).forEach(function (k) {
        if (k === id) links[k].setAttribute('aria-current', 'true');
        else links[k].removeAttribute('aria-current');
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) set(links[en.target.id] ? en.target.id : null);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- Scroll reveals: IntersectionObserver fallback ---------- */
  function initReveals() {
    if (reduceMotion() || supports('animation-timeline: view()') || !('IntersectionObserver' in window)) return;
    root.classList.add('io-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  }

  /* ---------- Expandable cards ---------- */
  function initExpanders() {
    $$('.expand__btn').forEach(function (btn) {
      var body = doc.getElementById(btn.getAttribute('aria-controls'));
      if (!body) return;
      var label = $('.expand__label', btn);
      body.hidden = true;
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        label.textContent = open ? 'Hide details' : 'Show details';
        body.hidden = !open;
        if (open && !reduceMotion()) {
          body.classList.remove('is-opening');
          void body.offsetWidth;
          body.classList.add('is-opening');
        }
      });
    });
  }

  /* ---------- Copy email ---------- */
  function initCopyEmail() {
    var status = doc.getElementById('copy-status');
    $$('.copy-email').forEach(function (btn) {
      var email = btn.getAttribute('data-email');
      var label = $('.copy-email__label', btn);
      var timer;
      btn.hidden = false;

      function fallbackCopy(text) {
        var ta = doc.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        doc.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = doc.execCommand('copy'); } catch (e) {}
        doc.body.removeChild(ta);
        return ok ? Promise.resolve() : Promise.reject();
      }
      function done(ok) {
        clearTimeout(timer);
        btn.classList.toggle('is-copied', ok);
        label.textContent = ok ? 'Copied' : 'Copy failed';
        if (status) status.textContent = ok ? 'Email address copied' : 'Could not copy. The address is ' + email;
        timer = setTimeout(function () {
          btn.classList.remove('is-copied');
          label.textContent = 'Copy email';
          if (status) status.textContent = '';
        }, 2200);
      }
      btn.addEventListener('click', function () {
        var p = navigator.clipboard && window.isSecureContext
          ? navigator.clipboard.writeText(email)
          : fallbackCopy(email);
        p.then(function () { done(true); }, function () {
          fallbackCopy(email).then(function () { done(true); }, function () { done(false); });
        });
      });
    });
  }

  /* ---------- Live Sydney time ---------- */
  function initSydneyTime() {
    var wrap = $('.sydney-time');
    var out = $('.sydney-time__value');
    if (!wrap || !out || !window.Intl) return;
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', hour: 'numeric', minute: '2-digit', hour12: true });
    } catch (e) { return; }
    function tick() { out.textContent = fmt.format(new Date()).replace(/\s?([ap])\.?m\.?$/i, ' $1m'); }
    tick();
    wrap.hidden = false;
    setInterval(function () { if (!doc.hidden) tick(); }, 20000);
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) tick(); });
  }

  /* ---------- Resume links: hide them if the PDF is missing ---------- */
  function checkResume() {
    if (!/^https?:$/.test(location.protocol) || !window.fetch) return;
    fetch('Abdoali_Zakir_Resume.pdf', { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      if (!r.ok) $$('.resume-link').forEach(function (a) { a.hidden = true; });
    }).catch(function () {});
  }

  /* ---------- Sentinel ETL pipeline scroll ---------- */
  function initPipeline() {
    var pipe = $('.pipeline');
    if (!pipe || !('IntersectionObserver' in window)) return; // stays in its finished state
    var steps = $$('.pstep', pipe);
    var fill = $('.pviz__fill', pipe);
    var stage = -1;

    function setStage(n) {
      if (n === stage) return;
      stage = n;
      pipe.setAttribute('data-stage', String(n));
      for (var i = 1; i <= 3; i++) pipe.classList.toggle('is-s' + i, n >= i);
      steps.forEach(function (s, i) { s.classList.toggle('is-current', i === n); });
      if (!pipe.classList.contains('is-gsap')) fill.style.setProperty('--fill', (n / 3).toFixed(3));
    }

    pipe.classList.add('is-live');
    setStage(0);

    // The step that has crossed the reading line sets the stage. The line sits in the
    // middle of the space you can actually read: below the sticky illustration on phones.
    var stageBox = $('.pipeline__stage', pipe);
    var active = false;
    var ticking = false;
    function measure() {
      ticking = false;
      var vh = window.innerHeight;
      var top = 0;
      var cs = getComputedStyle(stageBox);
      if (cs.position === 'sticky' && cs.order === '-1') {
        top = Math.max(0, stageBox.getBoundingClientRect().bottom);
      }
      var line = top + (vh - top) * 0.5;
      var n = 0;
      for (var i = 0; i < steps.length; i++) {
        if (steps[i].getBoundingClientRect().top < line) n = i;
      }
      setStage(n);
    }
    function onScroll() { if (active && !ticking) { ticking = true; requestAnimationFrame(measure); } }
    // Only listen while the scene is near the viewport.
    new IntersectionObserver(function (entries) {
      active = entries[0].isIntersecting;
      if (active) measure();
    }, { rootMargin: '20% 0px 20% 0px' }).observe(pipe);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    measure();

    // Desktop with motion allowed: upgrade to a scrubbed GSAP ScrollTrigger scene.
    var desktop = window.matchMedia('(min-width: 60rem)');
    if (reduceMotion() || !desktop.matches) return;
    var near = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      near.disconnect();
      loadGsap().then(function () { enhancePipeline(pipe, fill); }, function () { /* CDN failed: keep the stepper */ });
    }, { rootMargin: '150% 0px 150% 0px' });
    near.observe(pipe);
  }

  var GSAP = 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/';
  function loadScript(src, integrity) {
    return new Promise(function (resolve, reject) {
      var s = doc.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      if (integrity) s.integrity = integrity;
      s.onload = resolve;
      s.onerror = reject;
      doc.head.appendChild(s);
    });
  }
  function loadGsap() {
    if (window.gsap && window.ScrollTrigger) return Promise.resolve();
    return loadScript(GSAP + 'gsap.min.js', 'sha384-3vCAhD+a3BOliP3QqjQINn6ZWiZxoqu0WFxX5ZQZgqekDZuSb1mJBrrLMmu94H8f')
      .then(function () {
        return loadScript(GSAP + 'ScrollTrigger.min.js', 'sha384-H2WL1iy/jKQQ7MTHU2hskZKNHTYWWD/KgKE1vCNnaWY8An2ESTh23KN/fTp8XS3j');
      })
      .then(function () { if (!window.gsap || !window.ScrollTrigger) throw new Error('gsap missing'); });
  }
  function enhancePipeline(pipe, fill) {
    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);
    pipe.classList.add('is-gsap');
    var mm = gsap.matchMedia();
    mm.add('(min-width: 60rem) and (prefers-reduced-motion: no-preference)', function () {
      // The rail fills continuously as you scroll through the four steps.
      gsap.fromTo(fill, { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: '.pipeline__steps', start: 'top 55%', end: 'bottom 55%', scrub: 0.5 }
      });
      // A little depth: the illustration settles into place as the scene arrives.
      gsap.fromTo('.pviz', { y: 40, scale: 0.97, opacity: 0.6 }, {
        y: 0, scale: 1, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: '.pipeline', start: 'top 95%', end: 'top 45%', scrub: 0.6 }
      });
      return function () { pipe.classList.remove('is-gsap'); };
    });
  }

  /* ---------- Click-a-technology graph ---------- */
  var ITEMS = {
    'Sentinel ETL':            { href: '#sentinel',   label: 'Sentinel ETL', group: 'Projects' },
    'Jarvis':                  { href: '#jarvis',     label: 'Jarvis', group: 'Projects' },
    'TerraCast':               { href: '#terracast',  label: 'TerraCast', group: 'Projects' },
    'Cloud invoice API':       { href: '#invoice',    label: 'Cloud invoice API', group: 'Projects' },
    'Fuzzing framework':       { href: '#fuzzing',    label: 'Testing and fuzzing framework', group: 'Projects' },
    'Fishery MARL':            { href: '#fishery',    label: 'Fishery MARL', group: 'Projects' },
    'Fake news study':         { href: '#fakenews',   label: 'Fake news ablation study', group: 'Projects' },
    'ResNet-18 study':         { href: '#resnet',     label: 'ResNet-18 on iNaturalist', group: 'Projects' },
    'AML graph analytics':     { href: '#aml',        label: 'AML graph analytics', group: 'Projects' },
    'Meeting summary platform':{ href: '#meeting',    label: 'Meeting summary platform', group: 'Projects' },
    'Playwright framework':    { href: '#playwright', label: 'Playwright framework', group: 'Projects' },
    'TOOHAK':                  { href: '#toohak',     label: 'TOOHAK', group: 'Projects' },
    'Resonate assessment':     { href: '#resonate',   label: 'Resonate assessment', group: 'Projects' },
    'Honours thesis':          { href: '#research',   label: 'Honours thesis', group: 'Research' },
    'TCS':                     { href: '#exp-tcs',    label: 'TCS, data engineer intern', group: 'Work' },
    'Enigma':                  { href: '#exp-enigma', label: 'Enigma Technical Society', group: 'Work' }
  };

  function initGraph() {
    var graph = $('#tech-graph');
    if (!graph) return;
    var body = $('.graph__body', graph);
    var techBox = $('.graph__techs', graph);
    var list = $('.graph__list', graph);
    var svg = $('.graph__edges', graph);
    var status = $('.graph__status', graph);
    var clearBtn = $('.graph__clear', graph);
    var SVGNS = 'http://www.w3.org/2000/svg';

    // Read the text alternative so the two views can never disagree.
    var techs = $$('.tech-table tbody tr', graph).map(function (tr) {
      return {
        key: tr.getAttribute('data-tech'),
        name: $('th', tr).textContent.trim(),
        uses: $('td', tr).textContent.split(',').map(function (s) { return s.trim(); }).filter(function (n) { return ITEMS[n]; })
      };
    });

    // Items, grouped
    var itemEls = {};
    var lastGroup = '';
    Object.keys(ITEMS).forEach(function (name) {
      var it = ITEMS[name];
      if (it.group !== lastGroup) {
        var g = doc.createElement('li');
        g.className = 'graph__group';
        g.setAttribute('aria-hidden', 'true');
        g.textContent = it.group;
        list.appendChild(g);
        lastGroup = it.group;
      }
      var li = doc.createElement('li');
      li.className = 'gitem';
      var a = doc.createElement('a');
      a.href = it.href;
      a.textContent = it.label;
      li.appendChild(a);
      list.appendChild(li);
      itemEls[name] = li;
    });

    // Technology buttons, with a roving tabindex so the group is one tab stop.
    var buttons = techs.map(function (t, i) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'tech';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('data-key', t.key);
      b.tabIndex = i === 0 ? 0 : -1;
      b.innerHTML = '<span></span><span class="tech__count"><span aria-hidden="true"></span><span class="visually-hidden"></span></span>';
      b.firstChild.textContent = t.name;
      b.lastChild.firstChild.textContent = t.uses.length;
      b.lastChild.lastChild.textContent = ', used in ' + t.uses.length + (t.uses.length === 1 ? ' place' : ' places');
      techBox.appendChild(b);
      return b;
    });

    var selected = null;
    var paths = []; // { el, tech }

    function highlight(key) {
      var t = techs.filter(function (x) { return x.key === key; })[0];
      graph.classList.toggle('has-selection', !!t);
      Object.keys(itemEls).forEach(function (n) {
        itemEls[n].classList.toggle('is-match', !!t && t.uses.indexOf(n) !== -1);
      });
      buttons.forEach(function (b) { b.classList.toggle('is-dim', !!t && b.getAttribute('data-key') !== key && b.getAttribute('aria-pressed') !== 'true'); });
      paths.forEach(function (p) { p.el.classList.toggle('is-on', !!t && p.tech === key); });
    }

    function select(key) {
      selected = key === selected ? null : key;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-key') === selected)); });
      highlight(selected);
      clearBtn.hidden = !selected;
      if (selected) {
        var t = techs.filter(function (x) { return x.key === selected; })[0];
        status.textContent = t.name + ': ' + t.uses.map(function (n) { return ITEMS[n].label; }).join(', ') + '.';
      } else {
        status.textContent = '';
      }
    }

    techBox.addEventListener('click', function (e) {
      var b = e.target.closest('.tech');
      if (b) select(b.getAttribute('data-key'));
    });
    techBox.addEventListener('keydown', function (e) {
      var i = buttons.indexOf(doc.activeElement);
      if (i === -1) return;
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % buttons.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + buttons.length) % buttons.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = buttons.length - 1;
      else if (e.key === 'Escape' && selected) { select(selected); return; }
      if (next === null) return;
      e.preventDefault();
      buttons[i].tabIndex = -1;
      buttons[next].tabIndex = 0;
      buttons[next].focus();
    });
    clearBtn.addEventListener('click', function () {
      var keep = buttons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
      if (selected) select(selected);
      (keep || buttons[0]).focus();
    });

    // Hover preview on devices with a real mouse.
    if (finePointer.matches) {
      techBox.addEventListener('mouseover', function (e) {
        var b = e.target.closest('.tech');
        if (b && !selected) highlight(b.getAttribute('data-key'));
      });
      techBox.addEventListener('mouseleave', function () { if (!selected) highlight(null); });
    }

    // Edges
    function draw() {
      if (getComputedStyle(svg).display === 'none') return;
      var box = body.getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      paths = [];
      var frag = doc.createDocumentFragment();
      techs.forEach(function (t, i) {
        var br = buttons[i].getBoundingClientRect();
        var sx = br.left + br.width / 2 - box.left;
        var sy = br.top + br.height / 2 - box.top;
        t.uses.forEach(function (n) {
          var a = itemEls[n].firstChild.getBoundingClientRect();
          var ex = a.left - box.left + 2;
          var ey = a.top + a.height / 2 - box.top;
          var dx = Math.max(40, (ex - sx) * 0.5);
          var p = doc.createElementNS(SVGNS, 'path');
          p.setAttribute('d', 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' C' + (sx + dx).toFixed(1) + ' ' + sy.toFixed(1) + ' ' + (ex - dx).toFixed(1) + ' ' + ey.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
          frag.appendChild(p);
          paths.push({ el: p, tech: t.key });
        });
      });
      svg.appendChild(frag);
      highlight(selected);
    }
    var raf = 0;
    function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }

    body.hidden = false;
    schedule();
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(body);
    else window.addEventListener('resize', schedule);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(schedule);
  }

  /* ---------- Start ---------- */
  function start() {
    var run = function (fn) { try { fn(); } catch (e) { if (window.console) console.warn(e); } };
    run(initTheme);
    run(initScrollChrome);
    run(initNav);
    run(initActiveSection);
    run(initReveals);
    run(initExpanders);
    run(initCopyEmail);
    run(initSydneyTime);
    run(initPipeline);
    run(initGraph);
    if ('requestIdleCallback' in window) requestIdleCallback(checkResume); else setTimeout(checkResume, 1500);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})();
