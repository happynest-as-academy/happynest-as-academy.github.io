document.documentElement.classList.add('js');
/**
 * HappyNest shared front-end interactions.
 * This file intentionally uses dependency-free JavaScript for fast loading.
 */

/* --------------------------------------------------------------------------
   Mobile navigation
   -------------------------------------------------------------------------- */
const menuButton = document.querySelector('.hamb');
const menu = document.querySelector('.menu');

if (menuButton && menu) {
  menuButton.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  });

  // Close the mobile menu after a navigation link is chosen.
  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation menu');
    });
  });
}

/* --------------------------------------------------------------------------
   Lightweight scroll-reveal animation
   IntersectionObserver avoids expensive scroll event listeners.
   -------------------------------------------------------------------------- */
const revealElements = document.querySelectorAll('.reveal');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (prefersReducedMotion || !('IntersectionObserver' in window)) {
  revealElements.forEach((element) => element.classList.add('in'));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          // Stop observing after the first reveal to reduce ongoing work.
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px 80px 0px' }
  );

  revealElements.forEach((element) => revealObserver.observe(element));
}


/* --------------------------------------------------------------------------
   FAQ accordion
   Only one answer needs to be open at a time to keep long pages compact.
   -------------------------------------------------------------------------- */
document.querySelectorAll('.faq-question').forEach((button) => {
  button.addEventListener('click', () => {
    const item = button.closest('.faq-item');
    const wasOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach((openItem) => openItem.classList.remove('open'));
    if (!wasOpen) item.classList.add('open');
    button.setAttribute('aria-expanded', String(!wasOpen));
  });
});

/* --------------------------------------------------------------------------
   Lightweight testimonial carousel
   No library is required; transform keeps animation GPU-friendly.
   -------------------------------------------------------------------------- */
const testimonialTrack = document.querySelector('.testimonial-track');
if (testimonialTrack) {
  const slides = [...testimonialTrack.children];
  let testimonialIndex = 0;
  const moveTestimonials = (step) => {
    testimonialIndex = (testimonialIndex + step + slides.length) % slides.length;
    testimonialTrack.style.transform = `translateX(-${testimonialIndex * 100}%)`;
  };
  document.querySelector('[data-testimonial-prev]')?.addEventListener('click', () => moveTestimonials(-1));
  document.querySelector('[data-testimonial-next]')?.addEventListener('click', () => moveTestimonials(1));
}

/* --------------------------------------------------------------------------
   Enquiry modal
   Created once in JavaScript so every page can reuse the same markup.
   -------------------------------------------------------------------------- */
