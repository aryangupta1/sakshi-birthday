/**
 * Responsive photo with automatic labelled placeholder.
 * If /public/photos/NN.webp doesn't exist yet, the frame shows "Photo NN"
 * on a soft gradient instead of a broken image.
 *
 * @param {{id:string, src:string, srcSmall:string, alt:string}} photo
 * @param {{ sizes?: string, eager?: boolean, className?: string }} [opts]
 * @returns {HTMLDivElement} <div class="photo"> wrapper (fills its parent; aspect set by CSS)
 */
export function createPhoto(photo, { sizes = '(max-width: 640px) 70vw, 320px', eager = false, className = '' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = `photo ${className}`.trim();
  wrap.dataset.slot = photo.id;

  const img = new Image();
  img.alt = photo.alt;
  img.decoding = 'async';
  img.loading = eager ? 'eager' : 'lazy';
  img.draggable = false;
  img.sizes = sizes;
  img.srcset = `${photo.srcSmall} 640w, ${photo.src} 1400w`;
  img.src = photo.src;

  const markPlaceholder = () => {
    wrap.classList.add('photo--placeholder');
    wrap.dataset.label = `Photo ${photo.id}`;
    img.remove();
  };
  img.addEventListener('error', markPlaceholder, { once: true });
  img.addEventListener('load', () => wrap.classList.add('photo--loaded'), { once: true });

  wrap.append(img);
  return wrap;
}

/**
 * Polaroid frame: paper border, photo, handwritten caption, optional tape.
 * @param {object} photo  photo slot from content.js
 * @param {{ tape?: boolean, caption?: string, sizes?: string, eager?: boolean, tilt?: number }} [opts]
 */
export function createPolaroid(photo, { tape = true, caption = photo.caption, sizes, eager, tilt = 0 } = {}) {
  const el = document.createElement('figure');
  el.className = 'polaroid';
  if (tilt) el.style.setProperty('--tilt', `${tilt}deg`);
  if (tape) {
    const t = document.createElement('span');
    t.className = 'tape';
    t.setAttribute('aria-hidden', 'true');
    el.append(t);
  }
  el.append(createPhoto(photo, { sizes, eager }));
  if (caption) {
    const cap = document.createElement('figcaption');
    cap.className = 'polaroid__caption';
    cap.textContent = caption;
    el.append(cap);
  }
  return el;
}
