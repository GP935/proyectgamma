/* Triarc Global Academy · script.js — sin dependencias.
   Contrato de clases: web/negocios/proyect-gamma.txt §11 + Revisión 1.
   Sin JS el HTML es legible; este archivo solo añade comportamiento. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hasIO = 'IntersectionObserver' in window;

  function reduced() { return reducedMq.matches; }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* Observa un elemento y ejecuta cb una sola vez al entrar en vista. */
  function once(el, cb, opts) {
    if (!hasIO) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); }
      });
    }, opts || { threshold: 0.2 });
    io.observe(el);
  }

  /* ---------- PG-J1 · base ---------- */
  root.classList.add('js-ready');

  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  function initNav() {
    var toggle = $('[data-nav-toggle]') || $('.nav-toggle');
    var nav = $('#site-nav');
    if (!toggle || !nav) return;
    var scrim = $('[data-nav-scrim]');
    var label = $('[data-nav-label]', toggle);
    var html = document.documentElement;
    var CLOSE_MS = 500;
    var timer = null;
    var openLabel = toggle.getAttribute('aria-label') || 'Abrir menú';
    var openText = label ? label.textContent : '';

    function isOpen() { return nav.classList.contains('is-open'); }
    function links() { return $$('a[href], button:not([disabled])', nav).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; }); }
    function park(on) {
      if (on) { nav.setAttribute('inert', ''); nav.setAttribute('aria-hidden', 'true'); }
      else { nav.removeAttribute('inert'); nav.removeAttribute('aria-hidden'); }
    }

    function open() {
      if (isOpen()) return;
      clearTimeout(timer);
      park(false);
      if (scrim) { scrim.hidden = false; void scrim.offsetWidth; }
      nav.classList.add('is-open');
      html.classList.add('nav-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Cerrar menú');
      if (label) label.textContent = 'Cerrar';
      markCurrent();
      var first = links()[0];
      if (first) first.focus({ preventScroll: true });
      else { nav.setAttribute('tabindex', '-1'); nav.focus({ preventScroll: true }); }
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      nav.classList.remove('is-open');
      html.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', openLabel);
      if (label) label.textContent = openText;
      if (returnFocus) toggle.focus({ preventScroll: true });
      function done() {
        if (isOpen()) return;
        park(true);
        if (scrim) scrim.hidden = true;
      }
      clearTimeout(timer);
      if (reduced()) done(); else timer = setTimeout(done, CLOSE_MS);
    }

    park(true);
    if (scrim) scrim.hidden = true;

    toggle.addEventListener('click', function () { if (isOpen()) close(true); else open(); });
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (a) { close(false); return; }
      if (!e.target.closest('.nav-group')) close(true);
    });
    if (scrim) scrim.addEventListener('click', function () { close(true); });

    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      if (e.key !== 'Tab') return;
      var ring = [toggle].concat(links());
      var i = ring.indexOf(document.activeElement);
      var next = e.shiftKey ? (i <= 0 ? ring.length - 1 : i - 1) : (i === -1 || i === ring.length - 1 ? 0 : i + 1);
      e.preventDefault();
      ring[next].focus({ preventScroll: true });
    });
    function recover() {
      if (!isOpen()) return;
      var ae = document.activeElement;
      if (!ae || ae === document.body || (!nav.contains(ae) && ae !== toggle)) {
        var first = links()[0];
        (first || toggle).focus({ preventScroll: true });
      }
    }
    window.addEventListener('resize', recover, { passive: true });
    window.addEventListener('orientationchange', recover);

    var marks = $$('a[data-nav-section]', nav).map(function (a) {
      return { a: a, sec: document.getElementById(a.getAttribute('data-nav-section')) };
    }).filter(function (m) { return m.sec; });
    function markCurrent() {
      if (!marks.length) return;
      var line = window.innerHeight * 0.4, found = null;
      marks.forEach(function (m) {
        var r = m.sec.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) found = m;
      });
      marks.forEach(function (m) {
        if (m === found) m.a.setAttribute('aria-current', 'location');
        else if (m.a.getAttribute('aria-current') === 'location') m.a.removeAttribute('aria-current');
      });
    }
    if (marks.length) {
      var q = false;
      window.addEventListener('scroll', function () {
        if (q) return;
        q = true;
        requestAnimationFrame(function () { q = false; markCurrent(); });
      }, { passive: true });
      markCurrent();
    }
  }

  /* ---------- PG-J3 · reveal ---------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;
    if (!hasIO || reduced()) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- PG-J3 / PG-J7 · trazado de líneas ---------- */
  var DRAW_MS = 1100;

  /* vector-effect: non-scaling-stroke hace que dasharray se mida en píxeles de
     pantalla (y pathLength no se normaliza): se mide la longitud ya escalada. */
  function screenLength(path) {
    var m = path.getScreenCTM();
    var total = path.getTotalLength();
    if (!m || !total) return 0;
    var n = 120, len = 0, prev = null;
    for (var i = 0; i <= n; i++) {
      var pt = path.getPointAtLength(total * i / n);
      var x = m.a * pt.x + m.c * pt.y, y = m.b * pt.x + m.d * pt.y;
      if (prev) len += Math.hypot(x - prev.x, y - prev.y);
      prev = { x: x, y: y };
    }
    return len;
  }
  function prepDraw(path) {
    path.style.strokeDasharray = '99999';
    path.style.strokeDashoffset = '99999';
  }
  function runDraw(path, ms, delay) {
    var len = Math.ceil(screenLength(path)) + 2;
    path.style.transition = 'none';
    path.style.strokeDasharray = String(len);
    path.style.strokeDashoffset = String(len);
    path.getBoundingClientRect();
    path.style.transition = 'stroke-dashoffset ' + ms + 'ms cubic-bezier(.2,.7,.2,1) ' + (delay || 0) + 'ms';
    path.style.strokeDashoffset = '0';
    setTimeout(function () { path.style.strokeDasharray = 'none'; }, ms + (delay || 0) + 100);
  }

  function initDraw() {
    var all = $$('path[data-draw]');
    if (!all.length || reduced()) return;

    var curve = $('.problem-curve');
    var curvePaths = curve ? $$('path[data-draw]', curve) : [];

    all.forEach(function (p) {
      if (curvePaths.indexOf(p) === -1) prepDraw(p);
    });
    $$('svg.draw-line, svg.method-progress').forEach(function (svg) {
      once(svg, function () {
        $$('path[data-draw]', svg).forEach(function (p) { runDraw(p, svg.classList.contains('method-progress') ? 1400 : 900, 0); });
      }, { threshold: 0.4 });
    });

    if (curve) initProblemCurve(curve, curvePaths);
  }

  function initProblemCurve(curve, paths) {
    var nodes = $$('[data-node]', curve);
    var main = $('.problem-curve__path', curve);
    var turn = $('.problem-curve__turn', curve);
    paths.forEach(prepDraw);
    nodes.forEach(function (n) { n.classList.remove('is-visible'); });

    once(curve, function () {
      if (main) runDraw(main, DRAW_MS, 0);
      if (turn) runDraw(turn, 500, DRAW_MS);
      var at = [150, 450, 750, 1050];
      nodes.forEach(function (n, i) {
        setTimeout(function () { n.classList.add('is-visible'); }, at[Math.min(i, at.length - 1)]);
      });
    }, { threshold: 0.3 });
  }

  /* ---------- PG-J3 · contadores ---------- */
  function initCounters() {
    $$('[data-count-to]').forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count-to'), 10);
      var suffix = el.getAttribute('data-count-suffix') || '';
      if (!target || isNaN(target) || reduced()) return;
      var final = target.toLocaleString('es-PE') + suffix;
      once(el, function () {
        var start = performance.now();
        var dur = 1400;
        var done = false;
        function finish() { if (!done) { done = true; el.textContent = final; } }
        function tick(now) {
          if (done) return;
          var t = Math.min(1, (now - start) / dur);
          var eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(target * eased).toLocaleString('es-PE') + suffix;
          if (t < 1) requestAnimationFrame(tick); else finish();
        }
        el.textContent = '0' + suffix;
        requestAnimationFrame(tick);
        setTimeout(finish, dur + 300);
      }, { threshold: 0.6 });
    });
  }

  /* ---------- PG-J9 · hero "vela monolito" (sustituye a PG-J2, velas en canvas) ---------- */
  function initHero() {
    var hero = $('[data-hero]');
    if (!hero) return;
    var img = $('.hero__candle', hero);
    var video = $('video[data-hero-loop]', hero);
    var mono = $('.hero__monolith', hero);
    var desktop = window.matchMedia('(min-width: 1024px)');
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    var loadVideo = null;
    function setObject(state) {
      hero.setAttribute('data-hero-object', state);
      if (state === 'ready' && loadVideo) loadVideo();
      hero.classList.toggle('hero--no-object', state === 'off');
      if (state === 'off' && video) { video.pause(); video.hidden = true; }
    }

    /* Vela: si el recurso falla (hoy 404) → sin objeto. */
    if (img) {
      if (img.complete) setObject(img.naturalWidth === 0 ? 'off' : 'ready');
      img.addEventListener('error', function () { setObject('off'); });
      img.addEventListener('load', function () { if (img.naturalWidth) setObject('ready'); });
    } else {
      setObject('off');
    }

    /* Vídeo: solo escritorio, sin reduced-motion, y solo si la imagen cargó. */
    if (video) {
      var loaded = false;
      var wanted = function () {
        return desktop.matches && !reduced() && video.offsetParent !== null && hero.getAttribute('data-hero-object') === 'ready';
      };
      var load = function () {
        if (loaded || !wanted()) return;
        var src = video.getAttribute('data-src');
        if (!src) return;
        loaded = true;
        video.addEventListener('loadeddata', function () {
          if (hero.getAttribute('data-hero-object') === 'off') return;
          video.hidden = false;
          if (inView) play();
        }, { once: true });
        video.addEventListener('error', function () { video.hidden = true; video.pause(); }, { once: true });
        video.preload = 'auto';
        video.src = src;
        video.load();
      };
      var inView = true;
      var play = function () {
        if (video.hidden || !wanted()) return;
        var r = video.play();
        if (r && r.catch) r.catch(function () {});
      };
      if (hasIO) {
        new IntersectionObserver(function (entries) {
          inView = entries[0].isIntersecting;
          if (inView) play(); else video.pause();
        }, { threshold: 0.15 }).observe(hero);
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) video.pause(); else if (inView) play();
      });
      var recheck = function () {
        if (wanted()) load(); else { video.pause(); video.hidden = true; }
      };
      if (desktop.addEventListener) desktop.addEventListener('change', recheck);
      if (reducedMq.addEventListener) reducedMq.addEventListener('change', recheck);
      loadVideo = load;
      load();
    }

    /* Brillo especular: sigue al puntero solo en escritorio con ratón. */
    if (mono) {
      var onMove = function (e) {
        var r = mono.getBoundingClientRect();
        if (!r.width) return;
        var x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
        mono.style.setProperty('--sx', x.toFixed(1) + '%');
      };
      var track = function () {
        if (finePointer.matches && !reduced()) {
          hero.addEventListener('pointermove', onMove);
          hero.setAttribute('data-spec', 'pointer');
        } else {
          hero.removeEventListener('pointermove', onMove);
          hero.removeAttribute('data-spec');
          mono.style.removeProperty('--sx');
        }
      };
      hero.addEventListener('pointerleave', function () {
        mono.style.removeProperty('--sx');
      });
      if (finePointer.addEventListener) finePointer.addEventListener('change', track);
      if (reducedMq.addEventListener) reducedMq.addEventListener('change', track);
      track();
    }
  }



  /* ---------- PG-J12 · fondo de paneles de luz: parallax con puntero y pausa fuera de pantalla ---------- */
  function initHeroPanels() {
    var hero = $('[data-hero]');
    var panels = $('.hero__panels', hero || document);
    if (!hero || !panels) return;

    /* pausa de las animaciones CSS cuando el hero no se ve o la pestaña está oculta */
    var visible = true;
    function sync() {
      if (visible && !document.hidden) hero.removeAttribute('data-paused');
      else hero.setAttribute('data-paused', '');
    }
    if (hasIO) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; sync(); }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', sync);

    /* parallax: solo con ratón fino y sin reduced-motion; escribe --hx (-1..1) */
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    var pending = false, nx = 0;
    function apply() { pending = false; hero.style.setProperty('--hx', nx.toFixed(3)); }
    function onMove(e) {
      var r = hero.getBoundingClientRect();
      if (!r.width) return;
      nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      if (!pending) { pending = true; requestAnimationFrame(apply); }
    }
    function onLeave() { nx = 0; apply(); }
    function bind() {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      if (fine.matches && !reduced()) {
        hero.addEventListener('pointermove', onMove, { passive: true });
        hero.addEventListener('pointerleave', onLeave);
      } else { nx = 0; hero.style.removeProperty('--hx'); }
    }
    if (fine.addEventListener) fine.addEventListener('change', bind);
    if (reducedMq.addEventListener) reducedMq.addEventListener('change', bind);
    bind();
  }


  /* ---------- PG-J15 · planes desde plans-config.js ---------- */
  function initPlans() {
    var cfg = window.GAMMA_PLANS;
    if (!cfg || !cfg.plans) return;
    var priceBlocks = $$('[data-plan] .plan-card__price');

    function planOf(el) {
      var card = el.closest ? el.closest('[data-plan]') : null;
      return (card && card.getAttribute('data-plan')) || el.getAttribute('data-plan-ref');
    }
    $$('[data-plan-field]').forEach(function (el) {
      var plan = cfg.plans[planOf(el)];
      var key = el.getAttribute('data-plan-field');
      if (!plan || typeof plan[key] !== 'string') return;
      var val = plan[key];
      if (key === 'ctaLabel' || key === 'name' || key === 'amount') { if (val) el.textContent = val; return; }
      el.textContent = val;
      if (key === 'unit') el.hidden = !val;
    });
    $$('[data-plan-limit]').forEach(function (el) {
      var v = cfg.limits && cfg.limits[el.getAttribute('data-plan-limit')];
      if (typeof v === 'string' && v) el.textContent = v;
    });
    $$('[data-refund-url]').forEach(function (a) { if (cfg.refundUrl) a.setAttribute('href', cfg.refundUrl); });

    var hasAnnual = Object.keys(cfg.plans).some(function (k) { return cfg.plans[k].annual; });
    var toggle = $('[data-billing-toggle]');
    var annualEls = $$('[data-plan-annual]');
    function setBilling(mode) {
      var yearly = mode === 'yearly';
      $$('[data-billing]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-billing') === mode ? 'true' : 'false'); });
      annualEls.forEach(function (el) {
        var plan = cfg.plans[planOf(el)];
        el.hidden = !(yearly && plan && plan.annual);
      });
      priceBlocks.forEach(function (el) {
        var plan = cfg.plans[planOf(el)];
        el.hidden = yearly && !!(plan && plan.annual);
      });
    }
    if (toggle) {
      var on = !!cfg.annualEnabled && hasAnnual;
      toggle.hidden = !on;
      if (on) {
        $$('[data-billing]', toggle).forEach(function (b) {
          b.addEventListener('click', function () { setBilling(b.getAttribute('data-billing')); });
        });
      }
      setBilling('monthly');
    }

    var status = $('[data-plan-status]');
    $$('[data-plan-cta]').forEach(function (a) {
      var plan = cfg.plans[planOf(a)];
      var url = plan && plan.ctaUrl;
      if (url) { a.setAttribute('href', url); return; }
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (status) status.hidden = false;
      });
    });
  }


  /* ---------- PG-J17 · galería de mercados: flechas y puntos ---------- */
  function initGallery() {
    $$('[data-gallery]').forEach(function (g) {
      var track = $('.markets-gallery__track', g);
      var slides = $$('.market-slide', g);
      if (!track || slides.length < 2) return;
      var current = 0;

      var nav = document.createElement('div');
      nav.className = 'markets-gallery__nav';
      function arrow(dir, label, glyph) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'markets-gallery__arrow markets-gallery__arrow--' + dir;
        b.setAttribute('aria-label', label);
        b.textContent = glyph;
        return b;
      }
      var prev = arrow('prev', 'Mercado anterior', '←');
      var next = arrow('next', 'Mercado siguiente', '→');
      var dots = document.createElement('ul');
      dots.className = 'markets-gallery__dots';
      var dotBtns = slides.map(function (sl, i) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'markets-gallery__dot';
        b.setAttribute('aria-label', 'Ir al mercado ' + (i + 1) + ' de ' + slides.length);
        b.addEventListener('click', function () { go(i); });
        li.appendChild(b);
        dots.appendChild(li);
        return b;
      });
      nav.appendChild(prev); nav.appendChild(dots); nav.appendChild(next);
      var hint = $('.markets-gallery__hint', g);
      g.insertBefore(nav, hint || null);

      function render() {
        dotBtns.forEach(function (b, i) {
          if (i === current) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        });
        prev.disabled = current === 0;
        next.disabled = current === slides.length - 1;
      }
      function go(i) {
        i = Math.max(0, Math.min(slides.length - 1, i));
        track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: reduced() ? 'auto' : 'smooth' });
        current = i; render();
      }
      function sync() {
        var w = track.clientWidth || 1;
        var i = Math.round(track.scrollLeft / w);
        i = Math.max(0, Math.min(slides.length - 1, i));
        if (i !== current) { current = i; render(); }
      }
      prev.addEventListener('click', function () { go(current - 1); });
      next.addEventListener('click', function () { go(current + 1); });
      track.addEventListener('scroll', sync, { passive: true });
      window.addEventListener('resize', sync, { passive: true });
      render();
    });
  }


  /* ---------- PG-J18 · ecosistema: escenario fijo guiado por scroll ---------- */
  function initEcoScrolly() {
    var track = $('[data-eco-scrolly]');
    if (!track || reduced()) return;
    var list = $('.eco-step', track) && $('.eco-step', track).parentNode;
    var current = $('[data-eco-current]', track);
    var total = $('[data-eco-total]', track);
    var segsEl = $('[data-eco-segs]', track);
    var header = $('.site-header');
    if (!list || !current || !segsEl) return;

    var steps = [], segs = [], last = -1, lastP = -1, queued = false;
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function read() { return $$('[data-eco-step]', track); }
    function build() {
      steps = read();
      segsEl.textContent = '';
      segs = steps.map(function () {
        var li = document.createElement('li');
        segsEl.appendChild(li);
        return li;
      });
      track.style.setProperty('--eco-steps', String(steps.length));
      if (total) total.textContent = pad(steps.length);
      measure();
      last = -1; lastP = -1;
    }
    var stage = $('.eco-scrolly__stage', track);
    var stageOff = 0;
    function measure() {
      if (!stage) { stageOff = 0; return; }
      var prev = stage.style.position;
      stage.style.position = 'static';
      stageOff = stage.offsetTop;
      stage.style.position = prev;
    }
    function metrics() {
      var r = track.getBoundingClientRect();
      var stageH = stage ? stage.offsetHeight : window.innerHeight;
      var span = r.height - stageOff - stageH;
      var h = header ? header.offsetHeight : 0;
      return { r: r, span: span, p: span > 0 ? Math.max(0, Math.min(1, (-r.top - stageOff + h) / span)) : 0 };
    }
    function update() {
      queued = false;
      if (read().length !== steps.length) build();
      var n = steps.length;
      if (n < 2) return;
      var m = metrics();
      if (m.r.bottom < -window.innerHeight || m.r.top > window.innerHeight * 2) return;
      var i = Math.min(n - 1, Math.floor(m.p * n));
      var within = Math.max(0, Math.min(1, m.p * n - i));
      if (i !== last) {
        steps.forEach(function (st, k) {
          st.classList.toggle('is-active', k === i);
          st.classList.toggle('is-done', k < i);
          if (segs[k]) {
            segs[k].classList.toggle('is-active', k === i);
            segs[k].classList.toggle('is-done', k < i);
          }
        });
        current.textContent = pad(i + 1);
        last = i;
      }
      if (Math.abs(within - lastP) > 0.01) {
        track.style.setProperty('--eco-p', within.toFixed(3));
        lastP = within;
      }
    }
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    build();
    if (steps.length < 2) return;
    track.classList.add('is-scrolly');
    update();

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', function () { build(); schedule(); }, { passive: true });
    window.addEventListener('orientationchange', function () { build(); schedule(); });

    track.addEventListener('focusin', function (e) {
      var step = e.target.closest ? e.target.closest('[data-eco-step]') : null;
      if (!step || step.classList.contains('is-active')) return;
      var k = steps.indexOf(step);
      if (k < 0) return;
      var m = metrics();
      var top = m.r.top + (window.pageYOffset || document.documentElement.scrollTop);
      var y = top + stageOff + ((k + 0.5) / steps.length) * m.span - (header ? header.offsetHeight : 0);
      window.scrollTo({ top: Math.max(0, y), left: 0, behavior: 'auto' });
      update();
    });
  }

  /* Cabecera: sólida al pasar el hero (overlay) y marca visible solo cuando el hero ya no está bajo ella. */
  function initHeader() {
    var header = $('.site-header');
    var hero = $('[data-hero]');
    if (!header || !hero) return;
    var overlay = header.getAttribute('data-header') === 'overlay';
    var brand = $('[data-header-brand]', header);
    var past = null, scrolled = null;
    function update() {
      var limit = header.offsetHeight || 0;
      var sc = (window.pageYOffset || document.documentElement.scrollTop || 0) > 8;
      if (sc !== scrolled) {
        scrolled = sc;
        if (overlay) header.classList.toggle('is-solid', sc);
      }
      var now = hero.getBoundingClientRect().bottom <= limit;
      if (now === past) return;
      past = now;
      if (brand) brand.classList.toggle('is-hidden', !now);
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ---------- PG-J8 · parallax suave ---------- */
  /* Solo escribe --py (px); el transform lo aplica el CSS y se anula con reduced-motion.
     Referencia: el contenedor (.eco-grid), no la ventana, para no realimentarse con su propio transform. */
  function initParallax() {
    var items = $$('[data-parallax]');
    if (!items.length) return;
    var MAX = 14;
    var wide = window.matchMedia('(min-width: 768px)');
    var host = items[0].parentElement;
    var ticking = false;

    function clear() { items.forEach(function (el) { el.style.removeProperty('--py'); }); }
    function update() {
      ticking = false;
      if (reduced() || !wide.matches) { clear(); return; }
      var r = host.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      if (r.bottom < -vh || r.top > vh * 2) return;
      var d = (r.top + r.height / 2 - vh / 2) / vh;
      d = Math.max(-1, Math.min(1, d));
      items.forEach(function (el, i) {
        var depth = i % 2 ? 1 : 0.55;
        el.style.setProperty('--py', (d * MAX * depth).toFixed(1) + 'px');
      });
    }
    function request() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    var onChange = function () { request(); };
    if (reducedMq.addEventListener) reducedMq.addEventListener('change', onChange);
    update();
  }

  /* ---------- PG-J7 · fichas del método ---------- */
  function initMethod() {
    var cards = $$('.method-card');
    if (!cards.length) return;
    var hoverCapable = window.matchMedia('(hover: hover)').matches;
    var pinned = null;

    function parts(card) {
      return { btn: $('.method-card__toggle', card), panel: $('.method-card__panel', card) };
    }
    function isOpen(card) { return parts(card).btn.getAttribute('aria-expanded') === 'true'; }
    function setOpen(card, open) {
      var p = parts(card);
      if (!p.btn || !p.panel) return;
      p.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      p.panel.hidden = !open;
      card.classList.toggle('is-open', open);
      if (!open && pinned === card) pinned = null;
    }
    var stacked = window.matchMedia('(max-width: 1023px)');
    function open(card) {
      var top = card.getBoundingClientRect().top;
      cards.forEach(function (c) { if (c !== card && isOpen(c)) setOpen(c, false); });
      setOpen(card, true);
      if (stacked.matches) {
        var shift = card.getBoundingClientRect().top - top;
        if (shift) window.scrollBy({ top: shift, left: 0, behavior: 'instant' });
      }
    }
    function closeAll() { cards.forEach(function (c) { if (isOpen(c)) setOpen(c, false); }); pinned = null; }

    cards.forEach(function (card) {
      var p = parts(card);
      if (!p.btn || !p.panel) return;

      p.btn.addEventListener('click', function () {
        if (isOpen(card) && pinned === card) { setOpen(card, false); return; }
        if (isOpen(card) && pinned !== card) { pinned = card; return; }
        open(card);
        pinned = card;
      });

      if (hoverCapable) {
        card.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'mouse') return;
          if (!isOpen(card)) open(card);
        });
        card.addEventListener('pointerleave', function (e) {
          if (e.pointerType !== 'mouse') return;
          if (pinned !== card && isOpen(card) && !card.contains(document.activeElement)) setOpen(card, false);
        });
      }

      p.btn.addEventListener('focus', function () {
        if (p.btn.matches(':focus-visible') && !isOpen(card)) open(card);
      });
      card.addEventListener('focusout', function (e) {
        if (pinned === card) return;
        if (e.relatedTarget && card.contains(e.relatedTarget)) return;
        if (isOpen(card)) setOpen(card, false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var openCard = cards.filter(isOpen)[0];
      if (!openCard) return;
      var hadFocus = openCard.contains(document.activeElement);
      closeAll();
      if (hadFocus) parts(openCard).btn.focus();
    });
    document.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.method-card')) closeAll();
    });
  }

  /* ---------- PG-J7 · agendar llamada ---------- */
  function initBooking() {
    $$('[data-booking]').forEach(function (box) {
      var link = $('[data-booking-link]', box);
      if (!link) return;
      var url = (box.getAttribute('data-booking-url') || '').trim();
      var wa = (box.getAttribute('data-booking-whatsapp') || '').replace(/\D/g, '');

      if (url) {
        link.setAttribute('href', url);
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
        return;
      }
      if (wa) {
        var brand = ($('[data-brand]') || {}).textContent || '';
        var msg = 'Hola, quiero agendar una llamada informativa sobre ' + brand.trim() + '.';
        link.setAttribute('href', 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg));
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
        return;
      }
      link.setAttribute('aria-disabled', 'true');
      var note = document.createElement('p');
      note.className = 'form-status';
      note.setAttribute('role', 'status');
      note.textContent = 'El agendado estará disponible próximamente.';
      link.insertAdjacentElement('afterend', note);
      link.addEventListener('click', function (e) { e.preventDefault(); });
    });
  }

  /* ---------- PG-J4 · demo del bot ---------- */
  function initBot() {
    var bot = $('[data-bot]');
    if (!bot) return;
    var conds = $$('.bot-cond', bot);
    var fillEl = $('[data-bot-fill]', bot);
    var score = $('[data-bot-score]', bot);
    var bar = $('.bot-bar', bot);
    var resetBtn = $('[data-bot-reset]', bot);
    var total = conds.length || 10;

    /* Escenarios de ejemplo (true = cumplida). Nunca 10 de 10. */
    var scenarios = [
      [1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
      [1, 1, 0, 0, 1, 0, 0, 1, 0, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 1, 0, 0, 1, 1, 0, 1, 0]
    ];
    var current = 0;
    var token = 0;
    var timers = [];

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function render(n) {
      if (fillEl) fillEl.style.width = (n / total * 100) + '%';
      if (bar) bar.setAttribute('aria-valuenow', String(n));
      if (score) score.textContent = n + ' de ' + total + ' condiciones cumplidas';
    }
    function setAll(pattern) {
      var n = 0;
      conds.forEach(function (c, i) {
        var ok = !!pattern[i];
        c.setAttribute('data-state', ok ? 'ok' : 'pending');
        if (ok) n++;
      });
      render(n);
    }

    function run(index) {
      clearTimers();
      token++;
      var my = token;
      var pattern = scenarios[index];
      if (reduced()) { setAll(pattern); return; }

      conds.forEach(function (c) { c.setAttribute('data-state', 'pending'); });
      render(0);
      if (score) score.setAttribute('aria-live', 'off');
      var n = 0;
      conds.forEach(function (c, i) {
        timers.push(setTimeout(function () {
          if (my !== token) return;
          if (pattern[i]) { c.setAttribute('data-state', 'ok'); n++; render(n); }
          if (i === conds.length - 1 && score) score.setAttribute('aria-live', 'polite');
        }, 350 + i * 260));
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        current = (current + 1) % scenarios.length;
        run(current);
      });
    }
    once(bot, function () { run(0); }, { threshold: 0.5 });
  }

  /* ---------- PG-J5 · FAQ ---------- */
  function initFaq() {
    var qs = $$('.faq__q');
    if (!qs.length) return;
    function panel(q) { return document.getElementById(q.getAttribute('aria-controls')); }
    function set(q, open) {
      var p = panel(q);
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (p) p.hidden = !open;
    }
    qs.forEach(function (q) {
      q.addEventListener('click', function () {
        var wasOpen = q.getAttribute('aria-expanded') === 'true';
        qs.forEach(function (o) { set(o, false); });
        if (!wasOpen) set(q, true);
      });
    });
  }

  /* ---------- PG-J5 · formulario ---------- */
  function initLeadForm() {
    var form = $('[data-lead-form]');
    if (!form) return;
    var email = $('input[name="email"]', form);
    var consent = $('input[name="consent"]', form);
    var honey = $('input[name="website"]', form);
    var err = $('.form-error', form);
    var status = $('.form-status', form);
    var submit = $('button[type="submit"]', form);
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function showError(msg, field) {
      err.textContent = msg;
      err.hidden = false;
      [email, consent].forEach(function (f) {
        if (f) f.removeAttribute('aria-invalid');
      });
      if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
    }
    function clearError() {
      err.hidden = true;
      err.textContent = '';
      [email, consent].forEach(function (f) { if (f) f.removeAttribute('aria-invalid'); });
    }
    function say(msg) { if (status) status.textContent = msg; }

    [email, consent].forEach(function (f) {
      if (f) f.addEventListener('input', clearError);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      say('');
      var value = (email.value || '').trim();

      if (!emailRe.test(value)) { showError('Escribe un correo electrónico válido.', email); return; }
      if (!consent.checked) { showError('Debes aceptar la política de privacidad para recibir la clase.', consent); return; }
      clearError();

      if (honey && honey.value) { say('Listo. Revisa tu correo.'); form.reset(); return; }

      var endpoint = (form.getAttribute('data-endpoint') || '').trim();
      if (!endpoint) {
        say('Modo demostración: el correo no se ha enviado a ningún sitio.');
        return;
      }

      submit.disabled = true;
      say('Enviando…');
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : 0;

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value, consent: true, source: 'clase-muestra' }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        say('Listo. Revisa tu correo para ver la clase de muestra.');
        form.reset();
      }).catch(function () {
        say('No pudimos enviar tu correo. Inténtalo de nuevo en unos minutos.');
      }).then(function () {
        clearTimeout(timer);
        submit.disabled = false;
      });
    });
  }

  /* ---------- PG-J20 · clases ---------- */
  function initClases() {
    var app = $('[data-clases]');
    if (!app) return;
    var statusEl = $('[data-clases-status]', app);
    var D = window.GAMMA_CLASES;
    var LABELS = { basic: 'Básico', pro: 'Pro', vip: 'VIP', sample: 'Muestra' };

    function say(t) { if (statusEl) { statusEl.textContent = t; statusEl.hidden = !t; } }
    function byOrder(a, b) { return (a.order || 0) - (b.order || 0); }
    function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
    function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
    function fmt(sec) {
      var m = Math.max(1, Math.round((sec || 0) / 60));
      return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 < 10 ? '0' : '') + (m % 60) + ' min';
    }
    function F(ctx, name) { return $('[data-f="' + name + '"]', ctx); }
    function tpl(name) {
      var t = $('template[data-tpl="' + name + '"]', app);
      return t ? t.content.firstElementChild.cloneNode(true) : null;
    }
    function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

    if (!D || !Array.isArray(D.modules) || !Array.isArray(D.lessons)) { say('Aún no hay clases.'); return; }

    var mods = D.modules.filter(function (m) { return m && m.id; }).sort(byOrder);
    var modById = {};
    mods.forEach(function (m, i) { m._i = i; modById[m.id] = m; });
    var seen = {};
    var lessons = D.lessons.filter(function (l) {
      if (!l || !l.id || seen[l.id] || !modById[l.module]) return false;
      seen[l.id] = true; return true;
    }).sort(function (a, b) {
      return (modById[a.module]._i - modById[b.module]._i) || byOrder(a, b);
    });
    if (!mods.length || !lessons.length) { say('Aún no hay clases.'); return; }
    var lesById = {};
    lessons.forEach(function (l, i) { l._i = i; lesById[l.id] = l; });

    var order = Array.isArray(D.planOrder) && D.planOrder.length ? D.planOrder : ['basic', 'pro', 'vip'];
    var plan = order.indexOf(D.currentPlan) >= 0 ? D.currentPlan : 'basic';
    function canAccess(access) {
      if (access === 'sample') return true;
      var need = order.indexOf(access);
      return need >= 0 && order.indexOf(plan) >= need;
    }
    function label(a) { return LABELS[a] || String(a || ''); }

    /* progreso: misma interfaz para pasar a una cuenta vía API */
    var ProgressStore = (function () {
      var key = (D.progress && D.progress.key) || 'gamma.clases.progress.v1';
      var data = null;
      function load() {
        if (data) return data;
        data = {};
        try {
          var raw = window.localStorage.getItem(key);
          var parsed = raw ? JSON.parse(raw) : null;
          if (parsed && typeof parsed === 'object') data = parsed;
        } catch (e) { data = {}; }
        return data;
      }
      function save() { try { window.localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* memoria */ } }
      return {
        get: function (id) { return load()[id] || null; },
        set: function (id, rec) { load(); if (rec) data[id] = rec; else delete data[id]; save(); },
        all: function () { return load(); }
      };
    })();
    function stateOf(id) { var r = ProgressStore.get(id); return r && (r.state === 'done' || r.state === 'in-progress') ? r.state : 'pending'; }

    /* proveedores de video: mount(slot, lesson, startSec) -> { destroy, pause, getTime } */
    var builtin = {
      placeholder: {
        mount: function (slot, lesson, startSec) {
          var p = document.createElement('p');
          p.className = 'player__note';
          p.textContent = 'Reproductor de ejemplo: aún no hay video conectado.';
          slot.appendChild(p);
          var t = startSec || 0;
          return { destroy: function () { clear(slot); }, pause: function () {}, getTime: function () { return t; } };
        }
      }
    };
    function providerFor(name) {
      var custom = D.providers && D.providers[name];
      if (custom && typeof custom.mount === 'function') return custom;
      return builtin[name] || null;
    }

    /* vistas */
    var views = $$('[data-view]', app);
    var notFound = $('[data-clases-notfound]', app);
    var baseTitle = document.title;
    var h1 = $('#clases-title');
    if (h1) h1.setAttribute('tabindex', '-1');
    var current = { name: null, id: null };
    var player = null;

    function stopPlayer() {
      if (player && player.inst) { try { player.inst.destroy(); } catch (e) { /* nada */ } }
      player = null;
    }
    function showView(name) {
      views.forEach(function (v) { v.hidden = v.getAttribute('data-view') !== name; });
      if (notFound) notFound.hidden = name !== 'notfound';
    }
    function parse() {
      var h = window.location.hash;
      if (!h || h === '#' || h === '#/') return { name: 'catalog' };
      var m = /^#\/(m|l)\/(.+)$/.exec(h);
      if (!m) return null;
      var id; try { id = decodeURIComponent(m[2]); } catch (e) { id = m[2]; }
      return { name: m[1] === 'm' ? 'module' : 'lesson', id: id };
    }

    function lessonRow(l, withModule) {
      var li = tpl('lesson-row');
      var st = stateOf(l.id), locked = !canAccess(l.access);
      li.setAttribute('data-lesson-id', l.id);
      li.setAttribute('data-state', st);
      li.setAttribute('data-access', locked ? 'locked' : 'open');
      $('a', li).setAttribute('href', '#/l/' + encodeURIComponent(l.id));
      F(li, 'title').textContent = l.title;
      var parts = [];
      if (withModule) parts.push(modById[l.module].title);
      parts.push(fmt(l.durationSec));
      if (st === 'done') parts.push('Completada'); else if (st === 'in-progress') parts.push('En curso');
      F(li, 'sub').textContent = parts.join(' · ');
      var lock = F(li, 'lock');
      if (lock) {
        lock.hidden = !locked;
        if (locked && (l.access === 'pro' || l.access === 'vip')) lock.textContent = 'Desde ' + label(l.access);
      }
      return li;
    }
    function modLessons(id) { return lessons.filter(function (l) { return l.module === id; }); }
    function doneIn(list) { return list.filter(function (l) { return stateOf(l.id) === 'done'; }).length; }
    function totalDur(list) { return list.reduce(function (s, l) { return s + (l.durationSec || 0); }, 0); }

    /* resumen y continuar */
    var summaryEl = $('[data-clases-summary]', app);
    var continueEl = $('[data-clases-continue]', app);
    function updateSummary() {
      if (summaryEl) summaryEl.textContent = doneIn(lessons) + ' de ' + lessons.length + ' clases completadas';
    }
    function updateContinue() {
      if (!continueEl) return;
      var target = null, last = -1;
      lessons.forEach(function (l) {
        var r = ProgressStore.get(l.id);
        if (r && r.state === 'in-progress' && canAccess(l.access) && (r.updatedAt || 0) > last) { last = r.updatedAt || 0; target = l; }
      });
      var resumed = !!target;
      if (!target) {
        target = lessons.filter(function (l) { return stateOf(l.id) === 'pending' && canAccess(l.access); })[0] || null;
      }
      if (!target) { continueEl.hidden = true; return; }
      var any = lessons.some(function (l) { return stateOf(l.id) !== 'pending'; });
      continueEl.textContent = resumed ? 'Continuar donde lo dejaste' : (any ? 'Seguir con la siguiente clase' : 'Empezar por la primera clase');
      continueEl.setAttribute('href', '#/l/' + encodeURIComponent(target.id));
      continueEl.hidden = false;
    }

    /* catálogo */
    var grid = $('[data-module-grid]', app);
    var results = $('[data-clases-results]', app);
    var emptyEl = $('[data-clases-empty]', app);
    var countEl = $('[data-clases-count]', app);
    var qInput = $('[data-clases-search]', app);
    var filterEl = $('[data-clases-filter]', app);
    var searchForm = $('[data-clases-search-form]', app);

    function filterValue() {
      var r = filterEl && $('input:checked', filterEl);
      return r ? r.value : 'all';
    }
    function renderGrid() {
      clear(grid);
      mods.forEach(function (m) {
        var list = modLessons(m.id);
        if (!list.length) return;
        var li = tpl('module-card');
        var done = doneIn(list), pct = Math.round(done / list.length * 100);
        li.setAttribute('data-module-id', m.id);
        $('a', li).setAttribute('href', '#/m/' + encodeURIComponent(m.id));
        if (m.thumb) $('[data-module-thumb]', li).setAttribute('data-thumb', m.thumb);
        F(li, 'kicker').textContent = m.kicker || '';
        F(li, 'title').textContent = m.title;
        F(li, 'meta').textContent = plural(list.length, 'lección', 'lecciones') + ' · ' + fmt(totalDur(list));
        F(li, 'bar').style.setProperty('--p', pct + '%');
        F(li, 'progress').textContent = done + '/' + list.length;
        grid.appendChild(li);
      });
    }
    function applySearch() {
      var q = norm(qInput ? qInput.value.trim() : '');
      var f = filterValue();
      var active = q !== '' || f !== 'all';
      if (!active) {
        grid.hidden = false; results.hidden = true; emptyEl.hidden = true;
        if (countEl) countEl.textContent = plural(mods.length, 'módulo', 'módulos') + ' · ' + plural(lessons.length, 'clase', 'clases');
        return;
      }
      var found = lessons.filter(function (l) {
        if (f === 'sample' && l.access !== 'sample') return false;
        if (f === 'in-progress' && stateOf(l.id) !== 'in-progress') return false;
        if (f === 'done' && stateOf(l.id) !== 'done') return false;
        if (!q) return true;
        return norm(l.title + ' ' + (l.description || '') + ' ' + modById[l.module].title).indexOf(q) >= 0;
      });
      clear(results);
      found.forEach(function (l) { results.appendChild(lessonRow(l, true)); });
      grid.hidden = true;
      results.hidden = !found.length;
      emptyEl.hidden = !!found.length;
      if (countEl) countEl.textContent = found.length ? plural(found.length, 'clase encontrada', 'clases encontradas') : 'Sin resultados';
    }
    function renderCatalog() { renderGrid(); applySearch(); }

    var debounce = 0;
    if (qInput) qInput.addEventListener('input', function () { clearTimeout(debounce); debounce = setTimeout(applySearch, 150); });
    if (filterEl) filterEl.addEventListener('change', applySearch);
    if (searchForm) searchForm.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(debounce); applySearch(); });
    var resetBtn = $('[data-clases-reset]', app);
    if (resetBtn) resetBtn.addEventListener('click', function () {
      if (qInput) qInput.value = '';
      var all = filterEl && $('input[value="all"]', filterEl);
      if (all) all.checked = true;
      applySearch();
      if (qInput) qInput.focus();
    });

    /* módulo */
    function renderModule(m) {
      var list = modLessons(m.id);
      $('[data-module-crumb]', app).textContent = m.title;
      $('[data-module-kicker]', app).textContent = m.kicker || '';
      $('[data-module-title]', app).textContent = m.title;
      $('[data-module-text]', app).textContent = m.summary || '';
      $('[data-module-meta]', app).textContent = plural(list.length, 'lección', 'lecciones') + ' · ' + fmt(totalDur(list)) + ' · ' + doneIn(list) + '/' + list.length + ' completadas';
      var ol = $('[data-module-lessons]', app);
      clear(ol);
      list.forEach(function (l) { ol.appendChild(lessonRow(l, false)); });
    }

    /* lección */
    var completeBtn = $('[data-lesson-complete]', app);
    var playerEl = $('[data-player]', app);
    var slot = $('[data-player-slot]', app);
    var lockBox = $('[data-player-lock]', app);
    var loadingEl = $('[data-player-loading]', app);
    var errorEl = $('[data-player-error]', app);
    var playBtn = $('[data-player-play]', app);

    function setPlayer(state) {
      playerEl.setAttribute('data-player-state', state);
      lockBox.hidden = state !== 'locked';
      loadingEl.hidden = state !== 'loading';
      errorEl.hidden = state !== 'error';
      playBtn.hidden = state === 'locked';
    }
    function renderResources(l) {
      var box = $('[data-lesson-resources]', app);
      var ul = $('[data-lesson-resources-list]', app);
      clear(ul);
      var res = Array.isArray(l.resources) ? l.resources : [];
      res.forEach(function (r) {
        var li = tpl('resource');
        var open = canAccess(r.access || l.access);
        var a = F(li, 'link');
        li.setAttribute('data-access', open ? 'open' : 'locked');
        F(li, 'label').textContent = r.label || '';
        F(li, 'type').textContent = r.type || '';
        if (open && r.href) a.setAttribute('href', r.href);
        else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
        F(li, 'lock').hidden = open;
        ul.appendChild(li);
      });
      box.hidden = !res.length;
    }
    function renderLessonList(l) {
      var wrap = $('[data-lesson-list]', app);
      clear(wrap);
      mods.forEach(function (m) {
        var list = modLessons(m.id);
        if (!list.length) return;
        var d = tpl('list-module');
        d.setAttribute('data-module-id', m.id);
        F(d, 'title').textContent = m.title;
        F(d, 'count').textContent = doneIn(list) + '/' + list.length;
        var ol = F(d, 'lessons');
        list.forEach(function (x) {
          var row = lessonRow(x, false);
          if (x.id === l.id) $('a', row).setAttribute('aria-current', 'true');
          ol.appendChild(row);
        });
        if (m.id === l.module) d.setAttribute('open', '');
        wrap.appendChild(d);
      });
    }
    function paintComplete(l) {
      var done = stateOf(l.id) === 'done';
      completeBtn.setAttribute('aria-pressed', done ? 'true' : 'false');
      completeBtn.textContent = done ? 'Completada · deshacer' : 'Marcar como completada';
    }
    function mark(l, state) {
      var prev = ProgressStore.get(l.id);
      var pos = prev && prev.positionSec ? prev.positionSec : 0;
      if (player && player.inst) { try { pos = Math.round(player.inst.getTime()) || pos; } catch (e) { /* nada */ } }
      ProgressStore.set(l.id, state ? { state: state, positionSec: pos, updatedAt: Date.now() } : null);
    }
    function startPlayback(l) {
      var prov = providerFor(l.video && l.video.provider);
      setPlayer('loading');
      if (!prov) { setPlayer('error'); return; }
      try {
        clear(slot);
        var prev = ProgressStore.get(l.id);
        var inst = prov.mount(slot, l, prev && prev.positionSec ? prev.positionSec : 0);
        player = { inst: inst || { destroy: function () {}, pause: function () {}, getTime: function () { return 0; } } };
        if (stateOf(l.id) !== 'done') mark(l, 'in-progress');
        setPlayer('playing');
        refreshProgressUI(l);
      } catch (e) { setPlayer('error'); }
    }
    function refreshProgressUI(l) {
      updateSummary(); updateContinue(); paintComplete(l); renderLessonList(l);
    }
    var currentLesson = null;
    function renderLesson(l) {
      stopPlayer();
      clear(slot);
      currentLesson = l;
      var m = modById[l.module], locked = !canAccess(l.access);
      $('[data-lesson-module-link]', app).textContent = m.title;
      $('[data-lesson-module-link]', app).setAttribute('href', '#/m/' + encodeURIComponent(m.id));
      $('[data-lesson-kicker]', app).textContent = (m.kicker ? m.kicker + ' · ' : '') + m.title;
      $('[data-lesson-title]', app).textContent = l.title;
      $('[data-lesson-duration]', app).textContent = fmt(l.durationSec);
      $('[data-lesson-badge]', app).textContent = label(l.access);
      $('[data-lesson-text]', app).textContent = l.description || '';
      completeBtn.hidden = locked;
      paintComplete(l);
      var prev = lessons[l._i - 1], next = lessons[l._i + 1];
      [['prev', prev], ['next', next]].forEach(function (p) {
        var a = $('[data-lesson-' + p[0] + ']', app);
        a.hidden = !p[1];
        if (p[1]) {
          a.setAttribute('href', '#/l/' + encodeURIComponent(p[1].id));
          $('[data-lesson-' + p[0] + '-name]', app).textContent = p[1].title;
        }
      });
      renderResources(l);
      renderLessonList(l);
      if (locked) {
        var need = (l.access === 'pro' || l.access === 'vip') ? label(l.access) : 'superior';
        $('[data-lock-title]', app).textContent = 'Disponible desde el plan ' + need;
        $('[data-lock-text]', app).textContent = 'Tu plan actual es ' + label(plan) + '. Mejora de plan para ver esta clase.';
        setPlayer('locked');
      } else {
        setPlayer('idle');
      }
    }
    playBtn.addEventListener('click', function () { if (currentLesson && canAccess(currentLesson.access)) startPlayback(currentLesson); });
    var retry = $('[data-player-retry]', app);
    if (retry) retry.addEventListener('click', function () { if (currentLesson) startPlayback(currentLesson); });
    completeBtn.addEventListener('click', function () {
      var l = currentLesson;
      if (!l || !canAccess(l.access)) return;
      if (stateOf(l.id) === 'done') {
        var r = ProgressStore.get(l.id);
        mark(l, r && r.positionSec > 0 ? 'in-progress' : null);
      } else mark(l, 'done');
      refreshProgressUI(l);
    });

    /* enrutado */
    var first = true;
    function route() {
      var r = parse();
      if (!r) return;
      var changed = r.name !== current.name || r.id !== current.id;
      if (!changed && !first) return;
      stopPlayer();
      var focusEl = null, title = baseTitle;
      if (r.name === 'catalog') {
        renderCatalog(); showView('catalog'); focusEl = h1;
      } else if (r.name === 'module' && modById[r.id]) {
        renderModule(modById[r.id]); showView('module');
        title = modById[r.id].title + ' · ' + baseTitle; focusEl = $('[data-module-title]', app);
      } else if (r.name === 'lesson' && lesById[r.id]) {
        renderLesson(lesById[r.id]); showView('lesson');
        title = lesById[r.id].title + ' · ' + baseTitle; focusEl = $('[data-lesson-title]', app);
      } else {
        showView('notfound'); title = 'Clase no encontrada · ' + baseTitle; focusEl = notFound;
      }
      current = r;
      document.title = title;
      updateSummary(); updateContinue();
      if (!first) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        if (focusEl) {
          if (!focusEl.hasAttribute('tabindex')) focusEl.setAttribute('tabindex', '-1');
          focusEl.focus({ preventScroll: true });
        }
      }
      first = false;
    }
    say('');
    window.addEventListener('hashchange', route);
    route();
  }

  /* ---------- PG-J21 · comunidades ---------- */
  function initComunidades() {
    var app = $('[data-comunidades]');
    if (!app) return;
    var D = window.GAMMA_COMUNIDADES;
    if (!D || !Array.isArray(D.channels) || !D.channels.length) return;

    var order = Array.isArray(D.planOrder) && D.planOrder.length ? D.planOrder : ['basic', 'pro', 'vip'];
    var labels = D.planLabels || { basic: 'Básico', pro: 'Pro', vip: 'VIP' };
    var plan = order.indexOf(D.currentPlan) >= 0 ? D.currentPlan : 'basic';
    function lab(p) { return labels[p] || String(p); }
    function canAccess(min) { var i = order.indexOf(min); return i >= 0 && order.indexOf(plan) >= i; }
    function F(ctx, name) { return $('[data-f="' + name + '"]', ctx); }
    function setText(ctx, name, t) { var el = F(ctx, name); if (el) el.textContent = t; }
    function safeUrl(u) { return typeof u === 'string' && /^https:\/\/[^\s]+$/i.test(u) ? u : ''; }
    function todoText(el, text) {
      el.textContent = '';
      if (/por definir/i.test(text)) {
        var m = document.createElement('mark');
        m.className = 'todo'; m.textContent = text; el.appendChild(m);
      } else el.textContent = text;
    }
    var DELIVERY = {
      'after-activation': 'Tras la activación del plan recibirás el enlace por un medio seguro.',
      'support': 'Te atendemos solo por el canal oficial.'
    };

    var grid = $('[data-channel-grid]', app);
    var net = $('[data-community-net] svg', app);
    var ids = {};
    D.channels.forEach(function (c) { if (c && c.id) ids[c.id] = true; });

    /* red: anillos por plan mínimo */
    var CX = 320, CY = 215, RINGS = [85, 140, 195];
    var NS = 'http://www.w3.org/2000/svg';
    function ringOf(min) { var i = order.indexOf(min); return RINGS[Math.min(Math.max(i, 0), RINGS.length - 1)]; }
    function svgEl(name, attrs) {
      var el = document.createElementNS(NS, name);
      Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
      return el;
    }
    function nodeWidth(g) { var r = $('rect', g); return r ? parseFloat(r.getAttribute('width')) || 118 : 118; }
    function angleOf(id) {
      var ln = $('[data-net-link="' + id + '"]', net);
      if (!ln) return null;
      return Math.atan2(parseFloat(ln.getAttribute('y2')) - CY, parseFloat(ln.getAttribute('x2')) - CX);
    }
    function place(id, radius, angle, width) {
      var x = Math.min(Math.max(CX + radius * Math.cos(angle), width / 2 + 3), 640 - width / 2 - 3);
      var y = Math.min(Math.max(CY + radius * Math.sin(angle), 18), 412);
      var ln = $('[data-net-link="' + id + '"]', net), g = $('[data-net-node="' + id + '"]', net);
      ln.setAttribute('x2', x.toFixed(1)); ln.setAttribute('y2', y.toFixed(1));
      g.setAttribute('transform', 'translate(' + (x - width / 2).toFixed(1) + ' ' + (y - 15).toFixed(1) + ')');
    }
    function freeAngle(radius, skipId) {
      var used = [];
      D.channels.forEach(function (c) {
        if (!c || c.id === skipId) return;
        var a = angleOf(c.id);
        if (a !== null) used.push({ a: a, r: ringOf(c.minPlan) });
      });
      var best = 0, bestScore = -1;
      for (var deg = 0; deg < 360; deg += 10) {
        var a = deg * Math.PI / 180, score = 99;
        used.forEach(function (u) {
          var d = Math.abs(Math.atan2(Math.sin(a - u.a), Math.cos(a - u.a)));
          score = Math.min(score, u.r === radius ? d : d * 0.6);
        });
        if (score > bestScore) { bestScore = score; best = a; }
      }
      return best;
    }
    function syncNet(c, locked) {
      if (!net) return;
      var id = c.id, radius = ringOf(c.minPlan);
      var g = $('[data-net-node="' + id + '"]', net), ln = $('[data-net-link="' + id + '"]', net);
      if (!g || !ln) {
        var w = Math.max(118, Math.round(String(c.name || id).length * 7.2 + 26));
        ln = svgEl('line', { 'class': 'net-link', 'data-net-link': id, x1: CX, y1: CY, x2: CX, y2: CY });
        g = svgEl('g', { 'class': 'net-node', 'data-net-node': id });
        g.appendChild(svgEl('rect', { width: w, height: 30, rx: 15 }));
        var t = svgEl('text', { x: w / 2, y: 19, 'text-anchor': 'middle' });
        t.textContent = c.name || id;
        g.appendChild(t);
        var core = $('.net-core', net);
        net.insertBefore(ln, core);
        net.appendChild(g);
        place(id, radius, freeAngle(radius, id), w);
      } else {
        var cur = Math.hypot(parseFloat(ln.getAttribute('x2')) - CX, parseFloat(ln.getAttribute('y2')) - CY);
        if (Math.abs(cur - radius) > 12) place(id, radius, angleOf(id), nodeWidth(g));
      }
      g.classList.toggle('is-locked', locked);
      ln.classList.toggle('is-locked', locked);
    }
    if (net) {
      $$('[data-net-node]', net).forEach(function (g) {
        if (!ids[g.getAttribute('data-net-node')]) {
          var ln = $('[data-net-link="' + g.getAttribute('data-net-node') + '"]', net);
          if (ln) ln.parentNode.removeChild(ln);
          g.parentNode.removeChild(g);
        }
      });
    }

    /* tarjetas */
    var cards = {};
    $$('li.channel-card[data-channel]', grid).forEach(function (li) { cards[li.getAttribute('data-channel')] = li; });
    var proto = grid.querySelector('li.channel-card');
    Object.keys(cards).forEach(function (id) { if (!ids[id]) cards[id].parentNode.removeChild(cards[id]); });

    function paintRoles(card, c) {
      var ul = $('.channel-card__roles', card);
      if (!c.roles) { if (ul) ul.parentNode.removeChild(ul); return; }
      if (!ul) {
        ul = document.createElement('ul');
        ul.className = 'channel-card__roles';
        ul.setAttribute('aria-label', 'Roles por plan');
        var does = F(card, 'does');
        does.parentNode.insertBefore(ul, does.nextSibling);
      }
      clear(ul);
      order.forEach(function (p) {
        if (!c.roles[p]) return;
        var li = document.createElement('li');
        var s = document.createElement('span');
        s.textContent = lab(p);
        li.appendChild(s);
        li.appendChild(document.createTextNode(' ' + c.roles[p]));
        if (p === plan) { li.classList.add('is-current'); li.setAttribute('aria-current', 'true'); }
        ul.appendChild(li);
      });
    }
    function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

    D.channels.forEach(function (c) {
      if (!c || !c.id) return;
      var card = cards[c.id];
      if (!card && proto) {
        card = proto.cloneNode(true);
        card.setAttribute('data-channel', c.id);
        card.id = 'canal-' + c.id;
        grid.appendChild(card);
        cards[c.id] = card;
      }
      if (!card) return;
      var open = canAccess(c.minPlan);
      card.setAttribute('data-min-plan', c.minPlan);
      card.setAttribute('data-kind', c.kind || 'group');
      card.setAttribute('data-access', open ? 'open' : 'locked');
      setText(card, 'platform', c.platform || '');
      setText(card, 'name', c.name || c.id);
      setText(card, 'plan', c.minPlan === order[0] ? 'Todos los planes' : 'Desde ' + lab(c.minPlan));
      setText(card, 'status', !open ? 'Disponible desde el plan ' + lab(c.minPlan) : (c.kind === 'support' ? 'Soporte uno a uno' : 'Incluido en tu plan'));
      setText(card, 'does', c.does || '');
      setText(card, 'delivery', DELIVERY[c.delivery] || DELIVERY['after-activation']);
      paintRoles(card, c);

      var a = $('[data-channel-cta]', card);
      if (a) {
        a.removeAttribute('target'); a.removeAttribute('rel'); a.removeAttribute('aria-disabled');
        var url = open && c.kind !== 'support' ? safeUrl(c.joinUrl) : '';
        if (!open) {
          a.className = 'btn btn--primary';
          a.setAttribute('href', 'planes.html');
          a.textContent = 'Mejorar de plan';
        } else if (c.kind === 'support') {
          a.className = 'btn btn--outline-neon btn--pill';
          a.setAttribute('href', '#soporte');
          a.textContent = 'Ver cómo escribir a soporte';
        } else if (url) {
          a.className = 'btn btn--outline-neon btn--pill';
          a.setAttribute('href', url);
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
          a.textContent = 'Unirme';
        } else {
          a.className = 'btn btn--outline-neon btn--pill';
          a.setAttribute('href', '#acceso');
          a.setAttribute('aria-disabled', 'true');
          a.textContent = 'Unirme · enlace tras la activación';
        }
      }
      syncNet(c, !open);
    });

    /* soporte, oficiales, normas */
    var S = D.support || {};
    ['schedule', 'responseTime'].forEach(function (k) {
      var el = $('[data-support-field="' + k + '"]', app);
      if (el && S[k]) todoText(el, S[k]);
    });
    var list = $('[data-official-list]', app);
    if (list && Array.isArray(D.official) && D.official.length) {
      clear(list);
      D.official.forEach(function (o) {
        var li = document.createElement('li');
        var s = document.createElement('span');
        s.setAttribute('data-f', 'platform');
        s.textContent = o.platform || '';
        li.appendChild(s);
        li.appendChild(document.createTextNode(': '));
        var v = document.createElement('span');
        todoText(v, o.handle || 'por definir');
        li.appendChild(v);
        list.appendChild(li);
      });
    }
    var norms = $('.norms-list', app);
    if (norms && Array.isArray(D.norms) && D.norms.length) {
      clear(norms);
      D.norms.forEach(function (n) {
        var li = document.createElement('li');
        li.setAttribute('data-f', 'norm');
        li.textContent = n;
        norms.appendChild(li);
      });
    }
    var cta = $('[data-support-cta]', app);
    if (cta) {
      var wa = D.channels.filter(function (c) { return c && c.kind === 'support'; })[0];
      var surl = safeUrl(S.joinUrl) || safeUrl(wa && wa.joinUrl);
      if (surl) {
        cta.setAttribute('href', surl);
        cta.setAttribute('target', '_blank');
        cta.setAttribute('rel', 'noopener noreferrer');
        cta.removeAttribute('aria-disabled');
        cta.textContent = 'Escribir a soporte';
      } else {
        cta.setAttribute('href', '#soporte');
        cta.removeAttribute('target');
        cta.setAttribute('aria-disabled', 'true');
        cta.textContent = 'Escribir a soporte · enlace por definir';
      }
    }

    app.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[aria-disabled="true"]') : null;
      if (a) e.preventDefault();
    });
  }

  /* ---------- PG-J22 · recursos ---------- */
  var recStore = (function () {
    var key = (window.GAMMA_RECURSOS && window.GAMMA_RECURSOS.progress && window.GAMMA_RECURSOS.progress.key) || 'gamma.recursos.v1';
    var cache = null, failed = false, listeners = [];
    function shape(o) {
      o = o && typeof o === 'object' ? o : {};
      return {
        saved: Array.isArray(o.saved) ? o.saved.filter(function (s) { return typeof s === 'string'; }) : [],
        read: o.read && typeof o.read === 'object' && !Array.isArray(o.read) ? o.read : {},
        checks: o.checks && typeof o.checks === 'object' && !Array.isArray(o.checks) ? o.checks : {}
      };
    }
    function load(force) {
      if (cache && !force) return cache;
      var raw = null;
      try { raw = window.localStorage.getItem(key); } catch (e) { failed = true; }
      var parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { parsed = null; }
      cache = shape(parsed || cache);
      return cache;
    }
    function notify() { listeners.forEach(function (fn) { fn(); }); }
    window.addEventListener('storage', function (e) {
      if (e.key !== key && e.key !== null) return;
      load(true); notify();
    });
    return {
      get: function () { return load(); },
      update: function (fn) {
        var d = load();
        fn(d);
        try { window.localStorage.setItem(key, JSON.stringify(d)); } catch (e) { failed = true; }
        notify();
      },
      failed: function () { return failed; },
      onChange: function (fn) { listeners.push(fn); }
    };
  })();

  function recNotice(after) {
    if (!after || !recStore.failed() || $('[data-store-notice]')) return;
    var p = document.createElement('p');
    p.className = 'rec-note';
    p.setAttribute('data-store-notice', '');
    p.setAttribute('role', 'status');
    p.textContent = 'Este navegador no permite guardar tus marcas: se perderán al cerrar la página.';
    after.parentNode.insertBefore(p, after.nextSibling);
  }
  function recNorm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  function initRecursos() {
    var app = $('[data-recursos]');
    if (!app) return;
    var D = window.GAMMA_RECURSOS || {};
    var guides = {};
    (D.guides || []).forEach(function (g) { if (g && g.slug) guides[g.slug] = g; });
    var cards = $$('[data-card]', app);
    var gridCards = $$('[data-rec-grid] [data-card]', app);
    var slugs = {};
    cards.forEach(function (c) { slugs[c.getAttribute('data-slug')] = true; });
    var total = Object.keys(slugs).length;

    function cardTitle(c) {
      var g = guides[c.getAttribute('data-slug')];
      if (g && g.title) return g.title;
      var t = $('.rec-card__title a', c);
      return t ? t.textContent.replace(/^\s*\d+/, '').trim() : c.getAttribute('data-slug');
    }

    /* buscador y filtros */
    var form = $('[data-rec-filters]', app);
    var qEl = $('[data-rec-search]', app);
    var selects = $$('select[data-rec-filter]', app);
    var PARAM = { category: 'categoria', level: 'nivel', type: 'tipo', access: 'acceso' };
    var countEl = $('[data-rec-count]', app);
    var emptyEl = $('[data-rec-empty]', app);
    var resetBtn = $('[data-rec-reset]', app);

    function values() {
      var v = { q: qEl ? qEl.value.trim() : '' };
      selects.forEach(function (s) { v[s.getAttribute('data-rec-filter')] = s.value; });
      return v;
    }
    function accessOk(card, want) {
      var a = card.getAttribute('data-access');
      if (want === 'paid') return a === 'pro' || a === 'vip';
      return a === want;
    }
    function apply(writeUrl) {
      var v = values();
      var tokens = recNorm(v.q).split(/\s+/).filter(Boolean);
      var active = !!tokens.length || selects.some(function (s) { return s.value; });
      var shown = 0;
      gridCards.forEach(function (c) {
        var ok = true;
        if (tokens.length) {
          var hay = recNorm(c.getAttribute('data-keywords') || c.textContent);
          ok = tokens.every(function (t) { return hay.indexOf(t) >= 0; });
        }
        if (ok && v.category && c.getAttribute('data-category') !== v.category) ok = false;
        if (ok && v.level && c.getAttribute('data-level') !== v.level) ok = false;
        if (ok && v.type && c.getAttribute('data-type') !== v.type) ok = false;
        if (ok && v.access && !accessOk(c, v.access)) ok = false;
        c.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = active ? 'Mostrando ' + shown + ' de ' + gridCards.length + ' guías' : 'Mostrando todas las guías';
      if (emptyEl) emptyEl.hidden = shown > 0;
      if (resetBtn) resetBtn.hidden = !active;
      if (writeUrl && window.history && history.replaceState) {
        var sp = new URLSearchParams();
        if (v.q) sp.set('q', v.q);
        Object.keys(PARAM).forEach(function (k) { if (v[k]) sp.set(PARAM[k], v[k]); });
        var qs = sp.toString();
        try { history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash); } catch (e) { /* nada */ }
      }
    }
    function clearFilters() {
      if (qEl) qEl.value = '';
      selects.forEach(function (s) { s.value = ''; });
      apply(true);
    }
    if (form) {
      var sp0 = new URLSearchParams(window.location.search);
      if (qEl && sp0.get('q')) qEl.value = sp0.get('q').slice(0, 120);
      selects.forEach(function (s) {
        var val = sp0.get(PARAM[s.getAttribute('data-rec-filter')]);
        if (val && $$('option', s).some(function (o) { return o.value === val; })) s.value = val;
      });
      form.addEventListener('submit', function (e) { e.preventDefault(); });
      form.addEventListener('input', function () { apply(true); });
      form.addEventListener('change', function () { apply(true); });
      form.addEventListener('reset', function (e) { e.preventDefault(); clearFilters(); });
    }
    var emptyReset = $('[data-rec-empty-reset]', app);
    if (emptyReset) emptyReset.addEventListener('click', function () { clearFilters(); if (qEl) qEl.focus(); });
    apply(false);

    /* guardadas, leídas, progreso */
    var progressEl = $('[data-rec-progress]', app);
    var savedBox = $('[data-rec-saved]', app);
    var savedList = $('[data-rec-saved-list]', app);
    var savedTpl = $('template[data-tpl="saved-item"]', app);

    function paint() {
      var s = recStore.get();
      cards.forEach(function (c) {
        var slug = c.getAttribute('data-slug');
        var saved = s.saved.indexOf(slug) >= 0;
        var btn = $('[data-card-save]', c);
        if (btn) {
          btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
          var lab = $('[data-card-save-label]', btn);
          if (lab) lab.textContent = saved ? 'Guardada' : 'Guardar';
          btn.setAttribute('aria-label', (saved ? 'Quitar de guardadas: ' : 'Guardar para después: ') + cardTitle(c));
        }
        var rd = $('[data-card-read]', c);
        if (rd) rd.hidden = !s.read[slug];
      });
      var readN = Object.keys(slugs).filter(function (k) { return s.read[k]; }).length;
      if (progressEl) {
        progressEl.hidden = readN === 0;
        var rc = $('[data-rec-read-count]', progressEl), rt = $('[data-rec-total]', progressEl), bar = $('[data-rec-progress-bar]', progressEl);
        if (rc) rc.textContent = String(readN);
        if (rt) rt.textContent = String(total);
        if (bar) bar.style.setProperty('--p', total ? (readN / total).toFixed(3) : '0');
      }
      if (savedBox && savedList && savedTpl) {
        while (savedList.firstChild) savedList.removeChild(savedList.firstChild);
        var items = s.saved.filter(function (k) { return slugs[k]; });
        items.forEach(function (slug) {
          var li = savedTpl.content.firstElementChild.cloneNode(true);
          var a = $('[data-saved-link]', li), rm = $('[data-saved-remove]', li);
          var card = cards.filter(function (c) { return c.getAttribute('data-slug') === slug; })[0];
          a.textContent = card ? cardTitle(card) : slug;
          a.setAttribute('href', 'recursos/' + encodeURIComponent(slug) + '/');
          rm.setAttribute('data-slug', slug);
          rm.setAttribute('aria-label', 'Quitar de guardadas: ' + a.textContent);
          savedList.appendChild(li);
        });
        savedBox.hidden = items.length === 0;
      }
    }
    app.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null;
      if (!t) return;
      var save = t.closest('[data-card-save]');
      if (save) {
        var slug = save.closest('[data-card]').getAttribute('data-slug');
        recStore.update(function (d) {
          var i = d.saved.indexOf(slug);
          if (i >= 0) d.saved.splice(i, 1); else d.saved.push(slug);
        });
        recNotice(countEl);
        return;
      }
      var rm = t.closest('[data-saved-remove]');
      if (rm) {
        var rs = rm.getAttribute('data-slug');
        recStore.update(function (d) { d.saved = d.saved.filter(function (k) { return k !== rs; }); });
        var next = $('[data-saved-link], [data-card-save]', savedList || app);
        if (next) next.focus();
      }
    });
    recStore.onChange(paint);
    paint();
  }

  function initGuia() {
    var guide = $('[data-guide]');
    if (!guide) return;
    var slug = guide.getAttribute('data-slug');
    var access = guide.getAttribute('data-access') || 'free';
    var article = $('[data-guide-article]', guide);
    var D = window.GAMMA_RECURSOS || {};

    var saveBtn = $('[data-guide-save]', guide), readBtn = $('[data-guide-read]', guide), printBtn = $('[data-guide-print]', guide);
    function paint() {
      var s = recStore.get();
      var saved = s.saved.indexOf(slug) >= 0, read = !!s.read[slug];
      if (saveBtn) {
        saveBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
        var l1 = $('[data-guide-save-label]', saveBtn);
        if (l1) l1.textContent = saved ? 'Guardada' : 'Guardar para después';
      }
      if (readBtn) {
        readBtn.setAttribute('aria-pressed', read ? 'true' : 'false');
        var l2 = $('[data-guide-read-label]', readBtn);
        if (l2) l2.textContent = read ? 'Leída' : 'Marcar como leída';
      }
      $$('ul[data-checklist] input[data-check]', guide).forEach(function (inp) {
        inp.checked = (s.checks[slug] || []).indexOf(Number(inp.getAttribute('data-check'))) >= 0;
      });
    }
    if (saveBtn) saveBtn.addEventListener('click', function () {
      recStore.update(function (d) {
        var i = d.saved.indexOf(slug);
        if (i >= 0) d.saved.splice(i, 1); else d.saved.push(slug);
      });
      recNotice(saveBtn.parentNode);
    });
    if (readBtn) readBtn.addEventListener('click', function () {
      recStore.update(function (d) { if (d.read[slug]) delete d.read[slug]; else d.read[slug] = new Date().toISOString(); });
      recNotice(readBtn.parentNode);
    });
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    guide.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp.matches || !inp.matches('ul[data-checklist] input[data-check]')) return;
      var idx = Number(inp.getAttribute('data-check'));
      recStore.update(function (d) {
        var arr = (d.checks[slug] || []).filter(function (n) { return n !== idx; });
        if (inp.checked) arr.push(idx);
        arr.sort(function (a, b) { return a - b; });
        if (arr.length) d.checks[slug] = arr; else delete d.checks[slug];
      });
    });
    recStore.onChange(paint);
    paint();

    /* progreso de lectura y sección activa */
    var bar = $('[data-read-progress]');
    var toc = $$('[data-toc] a[href^="#"]', guide);
    var tocTargets = toc.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); });
    var ticking = false;
    function measure() {
      ticking = false;
      var vh = window.innerHeight || 1;
      if (bar && article) {
        var r = article.getBoundingClientRect();
        var p = r.height ? Math.min(1, Math.max(0, (vh - r.top) / r.height)) : 0;
        bar.style.setProperty('--p', p.toFixed(3));
      }
      var active = -1;
      tocTargets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= vh * 0.3) active = i; });
      toc.forEach(function (a, i) {
        if (i === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(measure); } }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    measure();
    toc.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        var t = tocTargets[i];
        if (!t) return;
        e.preventDefault();
        t.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        var h = $('h2', t) || t;
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
        toc.forEach(function (x) { x.removeAttribute('aria-current'); });
        a.setAttribute('aria-current', 'true');
        try { history.replaceState(null, '', a.getAttribute('href')); } catch (er) { /* nada */ }
      });
    });

    /* contenido de pago: solo con plan suficiente desde el servidor */
    var body = $('[data-guide-body]', guide);
    var order = Array.isArray(D.planOrder) ? D.planOrder : ['free', 'pro', 'vip'];
    var plan = D.currentPlan || (window.GAMMA_PLANS && window.GAMMA_PLANS.currentPlan) || null;
    var endpoint = body && body.getAttribute('data-content-endpoint');
    if (body && access !== 'free' && plan && order.indexOf(plan) >= order.indexOf(access) && endpoint && /^\/[^/]/.test(endpoint)) {
      fetch(endpoint, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
        .then(function (res) { if (!res.ok) throw new Error('http ' + res.status); return res.text(); })
        .then(function (html) {
          if (!html.trim()) return;
          body.innerHTML = html;
          body.hidden = false;
          var gate = $('[data-guide-gate]', guide), teaser = $('.guide-teaser', guide);
          if (gate) gate.hidden = true;
          if (teaser) teaser.hidden = true;
          paint(); schedule();
        })
        .catch(function () { /* el gate sigue visible */ });
    }
  }

  function initTerms() {
    if (!$('[data-guide]') || $('[data-glossary]')) return;
    var D = window.GAMMA_RECURSOS;
    if (!D || !Array.isArray(D.terms)) return;
    var map = {};
    D.terms.forEach(function (t) { if (t && t.id) map[t.id] = t; });
    var pop = null, anchor = null, armed = null, pointer = 'mouse', timer = 0;

    function close() {
      clearTimeout(timer);
      if (anchor) anchor.removeAttribute('aria-describedby');
      if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
      pop = null; anchor = null; armed = null;
    }
    function open(a) {
      var t = map[a.getAttribute('data-term')];
      if (!t) return;
      if (anchor === a) return;
      close();
      pop = document.createElement('div');
      pop.className = 'term-pop';
      pop.id = 'term-pop';
      pop.setAttribute('role', 'tooltip');
      var s = document.createElement('strong');
      s.className = 'term-pop__title';
      s.textContent = t.term || '';
      var p = document.createElement('p');
      p.textContent = t.def || '';
      pop.appendChild(s); pop.appendChild(p);
      pop.style.visibility = 'hidden';
      document.body.appendChild(pop);
      var r = a.getBoundingClientRect();
      var sx = window.pageXOffset, sy = window.pageYOffset;
      var w = pop.offsetWidth, h = pop.offsetHeight, vw = document.documentElement.clientWidth;
      var left = Math.min(Math.max(r.left + sx, sx + 8), sx + vw - w - 8);
      var below = r.bottom + h + 12 <= window.innerHeight || r.top - h - 12 < 0;
      pop.style.left = Math.max(0, left) + 'px';
      pop.style.top = (below ? r.bottom + sy + 8 : r.top + sy - h - 8) + 'px';
      pop.style.visibility = '';
      a.setAttribute('aria-describedby', pop.id);
      anchor = a;
    }
    function termOf(e) { return e.target.closest ? e.target.closest('a.term[data-term]') : null; }

    document.addEventListener('pointerdown', function (e) { pointer = e.pointerType || 'mouse'; }, true);
    document.addEventListener('mouseover', function (e) {
      if (pointer === 'touch') return;
      var a = termOf(e); if (a) { clearTimeout(timer); open(a); }
    });
    document.addEventListener('mouseout', function (e) {
      if (pointer === 'touch' || !termOf(e)) return;
      var a = termOf(e);
      timer = setTimeout(function () { if (anchor === a && document.activeElement !== a) close(); }, 80);
    });
    document.addEventListener('focusin', function (e) {
      var a = termOf(e);
      if (a) open(a); else if (anchor && !(pop && pop.contains(e.target))) close();
    });
    document.addEventListener('focusout', function (e) { if (termOf(e) && pointer !== 'touch') close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) close(); });
    document.addEventListener('click', function (e) {
      var a = termOf(e);
      if (!a) { if (pop && pointer === 'touch') close(); return; }
      if (pointer === 'touch' && map[a.getAttribute('data-term')] && armed !== a) {
        e.preventDefault();
        open(a);
        armed = a;
      }
    });
    window.addEventListener('resize', close);
  }

  /* ---------- arranque ---------- */
  function init() {
    initYear();
    initNav();
    initReveal();
    initDraw();
    initCounters();
    initHero();
    initHeroPanels();
    initPlans();
    initGallery();
    initEcoScrolly();
    initHeader();
    initParallax();
    initMethod();
    initBooking();
    initBot();
    initFaq();
    initLeadForm();
    initClases();
    initComunidades();
    initRecursos();
    initGuia();
    initTerms();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
