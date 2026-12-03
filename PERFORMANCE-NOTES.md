# HappyNest performance notes

The production website intentionally uses only HTML, CSS and vanilla JavaScript.

## Applied optimisations
- Approved logo is served as an approximately 45 KB WebP instead of the 1.3 MB source PNG.
- The exact approved PNG is retained as `assets/images/happynest-logo-master.png` for future design/export work.
- Header logo is preloaded and marked high priority; footer logo is lazy loaded.
- Google Map is lazy loaded.
- JavaScript is deferred and dependency-free.
- Scroll animations use IntersectionObserver and stop observing after reveal.
- Reduced-motion preferences are respected.
- External Google Fonts were removed to avoid render-blocking network requests.
- Stable image dimensions reduce cumulative layout shift (CLS).
- `content-visibility` allows supported browsers to defer off-screen section rendering.
- `.htaccess` includes optional caching, compression and basic security headers for Apache hosting.

## Deployment note
For production, configure the same cache/compression rules in your CDN or hosting panel if the server does not use Apache `.htaccess` files.
