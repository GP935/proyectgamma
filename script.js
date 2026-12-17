/* Proyect Gamma · script.js — sin dependencias.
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
    var toggle = $('.nav-toggle');
    var nav = $('#site-nav');
    if (!toggle || !nav) return;
    var desktop = window.matchMedia('(min-width: 1024px)');

    function setOpen(open, returnFocus) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open && returnFocus) toggle.focus();
    }
    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }

    toggle.addEventListener('click', function () { setOpen(!isOpen()); });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) setOpen(false, true);
    });
    document.addEventListener('pointerdown', function (e) {
      if (isOpen() && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    var onChange = function () { if (desktop.matches) setOpen(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    else if (desktop.addListener) desktop.addListener(onChange);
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
    initHeader();
    initParallax();
    initMethod();
    initBooking();
    initBot();
    initFaq();
    initLeadForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
