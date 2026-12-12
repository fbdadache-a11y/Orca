(() => {
  const root = document.documentElement;
  const KEY = 'orca-lang';
  const meta = {
    ar: { title: 'ORCA | نادي المطالعة والتحرير – جامعة برج بوعريريج', desc: 'ORCA هو نادي المطالعة والتحرير بجامعة برج بوعريريج، ويجمع الطلبة المهتمين بالقراءة والكتابة والتحرير.', toggle: 'EN', toggleLabel: 'Switch to English' },
    en: { title: 'ORCA | Reading & Editing Club – University of Bordj Bou Arreridj', desc: 'ORCA is the Reading & Editing Club at the University of Bordj Bou Arreridj, bringing together students interested in reading, writing, and editing.', toggle: 'عربي', toggleLabel: 'التبديل إلى العربية' }
  };

  // Remember the Arabic source text/labels so switching back restores them exactly.
  document.querySelectorAll('[data-en]').forEach(el => { el.dataset.ar = el.textContent; });
  document.querySelectorAll('[data-en-label]').forEach(el => { el.dataset.arLabel = el.getAttribute('aria-label'); });


  // Opening quote: a random line each visit (never the same one twice in a row), shown in the page language
  const QUOTES = window.ORCA_QUOTES || [];
  const qEl = document.getElementById('quote'), qText = document.getElementById('quote-text'),
        qBy = document.getElementById('quote-author'), qNote = document.getElementById('quote-note');
  let qIndex = -1;
  function pickQuote() {
    let last = -1;
    try { last = parseInt(localStorage.getItem('orca-q'), 10); } catch (e) {}
    let i; do { i = Math.floor(Math.random() * QUOTES.length); } while (QUOTES.length > 1 && i === last);
    try { localStorage.setItem('orca-q', String(i)); } catch (e) {}
    return i;
  }
  function renderQuote(animate) {
    if (!QUOTES.length || qIndex < 0) return;
    const q = QUOTES[qIndex], lang = root.lang, txt = q[lang];
    qText.textContent = lang === 'ar' ? '«' + txt + '»' : '“' + txt + '”';
    qBy.textContent = lang === 'ar' ? q.aAr : q.aEn;
    const translated = q.orig !== lang;
    qNote.hidden = !translated;
    qNote.textContent = translated ? (lang === 'ar' ? 'ترجمة' : 'translated') : '';
    const n = txt.length;
    qEl.classList.remove('quote--s', 'quote--l', 'quote--xl');
    qEl.classList.add(n < 48 ? 'quote--s' : n > 170 ? 'quote--xl' : n > 105 ? 'quote--l' : 'quote--m');
    qText.lang = lang;
    if (animate) { qEl.classList.remove('is-swapping'); void qEl.offsetWidth; qEl.classList.add('is-swapping'); }
  }

  const toggle = document.getElementById('lang-toggle');
  const descTag = document.querySelector('meta[name="description"]');

  function setLang(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(el => { el.textContent = lang === 'en' ? el.dataset.en : el.dataset.ar; });
    document.querySelectorAll('[data-en-label]').forEach(el => { el.setAttribute('aria-label', lang === 'en' ? el.dataset.enLabel : el.dataset.arLabel); });
    document.title = meta[lang].title;
    descTag.setAttribute('content', meta[lang].desc);
    toggle.textContent = meta[lang].toggle;
    toggle.setAttribute('aria-label', meta[lang].toggleLabel);
    toggle.lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    renderQuote(false);
  }

  let initial = 'ar';
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'ar') initial = s; } catch (e) {}
  qIndex = QUOTES.length ? pickQuote() : -1;
  if (initial !== 'ar') setLang(initial); else renderQuote(false);
  toggle.addEventListener('click', () => setLang(root.lang === 'ar' ? 'en' : 'ar'));

  // Sticky header state
  const header = document.querySelector('.site-header');
  const aboutText = document.querySelector('.about__text');
  const joinEl = document.getElementById('join');
  const aboutEl = document.getElementById('about');
  const navLinks = [...document.querySelectorAll('.site-nav__link')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = navigator.connection && navigator.connection.saveData;
  const portrait = window.matchMedia('(orientation: portrait)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smoother = x => x * x * x * (x * (x * 6 - 15) + 10);

  // Background videos
  const setup = (id, name) => {
    const v = document.getElementById(id);
    if (!v || reduce || saver) return null;
    v.dataset.src = `assets/${name}-${portrait ? 'portrait' : 'landscape'}.mp4`;
    v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
    return v;
  };
  const surface = setup('hero-video', 'hero');
  const deep = setup('deep-video', 'deep');
  const run = (v, on) => {
    if (!v) return;
    if (on) {
      if (!v.src) v.src = v.dataset.src;
      if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    } else if (!v.paused) v.pause();
  };

  // The dive: scroll position → depth (--p), text flip (--t), veil over the surface
  let S = 0, E = 1, ticking = false;
  const measure = () => {
    const y = window.scrollY, vh = window.innerHeight;
    S = aboutText.getBoundingClientRect().bottom + y - vh * 0.45;
    E = joinEl.getBoundingClientRect().top + y - vh * 0.1;
    if (E - S < 200) E = S + 200;
  };
  const update = () => {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight;
    const p = smoother(clamp((y - S) / (E - S)));
    const t = smoother(clamp((p - 0.3) / 0.3));
    const veil = 0;
    const st = root.style;
    st.setProperty('--p', p.toFixed(4));
    st.setProperty('--t', t.toFixed(4));
    st.setProperty('--veil', veil.toFixed(4));
    st.setProperty('--d', smoother(clamp((p - 0.12) / 0.62)).toFixed(4));
    header.classList.toggle('is-scrolled', y > 8);
    const mark = y + vh * 0.4;
    navLinks.forEach(a => a.classList.toggle('is-active', a.hash === '#join' ? mark >= joinEl.offsetTop : (mark >= aboutEl.offsetTop && mark < joinEl.offsetTop)));
    run(surface, p < 0.985);
    run(deep, p > 0.02);
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  measure(); update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => { measure(); request(); });
  window.addEventListener('load', () => { measure(); request(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); request(); });
  toggle.addEventListener('click', () => requestAnimationFrame(() => { measure(); request(); }));

  // Reveal on scroll
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
  } else { items.forEach(el => el.classList.add('is-in')); }
})();
