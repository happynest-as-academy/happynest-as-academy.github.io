import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { getMessaging, getToken, isSupported } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js';
import { firebaseConfig, vapidKey } from './firebase-config.js';

const root = document.querySelector('[data-push-registration]');
if (root) {
  const app = initializeApp(firebaseConfig); const auth = getAuth(app); const db = getFirestore(app);
  const status = root.querySelector('[data-status]'); const phone = root.querySelector('[name=phone]');
  const otp = root.querySelector('[name=otp]'); const sendBtn = root.querySelector('[data-send-otp]'); const verifyBtn = root.querySelector('[data-verify-otp]');
  let confirmation = null, verifier = null;
  const say = (msg, error=false) => { status.textContent = msg; status.style.color = error ? '#b42318' : '#247a3b'; };
  sendBtn.addEventListener('click', async () => {
    try {
      const number = phone.value.trim().replace(/[\s-]/g,'');
      if (!/^\+?[1-9]\d{9,14}$/.test(number)) throw new Error('Enter a valid mobile number with country code, e.g. +919035160110.');
      if (!verifier) verifier = new RecaptchaVerifier(auth, root.querySelector('[data-recaptcha]'), { size: 'normal' });
      confirmation = await signInWithPhoneNumber(auth, number.startsWith('+') ? number : '+91'+number, verifier);
      otp.hidden = false; verifyBtn.hidden = false; say('OTP sent. Please check your phone.');
    } catch(e) { say(e.message || 'Unable to send OTP. Please try again.', true); if (verifier) { try { await verifier.render(); } catch(_) {} } }
  });
  verifyBtn.addEventListener('click', async () => {
    try {
      if (!confirmation) throw new Error('Please request an OTP first.');
      const credential = await confirmation.confirm(otp.value.trim());
      if (!(await isSupported())) throw new Error('Push notifications are not supported by this browser.');
      if (!('serviceWorker' in navigator)) throw new Error('Service workers are not supported.');
      const permission = await Notification.requestPermission(); if (permission !== 'granted') throw new Error('Notification permission was not granted.');
      const sw = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      const messaging = getMessaging(app); const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: sw });
      if (!token) throw new Error('Could not create an FCM token. Check the VAPID key and Firebase setup.');
      await setDoc(doc(db, 'deviceRegistrations', credential.user.uid), {
        uid: credential.user.uid, phoneNumber: credential.user.phoneNumber, fcmToken: token,
        platform: 'web', updatedAt: serverTimestamp(), notificationsEnabled: true
      }, { merge: true });
      say('You are registered for HappyNest notifications on this device.');
      root.querySelector('[data-registration-fields]').hidden = true;
      await signOut(auth);
    } catch(e) { say(e.message || 'Registration failed. Please try again.', true); }
  });
}
