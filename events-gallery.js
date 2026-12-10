(() => {
  const viewer = document.getElementById('gallery-viewer');
  if (!viewer) return;

  const image = document.getElementById('gallery-image');
  const title = document.getElementById('gallery-title');
  const description = document.getElementById('gallery-description');
  const count = document.getElementById('gallery-count');
  const closeBtn = viewer.querySelector('.gallery-close');
  const prev = viewer.querySelector('.gallery-prev');
  const next = viewer.querySelector('.gallery-next');
  const stage = document.getElementById('gallery-stage');

  let photos = [];
  let index = 0;
  let lastFocus = null;
  let touchX = 0;
  let activeFallback = '';

  function render() {
    const photo = photos[index];
    activeFallback = photo.fallback || '';
    image.onerror = () => {
      // Until the owner adds the event-specific photo, use only that event's own tile cover.
      if (activeFallback && image.src !== new URL(activeFallback, document.baseURI).href) {
        image.onerror = null;
        image.src = activeFallback;
        image.alt = `${title.textContent} photo ${index + 1} (temporary cover)`;
      } else {
        image.onerror = null;
        image.removeAttribute('src');
        image.alt = `${title.textContent} photo ${index + 1} is not uploaded yet`;
        stage.classList.add('gallery-photo-missing');
      }
    };
    stage.classList.remove('gallery-photo-missing');
    image.src = photo.src;
    image.alt = `${title.textContent} photo ${index + 1}`;
    count.textContent = `${index + 1} / ${photos.length}`;
    prev.disabled = photos.length < 2;
    next.disabled = photos.length < 2;
  }

  function open(tile) {
    lastFocus = tile;
    title.textContent = tile.querySelector('h2')?.textContent || 'HappyNest event';
    description.textContent = tile.querySelector('p')?.textContent || '';

    const cover = tile.querySelector('.event-tile-media img')?.getAttribute('src') || '';
    const configured = (tile.dataset.gallery || '')
      .split('|')
      .map(path => path.trim())
      .filter(Boolean);

    // Every event owns its own gallery. No shared/default photo collection is used.
    photos = configured.map(src => ({ src, fallback: cover }));
    if (photos.length < 3) {
      console.error(`Event gallery for "${title.textContent}" must contain at least 3 image paths.`);
      return;
    }

    index = 0;
    viewer.classList.add('open');
    viewer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    render();
    closeBtn.focus();
  }

  function close() {
    viewer.classList.remove('open');
    viewer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    image.onerror = null;
    if (lastFocus) lastFocus.focus();
  }

  function move(step) {
    if (photos.length < 2) return;
    index = (index + step + photos.length) % photos.length;
    render();
  }

  document.querySelectorAll('.event-tile').forEach(tile => {
    tile.addEventListener('click', () => open(tile));
    tile.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(tile);
      }
    });
  });

  closeBtn.addEventListener('click', close);
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  viewer.addEventListener('click', event => {
    if (event.target === viewer) close();
  });
  document.addEventListener('keydown', event => {
    if (!viewer.classList.contains('open')) return;
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
  stage.addEventListener('touchstart', event => {
    touchX = event.changedTouches[0].screenX;
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    const delta = event.changedTouches[0].screenX - touchX;
    if (Math.abs(delta) > 45) move(delta < 0 ? 1 : -1);
  }, { passive: true });
})();