const modalMarkup = `
<div class="enquiry-modal" id="enquiryModal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
  <div class="modal-card">
    <button class="modal-close" type="button" aria-label="Close enquiry form">×</button>
    <span class="eyebrow">Quick Enquiry</span>
    <h2 id="modalTitle">Talk to HappyNest</h2>
    <p class="modal-intro">Share a few details and the academy will receive your request by email.</p>

    <!-- Quick enquiry uses the same PHP endpoint as the Contact page. -->
    <form class="quick-enquiry ajax-enquiry-form" action="https://happynest.markbusinesssolutions.com/api/enquiry.php" method="post">
      <input type="hidden" name="request_type" value="Quick Enquiry">
      <input type="hidden" name="source_page" value="Quick Enquiry Popup">
      <input type="hidden" name="form_started" value="">
      <div class="hp-field" aria-hidden="true">
        <label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="quick-name">Parent / Learner name</label>
          <input id="quick-name" name="name" required autocomplete="name" placeholder="Your name">
        </div>
        <div class="field">
          <label for="quick-phone">Phone number</label>
          <input id="quick-phone" name="phone" required inputmode="tel" autocomplete="tel" placeholder="+91">
        </div>
        <div class="field">
          <label for="quick-email">Email address</label>
          <input id="quick-email" name="email" type="email" autocomplete="email" placeholder="you@example.com">
        </div>
        <div class="field">
          <label for="quick-grade">Grade / learner type</label>
          <select id="quick-grade" name="grade">
            <option>Grade 1–3</option>
            <option>Grade 4–7</option>
            <option>Grade 8–10</option>
            <option>Adult / Spoken Hindi</option>
            <option>DBHPS learner</option>
          </select>
        </div>
        <div class="field full">
          <label for="quick-course">Course / subject</label>
          <select id="quick-course" name="course">
            <option>CBSE Hindi</option>
            <option>DBHPS Exam Coaching</option>
            <option>Spoken Hindi</option>
            <option>Other School Subject</option>
            <option>General Enquiry</option>
          </select>
        </div>
        <div class="field full">
          <label for="quick-message">Message</label>
          <textarea id="quick-message" name="message" rows="3" placeholder="Any preferred timings, subject or learning goal?"></textarea>
        </div>
        <div class="field full">
          <button class="btn btn-primary submit-enquiry" type="submit">
            <span class="button-label">Send Request →</span>
          </button>
          <p class="form-status" role="status" aria-live="polite"></p>
        </div>
      </div>
    </form>
  </div>
</div>`;
document.body.insertAdjacentHTML('beforeend', modalMarkup);
const enquiryModal = document.querySelector('#enquiryModal');
const openModal = () => { enquiryModal?.classList.add('open'); enquiryModal?.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; };
const closeModal = () => { enquiryModal?.classList.remove('open'); enquiryModal?.setAttribute('aria-hidden','true'); document.body.style.overflow=''; };
document.querySelectorAll('.nav-cta, [data-open-enquiry]').forEach((button) => {
  button.addEventListener('click', (event) => {
    /*
     * Keep ordinary navigation available if JS is disabled.
     * With JS enabled, open the quick enquiry modal.
     */
    event.preventDefault();

    const requestType = button.dataset.requestType || 'Quick Enquiry / Book a Demo';
    const requestField = document.querySelector('#enquiryModal [name="request_type"]');
    if (requestField) requestField.value = requestType;

    const modalTitle = document.querySelector('#modalTitle');
    if (modalTitle) modalTitle.textContent = requestType;

    openModal();
  });
});
enquiryModal?.querySelector('.modal-close')?.addEventListener('click', closeModal);
enquiryModal?.addEventListener('click', (event) => { if (event.target === enquiryModal) closeModal(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });

/* --------------------------------------------------------------------------
   Back-to-top and mobile sticky enquiry actions
   -------------------------------------------------------------------------- */
document.body.insertAdjacentHTML('beforeend', '<button class="back-to-top" type="button" aria-label="Back to top">↑</button><div class="sticky-enquire"><a class="btn btn-primary" href="contact.html" data-open-enquiry>Enquire Now</a></div>');
const stickyEnquiryButton = document.querySelector('.sticky-enquire [data-open-enquiry]');
stickyEnquiryButton?.addEventListener('click', (event) => {
  event.preventDefault();
  const requestField = document.querySelector('#enquiryModal [name="request_type"]');
  if (requestField) requestField.value = 'Quick Enquiry / Book a Demo';
  const modalTitle = document.querySelector('#modalTitle');
  if (modalTitle) modalTitle.textContent = 'Quick Enquiry / Book a Demo';
  openModal();
});
const backToTop = document.querySelector('.back-to-top');
window.addEventListener('scroll', () => backToTop?.classList.toggle('show', window.scrollY > 500), { passive: true });
backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }));


/* ==========================================================================
   Live PHP enquiry form submission
   --------------------------------------------------------------------------
   All .ajax-enquiry-form forms are submitted to api/enquiry.php with fetch().
   The page remains in place and visitors receive accessible success/error
   feedback without a full page reload.
   ========================================================================== */

function initialiseEnquiryForms() {
  document.querySelectorAll('.ajax-enquiry-form').forEach((form) => {
    const startedField = form.querySelector('[name="form_started"]');
    if (startedField) startedField.value = Math.floor(Date.now() / 1000);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const submitButton = form.querySelector('.submit-enquiry');
      const buttonLabel = form.querySelector('.button-label');
      const status = form.querySelector('.form-status');
      const originalLabel = buttonLabel?.textContent || 'Send Enquiry';

      if (status) {
        status.textContent = '';
        status.className = 'form-status';
      }

      if (submitButton) submitButton.disabled = true;
      if (buttonLabel) buttonLabel.textContent = 'Sending…';

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });

        const result = await response.json().catch(() => ({
          success: false,
          message: 'The server returned an unexpected response.'
        }));

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Unable to send your enquiry.');
        }

        if (status) {
          status.textContent = result.message;
          status.classList.add('success');
        }

        /* Preserve the request type while clearing visitor-entered values. */
        const requestType = form.querySelector('[name="request_type"]')?.value || '';
        form.reset();
        const requestField = form.querySelector('[name="request_type"]');
        if (requestField) requestField.value = requestType;
        if (startedField) startedField.value = Math.floor(Date.now() / 1000);

        const toast = document.querySelector('.toast');
        if (toast) {
          toast.textContent = result.message;
          toast.classList.add('show');
          window.setTimeout(() => toast.classList.remove('show'), 4200);
        }

        /* Close the popup shortly after a successful quick enquiry. */
        if (form.classList.contains('quick-enquiry')) {
          window.setTimeout(() => closeModal(), 1300);
        }
      } catch (error) {
        if (status) {
          status.textContent = error.message || 'Unable to send your enquiry. Please call or WhatsApp HappyNest.';
          status.classList.add('error');
        }
      } finally {
        if (submitButton) submitButton.disabled = false;
        if (buttonLabel) buttonLabel.textContent = originalLabel;
      }
    });
  });
}

initialiseEnquiryForms();
