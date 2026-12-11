import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, addDoc, doc, setDoc, getDoc, getDocs, serverTimestamp, orderBy, query, limit } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig, adminEmails } from './firebase-config.js';

const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id), say = (id, msg) => { $(id).textContent = msg; };
$('login-btn').onclick = async () => { try { await signInWithEmailAndPassword(auth, $('admin-email').value, $('admin-password').value); say('login-status', 'Signed in.'); } catch (e) { say('login-status', e.message); } };
$('logout-btn').onclick = () => signOut(auth);
onAuthStateChanged(auth, async user => {
  if (!user) { $('login-panel').hidden = false; $('admin-app').hidden = true; return; }
  if (!adminEmails.map(x => x.toLowerCase()).includes((user.email || '').toLowerCase())) { await signOut(auth); say('login-status', 'This account is not on the admin allowlist.'); return; }
  $('login-panel').hidden = true; $('admin-app').hidden = false; $('admin-welcome').textContent = 'Signed in as ' + user.email;
  await loadCampaigns(); await loadPromo();
});

// All-device campaigns only. This portal stores drafts; Firebase Console performs delivery.
$('save-campaign').onclick = async () => {
  try {
    const title = $('notice-title').value.trim(), body = $('notice-body').value.trim();
    if (!title || !body) throw new Error('Enter a title and message.');
    const url = $('notice-url').value.trim();
    if (url && !/^https:\/\//i.test(url)) throw new Error('Use an HTTPS destination URL.');
    await addDoc(collection(db, 'notificationDrafts'), {
      title, body, url, audience: 'all_opted_in_devices', createdAt: serverTimestamp(),
      createdBy: auth.currentUser.email, status: 'draft'
    });
    say('campaign-status', 'All-device campaign draft saved. Open Firebase Console to compose and send it to the eligible audience.');
    await loadCampaigns();
  } catch (e) { say('campaign-status', e.message); }
};
$('open-fcm').onclick = () => window.open('https://console.firebase.google.com/project/_/messaging', '_blank', 'noopener');
async function loadCampaigns() {
  const q = query(collection(db, 'notificationDrafts'), orderBy('createdAt', 'desc'), limit(10));
  const snap = await getDocs(q); $('campaign-list').replaceChildren();
  snap.forEach(d => { const p = d.data(), el = document.createElement('p'); el.textContent = `${p.title} — All opted-in devices — Draft`; $('campaign-list').append(el); });
}

// Promotion images are committed to GitHub Pages; Firestore stores metadata and the relative URL only.
let selectedFlyer = null;
$('promo-file').addEventListener('change', () => {
  const file = $('promo-file').files[0]; selectedFlyer = file || null;
  if (!file) { $('promo-preview').hidden = true; return; }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { say('promo-status', 'Choose a JPG, PNG or WebP image.'); $('promo-preview').hidden = true; return; }
  if (file.size > 8 * 1024 * 1024) { say('promo-status', 'Maximum flyer size is 8 MB. Optimise the image before using it.'); $('promo-preview').hidden = true; return; }
  $('promo-preview-img').src = URL.createObjectURL(file); $('promo-preview').hidden = false;
  $('promo-image-url').value = 'assets/promotions/' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  say('promo-status', 'Preview only. Download the flyer and commit it to GitHub at ' + $('promo-image-url').value + ' before publishing.');
});
$('download-flyer').onclick = () => {
  if (!selectedFlyer) { say('promo-status', 'Choose a flyer image first.'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(selectedFlyer); a.download = selectedFlyer.name.replace(/[^a-zA-Z0-9._-]/g, '_'); document.body.append(a); a.click(); a.remove();
};
$('preview-url').onclick = () => { const url = $('promo-image-url').value.trim(); if (!url) { say('promo-status', 'Enter the image URL first.'); return; } $('promo-preview-img').src = url; $('promo-preview').hidden = false; };
$('publish-promo').onclick = async () => {
  try {
    const imageUrl = $('promo-image-url').value.trim(); if (!imageUrl) throw new Error('Enter the flyer URL.');
    if (/^data:|^blob:/i.test(imageUrl)) throw new Error('Temporary/local image URLs cannot be published. Commit the flyer to GitHub Pages first.');
    if (/^https?:\/\//i.test(imageUrl)) { const u = new URL(imageUrl); if (u.protocol !== 'https:') throw new Error('Use HTTPS for external flyer URLs.'); }
    else if (!/^(\/)?assets\/[a-zA-Z0-9_./-]+$/.test(imageUrl)) throw new Error('Use a site-relative path under assets/, e.g. assets/promotions/admissions.jpg.');
    const frequencyHours = Number($('promo-frequency').value);
    if (!Number.isFinite(frequencyHours) || frequencyHours <= 0 || frequencyHours > 8760) throw new Error('Enter a valid interval greater than 0 and no more than 8760 hours.');
    const start = $('promo-start').value ? new Date($('promo-start').value) : new Date(0);
    const end = $('promo-end').value ? new Date($('promo-end').value) : new Date('2999-12-31T23:59:59');
    if (end <= start) throw new Error('End date must be after start date.');
    await setDoc(doc(db, 'siteContent', 'homepagePromotion'), {
      title: $('promo-title').value.trim(), imageUrl, imageAlt: $('promo-alt').value.trim(),
      buttonText: $('promo-button').value.trim(), buttonUrl: $('promo-url').value.trim(),
      startAt: start, endAt: end, displayFrequencyHours: frequencyHours, active: $('promo-active').checked,
      updatedAt: serverTimestamp(), updatedBy: auth.currentUser.email
    });
    say('promo-status', 'Promotion published. Confirm the flyer image has been committed to GitHub at the URL above.'); await loadPromo();
  } catch (e) { say('promo-status', e.message); }
};
$('disable-promo').onclick = async () => { try { await setDoc(doc(db, 'siteContent', 'homepagePromotion'), { active: false, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.email }, { merge: true }); say('promo-status', 'Homepage popup disabled.'); await loadPromo(); } catch (e) { say('promo-status', e.message); } };
async function loadPromo() {
  const snap = await getDoc(doc(db, 'siteContent', 'homepagePromotion'));
  if (!snap.exists()) { $('current-promo').textContent = 'No promotion has been created yet.'; return; }
  const p = snap.data(); $('current-promo').textContent = (p.active ? 'Promotion marked active: ' : 'Promotion disabled: ') + (p.title || 'Untitled') + ' · ' + (p.imageUrl || 'No image URL');
  $('promo-image-url').value = p.imageUrl || ''; $('promo-title').value = p.title || ''; $('promo-alt').value = p.imageAlt || '';
  $('promo-button').value = p.buttonText || ''; $('promo-url').value = p.buttonUrl || ''; $('promo-frequency').value = p.displayFrequencyHours ?? (p.displayFrequency === 'hourly' ? 1 : 24); $('promo-active').checked = !!p.active;
  if (p.imageUrl) { $('promo-preview-img').src = p.imageUrl; $('promo-preview').hidden = false; }
}
