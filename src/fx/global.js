/**
 * Global FX: tap-anywhere hearts, scroll-progress bar with a riding heart,
 * and a floating mute/unmute music toggle.
 */
import { animate } from 'animejs';
import { reducedMotion, h } from '../lib/motion.js';
import { pop } from '../lib/confetti.js';
import { player } from '../components/player.js';
import './global.css';

const IGNORE = 'button,a,input,textarea,select,label,[role="button"],[role="slider"],[data-no-pop],.polaroid,.intro';

export function init(content) {
  /* (a) tap empty space → heart */
  document.addEventListener('click', (e) => {
    if (document.body.classList.contains('is-locked')) return;
    if (e.target instanceof Element && e.target.closest(IGNORE)) return;
    if (!e.clientX && !e.clientY) return; // keyboard-synthesised click
    pop(e.clientX, e.clientY);
  });

  /* (b) scroll progress */
  const fill = h('span', { class: 'gfx-progress__fill' });
  const heart = h('span', { class: 'gfx-progress__heart', text: '♥' });
  const bar = h('div', { class: 'gfx-progress', 'aria-hidden': 'true' }, fill, heart);
  document.body.append(bar);

  let raf = 0;
  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    fill.style.transform = `scaleX(${p})`;
    heart.style.transform = `translateX(${p * innerWidth}px)`;
    bar.classList.toggle('is-active', p > 0.002);
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  update();

  /* (c) floating music toggle */
  const icon = h('span', { class: 'gfx-music__icon', 'aria-hidden': 'true' });
  const btn = h('button', { type: 'button', class: 'gfx-music', 'aria-label': 'Play music', 'aria-pressed': 'false', hidden: true }, icon);
  icon.innerHTML =
    '<svg viewBox="0 0 24 24" width="22" height="22" focusable="false"><path d="M9 18V5.5l11-2.2V16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/><path class="gfx-music__slash" d="M3.5 3.5l17 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  document.body.append(btn);

  const sync = ({ playing, missing }) => {
    btn.classList.toggle('is-playing', playing);
    btn.classList.toggle('is-missing', missing);
    btn.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
    btn.setAttribute('aria-pressed', String(playing));
    btn.disabled = missing;
    if (import.meta.env.PROD) btn.hidden = missing; // no song on the live site → no music button
  };
  player.subscribe(sync);
  sync({ playing: player.playing, missing: player.missing });

  btn.addEventListener('click', () => {
    player.toggle();
    if (!reducedMotion) animate(btn, { scale: [0.85, 1], duration: 500, ease: 'outElastic(1, .5)' });
  });

  const show = () => {
    if (import.meta.env.PROD && player.missing) return; // no song on the live site
    btn.hidden = false;
    if (reducedMotion) return;
    btn.style.opacity = '0';
    animate(btn, { opacity: [0, 1], scale: [0.4, 1], duration: 700, delay: 1200, ease: 'outBack(2)' });
  };
  if (document.body.classList.contains('is-locked')) {
    addEventListener('card:open', show, { once: true });
  } else {
    show();
  }
}
