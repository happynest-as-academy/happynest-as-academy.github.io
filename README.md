# HappyNest After School Academy Website

Static responsive website built with HTML5, CSS3 and vanilla JavaScript.

## Pages
- `index.html` — Home
- `about.html` — About & Academy Story
- `courses.html` — CBSE Hindi, DBHPS Exam Coaching, Spoken Hindi
- `gallery.html` — Gallery placeholders ready for real academy photos
- `contact.html` — Public address, embedded Google Map and enquiry form demo

## Edit before production
- Replace gallery placeholders with real HappyNest photos.
- Connect the enquiry form to a backend/email service; current form is a frontend demo.
- Confirm course batch timings, fees, teacher profiles and exact DBHPS levels before publishing them.

## Run
Open `index.html` directly or serve the folder with any static web server.

## Approved logo and performance build
The current build uses the final approved HappyNest logo. The website loads the optimized WebP asset while retaining the original high-resolution PNG as a master file.

See `PERFORMANCE-NOTES.md` for the performance work included in this version.


## Enhanced edition
- 12 lightweight gallery SVG placeholders in `assets/images/gallery/` with lazy loading.
- Contact map searches the exact HappyNest After School Academy name + Plot 469 address.
- Google Maps directions, WhatsApp and copy-address actions.
- Homepage scalable all-subject positioning, faculty model, batch/fee enquiry cards, testimonials-style learning promises and FAQ.
- Reusable enquiry modal, mobile sticky enquiry CTA and back-to-top control.
- EducationalOrganization schema markup and dependency-free interactions.
- Comments added around major code sections; external JS libraries are intentionally avoided.
