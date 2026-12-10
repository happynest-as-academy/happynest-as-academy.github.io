# HappyNest: FCM without Cloud Functions or Firebase Storage

## Architecture
- Static website and admin portal are hosted on GitHub Pages.
- Firebase Authentication protects the admin portal and supports verified phone registration for devices.
- Cloud Firestore stores device registrations, notification drafts, and homepage promotion metadata only.
- Firebase Cloud Messaging delivers push notifications; use Firebase Console for sending because a static browser app cannot safely hold FCM server credentials.
- Promotion flyer image files are hosted as ordinary static assets in this GitHub Pages repository (`assets/promotions/`). No Firebase Storage SDK, bucket, upload, or Storage rules are used.

## What the admin portal can do
- Save notification campaign drafts for broadcast or a registered mobile number.
- Look up the FCM registration token associated with a verified mobile number (admin-only Firestore read).
- Publish/edit/disable homepage popup metadata in Firestore.
- Select a local flyer for preview and download it. The administrator then uploads that file to the repository under `assets/promotions/` using GitHub's web interface, commits it, and enters the relative path in the promotion form. The flyer is not uploaded by the browser to Firebase.

## Setup
1. Create a Firebase project and register a Web App. Enable Authentication > Phone and Email/Password, and enable Cloud Firestore.
2. Do not enable Firebase Storage for this website. There is no Storage dependency in this package.
3. Copy the Firebase Web App configuration into `firebase-config.js`. `storageBucket` is not required.
4. In Project settings > Cloud Messaging > Web Push certificates, generate/copy the public VAPID key into `firebase-config.js`.
5. Replace `YOUR_ADMIN_EMAIL@example.com` in `firebase-config.js` and `firestore.rules` with the exact admin email. Create that admin user in Firebase Authentication using Email/Password. Never commit admin passwords.
6. Publish `firestore.rules` in Firestore > Rules. There is no `storage.rules` file and no Storage rules deployment.
7. In Firebase Authentication > Settings > Authorized domains, add `happynest-as-academy.github.io` and your custom domain if any.
8. Create the folder `assets/promotions/` in the GitHub repository (it can initially contain a small README or placeholder file). Deploy the complete website over HTTPS. The service worker must remain at `/firebase-messaging-sw.js` at the site root.
9. To publish a flyer: in Admin > Homepage promotion, choose the flyer and download it; upload the downloaded image to GitHub under `assets/promotions/`; commit the change; enter `assets/promotions/your-flyer.jpg` as the image path; then publish the promotion. For a changed flyer, repeat with a new filename or overwrite and commit, then update the promotion URL if needed.
10. Test on supported HTTPS browsers. The visitor grants notification permission, completes phone OTP, and registers the device. On iOS, web push requires an installed web app on supported iOS/iPadOS versions.
11. Admin signs in at `/admin.html`. Campaigns are saved as drafts. Use Firebase Console > Messaging to send: use supported app/audience targeting for broadcast; for one device use the retrieved token in the test-message workflow.

## FCM sending limitation
There is no safe browser-only API for sending arbitrary FCM messages. Never put a service-account JSON, private key, OAuth access token, or legacy server key in this repository. Firebase Web SDK clients cannot subscribe themselves to FCM topics. Without a trusted server, use Firebase Console's supported audience targeting for broadcast and its test-message flow for an individual registration token. The admin page prepares and records the campaign; it does not send push messages directly.

## Data and privacy
- `deviceRegistrations/{uid}` stores verified phone number and FCM token. Only the owner can create/update their own record; allowlisted admin can read it.
- Phone numbers and FCM tokens are personal/device identifiers. Restrict admin access, publish a privacy notice, collect consent, and provide a way to opt out/delete registrations.
- Firestore stores only promotion metadata and image URLs, not image binaries.
- Keep `firebase-config.js` free of private keys. Firebase web config is public; Firestore rules enforce access.

## Cost notes
- FCM itself has no per-message charge.
- Firebase Phone Authentication SMS may incur charges depending on country, usage, and current pricing.
- Firestore has plan-specific quotas and limits; check current Firebase pricing and usage.
- Flyer images are served by GitHub Pages, not Firebase Storage. Keep image files reasonably optimised and within GitHub Pages repository/site limits.
