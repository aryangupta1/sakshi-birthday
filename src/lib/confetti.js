import { animate, utils } from 'animejs';
import { reducedMotion } from './motion.js';

const COLORS = ['#e9c6d2', '#91445e', '#fff1dc', '#bd9a76', '#c9dccb', '#f4b9c8', '#f6d58b'];
const SHAPES = ['rect', 'circle', 'heart'];

let layer;
function getLayer() {
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  return layer;
}

/**
 * Confetti burst from a viewport point.
 * @param {{ x?: number, y?: number, count?: number, spread?: number, power?: number, hearts?: boolean }} [opts]
 *   x/y in viewport px (default: centre of screen). `hearts: true` → only hearts.
 * @returns {Promise<void>} resolves when all pieces have finished
 */
export function burst({ x = innerWidth / 2, y = innerHeight / 2, count = 80, spread = 360, power = 1, hearts = false } = {}) {
  if (reducedMotion) count = Math.min(count, 16);
  const root = getLayer();
  const pieces = [];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const shape = hearts ? 'heart' : utils.randomPick(SHAPES);
    p.className = `confetti confetti--${shape}`;
    p.style.setProperty('--c', utils.randomPick(COLORS));
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    const s = utils.random(6, 13);
    p.style.width = `${s}px`;
    p.style.height = `${shape === 'rect' ? s * 0.45 : s}px`;
    root.append(p);
    pieces.push(p);
  }
  const dist = Math.min(innerWidth, 900) * 0.45 * power;
  const jobs = pieces.map((p) => {
    const angle = ((utils.random(-spread / 2, spread / 2) - 90) * Math.PI) / 180;
    const d = utils.random(dist * 0.35, dist);
    return animate(p, {
      x: [0, Math.cos(angle) * d],
      y: [0, Math.sin(angle) * d, Math.sin(angle) * d + utils.random(180, 420)],
      rotate: [0, utils.random(-540, 540)],
      scale: [{ to: 1, duration: 120 }, { to: utils.random(0.6, 1), duration: 900 }],
      opacity: [{ to: 1, duration: 60 }, { to: 1, duration: 1000 }, { to: 0, duration: 500 }],
      duration: utils.random(1400, 2200),
      ease: 'outCubic',
      onComplete: () => p.remove(),
    }).then(() => {});
  });
  return Promise.all(jobs).then(() => {});
}

/** Small floating heart/sparkle pop at a point (used for tap feedback). */
export function pop(x, y, glyph = '♥') {
  const root = getLayer();
  const el = document.createElement('span');
  el.className = 'pop';
  el.textContent = glyph;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.color = utils.randomPick(COLORS.slice(0, 2));
  root.append(el);
  animate(el, {
    y: [0, -utils.random(40, 80)],
    x: [0, utils.random(-20, 20)],
    scale: [0.4, 1.2, 0.8],
    opacity: [1, 1, 0],
    rotate: [0, utils.random(-25, 25)],
    duration: 900,
    ease: 'outQuad',
    onComplete: () => el.remove(),
  });
}
