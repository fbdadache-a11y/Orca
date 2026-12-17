(() => {
  const root = document.documentElement, body = document.body, KEY = 'orca-lang';
  const meta = {
    ar: { title: 'الأنشطة | ORCA', desc: 'الأنشطة – ORCA نادي المطالعة والتحرير بجامعة برج بوعريريج.', toggle: 'EN', toggleLabel: 'Switch to English' },
    en: { title: 'Activities | ORCA', desc: 'Activities – ORCA, the Reading & Editing Club at the University of Bordj Bou Arreridj.', toggle: 'عربي', toggleLabel: 'التبديل إلى العربية' }
  };
  document.querySelectorAll('[data-en]').forEach(el => { el.dataset.ar = el.textContent; });
  document.querySelectorAll('[data-en-label]').forEach(el => { el.dataset.arLabel = el.getAttribute('aria-label'); });
  const toggle = document.getElementById('lang-toggle');
  const descTag = document.querySelector('meta[name="description"]');
  function setLang(lang) {
    root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(el => { el.textContent = lang === 'en' ? el.dataset.en : el.dataset.ar; });
    document.querySelectorAll('[data-en-label]').forEach(el => { el.setAttribute('aria-label', lang === 'en' ? el.dataset.enLabel : el.dataset.arLabel); });
    document.title = meta[lang].title; descTag.setAttribute('content', meta[lang].desc);
    toggle.textContent = meta[lang].toggle; toggle.setAttribute('aria-label', meta[lang].toggleLabel); toggle.lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
  }
  let initial = 'ar';
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'ar') initial = s; } catch (e) {}
  if (initial !== 'ar') setLang(initial);
  toggle.addEventListener('click', () => setLang(root.lang === 'ar' ? 'en' : 'ar'));

  // Page state: "soon" (under preparation, orca shadows) is the default; "ready" shows the library scene.
  // Switch by editing data-status on <body>, or preview with ?status=ready
  const q = new URLSearchParams(location.search).get('status');
  if (q === 'ready' || q === 'soon') body.dataset.status = q;
  const status = body.dataset.status === 'ready' ? 'ready' : 'soon';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = navigator.connection && navigator.connection.saveData;
  const portrait = matchMedia('(orientation: portrait)').matches;
  const play = (v, file) => {
    v.src = `assets/${file}-${portrait ? 'portrait' : 'landscape'}.mp4`;
    v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  };
  if (!reduce && !saver) {
    if (status === 'soon') play(document.getElementById('soon-video'), 'soon');
    else {
      // each section's video plays only while it is on screen
      const io = new IntersectionObserver(es => es.forEach(e => {
        const v = e.target.querySelector('video');
        if (e.isIntersecting) { if (!v.src) play(v, v.dataset.clip); else v.play().catch(() => {}); } else v.pause();
      }), { threshold: 0.25 });
      document.querySelectorAll('.act').forEach(el => io.observe(el));
    }
  }
})();
