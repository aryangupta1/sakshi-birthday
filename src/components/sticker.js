import { animate, utils } from 'animejs';
import { reducedMotion } from '../lib/motion.js';

/**
 * Decorative scrapbook sticker. Wiggles + pops when tapped.
 * Variants: 'burst' (pink starburst), 'bubble' (green speech bubble),
 *           'ticket' (yellow ticket), 'note' (sticky note).
 *
 * Position it yourself via `style` (absolute, relative to a positioned parent).
 * @param {{ text: string, variant?: 'burst'|'bubble'|'ticket'|'note' }} sticker
 * @param {Partial<CSSStyleDeclaration>} [style] e.g. { top: '10%', left: '4%', '--rot': '-12deg' }
 */
export function createSticker({ text, variant = 'burst' }, style = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `sticker sticker--${variant}`;
  el.setAttribute('aria-label', `Sticker: ${text}`);
  const span = document.createElement('span');
  span.textContent = text;
  el.append(span);
  for (const [k, v] of Object.entries(style)) {
    if (k.startsWith('--')) el.style.setProperty(k, v);
    else el.style[k] = v;
  }
  el.addEventListener('click', () => {
    if (reducedMotion) return;
    animate(el, {
      // base tilt lives in the CSS `rotate` property (--rot), so this composes on top
      rotate: [0, -14, 10, -6, 0],
      scale: [1, 1.18, 1],
      duration: 650,
      ease: 'outElastic(1, .5)',
    });
  });
  if (!reducedMotion) {
    // idle float
    animate(span, {
      y: [0, utils.random(-5, -9), 0],
      duration: utils.random(2800, 4200),
      delay: utils.random(0, 1500),
      loop: true,
      ease: 'inOutSine',
    });
  }
  return el;
}
