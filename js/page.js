/* ORCA — activity pages: the page's one background video (shared behaviour is in common.js). */
(() => {
  const page = document.body.dataset.page || 'activities';

  // Links from earlier versions (activities.html#reading / #editing) land on the right page
  if (page === 'activities' && /^#(reading|editing)$/.test(location.hash)) { location.replace(location.hash.slice(1) + '.html'); return; }

  const v = document.getElementById('page-video');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = navigator.connection && navigator.connection.saveData;
  if (v && !reduce && !saver) {
    const portrait = matchMedia('(orientation: portrait)').matches;
    v.src = `assets/${v.dataset.clip}-${portrait ? 'portrait' : 'landscape'}.mp4`;
    // start from the very moment the still shows, so the video takes over from the poster without a jump
    const START = { reading: 9, editing: 6 };
    if (START[page]) v.addEventListener('loadedmetadata', () => { try { v.currentTime = START[page]; } catch (e) {} }, { once: true });
    v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }
})();
