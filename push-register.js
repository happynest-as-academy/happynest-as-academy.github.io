import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getMessaging, getToken, isSupported } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js';
import { firebaseConfig, vapidKey } from './firebase-config.js';

// Notification onboarding is shown on every public page. The browser's native
// permission prompt is requested only after the visitor taps the explicit button.
const APP = initializeApp(firebaseConfig);
const KEY = 'happynest_fcm_token';
const DISMISS_KEY = 'happynest_push_prompt_dismissed';
const supported = async () => ('serviceWorker' in navigator && 'Notification' in window && await isSupported());

function addStyles() {
  if (document.getElementById('hn-push-styles')) return;
  const style = document.createElement('style');
  style.id = 'hn-push-styles';
  style.textContent = `
  .hn-push-shade{position:fixed;inset:0;z-index:10001;background:rgba(13,31,65,.62);display:grid;place-items:center;padding:18px}
  .hn-push-dialog{position:relative;width:min(440px,100%);background:#fff;border-radius:25px;padding:30px 26px;text-align:center;box-shadow:0 24px 80px #06173555;font-family:Nunito,Arial,sans-serif}
  .hn-push-icon{width:68px;height:68px;border-radius:22px;margin:0 auto 14px;background:#fff0f7;display:grid;place-items:center;font-size:34px}
  .hn-push-dialog h2{font-size:25px;line-height:1.2;color:#17366f;margin:8px 0 10px}
  .hn-push-dialog p{font-size:15px;line-height:1.6;color:#596579;margin:0 0 18px}
  .hn-push-allow{width:100%;border:0;border-radius:28px;padding:14px 18px;background:#e81770;color:#fff;font-size:16px;font-weight:800;cursor:pointer}
  .hn-push-later{border:0;background:transparent;color:#596579;padding:13px;margin-top:5px;cursor:pointer;font-weight:700}
  .hn-push-status{font-size:13px;color:#247a3b;display:block;margin-top:10px;min-height:18px}
  @media(prefers-reduced-motion:no-preference){.hn-push-dialog{animation:hnPop .22s ease-out}@keyframes hnPop{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}}`;
  document.head.appendChild(style);
}

async function registerDevice() {
  if (!await supported()) throw new Error('Push notifications are not supported by this browser.');
  if (Notification.permission !== 'granted') throw new Error('Notification permission has not been granted.');
  const sw = await navigator.serviceWorker.register('./firebase-messaging-sw.js');
  await navigator.serviceWorker.ready;
  const messaging = getMessaging(APP);
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: sw });
  if (!token) throw new Error('Could not obtain an FCM token. Check the Firebase VAPID public key.');
  localStorage.setItem(KEY, token);
  localStorage.setItem('happynest_fcm_enabled', '1');
  document.dispatchEvent(new CustomEvent('happynest:push-registered'));
  return token;
}

function showPrompt() {
  if (document.querySelector('.hn-push-shade')) return;
  addStyles();
  const shade = document.createElement('div');
  shade.className = 'hn-push-shade';
  shade.innerHTML = `<section class="hn-push-dialog" role="dialog" aria-modal="true" aria-labelledby="hnPushTitle" aria-describedby="hnPushDesc">
    <div class="hn-push-icon" aria-hidden="true">🔔</div>
    <h2 id="hnPushTitle">Stay connected with HappyNest!</h2>
    <p id="hnPushDesc">Get new batch announcements, Hindi exam reminders, holiday notices and academy updates on this device. No mobile number, OTP or account is required.</p>
    <button class="hn-push-allow" type="button">Enable notifications</button>
    <button class="hn-push-later" type="button">Maybe later</button>
    <span class="hn-push-status" role="status" aria-live="polite"></span>
  </section>`;
  document.body.appendChild(shade);
  const allow = shade.querySelector('.hn-push-allow');
  const later = shade.querySelector('.hn-push-later');
  const status = shade.querySelector('.hn-push-status');
  later.addEventListener('click', () => { sessionStorage.setItem(DISMISS_KEY, '1'); shade.remove(); });
  allow.addEventListener('click', async () => {
    allow.disabled = true;
    allow.textContent = 'Enabling…';
    try {
      // This call is intentionally inside the user's click handler.
      const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (permission !== 'granted') throw new Error(permission === 'denied' ? 'Notifications are blocked. Change this site\'s permission in browser settings.' : 'Permission was not granted. You can enable it later.');
      await registerDevice();
      status.textContent = 'This device is now registered. Thank you!';
      allow.textContent = 'Notifications enabled';
      later.textContent = 'Close';
      later.onclick = () => shade.remove();
      setTimeout(() => shade.remove(), 1800);
    } catch (err) {
      status.style.color = '#b42318';
      status.textContent = err.message || 'Unable to enable notifications.';
      allow.disabled = false;
      allow.textContent = 'Try again';
    }
  });
}

(async function initPushOnboarding() {
  try {
    if (!await supported()) return;
    if (Notification.permission === 'granted') {
      // Re-register/refresh token silently on later visits after prior consent.
      try { await registerDevice(); } catch (e) { console.warn('HappyNest FCM registration:', e); }
      return;
    }
    if (Notification.permission === 'denied') return; // User must change browser settings.
    if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
    // Show a branded in-page invitation on entry. Native prompt waits for button tap.
    window.setTimeout(showPrompt, 900);
  } catch (e) { console.warn('HappyNest notification setup:', e); }
})();

// Keep the old contact-page opt-in block in sync if it exists.
document.addEventListener('happynest:push-registered', () => {
  const root = document.querySelector('[data-push-registration]');
  if (root) {
    const status = root.querySelector('[data-status]');
    const button = root.querySelector('[data-enable-push]');
    if (status) status.textContent = 'This device is registered for HappyNest notifications.';
    if (button) { button.textContent = 'Notifications enabled'; button.disabled = true; }
  }
});
