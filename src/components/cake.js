import { animate, createDrawable, utils, stagger } from 'animejs';
import { reducedMotion } from '../lib/motion.js';
import './cake.css';

/**
 * Illustrated two-tier birthday cake (inline SVG) with blow-out-able candles.
 *
 * @param {{ candles?: number, size?: 'md'|'lg', onAllOut?: () => void }} [opts]
 *   `onAllOut` fires every time the cake goes from "some lit" to "all out" —
 *   whether via blowOut() or by tapping candles one by one.
 * @returns {{ el: HTMLDivElement, readonly isLit: boolean, blowOut(): Promise<void>, relight(): Promise<void> }}
 *   `isLit` is true while at least one candle is still burning.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
let uid = 0;

const VB_W = 400;
const VB_H = 420;
const CANDLE_COLORS = [
  { base: '#f4a7bd', stripe: '#fff4f6' },
  { base: '#8fd1c8', stripe: '#f2fffc' },
];

/* ───────────── geometry helpers ───────────── */
/** y on the front half of an ellipse rim */
const rimY = (x, cx, cy, rx, ry) => {
  const t = (x - cx) / rx;
  return cy + ry * Math.sqrt(Math.max(0, 1 - t * t));
};
const f = (n) => Math.round(n * 10) / 10;
/** Resolve when an animation finishes — or after `max` ms if it was overridden/cancelled. */
const done = (anim, max) =>
  new Promise((resolve) => {
    const t = setTimeout(resolve, max);
    anim.then(() => {
      clearTimeout(t);
      resolve();
    });
  });

/** Cream drip band hanging off the front rim of a tier top */
function dripPath(cx, cy, rx, ry, drips) {
  const pts = [];
  for (let x = cx - rx; x <= cx + rx + 0.01; x += 2) {
    let d = 5;
    for (const [c, w, len] of drips) {
      const t = (x - c) / w;
      if (Math.abs(t) < 1) d = Math.max(d, 5 + len * Math.sqrt(1 - t * t));
    }
    // taper at the silhouette edges so the band reads as wrapping around
    const edge = Math.min(1, (rx - Math.abs(x - cx)) / 14);
    pts.push(`${f(x)},${f(rimY(x, cx, cy, rx, ry) + d * edge)}`);
  }
  return `M${cx - rx},${cy} L${pts.join(' L')} L${cx + rx},${cy} A${rx},${ry} 0 0 1 ${cx - rx},${cy} Z`;
}

function pearls(cx, cy, rx, ry, r, gap) {
  let out = '';
  for (let x = cx - rx + r + 2; x <= cx + rx - r - 2; x += gap) {
    const y = rimY(x, cx, cy, rx, ry) - 1;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
  }
  return out;
}

function tier({ cx, top, bottom, rx, ry, id, drips }) {
  return `
    <path d="M${cx - rx},${top} L${cx - rx},${bottom} A${rx},${ry} 0 0 0 ${cx + rx},${bottom} L${cx + rx},${top} Z" fill="url(#${id}-body)"/>
    <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#${id}-cream)"/>
    <path d="${dripPath(cx, top, rx, ry, drips)}" fill="url(#${id}-cream)"/>
    <path d="${dripPath(cx, top, rx, ry, drips)}" fill="none" stroke="#e9d3b8" stroke-width="1" opacity=".55"/>
    <g fill="url(#${id}-pearl)" stroke="#e7d2b4" stroke-width=".6">${pearls(cx, bottom, rx, ry, rx > 120 ? 5.5 : 4.5, rx > 120 ? 12.5 : 10)}</g>`;
}

