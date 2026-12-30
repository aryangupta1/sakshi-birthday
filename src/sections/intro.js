/**
 * Intro gate — a sealed envelope. Opening it is the user gesture that starts
 * the music, unlocks scrolling and fires 'card:open'.
 */
import { animate, createTimeline } from 'animejs';
import { reducedMotion, h } from '../lib/motion.js';
import { player } from '../components/player.js';
import './intro.css';

export function init(root, content) {
  if (!root) return;
  const c = content.intro;
  const main = document.getElementById('card');

  const seal = h('span', { class: 'env__seal', 'aria-hidden': 'true' }, h('span', { class: 'env__seal-heart', text: '♥' }));
  const flap = h('span', { class: 'env__flap', 'aria-hidden': 'true' });
  const letter = h(
    'span',
    { class: 'env__letter', 'aria-hidden': 'true' },
    h('span', { class: 'env__letter-heart', text: '♥' }),
    h('span', { class: 'env__line' }),
    h('span', { class: 'env__line env__line--short' }),
  );
  const env = h(
    'span',
    { class: 'env', 'aria-hidden': 'true' },
    h('span', { class: 'env__back' }),
    letter,
    h('span', { class: 'env__front' }),
    flap,
    seal,
  );

  const kicker = h('span', { class: 'intro__kicker kicker', text: c.kicker });
  const name = h('span', { class: 'intro__name', text: c.name });
  const cta = h('span', { class: 'intro__cta script', text: c.cta });

  const button = h(
    'button',
    { type: 'button', class: 'intro__btn', 'aria-label': `${c.kicker} ${c.name}. ${c.cta}` },
    h('span', { class: 'intro__label' }, kicker, name),
    env,
    cta,
  );

  const sparkles = h(
    'div',
    { class: 'intro__sparkles', 'aria-hidden': 'true' },
    ...Array.from({ length: 10 }, (_, i) =>
      h('span', { class: 'intro__sparkle', text: i % 3 ? '✦' : '♥', style: `--i:${i}` }),
    ),
  );

  root.replaceChildren(h('div', { class: 'intro__inner' }, sparkles, button));
  root.hidden = false;
  if (main) main.inert = true;

  /* ── idle loops ── */
  const loops = [];
  if (!reducedMotion) {
    loops.push(
      animate(cta, { scale: [1, 1.08, 1], opacity: [0.75, 1, 0.75], duration: 1600, loop: true, ease: 'inOutSine' }),
      animate(env, { y: [0, -8, 0], rotate: [-1, 1, -1], duration: 3600, loop: true, ease: 'inOutSine' }),
      animate(seal, { scale: [1, 1.06, 1], duration: 1600, loop: true, ease: 'inOutSine' }),
      animate([...sparkles.children], {
        y: [0, -14, 0],
        opacity: [0.35, 0.9, 0.35],
        duration: (_, i) => 2600 + i * 230,
        delay: (_, i) => i * 180,
        loop: true,
        ease: 'inOutSine',
      }),
    );
  }

  requestAnimationFrame(() => button.focus({ preventScroll: true }));

  let opened = false;
  const finish = () => {
    root.remove();
    const hero = document.getElementById('hero');
    if (hero) {
      if (!hero.hasAttribute('tabindex')) hero.setAttribute('tabindex', '-1');
      hero.focus({ preventScroll: true });
    }
  };
  const release = () => {
    document.body.classList.remove('is-locked');
    if (main) main.inert = false;
    window.scrollTo(0, 0);
    window.dispatchEvent(new CustomEvent('card:open'));
  };

  const open = () => {
    if (opened) return;
    opened = true;
    // Must happen synchronously inside the gesture for autoplay to be allowed.
    player.play();
    root.classList.add('is-opening');
    button.disabled = true;
    loops.forEach((a) => a.pause());

    if (reducedMotion) {
      release();
      animate(root, { opacity: [1, 0], duration: 300, ease: 'linear', onComplete: finish });
      return;
    }

    createTimeline({ defaults: { ease: 'outExpo' }, onComplete: finish })
      .add(env, { y: 0, rotate: 0, duration: 260 })
      .add(cta, { opacity: 0, y: 12, duration: 300 }, 0)
      .add(seal, { scale: [1, 1.35, 0], rotate: [0, -25], opacity: [1, 1, 0], duration: 520, ease: 'inBack(1.6)' }, 60)
      .add(flap, { rotateX: [0, 180], duration: 700, ease: 'inOutCubic' }, 380)
      .call(() => env.classList.add('is-flap-open'), 730)
      .add(letter, { y: ['0%', '-62%'], duration: 760, ease: 'outBack(1.2)' }, 820)
      .add(kicker, { opacity: 0, y: -16, duration: 420, ease: 'inQuad' }, 900)
      .add(name, { opacity: 0, y: -20, scale: 0.92, duration: 460, ease: 'inQuad' }, 940)
      .call(release, 1450)
      .add(env, { scale: [1, 1.12], y: -30, duration: 650, ease: 'inQuad' }, 1400)
      .add(root, { opacity: [1, 0], duration: 650, ease: 'inQuad' }, 1450)
      .add(sparkles, { scale: [1, 1.4], opacity: 0, duration: 650, ease: 'inQuad' }, 1450);
  };

  button.addEventListener('click', open);
  // Fallback: Enter / Space anywhere while the gate is up (e.g. focus was lost).
  const onKey = (e) => {
    if (opened) { document.removeEventListener('keydown', onKey); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target !== button) {
      e.preventDefault();
      open();
    }
  };
  document.addEventListener('keydown', onKey);
}
