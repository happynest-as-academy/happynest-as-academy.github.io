/* Customer reviews carousel. Reads reviews.json (written by the "Update Google reviews"
   GitHub Action, or edited by hand). Loads only when the section nears the viewport. */
(() => {
  const root = document.getElementById('reviews');
  if (!root) return;
  const track = root.querySelector('[data-track]');
  const dotsEl = root.querySelector('[data-dots]');
  const prev = root.querySelector('.prev');
  const next = root.querySelector('.next');
  const summary = root.querySelector('[data-reviews-summary]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = null, userTouched = false;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const stars = (n) => {
    const s = el('span', 'stars'); const r = Math.max(0, Math.min(5, Math.round(n)));
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', r + ' out of 5 stars');
    s.append('★'.repeat(r)); if (r < 5) s.append(el('span', 'off', '★'.repeat(5 - r)));
    return s;
  };
  const safeUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };

  function card(r) {
    const c = el('article', 'review-card');
    c.setAttribute('aria-roledescription', 'slide');
    const head = el('div', 'review-head');
    head.append(el('span', 'avatar-i', (r.author || 'G').trim().charAt(0).toUpperCase()));
    const who = el('div'); who.append(el('span', 'review-name', r.author || 'Google user'));
    if (r.when) who.append(el('span', 'review-when', r.when));
    head.append(who);
    c.append(head, stars(r.rating || 5));
    const text = el('p', 'review-text', r.text || '');
    c.append(text);
    if ((r.text || '').length > 230) {
      const more = el('button', 'review-more', 'Read more'); more.type = 'button'; more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', () => { const o = c.classList.toggle('open'); more.textContent = o ? 'Show less' : 'Read more'; more.setAttribute('aria-expanded', String(o)); });
      c.append(more);
    }
    const foot = el('div', 'review-foot');
    const badge = el('span', 'g-badge'); badge.append(el('i', '', 'G'), 'Posted on Google');
    foot.append(badge);
    const url = safeUrl(r.url);
    if (url) { const a = el('a', '', 'View'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; foot.append(a); }
    c.append(foot);
    return c;
  }

  const cards = () => [...track.querySelectorAll('.review-card')];
  function step(dir) {
    const list = cards(); if (list.length < 2) return;
    const w = list[0].getBoundingClientRect().width + 22;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    if (dir > 0 && atEnd) track.scrollTo({ left: 0 }); else track.scrollBy({ left: dir * w });
  }
  function buildDots() {
    dotsEl.replaceChildren();
    cards().forEach((_, i) => {
      const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Go to review ' + (i + 1));
      b.addEventListener('click', () => { userTouched = true; cards()[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'start', block: 'nearest' }); });
      dotsEl.append(b);
    });
    markDot();
  }
  let raf = 0;
  function markDot() {
    const list = cards(); const dots = [...dotsEl.children]; if (!list.length) return;
    const left = track.scrollLeft; let best = 0, d = Infinity;
    list.forEach((c, i) => { const x = Math.abs(c.offsetLeft - track.offsetLeft - left); if (x < d) { d = x; best = i; } });
    dots.forEach((b, i) => b.setAttribute('aria-current', String(i === best)));
  }
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(markDot); }, { passive: true });
  prev.addEventListener('click', () => { userTouched = true; step(-1); });
  next.addEventListener('click', () => { userTouched = true; step(1); });
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  ['pointerdown', 'touchstart', 'focusin'].forEach((ev) => root.addEventListener(ev, () => { userTouched = true; }, { passive: true }));

  function autoplay() {
    if (reduce || cards().length < 2) return;
    new IntersectionObserver((en) => {
      clearInterval(timer);
      if (en[0].isIntersecting) timer = setInterval(() => { if (!userTouched && !root.matches(':hover') && !document.hidden) step(1); }, 6000);
    }, { threshold: 0.4 }).observe(root);
  }

  function render(data) {
    const list = (data && Array.isArray(data.reviews) ? data.reviews : []).filter((r) => r && r.text && r.text.trim());
    if (!list.length) return; // keep the static "Read our reviews on Google" card
    track.replaceChildren(...list.map(card));
    if (data.rating && summary) {
      summary.replaceChildren(stars(data.rating), el('span', '', Number(data.rating).toFixed(1) + ' out of 5' + (data.total ? ' · ' + data.total + ' Google reviews' : '')));
      summary.hidden = false;
    }
    const multi = list.length > 1;
    prev.hidden = next.hidden = !multi; dotsEl.hidden = !multi;
    if (multi) { buildDots(); autoplay(); }
  }

  let loaded = false;
  async function load() {
    if (loaded) return; loaded = true;
    try {
      const res = await fetch(root.dataset.reviewsSrc || 'reviews.json', { cache: 'no-cache' });
      if (res.ok) render(await res.json());
    } catch (e) { console.warn('Reviews unavailable', e); }
  }
  prev.hidden = next.hidden = true;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '400px' });
    io.observe(root);
  } else load();
})();