function candleMarkup(i, x, y, id) {
  const col = i % 2 ? 'teal' : 'pink';
  return `
  <g class="cake__candle" data-i="${i}" transform="translate(${f(x)},${f(y)})" tabindex="0" role="button" aria-label="Blow out candle ${i + 1}">
    <rect class="cake__hit" x="-20" y="-112" width="40" height="118" fill="transparent"/>
    <ellipse cx="0" cy="1" rx="9" ry="3" fill="#000" opacity=".12"/>
    <rect x="-6" y="-56" width="12" height="57" rx="2.5" fill="url(#${id}-stripe-${col})"/>
    <rect x="-6" y="-56" width="4" height="57" rx="2" fill="#fff" opacity=".28"/>
    <ellipse cx="0" cy="-56" rx="6" ry="2" fill="#fff" opacity=".45"/>
    <path d="M0,-56 L0,-62.5" stroke="#4b3a3f" stroke-width="1.8" stroke-linecap="round"/>
    <circle class="cake__glow" cx="0" cy="-76" r="34" fill="url(#${id}-glow)"/>
    <g transform="translate(0,-60)">
      <g class="cake__flame">
        <path d="M0,1 C-9,-1 -10.5,-13 -5.5,-21 C-2.5,-26 -1,-30 0,-37 C2,-31 5,-27 7.5,-20.5 C11,-12 9,-1 0,1 Z" fill="url(#${id}-flame)"/>
        <path d="M0,0 C-4,-1 -5,-8 -2.2,-13 C-1,-16 -.3,-18 0,-22 C1,-18.5 3,-15.5 4,-11.5 C5,-6.5 4,-1 0,0 Z" fill="#fffbe9"/>
        <ellipse cx="0" cy="-3" rx="2.4" ry="3.2" fill="#6ec3ff" opacity=".55"/>
      </g>
    </g>
    <circle class="cake__spark" cx="0" cy="-63" r="4" fill="#fff6c8"/>
    <path class="cake__smoke" d="M0,-63 C-7,-71 6,-78 0,-86 C-6,-94 5,-101 1,-110 C-2,-116 3,-121 1,-126" stroke="url(#${id}-smoke)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path class="cake__smoke" d="M0,-63 C5,-70 -5,-77 1,-85 C7,-93 -4,-100 0,-108" stroke="url(#${id}-smoke)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g>`;
}

