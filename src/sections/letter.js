import { animate, createDrawable, onScroll, splitText, stagger, utils } from 'animejs';
import { reducedMotion, isTouch, isMobile, onEnter, h } from '../lib/motion.js';
import { createSticker } from '../components/sticker.js';
import './letter.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * 03 / A note for you — scroll-revealed letter + hand-drawn signature.
 * @param {HTMLElement} root  #letter
 * @param {typeof import('../content.js').content} content
 */
export function init(root, content) {
  if (!root) return;
  const c = content.letter;

  const body = h(
    'div',
    { class: 'letter__body' },
    c.body.map((p) => h('p', { text: p })),
  );

  const signature = buildSignature(c.signature);

  const inner = h(
    'div',
    { class: 'letter__inner' },
    h('p', { class: 'kicker', text: c.kicker }),
    h('h2', { class: 'letter__greeting script', text: c.greeting }),
    body,
    h('p', { class: 'letter__signoff script', text: c.signoff }),
    signature.wrap,
  );

  const stickers = h(
    'div',
    { class: 'letter__stickers', 'aria-hidden': 'true' },
    createSticker({ text: 'Sealed with a kiss', variant: 'note' }, { '--rot': '-9deg' }),
    createSticker({ text: 'Par avion · First class', variant: 'ticket' }, { '--rot': '7deg' }),
  );
  stickers.querySelectorAll('.sticker').forEach((s, i) => s.classList.add(`letter__sticker--${i + 1}`));
  // decorative envelope doodle in the margin
  stickers.append(h('span', { class: 'letter__envelope', html: ENVELOPE_SVG }));

  root.replaceChildren(stickers, inner);

  if (reducedMotion) {
    root.classList.add('is-static');
    signature.showInstantly();
    return;
  }

  /* ── words: 15% → 100% tied to scroll position ── */
  const split = splitText(body, { words: true });
  const words = split.words;
  const blur = !isTouch && !isMobile();
  const scroller = onScroll({
    target: body,
    enter: { container: '88%', target: 'top' },
    leave: { container: '55%', target: 'bottom' },
    sync: 0.6,
  });
  animate(words, {
    opacity: [0.15, 1],
    y: [6, 0],
    ...(blur ? { filter: ['blur(3px)', 'blur(0px)'] } : {}),
    duration: 500,
    delay: stagger(60),
    ease: 'linear',
    autoplay: scroller,
  });

  // layout shifts above us (images loading in earlier sections) → re-measure
  // (anime resolves the observer's target on its next frame — `load` can beat it in prod builds)
  const refresh = () => { if (scroller.target) scroller.refresh(); };
  window.addEventListener('load', refresh, { once: true });
  window.addEventListener('card:open', () => setTimeout(refresh, 400), { once: true });

  /* ── greeting gently writes in on enter ── */
  const greet = inner.querySelector('.letter__greeting');
  utils.set(greet, { opacity: 0, x: -14 });
  onEnter(greet, () => animate(greet, { opacity: 1, x: 0, duration: 900, ease: 'outCubic' }), { threshold: 0.6 });

  /* ── signature hand-writes itself on enter ── */
  onEnter(signature.wrap, () => signature.draw(), { threshold: 0.6 });
}

/* ───────────── signature ───────────── */
function buildSignature(name) {
  const wrap = h('div', { class: 'letter__signature' });
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'letter__sig-svg');
  svg.setAttribute('viewBox', '0 0 420 170');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', name);

  const text = document.createElementNS(SVG_NS, 'text');
  text.setAttribute('x', '14');
  text.setAttribute('y', '118');
  text.setAttribute('class', 'letter__sig-text');
  const chars = [...name].map((ch) => {
    const t = document.createElementNS(SVG_NS, 'tspan');
    t.textContent = ch;
    text.append(t);
    return t;
  });

  const flourish = document.createElementNS(SVG_NS, 'path');
  flourish.setAttribute('class', 'letter__sig-flourish');
  flourish.setAttribute('d', 'M14,140 C120,128 260,124 400,132');
  svg.append(text, flourish);
  wrap.append(svg);

  /** Fit the viewBox to the real glyph box once Caveat has loaded. */
  const fit = () => {
    try {
      const b = text.getBBox();
      if (!b.width) return;
      const pad = 12;
      const x0 = b.x - pad;
      const w = b.width + pad * 2;
      const yBase = b.y + b.height * 0.86;
      flourish.setAttribute(
        'd',
        `M${b.x + b.width * 0.02},${yBase + 10} C${b.x + b.width * 0.3},${yBase + 2} ${b.x + b.width * 0.75},${yBase - 2} ${b.x + b.width * 1.04},${yBase + 6}`,
      );
      svg.setAttribute('viewBox', `${x0} ${b.y - pad} ${w} ${b.height + pad * 2 + 10}`);
    } catch {
      /* getBBox can throw if not rendered */
    }
  };
  const ready = (document.fonts?.ready ?? Promise.resolve()).then(fit);

  // initial hidden state (stroke dash per glyph, fill off)
  const DASH = 700;
  chars.forEach((t) => {
    t.style.strokeDasharray = `${DASH}`;
    t.style.strokeDashoffset = `${DASH}`;
    t.style.fillOpacity = '0';
  });
  flourish.style.opacity = '0';

  return {
    wrap,
    showInstantly() {
      chars.forEach((t) => {
        t.style.strokeDashoffset = '0';
        t.style.fillOpacity = '1';
      });
      flourish.style.opacity = '1';
    },
    draw() {
      ready.then(() => {
        fit();
        const per = 520;
        const gap = 260;
        animate(chars, {
          strokeDashoffset: [DASH, 0],
          duration: per * 1.6,
          delay: stagger(gap),
          ease: 'inOutQuad',
        });
        animate(chars, {
          fillOpacity: [0, 1],
          duration: 600,
          delay: stagger(gap, { start: per }),
          ease: 'outQuad',
        });
        const [d] = createDrawable(flourish);
        flourish.style.opacity = '1';
        animate(d, {
          draw: ['0 0', '0 1'],
          duration: 900,
          delay: gap * chars.length + per * 0.6,
          ease: 'inOutCubic',
        });
      });
    },
  };
}

const ENVELOPE_SVG = `
<svg viewBox="0 0 96 68" width="96" height="68" aria-hidden="true">
  <rect x="3" y="3" width="90" height="62" rx="6" fill="#fffdf8" stroke="#d8c4ac" stroke-width="2"/>
  <path d="M5,7 L48,40 L91,7" fill="none" stroke="#d8c4ac" stroke-width="2" stroke-linejoin="round"/>
  <path d="M48,44 c-5,-6 -14,-2 -10,6 c2,4 10,9 10,9 c0,0 8,-5 10,-9 c4,-8 -5,-12 -10,-6z" fill="#e48aa6"/>
</svg>`;
