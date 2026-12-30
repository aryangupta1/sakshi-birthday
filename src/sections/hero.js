/**
 * Hero — kicker, springy split title, cake, floating polaroids, stickers,
 * music player and scroll hint. Entrance runs on 'card:open'.
 */
import { animate, createTimeline, createAnimatable, splitText, stagger, spring, utils } from 'animejs';
import { reducedMotion, isTouch, h } from '../lib/motion.js';
import { createPolaroid } from '../lib/photo.js';
import { pop } from '../lib/confetti.js';
import { createSticker } from '../components/sticker.js';
import { createPlayer } from '../components/player.js';
import { createCake } from '../components/cake.js';
import './hero.css';

const TILTS = [-8, 5, 7, -6];
const DEPTH = [22, 14, 20, 12]; // parallax px per polaroid
const STICKER_ROT = ['-12deg', '6deg', '9deg', '-6deg'];

export function init(root, content) {
  if (!root) return;
  const c = content.hero;

  /* ── header ── */
  const kicker = h('p', { class: 'kicker hero__kicker', text: c.kicker });
  const title = h('h1', { class: 'title hero__title', text: c.title });
  const subtitle = h('p', { class: 'script hero__subtitle', text: c.subtitle });
  const head = h('header', { class: 'hero__head' }, kicker, title, subtitle);

  /* ── stage: cake + polaroids + stickers ── */
  const cakeWrap = h('div', { class: 'hero__cake' });
  try {
    const cake = createCake({ candles: 5, size: 'md' });
    if (cake?.el) cakeWrap.append(cake.el);
  } catch (err) {
    console.error('[hero] cake failed', err);
  }

  const pols = c.photos.slice(0, 4).map((photo, i) => {
    const card = createPolaroid(photo, {
      tilt: TILTS[i % TILTS.length],
      sizes: '(max-width: 720px) 30vw, 200px',
      eager: true,
    });
    card.classList.add('hero__polaroid');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Lift photo: ${photo.caption || photo.alt}`);
    const float = h('div', { class: 'hero__float' }, card);
    const outer = h('div', { class: `hero__pol hero__pol--${i + 1}` }, float);
    return { outer, float, card, depth: DEPTH[i % DEPTH.length] };
  });

  const stickers = c.stickers.map((s, i) => {
    const el = createSticker(s, { '--rot': STICKER_ROT[i % STICKER_ROT.length] });
    el.classList.add('hero__sticker', `hero__sticker--${i + 1}`);
    return el;
  });

  const stage = h('div', { class: 'hero__stage' }, cakeWrap, pols.map((p) => p.outer), stickers);

  /* ── player + scroll hint ── */
  const playerWrap = h('div', { class: 'hero__player' }, createPlayer(content.song));
  const arrow = h('span', { class: 'hero__arrow', 'aria-hidden': 'true', text: '↓' });
  const hint = h('a', { class: 'script hero__hint', href: '#wall' }, h('span', { text: c.scrollHint }), arrow);

  root.replaceChildren(h('div', { class: 'hero__inner' }, head, stage, playerWrap, hint));

  /* ── split title into letters ── */
  let chars = [];
  try {
    const split = splitText(title, { words: { class: 'hero__word' }, chars: { class: 'hero__char' } });
    chars = split.chars;
    split.words.forEach((w) => {
      if (content.to && w.textContent.includes(content.to)) w.classList.add('hero__word--name');
    });
  } catch (err) {
    console.error('[hero] split failed', err);
  }

  /* ── loops (created paused, started after entrance, paused offscreen) ── */
  const loops = [];
  let inView = true;
  let entered = false;
  let settled = false;
  const startLoops = () => {
    if (reducedMotion || loops.length) return;
    pols.forEach(({ float }, i) => {
      loops.push(
        animate(float, {
          y: [0, -utils.random(7, 12), 0],
          rotate: [0, (i % 2 ? 1 : -1) * utils.random(0.8, 1.8, 1), 0],
          duration: utils.random(4200, 5600),
          delay: i * 260,
          loop: true,
          ease: 'inOutSine',
          autoplay: inView,
        }),
      );
    });
    loops.push(animate(arrow, { y: [0, 7, 0], duration: 1400, loop: true, ease: 'inOutSine', autoplay: inView }));
  };
  const setLoops = (on) => loops.forEach((a) => (on ? a.play() : a.pause()));

  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    setLoops(inView);
  }, { threshold: 0 }).observe(root);

  /* ── entrance ── */
  const reveal = [kicker, subtitle, playerWrap, hint];
  const floats = pols.map((p) => p.float);
  if (reducedMotion) {
    utils.set([...reveal, title, cakeWrap, ...floats, ...stickers], { opacity: 0 });
  } else {
    utils.set(reveal, { opacity: 0, y: 18 });
    if (chars.length) utils.set(chars, { opacity: 0, y: '0.55em', rotate: () => utils.random(-14, 14), scale: 0.6 });
    utils.set(cakeWrap, { opacity: 0, scale: 0.72, y: 24 });
    utils.set(floats, { opacity: 0, scale: 0.55, y: 50 });
    utils.set(stickers, { opacity: 0, scale: 0 });
  }

  const entrance = () => {
    if (entered) return;
    entered = true;
    if (reducedMotion) {
      animate([...reveal, title, cakeWrap, ...floats, ...stickers], { opacity: 1, duration: 350, ease: 'linear' });
      return;
    }
    const pop1 = spring({ bounce: 0.45, duration: 650 });
    createTimeline({ defaults: { ease: 'outExpo', duration: 900 }, onComplete: () => { settled = true; startLoops(); } })
      .add(kicker, { opacity: 1, y: 0 }, 0)
      .add(chars.length ? chars : title, { opacity: 1, y: '0em', rotate: 0, scale: 1, ease: pop1, delay: stagger(32) }, 120)
      .add(cakeWrap, { opacity: 1, scale: 1, y: 0, ease: spring({ bounce: 0.4, duration: 800 }) }, 380)
      .add(subtitle, { opacity: 1, y: 0 }, 620)
      .add(floats, { opacity: 1, scale: 1, y: 0, ease: spring({ bounce: 0.35, duration: 750 }), delay: stagger(110) }, 560)
      .add(stickers, { opacity: 1, scale: 1, ease: 'outBack(2.2)', duration: 600, delay: stagger(120) }, 900)
      .add(playerWrap, { opacity: 1, y: 0 }, 950)
      .add(hint, { opacity: 1, y: 0 }, 1150);
  };

  if (document.body.classList.contains('is-locked')) {
    window.addEventListener('card:open', entrance, { once: true });
  } else {
    entrance();
  }

  /* ── letter bounce on hover / tap ── */
  if (!reducedMotion) {
    const busy = new WeakSet();
    const bounce = (ch) => {
      if (!settled || busy.has(ch)) return;
      busy.add(ch);
      animate(ch, {
        y: [{ to: '-0.28em', duration: 170, ease: 'outQuad' }, { to: '0em', duration: 750, ease: 'outElastic(1, .35)' }],
        rotate: [{ to: utils.random(-12, 12), duration: 170, ease: 'outQuad' }, { to: 0, duration: 750, ease: 'outElastic(1, .35)' }],
        scale: [{ to: 1.12, duration: 170 }, { to: 1, duration: 600, ease: 'outElastic(1, .4)' }],
        onComplete: () => busy.delete(ch),
      });
    };
    title.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const ch = e.target.closest?.('.hero__char');
      if (ch) bounce(ch);
    });
    title.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const ch = e.target.closest?.('.hero__char');
      if (ch) bounce(ch);
    });
  }

  /* ── polaroid lift on tap ── */
  let lifted = null;
  const drop = (p) => {
    p.outer.classList.remove('is-lifted');
    if (reducedMotion) return;
    animate(p.card, { scale: 1, y: 0, rotate: 0, ease: spring({ bounce: 0.3, duration: 500 }) });
  };
  const lift = (p, x, y) => {
    if (lifted && lifted !== p) drop(lifted);
    if (lifted === p) {
      drop(p);
      lifted = null;
      pop(x, y);
      return;
    }
    lifted = p;
    p.outer.classList.add('is-lifted');
    pop(x, y);
    if (reducedMotion) return;
    const tilt = parseFloat(p.card.style.getPropertyValue('--tilt')) || 0;
    animate(p.card, {
      scale: 1.14,
      y: -16,
      rotate: -tilt * 0.6,
      ease: spring({ bounce: 0.55, duration: 600 }),
    });
  };
  pols.forEach((p) => {
    p.card.addEventListener('click', (e) => {
      const r = p.card.getBoundingClientRect();
      const x = e.clientX || r.left + r.width / 2;
      const y = e.clientY || r.top + r.height * 0.4;
      lift(p, x, y);
    });
    p.card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const r = p.card.getBoundingClientRect();
        lift(p, r.left + r.width / 2, r.top + r.height * 0.4);
      }
    });
  });

  /* ── parallax: pointer on desktop, device tilt on mobile (no permission prompt) ── */
  if (reducedMotion) return;
  const movers = pols.map((p) => ({
    depth: p.depth,
    anim: createAnimatable(p.outer, { x: 900, y: 900, ease: 'outQuart' }),
  }));
  let raf = 0;
  let tx = 0;
  let ty = 0;
  const apply = () => {
    raf = 0;
    if (!inView) return;
    movers.forEach(({ depth, anim }) => {
      anim.x(tx * depth);
      anim.y(ty * depth);
    });
  };
  const queue = (nx, ny) => {
    tx = utils.clamp(nx, -1, 1);
    ty = utils.clamp(ny, -1, 1);
    if (!raf) raf = requestAnimationFrame(apply);
  };

  if (!isTouch) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      queue((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => queue(0, 0));
  } else if (
    'DeviceOrientationEvent' in window &&
    typeof window.DeviceOrientationEvent.requestPermission !== 'function'
  ) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || e.beta == null) return;
      queue(e.gamma / 25, (e.beta - 45) / 25);
    }, { passive: true });
  }
}