function buildSvg(id, n) {
  // candles spread across the top tier, on a gentle arc (middle sits slightly forward)
  const span = n > 1 ? Math.min(164, (n - 1) * 40) : 0;
  const xs = Array.from({ length: n }, (_, i) => (n > 1 ? 200 - span / 2 + (span / (n - 1)) * i : 200));
  const candles = xs
    .map((x, i) => {
      const t = (x - 200) / 100;
      return candleMarkup(i, x, 168 + 8 * (1 - t * t), id);
    })
    .join('');

  const berryAt = (x, y, s = 1, r = 0) => `<use href="#${id}-berry" transform="translate(${x},${y}) rotate(${r}) scale(${s})"/>`;

  return `
<svg class="cake__svg" viewBox="0 0 ${VB_W} ${VB_H}" xmlns="${SVG_NS}" role="group" aria-label="Birthday cake with ${n} candles">
  <defs>
    <linearGradient id="${id}-body" x1="0" x2="1">
      <stop offset="0" stop-color="#e48aa6"/>
      <stop offset=".28" stop-color="#f6b9ca"/>
      <stop offset=".55" stop-color="#f2adc1"/>
      <stop offset="1" stop-color="#d97896"/>
    </linearGradient>
    <linearGradient id="${id}-cream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fffaf1"/>
      <stop offset="1" stop-color="#f6e6cf"/>
    </linearGradient>
    <radialGradient id="${id}-pearl" cx=".35" cy=".3" r=".75">
      <stop offset="0" stop-color="#fffefb"/>
      <stop offset="1" stop-color="#efdcc0"/>
    </radialGradient>
    <linearGradient id="${id}-plate" x1="0" x2="1">
      <stop offset="0" stop-color="#a9abb8"/>
      <stop offset=".35" stop-color="#eef0f5"/>
      <stop offset=".6" stop-color="#d4d6df"/>
      <stop offset="1" stop-color="#9c9eab"/>
    </linearGradient>
    <linearGradient id="${id}-plate-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#d9dbe3"/>
    </linearGradient>
    <linearGradient id="${id}-flame" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#ff7a3d"/>
      <stop offset=".45" stop-color="#ffb347"/>
      <stop offset="1" stop-color="#ffe08a"/>
    </linearGradient>
    <radialGradient id="${id}-glow">
      <stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/>
      <stop offset=".45" stop-color="#ffb46b" stop-opacity=".28"/>
      <stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-smoke" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#d9d2d6" stop-opacity=".9"/>
      <stop offset="1" stop-color="#d9d2d6" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-berry-fill" cx=".4" cy=".35" r=".8">
      <stop offset="0" stop-color="#ff7d8f"/>
      <stop offset="1" stop-color="#c8283f"/>
    </radialGradient>
    ${CANDLE_COLORS.map(
      (c, i) => `
    <pattern id="${id}-stripe-${i ? 'teal' : 'pink'}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
      <rect width="9" height="9" fill="${c.base}"/>
      <rect width="3.6" height="9" fill="${c.stripe}"/>
    </pattern>`,
    ).join('')}
    <symbol id="${id}-berry" overflow="visible">
      <path d="M0,-7 C7,-9 11,-3 8.5,3.5 C6.5,8.5 2.5,11.5 0,12.5 C-2.5,11.5 -6.5,8.5 -8.5,3.5 C-11,-3 -7,-9 0,-7 Z" fill="url(#${id}-berry-fill)"/>
      <g fill="#ffe7a8">
        <ellipse cx="-3.5" cy="0" rx=".8" ry="1.2"/><ellipse cx="3" cy="-1" rx=".8" ry="1.2"/>
        <ellipse cx="0" cy="4" rx=".8" ry="1.2"/><ellipse cx="-4" cy="5" rx=".7" ry="1.1"/>
        <ellipse cx="4.5" cy="4.5" rx=".7" ry="1.1"/><ellipse cx="0" cy="-3" rx=".7" ry="1.1"/>
      </g>
      <path d="M-7,-7.5 L-2,-6 L-1,-11 L1.2,-6.2 L6.5,-8.5 L3.5,-4.2 L0,-5 L-3.8,-4.2 Z" fill="#5f9e5f"/>
    </symbol>
  </defs>

  <!-- plate -->
  <ellipse cx="200" cy="392" rx="182" ry="25" fill="url(#${id}-plate)"/>
  <ellipse cx="200" cy="386" rx="176" ry="22" fill="url(#${id}-plate-top)"/>
  <ellipse cx="200" cy="384" rx="150" ry="16" fill="#cfd1da" opacity=".5"/>

  <!-- bottom tier -->
  ${tier({ cx: 200, top: 268, bottom: 368, rx: 150, ry: 24, id, drips: [[72, 9, 16], [104, 8, 24], [140, 10, 13], [176, 8, 28], [214, 9, 18], [250, 8, 30], [288, 10, 15], [322, 8, 22]] })}

  <!-- berries on the ledge -->
  ${berryAt(70, 262, 1.05, -14)}${berryAt(92, 274, 1, 8)}${berryAt(330, 262, 1.05, 14)}${berryAt(308, 274, 1, -8)}

  <!-- top tier -->
  ${tier({ cx: 200, top: 168, bottom: 260, rx: 100, ry: 18, id, drips: [[120, 7, 14], [146, 7, 22], [174, 8, 12], [204, 7, 25], [232, 8, 15], [260, 7, 20], [284, 6, 11]] })}

  <!-- berries behind the candles -->
  ${berryAt(146, 160, 0.85, -10)}${berryAt(200, 156, 0.85, 4)}${berryAt(254, 160, 0.85, 12)}

  ${candles}
</svg>`;
}

