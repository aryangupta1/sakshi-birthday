/** Shared motion helpers. Every section should respect `reducedMotion`. */

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
export const isMobile = () => window.matchMedia('(max-width: 720px)').matches;

/**
 * Run `cb` once when `el` scrolls into view.
 * @param {Element} el
 * @param {(el: Element) => void} cb
 * @param {IntersectionObserverInit} [opts]
 */
export function onEnter(el, cb, opts = { threshold: 0.25 }) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        io.unobserve(e.target);
        cb(e.target);
      }
    });
  }, opts);
  io.observe(el);
  return () => io.disconnect();
}

/** Tiny DOM helper: h('div', { class: 'x', text: 'hi' }, child1, child2) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

/** Standard section header: kicker / title / handwritten hint. */
export function sectionHeader({ kicker, title, hint }, { dark = false } = {}) {
  return h(
    'header',
    { class: `section-head${dark ? ' section-head--dark' : ''}` },
    kicker && h('p', { class: 'kicker', text: kicker }),
    title && h('h2', { class: 'title', text: title }),
    hint && h('p', { class: 'hint script', text: hint }),
  );
}
