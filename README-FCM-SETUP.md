# HappyNest FCM — anonymous, all-devices edition (no Cloud Functions, no Storage, no phone OTP)

## Architecture
- Static website and PWA hosted on GitHub Pages.
- Firebase Authentication (Email/Password) is used only for the admin portal.
- Firebase Cloud Messaging Web SDK registers each visitor's browser installation after the visitor explicitly enables notifications.
- No phone number, OTP, user account, or FCM token is written to Firestore. The FCM token is kept in that browser's local storage for local reference only.
- Firestore stores admin-created notification drafts and homepage promotion metadata.
- Promotion images are committed to the GitHub Pages repository under `assets/promotions/`; Firebase Storage is not used.
- Admin portal prepares all-device notification drafts. Actual delivery is performed in Firebase Console Notifications composer. There is no client-side send endpoint and no server credential in the website.

## Important browser permission rule
A website/PWA cannot silently enable push notifications just because someone installs it. The browser requires the visitor to grant notification permission, and browsers generally require a direct user gesture to request it. The Contact page therefore has an **Enable notifications** button. Only visitors who tap it and grant permission become eligible to receive notifications. This is the closest compliant meaning of “register every installed device by default.”

## Firebase setup
1. Create a Firebase project and register a Web App.
2. Enable **Authentication > Email/Password** for administrator login only. Do not enable Phone Authentication for this design.
3. Create Firestore Database.
4. In Project settings > General > Your apps, copy the Web App config into `firebase-config.js`.
5. In Project settings > Cloud Messaging > Web Push certificates, generate a VAPID key pair. Put the **public** key in `firebase-config.js` as `vapidKey`.
6. Replace the Firebase config placeholders inside `firebase-messaging-sw.js` with the same Web App config values. The service worker uses the compat SDK and requires literal config values.
7. Replace `YOUR_ADMIN_EMAIL@example.com` in `firebase-config.js` and `firestore.rules` with the administrator email.
8. Publish `firestore.rules` in Firebase Console > Firestore > Rules.
9. Deploy the website to GitHub Pages over HTTPS.
10. Open the Contact page on each device, tap **Enable notifications**, and grant permission.

## Sending all-device notifications
1. In the Admin Portal, sign in and save a notification draft with title, body and destination URL.
2. Click **Open Firebase Console**.
3. In Firebase Console > Messaging, create a Notifications campaign.
4. Select the HappyNest app and choose the broadest available eligible app/user segment for the web app. Use the campaign preview/test facility before sending.
5. Send the campaign. Only devices with browser notification permission granted and a valid FCM registration can receive it.

**Important targeting limitation:** The Firebase JavaScript SDK for web does not provide client-side topic subscription. FCM topic management for web requires a trusted server-side API/Admin SDK. Therefore, this no-server version does not create or subscribe web devices to an `all` topic. The Console's audience/segment options depend on the Firebase project and Analytics setup. If the Console does not offer a web-app audience for this project, true bulk delivery to all web tokens cannot be automated under the stated no-server constraint; do not expose service-account credentials in browser code.

## Homepage promotions
1. Choose a flyer in the Admin Portal and preview it.
2. Download the flyer and commit it to the repository under `assets/promotions/` (create the folder if needed).
3. Enter the matching relative path in the image URL field, e.g. `assets/promotions/december-admissions.webp`.
4. Publish the promotion. Firestore stores only the image path and promotion metadata; the homepage reads it and displays the popup.

## Security and privacy
- Never place service-account JSON, private VAPID keys, OAuth refresh tokens, or FCM server credentials in GitHub Pages files.
- Firebase Web API config and VAPID public key are client-side configuration, not server secrets. Secure data with Firestore Rules.
- Admin access is restricted by the email allowlist in both `firebase-config.js` and `firestore.rules`.
- Device tokens are not collected centrally in this build. A visitor can disable notifications through browser/site notification settings.
- FCM is no-charge for messaging, but Firebase products used around it have their own plan limits and terms. Review current Firebase plan details.

## Files
- `push-register.js`: anonymous opt-in and FCM token acquisition.
- `firebase-messaging-sw.js`: background notification display and click navigation.
- `admin.html`, `admin.js`: admin login, all-device draft preparation, flyer/promotion management.
- `promo.js`: public homepage promotion display.
- `firebase-config.js`: Firebase Web App config, public VAPID key, admin email allowlist.
- `firestore.rules`: admin-only draft/promotion writes; public promotion reads.
