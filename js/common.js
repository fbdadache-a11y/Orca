/* ORCA — shared by every page: language, reading progress, header, the gliding nav line,
   page turns, typesetter's word reveal, magnetic buttons. Small, dependency-free, fails soft. */
(() => {
  const root = document.documentElement;
  const KEY = 'orca-lang';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hooks = [];
  const ORCA = (window.ORCA = { reduce, fine, lang: root.lang || 'ar', words: null, onLang: fn => hooks.push(fn) });

  /* ---------- Words: split a text node into masked words (reveal) or fading words (read) ---------- */
  ORCA.words = (el, mode) => {
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return;
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    const list = text.split(' ');
    list.forEach((w, i) => {
      const s = document.createElement('span');
      if (mode === 'read') { s.className = 'rw'; s.textContent = w; }
      else {
        s.className = 'w';
        const k = document.createElement('span');
        k.className = 'w__i';
        k.style.setProperty('--i', i);
        k.textContent = w;
        s.appendChild(k);
      }
      vis.appendChild(s);
      if (i < list.length - 1) vis.appendChild(document.createTextNode(' '));
    });
    el.append(sr, vis);
  };

  const revealIO = 'IntersectionObserver' in window
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('split-in'); revealIO.unobserve(e.target); } }), { threshold: 0.35 })
    : null;
  const splitAll = () => {
    document.querySelectorAll('[data-split]').forEach(el => {
      const mode = el.dataset.split;
      el.classList.remove('split-in');
      if (reduce || !revealIO && mode === 'reveal') { el.classList.add('split-in'); return; }
      ORCA.words(el, mode);
      if (mode === 'reveal') revealIO.observe(el);
    });
  };

  /* ---------- Language ---------- */
  document.querySelectorAll('[data-en]').forEach(el => { el.dataset.ar = el.textContent; });
  document.querySelectorAll('[data-en-label]').forEach(el => { el.dataset.arLabel = el.getAttribute('aria-label'); });
  const toggle = document.getElementById('lang-toggle');
  const descTag = document.querySelector('meta[name="description"]');
  const META = {
    ar: { title: document.title, desc: descTag ? descTag.content : '', toggle: 'EN', label: 'Switch to English' },
    en: { title: root.dataset.titleEn || document.title, desc: root.dataset.descEn || '', toggle: 'عربي', label: 'التبديل إلى العربية' }
  };
  function setLang(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    ORCA.lang = lang;
    document.querySelectorAll('[data-en]').forEach(el => { el.textContent = lang === 'en' ? el.dataset.en : el.dataset.ar; });
    document.querySelectorAll('[data-en-label]').forEach(el => { el.setAttribute('aria-label', lang === 'en' ? el.dataset.enLabel : el.dataset.arLabel); });
    document.title = META[lang].title;
    if (descTag) descTag.setAttribute('content', META[lang].desc);
    if (toggle) {
      toggle.textContent = META[lang].toggle;
      toggle.setAttribute('aria-label', META[lang].label);
      toggle.lang = lang === 'ar' ? 'en' : 'ar';
    }
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    splitAll();
    hooks.forEach(fn => fn(lang));
  }
  let initial = 'ar';
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'ar') initial = s; } catch (e) {}
  if (initial !== 'ar') {
    root.lang = initial; root.dir = 'ltr'; ORCA.lang = initial;
    document.querySelectorAll('[data-en]').forEach(el => { el.textContent = el.dataset.en; });
    document.querySelectorAll('[data-en-label]').forEach(el => { el.setAttribute('aria-label', el.dataset.enLabel); });
    document.title = META.en.title;
    if (descTag) descTag.setAttribute('content', META.en.desc);
    if (toggle) { toggle.textContent = META.en.toggle; toggle.setAttribute('aria-label', META.en.label); toggle.lang = 'ar'; }
  }
  splitAll();
  if (toggle) toggle.addEventListener('click', () => setLang(root.lang === 'ar' ? 'en' : 'ar'));

  /* ---------- Header state + reading progress (a gold hairline along the top edge) ---------- */
  const header = document.querySelector('.site-header');
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('i');
  bar.appendChild(fill);
  document.body.prepend(bar);
  let tick = false;
  const onScroll = () => {
    tick = false;
    const y = window.scrollY, max = root.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    fill.style.transform = 'scaleX(' + (max > 8 ? Math.min(1, Math.max(0, y / max)).toFixed(4) : 0) + ')';
  };
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  onScroll();

  /* ---------- One gold line that glides between the nav links ---------- */
  const nav = document.querySelector('.site-nav');
  if (nav) {
    const links = [...nav.querySelectorAll('.site-nav__link')];
    const ink = document.createElement('span');
    ink.className = 'site-nav__ink';
    ink.setAttribute('aria-hidden', 'true');
    ink.style.transition = 'none';
    nav.appendChild(ink);
    nav.classList.add('has-ink');
    const place = a => {
      if (!a) { ink.style.opacity = 0; return; }
      const pad = parseFloat(getComputedStyle(a).paddingLeft) || 0;
      ink.style.opacity = 1;
      ink.style.width = Math.max(0, a.offsetWidth - pad * 2) + 'px';
      ink.style.transform = 'translateX(' + (a.offsetLeft + pad) + 'px)';
    };
    const rest = () => place(links.find(a => a.classList.contains('is-active')));
    links.forEach(a => {
      a.addEventListener('pointerenter', () => place(a));
      a.addEventListener('focus', () => place(a));
      a.addEventListener('pointerleave', rest);
      a.addEventListener('blur', rest);
    });
    new MutationObserver(rest).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    if ('ResizeObserver' in window) new ResizeObserver(rest).observe(nav);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rest);
    rest();
    requestAnimationFrame(() => requestAnimationFrame(() => { ink.style.transition = ''; }));
  }

  /* ---------- Page turns: paper + a thread of gold between pages ---------- */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('entering')));
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving', 'entering'); });
  if (!reduce) {
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      let u;
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin || !/\.html?$|\/$/.test(u.pathname)) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      e.preventDefault();
      try { sessionStorage.setItem('orca-leave', '1'); } catch (err) {}
      root.classList.add('leaving');
      setTimeout(() => { location.href = a.href; }, 460);
      setTimeout(() => root.classList.remove('leaving'), 3000);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const rv = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('is-in'));

  /* ---------- Magnetic buttons (fine pointers only) ---------- */
  if (fine && !reduce) {
    document.querySelectorAll('.btn--lg').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate(' + (x * 10).toFixed(1) + 'px,' + (y * 8).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
})();
