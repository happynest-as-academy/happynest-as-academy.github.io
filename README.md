# HappyNest After School Academy — GitHub Pages website

A responsive, multi-page static website built with plain HTML, CSS and JavaScript. No build step, framework, server or API key is required.

## Pages
- `index.html` — Home
- `about.html` — About Us
- `courses.html` — Courses
- `resources.html` — Learning Resources
- `updates.html` — News & Updates
- `contact.html` — Faculty & Contact / WhatsApp enquiry form

## Deploy to GitHub Pages
1. Create or open the repository `happynest-as-academy.github.io`.
2. Upload the **contents** of this folder to the repository root (not the containing folder).
3. Commit to the `main` branch.
4. In GitHub, open **Settings → Pages**. Select **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
5. After deployment, visit `https://happynest-as-academy.github.io/`.

## Google Search Console
1. Add `https://happynest-as-academy.github.io/` as a URL-prefix property in Google Search Console.
2. Verify ownership using the HTML file or meta-tag method provided by Search Console. If using an HTML verification file, upload that exact file to this repository root. If using a meta tag, add it inside the `<head>` of every page (or at minimum the verified home page).
3. Submit `https://happynest-as-academy.github.io/sitemap.xml` under **Sitemaps**.
4. Use URL Inspection to request indexing for the home page and important course pages.

## Important configuration notes
- Canonical URLs and sitemap entries currently use `https://happynest-as-academy.github.io/`. Update them if the production domain changes.
- Academy address is retained from the supplied website files: Plot 469, Upkar Spring Valley, Nallur, Hosur, Tamil Nadu 635103, India.
- The enquiry form is intentionally serverless: it validates the fields and opens WhatsApp with a prefilled message. It does not store or email submissions.
- Replace or add Google Search Console verification only with the exact token supplied in your account.
- Google indexing is not guaranteed; sitemap submission and structured data help discovery but do not guarantee ranking.


## No Firebase Storage
Homepage flyer images are static files committed to `assets/promotions/` in the GitHub Pages repository. Firestore stores only the image URL and promotion settings. See `README-FCM-SETUP.md`.
