/* ORCA — home page: the opening quote, the dive, the slow reading highlight. (Shared behaviour is in common.js.) */
(() => {
  const root = document.documentElement;
  const ORCA = window.ORCA;
  const reduce = ORCA.reduce;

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
  function renderQuote() {
    if (!QUOTES.length || qIndex < 0) { qEl.classList.add('split-in'); return; }
    const q = QUOTES[qIndex], lang = root.lang, txt = q[lang];
    qText.textContent = lang === 'ar' ? '«' + txt + '»' : '“' + txt + '”';
    qBy.textContent = lang === 'ar' ? q.aAr : q.aEn;
    const translated = q.orig !== lang;
    qNote.hidden = !translated;
    qNote.textContent = translated ? (lang === 'ar' ? 'ترجمة' : 'translated') : '';
    const n = txt.length;
    qEl.classList.remove('quote--s', 'quote--l', 'quote--xl', 'split-in');
    qEl.classList.add(n < 48 ? 'quote--s' : n > 170 ? 'quote--xl' : n > 105 ? 'quote--l' : 'quote--m');
    qText.lang = lang;
    if (reduce) { qEl.classList.add('split-in'); return; }
    ORCA.words(qText, 'reveal');
    // two frames so the browser paints the hidden state first, then the words rise
    requestAnimationFrame(() => requestAnimationFrame(() => qEl.classList.add('split-in')));
  }
  qIndex = QUOTES.length ? pickQuote() : -1;
  renderQuote();

  // About: the line is "read" as you scroll — each word darkens in turn
  const aboutText = document.querySelector('.about__text');
  let rw = [];
  const collectWords = () => { rw = [...aboutText.querySelectorAll('.rw')]; };
  collectWords();
  ORCA.onLang(() => { renderQuote(); collectWords(); request(); });

  const heroMain = document.querySelector('.hero__main');
  const joinEl = document.getElementById('join');
  const aboutEl = document.getElementById('about');
  const actsEl = document.getElementById('activities');
  const actsActions = document.querySelector('.acts__actions');
  const navLinks = [...document.querySelectorAll('.site-nav__link')].filter(a => a.hash || a.dataset.spy);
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
  const orcas = setup('acts-video', 'soon');
  const run = (v, on) => {
    if (!v) return;
    if (on) {
      if (!v.src) v.src = v.dataset.src;
      if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    } else if (!v.paused) v.pause();
  };

  // The dive: scroll position → depth (--p), text flip (--t)
  let S = 0, E = 1, ticking = false;
  const measure = () => {
    const y = window.scrollY, vh = window.innerHeight;
    S = actsActions.getBoundingClientRect().bottom + y - vh * 0.45;
    E = joinEl.getBoundingClientRect().top + y - vh * 0.1;
    if (E - S < 200) E = S + 200;
  };
  function update() {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight;
    const p = smoother(clamp((y - S) / (E - S)));
    const t = smoother(clamp((p - 0.3) / 0.3));
    const st = root.style;
    st.setProperty('--p', p.toFixed(4));
    st.setProperty('--t', t.toFixed(4));
    st.setProperty('--d', smoother(clamp((p - 0.12) / 0.62)).toFixed(4));

    // the first screen drifts up and softens as you leave it
    if (heroMain && !reduce) {
      const hp = clamp(y / (vh * 0.8));
      heroMain.style.transform = hp ? `translate3d(0,${(-hp * 36).toFixed(1)}px,0)` : '';
      heroMain.style.opacity = hp ? (1 - hp * 1.1).toFixed(3) : '';
    }

    // About: highlight words as the paragraph passes through the reading band
    if (rw.length && !reduce) {
      const r = aboutText.getBoundingClientRect();
      const k = clamp((vh * 0.88 - r.top) / (vh * 0.36 + r.height));
      const lit = k * (rw.length + 2);
      for (let i = 0; i < rw.length; i++) rw[i].style.setProperty('--o', clamp(lit - i).toFixed(2));
    }

    const mark = y + vh * 0.4;
    const zone = mark >= joinEl.offsetTop ? 'join' : mark >= actsEl.offsetTop ? 'activities' : mark >= aboutEl.offsetTop ? 'about' : '';
    navLinks.forEach(a => a.classList.toggle('is-active', (a.dataset.spy || a.hash.slice(1)) === zone));
    run(surface, p < 0.985);
    run(deep, p > 0.02);
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  measure(); update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => { measure(); request(); });
  window.addEventListener('load', () => { measure(); request(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); request(); });
  const toggle = document.getElementById('lang-toggle');
  if (toggle) toggle.addEventListener('click', () => requestAnimationFrame(() => { measure(); request(); }));

  // The orca shadows only move while their section is on screen
  if (orcas && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => run(orcas, e.isIntersecting)), { rootMargin: '120px 0px' }).observe(actsEl.querySelector('.acts__bg'));
  }
})();
