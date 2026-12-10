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
  }

  let initial = 'ar';
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'ar') initial = s; } catch (e) {}
  if (initial !== 'ar') setLang(initial);
  toggle.addEventListener('click', () => setLang(root.lang === 'ar' ? 'en' : 'ar'));

  // Sticky header state
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Reveal on scroll
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
  } else { items.forEach(el => el.classList.add('is-in')); }

  // Background video: choose orientation, skip entirely for reduced motion / data saver
  const video = document.getElementById('hero-video');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = navigator.connection && navigator.connection.saveData;
  if (video && !reduce && !saver) {
    const portrait = window.matchMedia('(orientation: portrait)').matches;
    video.src = portrait ? 'assets/hero-portrait.mp4' : 'assets/hero-landscape.mp4';
    video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
    const p = video.play(); if (p && p.catch) p.catch(() => {});
  }
})();
