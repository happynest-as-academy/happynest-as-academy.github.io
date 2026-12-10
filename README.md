# HappyNest After School Academy Website

Static multi-page website for GitHub Pages. Includes the academy homepage, About, Courses, Resources, Updates, Contact, responsive styling, SEO files, downloadable learning resources, Firebase-backed homepage promotion metadata, and an admin portal.

## FCM / admin architecture
This version uses anonymous per-device FCM opt-in with no phone OTP, no phone numbers, no Firestore device-token collection, no Firebase Storage, and no Cloud Functions. Visitors must tap **Enable notifications** and grant browser permission. The admin can prepare all-device notification drafts; delivery is completed through Firebase Console Notifications composer, subject to available web-app audience targeting in the Firebase project. See `README-FCM-SETUP.md`.

Flyer images are hosted in the GitHub Pages repository under `assets/promotions/`; Firestore stores only the promotion metadata and relative image path.

## Deployment
Upload the repository contents to the GitHub Pages branch/root. Configure `firebase-config.js`, the service-worker Firebase config, Firestore rules and administrator email before enabling Firebase features. Serve over HTTPS.
