
(() => {
 
 const toggle=document.querySelector('.menu-toggle'), nav=document.querySelector('.nav');
 if(toggle&&nav) toggle.addEventListener('click',()=>{const open=nav.classList.toggle('show');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'×':'☰'});
 document.querySelectorAll('[data-course-toggle]').forEach(btn=>btn.addEventListener('click',()=>{const panel=document.getElementById(btn.dataset.courseToggle);const open=panel.classList.toggle('open');btn.setAttribute('aria-expanded',String(open));btn.textContent=open?'Hide course details −':'Explore syllabus & topics +'}));
 document.querySelectorAll('.faq-question').forEach(btn=>btn.addEventListener('click',()=>{const item=btn.closest('.faq-item');item.classList.toggle('open');btn.setAttribute('aria-expanded',String(item.classList.contains('open')))}));
 const search=document.querySelector('#resource-search'); if(search) search.addEventListener('input',()=>{const q=search.value.toLowerCase();document.querySelectorAll('[data-resource]').forEach(card=>card.hidden=!card.innerText.toLowerCase().includes(q))});
 const form=document.querySelector('#enquiry-form');if(form) form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const d=new FormData(form);const msg=['Hello HappyNest After School Academy, I would like to enquire.','Name: '+d.get('name'),'Phone: '+d.get('phone'),'Student grade/level: '+(d.get('grade')||'Not specified'),'Interested in: '+d.get('course'),'Message: '+(d.get('message')||'Not specified')].join('\n');window.open('https://wa.me/919035160110?text='+encodeURIComponent(msg),'_blank','noopener');});
 document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
})();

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

/* ==========================================================================
   Deferred third-party work (performance)
   --------------------------------------------------------------------------
   Firebase (promo popup + push prompt) and the PWA service worker are not
   needed to paint the page, so they start only after the first user
   interaction, or 10 seconds after load - whichever comes first.
   ========================================================================== */
(function deferExtras() {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((e) => removeEventListener(e, start));
    const run = () => {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('./firebase-messaging-sw.js').catch((err) => console.warn('PWA service worker registration failed', err));
      if (document.querySelector('[data-live-promotion]')) import('./promo.js').catch((e) => console.warn('Promotion unavailable', e));
      import('./push-register.js').catch((e) => console.warn('Push setup unavailable', e));
    };
    ('requestIdleCallback' in window) ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 200);
  };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((e) => addEventListener(e, start, { once: true, passive: true }));
  addEventListener('load', () => setTimeout(start, 10000));
})();