/* ───────────── component ───────────── */
export function createCake({ candles = 5, size = 'md', onAllOut } = {}) {
  const id = `cake-${++uid}`;
  const n = Math.max(1, Math.min(12, Math.round(candles)));

  const el = document.createElement('div');
  el.className = `cake cake--${size}`;
  el.innerHTML = `<div class="cake__shadow" aria-hidden="true"></div><div class="cake__body">${buildSvg(id, n)}</div>`;
  const body = el.querySelector('.cake__body');
  const shadow = el.querySelector('.cake__shadow');

  const state = [...el.querySelectorAll('.cake__candle')].map((g) => ({
    g,
    flame: g.querySelector('.cake__flame'),
    glow: g.querySelector('.cake__glow'),
    spark: g.querySelector('.cake__spark'),
    smoke: [...g.querySelectorAll('.cake__smoke')],
    drawables: null,
    lit: true,
    loops: [],
  }));

  // initial hidden bits
  state.forEach((c) => {
    utils.set(c.spark, { opacity: 0, scale: 0 });
    utils.set(c.smoke, { opacity: 0 });
  });

  /* ── idle loops (flicker + bob), paused while offscreen ── */
  let visible = true;
  let bob = [];

  function startFlicker(c) {
    stopFlicker(c);
    if (reducedMotion || !c.lit) return;
    const d = () => utils.random(110, 240);
    c.loops = [
      animate(c.flame, {
        scaleY: [{ to: utils.random(1.06, 1.16), duration: d() }, { to: utils.random(0.9, 0.97), duration: d() }, { to: 1, duration: d() }],
        scaleX: [{ to: utils.random(0.92, 0.97), duration: d() }, { to: utils.random(1.02, 1.07), duration: d() }, { to: 1, duration: d() }],
        skewX: [{ to: utils.random(-6, -2), duration: d() * 1.6 }, { to: utils.random(2, 6), duration: d() * 1.6 }, { to: 0, duration: d() }],
        opacity: [{ to: utils.random(0.85, 0.95), duration: d() }, { to: 1, duration: d() }],
        ease: 'inOutSine',
        loop: true,
        delay: utils.random(0, 200),
      }),
      animate(c.glow, {
        opacity: [{ to: utils.random(0.65, 0.8), duration: utils.random(300, 520) }, { to: 1, duration: utils.random(300, 520) }],
        scale: [{ to: utils.random(0.9, 0.96), duration: utils.random(300, 520) }, { to: 1.04, duration: utils.random(300, 520) }],
        ease: 'inOutSine',
        loop: true,
      }),
    ];
    if (!visible) c.loops.forEach((a) => a.pause());
  }
  function stopFlicker(c) {
    c.loops.forEach((a) => a.pause());
    c.loops = [];
  }

  if (!reducedMotion) {
    bob = [
      animate(body, { y: [0, -5], duration: 2600, ease: 'inOutSine', loop: true, alternate: true }),
      animate(shadow, { scaleX: [1, 0.9], opacity: [0.55, 0.38], duration: 2600, ease: 'inOutSine', loop: true, alternate: true }),
    ];
    state.forEach(startFlicker);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      const all = [...bob, ...state.flatMap((c) => c.loops)];
      all.forEach((a) => (visible ? a.play() : a.pause()));
    }).observe(el);
  }

  /* ── per-candle transitions ── */
  const anyLit = () => state.some((c) => c.lit);
  let wasAllOut = false;
  let allOutTimer = 0;
  /** Fire onAllOut once the last flame has visibly gone (after `afterMs`). */
  function checkAllOut(afterMs = 0) {
    if (anyLit() || wasAllOut) return;
    wasAllOut = true;
    el.classList.add('is-out');
    clearTimeout(allOutTimer);
    allOutTimer = setTimeout(() => {
      if (wasAllOut && typeof onAllOut === 'function') onAllOut();
    }, reducedMotion ? 0 : afterMs);
  }

  function extinguish(c, delay = 0) {
    if (!c.lit) return Promise.resolve();
    c.lit = false;
    c.g.classList.add('is-out');
    c.g.setAttribute('aria-label', `Candle ${+c.g.dataset.i + 1} (out)`);
    stopFlicker(c);
    if (reducedMotion) {
      // gentle fade, no smoke
      const fade = animate([c.flame, c.glow], { opacity: 0, duration: 300, ease: 'linear' });
      return done(fade, 600);
    }
    const lean = utils.random(-26, -14);
    const out = animate(c.flame, {
      skewX: [{ to: lean, duration: 160, ease: 'outQuad' }, { to: lean * 1.4, duration: 260 }],
      x: { to: -3, duration: 400 },
      scaleY: [{ to: 1.15, duration: 140, ease: 'outQuad' }, { to: 0, duration: 300, ease: 'inQuad' }],
      scaleX: [{ to: 0.8, duration: 140 }, { to: 0, duration: 300, ease: 'inQuad' }],
      opacity: [{ to: 0.9, duration: 220 }, { to: 0, duration: 220 }],
      delay,
    });
    animate(c.glow, { opacity: 0, scale: 0.4, duration: 420, delay, ease: 'outQuad' });
    if (!c.drawables) c.drawables = createDrawable(c.smoke);
    const smokeTiming = {
      duration: () => utils.random(1500, 1900),
      delay: stagger(140, { start: delay + 300 }),
      ease: 'outSine',
    };
    const smoke = animate(c.drawables, { draw: ['0 0', '0 .65', '1 1'], ...smokeTiming });
    animate(c.smoke, {
      opacity: [{ to: 0.9, duration: 250 }, { to: 0.9, duration: 700 }, { to: 0, duration: 900 }],
      y: [0, -14],
      x: () => [0, utils.random(-6, 6)],
      delay: smokeTiming.delay,
      ease: 'outSine',
    });
    return Promise.all([done(out, 1400 + delay), done(smoke, 2800 + delay)]).then(() => {});
  }

  function ignite(c, delay = 0) {
    if (c.lit) return Promise.resolve();
    c.lit = true;
    c.g.classList.remove('is-out');
    c.g.setAttribute('aria-label', `Blow out candle ${+c.g.dataset.i + 1}`);
    if (reducedMotion) {
      utils.set(c.flame, { opacity: 1, scale: 1, scaleX: 1, scaleY: 1, skewX: 0, x: 0 });
      utils.set(c.glow, { opacity: 1, scale: 1 });
      utils.set(c.smoke, { opacity: 0 });
      return Promise.resolve();
    }
    utils.remove(c.smoke);
    if (c.drawables) utils.remove(c.drawables);
    utils.set(c.smoke, { opacity: 0 });
    utils.set(c.flame, { skewX: 0, x: 0, scaleX: 0, scaleY: 0, opacity: 0 });
    animate(c.spark, {
      scale: [0, 1.6, 0],
      opacity: [0, 1, 0],
      duration: 380,
      delay,
      ease: 'outQuad',
    });
    animate(c.glow, { opacity: [0, 1], scale: [0.3, 1], duration: 700, delay: delay + 160, ease: 'outQuad' });
    const grow = animate(c.flame, {
      scaleY: { to: 1, ease: 'outBack(2.2)', duration: 620 },
      scaleX: { to: 1, ease: 'outBack(1.6)', duration: 520 },
      opacity: { to: 1, duration: 260 },
      delay: delay + 180,
    });
    return done(grow, 1400 + delay).then(() => {
      if (c.lit && !c.loops.length) startFlicker(c);
    });
  }

  function blowOut() {
    const lit = state.filter((c) => c.lit);
    if (!lit.length) return Promise.resolve();
    const jobs = lit.map((c, i) => extinguish(c, reducedMotion ? 0 : i * 110));
    // onAllOut once the last flame is gone (smoke keeps drifting)
    checkAllOut((lit.length - 1) * 110 + 420);
    return Promise.all(jobs).then(() => {});
  }

  function relight() {
    const out = state.filter((c) => !c.lit);
    if (!out.length) return Promise.resolve();
    wasAllOut = false;
    clearTimeout(allOutTimer);
    el.classList.remove('is-out');
    return Promise.all(out.map((c, i) => ignite(c, reducedMotion ? 0 : i * 130))).then(() => {});
  }

  /* ── tap a single candle ── */
  const blowOne = (c) => {
    if (!c.lit) return;
    extinguish(c);
    checkAllOut(420);
  };
  state.forEach((c) => {
    c.g.addEventListener('click', (e) => {
      e.stopPropagation();
      blowOne(c);
    });
    c.g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        blowOne(c);
      }
    });
  });

  return {
    el,
    get isLit() {
      return anyLit();
    },
    blowOut,
    relight,
  };
}
