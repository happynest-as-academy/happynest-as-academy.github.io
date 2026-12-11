import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getFirestore, doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const mount = document.querySelector('[data-live-promotion]');
if (mount) {
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const STORAGE_KEY_PREFIX = 'happynest_homepage_promo_last_shown_';
  let currentPromoId = null;

  const storageKeyFor = (promo) => {
    // A newly published/updated flyer gets its own display window.
    const version = promo?.updatedAt?.toMillis?.() ?? promo?.startAt?.toMillis?.() ?? 'default';
    return STORAGE_KEY_PREFIX + version;
  };
  const wasShownRecently = (frequencyHours, storageKey) => {
    const safeHours = Number.isFinite(Number(frequencyHours)) && Number(frequencyHours) > 0
      ? Math.min(Number(frequencyHours), 8760) : 24;
    const interval = safeHours * 60 * 60 * 1000;
    const lastShown = Number(localStorage.getItem(storageKey) || 0);
    return Date.now() - lastShown < interval;
  };

  onSnapshot(doc(db, 'siteContent', 'homepagePromotion'), (snap) => {
    const p = snap.exists() ? snap.data() : null;
    const now = Date.now();
    const start = p?.startAt?.toMillis?.() ?? 0;
    const end = p?.endAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
    if (!p?.active || !p.imageUrl || now < start || now > end) {
      mount.replaceChildren();
      return;
    }

    // The display interval is remembered on this browser/device, not in a server cookie.
    const storageKey = storageKeyFor(p);
    if (wasShownRecently(p.displayFrequencyHours ?? (p.displayFrequency === 'hourly' ? 1 : 24), storageKey)) return;
    if (mount.querySelector('.hn-promo-backdrop')) return;

    localStorage.setItem(storageKey, String(now));
    currentPromoId = snap.id;

    const wrap = document.createElement('div');
    wrap.className = 'hn-promo-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', p.title || 'HappyNest promotion');

    const card = document.createElement('div');
    card.className = 'hn-promo-card';
    const close = document.createElement('button');
    close.className = 'hn-promo-close';
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close promotion');
    close.addEventListener('click', () => wrap.remove());

    const img = document.createElement('img');
    img.src = p.imageUrl;
    img.alt = p.imageAlt || p.title || 'HappyNest promotion';
    img.loading = 'eager';
    card.append(close, img);

    if (p.title) {
      const h = document.createElement('h2');
      h.textContent = p.title;
      card.append(h);
    }
    if (p.buttonText && p.buttonUrl) {
      const a = document.createElement('a');
      a.className = 'hn-promo-cta';
      a.textContent = p.buttonText;
      a.href = p.buttonUrl;
      card.append(a);
    }
    wrap.append(card);
    wrap.addEventListener('click', (event) => {
      if (event.target === wrap) wrap.remove();
    });
    mount.replaceChildren(wrap);
  }, (err) => console.warn('Promotion unavailable:', err));
}
