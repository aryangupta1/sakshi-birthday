/**
 * Section 02 — "Little wishes". Three polaroids that flip in 3D (anime.js v5)
 * to reveal a handwritten wish on a pink back.
 */
import { animate, createAnimatable, spring, stagger, utils } from 'animejs';
import { createPolaroid } from '../lib/photo.js';
import { reducedMotion, isTouch, onEnter, h, sectionHeader } from '../lib/motion.js';
import { burst, pop } from '../lib/confetti.js';
import { createSticker } from '../components/sticker.js';
import './wishes.css';

const TILTS = [-3, 2.5, -2];
const MAX_TILT = 8;
const SPARKS = ['✦', '♥', '✧', '✦', '♥'];

export function init(root, content) {
  if (!root) return;
  const data = content.wishes;

  root.classList.add('wishes');
  root.replaceChildren();
  root.append(sectionHeader(data));

  const burstSticker = data.stickers.find((s) => s.variant === 'burst') ?? data.stickers[0];
  const ticketSticker = data.stickers.find((s) => s.variant === 'ticket') ?? data.stickers[1];
  [
    [burstSticker, 'burst', '-12deg'],
    [ticketSticker, 'ticket', '6deg'],
  ].forEach(([sticker, mod, rot]) => {
    if (!sticker) return;
    const el = createSticker(sticker, { '--rot': rot });
    el.classList.add('wishes__sticker', `wishes__sticker--${mod}`);
    root.append(el);
  });

  const grid = h('div', { class: 'wishes__grid' });
  root.append(grid);

  const revealedOnce = new Set();
  let celebrated = false;

  const cards = data.cards.map((card, i) => {
    const front = h(
      'div',
      { class: 'wish__face wish__face--front' },
      createPolaroid(card.photo, { sizes: '(max-width: 900px) 90vw, 340px' }),
    );
    const back = h(
      'div',
      { class: 'wish__face wish__face--back', 'aria-hidden': 'true' },
      h('span', { class: 'wish__mark', 'aria-hidden': 'true', text: '✦' }),
      h('p', { class: 'wish__text script', text: card.wish }),
      h('p', { class: 'wish__from', text: `♥ from ${content.from}` }),
    );
    const inner = h('div', { class: 'wish__inner' }, front, back);
    const tilt = h('div', { class: 'wish__tilt' }, inner);
    const el = h(
      'div',
      {
        class: 'wish',
        role: 'button',
        tabindex: '0',
        'aria-pressed': 'false',
        'aria-label': `Wish ${i + 1}: tap to reveal`,
      },
      tilt,
    );
    el.style.setProperty('--tilt', `${TILTS[i % TILTS.length]}deg`);
    grid.append(el);

    utils.set(inner, { z: 0, rotateY: 0, scale: 1 });
    return { el, tilt, inner, front, back, card, i, flipped: false, hover: null, rect: null };
  });

  /* ───────────── Flip ───────────── */
  function sparkle(c) {
    const r = c.el.getBoundingClientRect();
    const n = reducedMotion ? 1 : SPARKS.length;
    for (let k = 0; k < n; k++) {
      const x = r.left + r.width * utils.random(0.12, 0.88, 2);
      const y = r.top + r.height * utils.random(0.05, 0.45, 2);
      setTimeout(() => pop(x, y, SPARKS[k % SPARKS.length]), reducedMotion ? 0 : k * 70);
    }
  }

  function setFlipped(c, flipped) {
    c.flipped = flipped;
    c.el.setAttribute('aria-pressed', String(flipped));
    c.el.setAttribute('aria-label', flipped ? `Wish ${c.i + 1}: ${c.card.wish}. Tap to flip back.` : `Wish ${c.i + 1}: tap to reveal`);
    c.front.setAttribute('aria-hidden', String(flipped));
    c.back.setAttribute('aria-hidden', String(!flipped));
    c.el.classList.toggle('is-flipped', flipped);

    const rotateY = flipped ? 180 : 0;
    if (reducedMotion) {
      utils.set(c.inner, { rotateY });
    } else {
      animate(c.inner, { rotateY, ease: spring({ bounce: 0.38, duration: 750 }) });
      animate(c.inner, {
        z: [{ to: 70, duration: 280, ease: 'outQuad' }, { to: 0, duration: 520, ease: 'inOutQuad' }],
        scale: [{ to: 1.05, duration: 280, ease: 'outQuad' }, { to: 1, duration: 520, ease: 'inOutQuad' }],
      });
    }

    if (flipped) {
      sparkle(c);
      revealedOnce.add(c.i);
      if (!celebrated && revealedOnce.size === cards.length) {
        celebrated = true;
        setTimeout(() => {
          const r = grid.getBoundingClientRect();
          burst({ x: r.left + r.width / 2, y: Math.max(80, Math.min(innerHeight - 80, r.top + r.height / 2)), count: 90 });
        }, reducedMotion ? 0 : 450);
      }
    }
  }

  cards.forEach((c) => {
    c.el.addEventListener('click', () => setFlipped(c, !c.flipped));
    c.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setFlipped(c, !c.flipped);
      }
    });
  });

  /* ───────────── Desktop hover tilt (3D, capped ±8°) ───────────── */
  if (!isTouch && !reducedMotion) {
    cards.forEach((c) => {
      c.hover = createAnimatable(c.tilt, {
        rotateX: { unit: 'deg', duration: 450 },
        rotateY: { unit: 'deg', duration: 450 },
        ease: 'out(3)',
      });
      c.el.addEventListener('pointerenter', () => {
        c.rect = null;
      });
      c.el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        c.rect ??= c.el.getBoundingClientRect(); // cached; invalidated on scroll/leave
        const nx = (e.clientX - c.rect.left) / c.rect.width - 0.5;
        const ny = (e.clientY - c.rect.top) / c.rect.height - 0.5;
        c.hover.rotateY(utils.clamp(nx * 2 * MAX_TILT, -MAX_TILT, MAX_TILT));
        c.hover.rotateX(utils.clamp(-ny * 2 * MAX_TILT, -MAX_TILT, MAX_TILT));
      });
      c.el.addEventListener('pointerleave', () => {
        c.rect = null;
        c.hover.rotateX(0, 700);
        c.hover.rotateY(0, 700);
      });
    });
    window.addEventListener('scroll', () => cards.forEach((c) => (c.rect = null)), { passive: true });
  }

  /* ───────────── Entrance: fan in ───────────── */
  if (reducedMotion) return;
  const els = cards.map((c) => c.el);
  utils.set(els, { opacity: 0 });
  onEnter(
    grid,
    () => {
      const mid = (cards.length - 1) / 2;
      animate(els, {
        opacity: { to: 1, duration: 450, ease: 'outQuad' },
        y: { from: 110, to: 0 },
        x: { from: (el, i) => (mid - i) * 60, to: 0 },
        rotate: { from: (el, i) => (i - mid) * 16, to: 0 },
        scale: { from: 0.86, to: 1 },
        delay: stagger(140),
        ease: spring({ bounce: 0.3, duration: 800 }),
      });
    },
    { threshold: 0.15 },
  );
}
