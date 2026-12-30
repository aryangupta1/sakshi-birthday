/**
 * Section 01 — "Birthday memories" photo wall.
 * A messy pile of taped polaroids sits on top of a hidden message. Drag the
 * photos away (anime.js v5 `createDraggable`) to uncover it word by word.
 */
import { animate, createDraggable, spring, stagger, utils } from 'animejs';
import { createPolaroid } from '../lib/photo.js';
import { reducedMotion, isMobile, onEnter, h, sectionHeader } from '../lib/motion.js';
import { burst, pop } from '../lib/confetti.js';
import { createSticker } from '../components/sticker.js';
import './wall.css';

/*
 * Pile layouts: [x, y, tilt]. x/y are 0..1 fractions of the free travel inside
 * the pile (CSS turns them into a centre position), so the pile scales with
 * its container on resize without any JS. Both sets cover the message area.
 */
const LAYOUT_DESKTOP = [
  [0.27, 0.36, -8], [0.5, 0.28, 5], [0.73, 0.4, -4], [0.36, 0.64, 7],
  [0.63, 0.66, -9], [0.18, 0.56, 3], [0.82, 0.6, 9], [0.5, 0.5, -3],
];
const LAYOUT_MOBILE = [
  [0.1, 0.3, -7], [0.9, 0.36, 6], [0.16, 0.5, 4], [0.86, 0.56, -8],
  [0.1, 0.7, 8], [0.9, 0.74, -5], [0.5, 0.42, -3], [0.52, 0.62, 7],
];

const COMPLETE_RATIO = 0.7; // share of cards whose centre must leave the message
const WORD_COVER = 0.3; // a word counts as covered if a card hides >30% of it

export function init(root, content) {
  if (!root) return;
  const data = content.wall;
  const photos = data.photos.slice(0, 8);
  const total = photos.length;
  const needed = Math.ceil(total * COMPLETE_RATIO);
  // UI micro-copy (not in content.js yet — overridable there).
  const movedLabel = data.progressLabel ?? 'moved';
  const shuffleLabel = data.shuffleLabel ?? 'Shuffle back';

  /* ───────────── DOM ───────────── */
  root.classList.add('wall');
  root.replaceChildren();
  root.append(sectionHeader(data));

  const [bubble, note] = [
    data.stickers.find((s) => s.variant === 'bubble') ?? data.stickers[0],
    data.stickers.find((s) => s.variant === 'note') ?? data.stickers[1],
  ];
  const addSticker = (sticker, mod, rot) => {
    if (!sticker) return;
    const el = createSticker(sticker, { '--rot': rot });
    el.classList.add('wall__sticker', `wall__sticker--${mod}`);
    root.append(el);
  };
  addSticker(note, 'note', '7deg');
  addSticker(bubble, 'bubble', '-9deg');

  // Hidden message: lines → words. Outer .wall__w is measured (never transformed),
  // inner .wall__wi is what animates in.
  const wordEls = [];
  const message = h(
    'div',
    { class: 'wall__message script' },
    data.hiddenMessage.map((line) =>
      h(
        'p',
        { class: 'wall__line' },
        line.split(/\s+/).filter(Boolean).flatMap((word, i) => {
          const inner = h('span', { class: 'wall__wi', text: word });
          const outer = h('span', { class: 'wall__w' }, inner);
          wordEls.push({ outer, inner, shown: false, rect: null });
          return i ? [' ', outer] : [outer];
        }),
      ),
    ),
  );

  const pile = h('div', { class: 'wall__pile', role: 'group', 'aria-label': 'A pile of photos. Drag them aside, or focus one and use the arrow keys.' }, message);

  const cards = photos.map((photo, i) => {
    const polaroid = createPolaroid(photo, { sizes: '(max-width: 720px) 42vw, 210px' });
    const lift = h('div', { class: 'wall__lift' }, polaroid);
    const el = h(
      'div',
      {
        class: 'wall__card',
        tabindex: '0',
        'aria-label': `Photo: ${photo.caption || photo.alt}. Use arrow keys to move it.`,
        style: { zIndex: String(i + 1) },
      },
      lift,
    );
    pile.append(el);
    return { el, lift, tilt: 0, base: null, drag: null, moved: false };
  });

  const progressText = h('span', { class: 'wall__count' });
  const dots = h('span', { class: 'wall__dots', 'aria-hidden': 'true' }, cards.map(() => h('i')));
  const progress = h('p', { class: 'wall__progress', 'aria-live': 'polite' }, dots, progressText);
  const doneText = h('p', { class: 'wall__done-text script', text: data.completeMessage });
  const shuffleBtn = h('button', { class: 'link-btn wall__shuffle', type: 'button', text: shuffleLabel });
  const done = h('div', { class: 'wall__done', hidden: true, 'aria-live': 'polite' }, doneText, shuffleBtn);
  const status = h('div', { class: 'wall__status' }, progress, done);

  root.append(pile, status);

  /* ───────────── Layout ───────────── */
  let mobile = isMobile();
  function applyLayout() {
    const layout = mobile ? LAYOUT_MOBILE : LAYOUT_DESKTOP;
    cards.forEach((c, i) => {
      const [x, y, tilt] = layout[i % layout.length];
      c.el.style.setProperty('--px', x);
      c.el.style.setProperty('--py', y);
      c.tilt = tilt;
      c.homeTilt = tilt;
    });
  }
  applyLayout();
  cards.forEach((c) => utils.set(c.lift, { rotate: c.tilt }));

  /* ───────────── Geometry cache (pile-relative, read only on resize) ───────────── */
  let msgRect = null;
  let measured = false;
  function measure() {
    const p = pile.getBoundingClientRect();
    if (!p.width) return;
    cards.forEach((c) => {
      const r = c.el.getBoundingClientRect();
      const dx = c.drag ? c.drag.x : 0;
      const dy = c.drag ? c.drag.y : 0;
      c.base = { l: r.left - p.left - dx, t: r.top - p.top - dy, w: r.width, h: r.height };
    });
    let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
    wordEls.forEach((w) => {
      const r = w.outer.getBoundingClientRect();
      w.rect = { l: r.left - p.left, t: r.top - p.top, w: r.width, h: r.height };
      l = Math.min(l, w.rect.l); t = Math.min(t, w.rect.t);
      rr = Math.max(rr, w.rect.l + w.rect.w); b = Math.max(b, w.rect.t + w.rect.h);
    });
    msgRect = { l, t, w: rr - l, h: b - t };
    measured = true;
  }

  // Card's current rect from cached base + draggable offset (no DOM reads).
  const cardRect = (c) => {
    const inset = c.base.w * 0.04; // rotated corners: shrink a touch
    return {
      l: c.base.l + (c.drag ? c.drag.x : 0) + inset,
      t: c.base.t + (c.drag ? c.drag.y : 0) + inset,
      w: c.base.w - inset * 2,
      h: c.base.h - inset * 2,
    };
  };
  const overlap = (a, b) => {
    const w = Math.min(a.l + a.w, b.l + b.w) - Math.max(a.l, b.l);
    const hh = Math.min(a.t + a.h, b.t + b.h) - Math.max(a.t, b.t);
    return w > 0 && hh > 0 ? w * hh : 0;
  };

  /* ───────────── Reveal logic ───────────── */
  let entered = reducedMotion;
  let complete = false;
  let shuffling = false;

  function showWords(list) {
    if (!list.length) return;
    list.forEach((w) => (w.shown = true));
    const targets = list.map((w) => w.inner);
    if (reducedMotion) {
      animate(targets, { opacity: 1, duration: 200, ease: 'linear' });
      return;
    }
    animate(targets, {
      opacity: { to: 1, duration: 380, ease: 'outQuad' },
      y: { from: 16, to: 0 },
      rotate: { from: () => utils.random(-8, 8, 1), to: 0 },
      scale: { from: 0.7, to: 1 },
      duration: 700,
      delay: stagger(55),
      ease: 'outBack(2)',
    });
  }

  function hideWords() {
    const shown = wordEls.filter((w) => w.shown);
    shown.forEach((w) => (w.shown = false));
    if (!shown.length) return;
    animate(shown.map((w) => w.inner), {
      opacity: 0,
      duration: reducedMotion ? 120 : 360,
      delay: reducedMotion ? 0 : stagger(18, { reversed: true }),
      ease: 'outQuad',
    });
  }

  function evaluate() {
    if (!measured || !msgRect || shuffling || !entered) return;
    const rects = cards.map(cardRect);

    // 1. moved = dragged at least ~half a card away from its pile position.
    //    (Independent of message length, so short/long secrets behave the same.)
    let moved = 0;
    cards.forEach((c) => {
      const dist = Math.hypot(c.drag ? c.drag.x : 0, c.drag ? c.drag.y : 0);
      c.moved = dist > c.base.w * 0.5;
      if (c.moved) moved++;
    });

    // 2. uncovered words
    const fresh = [];
    wordEls.forEach((w) => {
      if (w.shown) return;
      const area = w.rect.w * w.rect.h || 1;
      const covered = rects.some((r) => overlap(w.rect, r) / area > WORD_COVER);
      if (!covered) fresh.push(w);
    });
    showWords(fresh);

    setProgress(moved);
    if (!complete && moved >= needed) finish();
  }

  let rafId = 0;
  const scheduleEvaluate = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      evaluate();
    });
  };

  let lastMoved = -1;
  function setProgress(moved) {
    if (moved === lastMoved) return;
    lastMoved = moved;
    progressText.textContent = `${moved} / ${total} ${movedLabel}`;
    [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i < moved));
  }
  setProgress(0);

  function finish() {
    complete = true;
    showWords(wordEls.filter((w) => !w.shown));
    root.classList.add('is-complete');
    done.hidden = false;
    progress.hidden = true;
    const p = pile.getBoundingClientRect();
    const x = p.left + msgRect.l + msgRect.w / 2;
    const y = p.top + msgRect.t + msgRect.h / 2;
    burst({ x, y, count: 60, hearts: true, power: 0.8 });
    if (!reducedMotion) {
      animate(doneText, { opacity: [0, 1], y: [12, 0], scale: [0.85, 1], duration: 700, ease: 'outBack(2)' });
      animate(shuffleBtn, { opacity: [0, 1], duration: 500, delay: 400, ease: 'outQuad' });
      animate(message, { scale: [1, 1.04, 1], duration: 900, ease: 'inOutSine' });
    }
  }

  /* ───────────── Draggables ───────────── */
  let topZ = total + 1;
  const raise = (c) => {
    topZ += 1;
    c.el.style.zIndex = String(topZ);
  };

  function grab(c) {
    raise(c);
    c.el.classList.add('is-grabbed');
    if (reducedMotion) return;
    animate(c.lift, { scale: 1.07, rotate: c.tilt * 0.35, duration: 260, ease: 'outQuad' });
  }
  function release(c) {
    c.el.classList.remove('is-grabbed');
    c.tilt = utils.random(-9, 9, 1);
    if (reducedMotion) {
      utils.set(c.lift, { scale: 1, rotate: c.tilt });
      return;
    }
    animate(c.lift, { scale: 1, rotate: c.tilt, ease: spring({ bounce: 0.45, duration: 550 }) });
  }

  cards.forEach((c) => {
    c.drag = createDraggable(c.el, {
      container: pile,
      containerFriction: 0.85,
      releaseContainerFriction: 0.6,
      releaseStiffness: 70,
      releaseDamping: 14,
      velocityMultiplier: reducedMotion ? 0.4 : 1,
      dragThreshold: { mouse: 3, touch: 6 },
      cursor: { onHover: 'grab', onGrab: 'grabbing' },
      onGrab: () => grab(c),
      onDrag: scheduleEvaluate,
      onRelease: () => release(c),
      onSettle: scheduleEvaluate,
      onAfterResize: () => {
        measure();
        scheduleEvaluate();
      },
    });
  });

  // Keyboard: arrow keys nudge the focused card.
  cards.forEach((c) => {
    c.el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 80 : 32;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!dir) return;
      e.preventDefault();
      raise(c);
      const d = c.drag;
      const [bt, br, bb, bl] = d.containerBounds;
      const nx = utils.clamp(d.x + dir[0] * step, bl, br);
      const ny = utils.clamp(d.y + dir[1] * step, bt, bb);
      const dur = reducedMotion ? 0 : 220;
      d.animate[d.xProp](nx, dur, 'outQuad');
      d.animate[d.yProp](ny, dur, 'outQuad');
      setTimeout(scheduleEvaluate, dur + 20);
    });
  });

  /* ───────────── Shuffle back ───────────── */
  function shuffleBack({ instant = false } = {}) {
    shuffling = true;
    complete = false;
    root.classList.remove('is-complete');
    done.hidden = true;
    progress.hidden = false;
    hideWords();
    const quick = instant || reducedMotion;
    const order = cards.map((c, i) => i);
    order.forEach((i, k) => {
      const c = cards[i];
      c.tilt = c.homeTilt;
      c.el.style.zIndex = String(i + 1);
      const d = c.drag;
      if (quick) {
        d.stop();
        d.setX(0, true);
        d.setY(0, true);
        utils.set(c.lift, { rotate: c.tilt, scale: 1 });
        return;
      }
      const delay = k * 70;
      setTimeout(() => {
        d.stop();
        d.animate[d.xProp](0, 850, 'inOutCubic');
        d.animate[d.yProp](0, 850, 'inOutCubic');
      }, delay);
      animate(c.lift, {
        rotate: c.tilt,
        scale: [{ to: 1.05, duration: 300 }, { to: 1, duration: 550 }],
        delay,
        ease: 'inOutQuad',
      });
    });
    topZ = total + 1;
    const wait = quick ? 30 : total * 70 + 900;
    setTimeout(() => {
      shuffling = false;
      measure();
      evaluate();
    }, wait);
  }
  shuffleBtn.addEventListener('click', (e) => {
    pop(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
    shuffleBack();
  });

  /* ───────────── Responsive: re-layout on breakpoint change ───────────── */
  const mq = window.matchMedia('(max-width: 720px)');
  const onBreakpoint = () => {
    const next = mq.matches;
    if (next === mobile) return;
    mobile = next;
    applyLayout();
    // Positions changed → bring everything home gracefully, then re-measure.
    requestAnimationFrame(() => {
      cards.forEach((c) => c.drag.refresh());
      shuffleBack({ instant: true });
    });
  };
  mq.addEventListener?.('change', onBreakpoint);

  // Re-measure when the pile or fonts change size.
  const ro = new ResizeObserver(() => {
    measure();
    scheduleEvaluate();
  });
  ro.observe(pile);
  document.fonts?.ready.then(() => {
    measure();
    scheduleEvaluate();
  });

  /* ───────────── Entrance: cards drop onto the pile ───────────── */
  if (reducedMotion) {
    requestAnimationFrame(() => {
      measure();
      evaluate();
    });
    return;
  }

  utils.set(cards.map((c) => c.lift), { opacity: 0 });

  onEnter(
    pile,
    () => {
      const lifts = cards.map((c) => c.lift);
      animate(lifts, {
        opacity: { to: 1, duration: 180, ease: 'linear' },
        y: { from: () => -utils.random(260, 440), to: 0, ease: 'outBounce', duration: 900 },
        rotate: { from: (el, i) => cards[i].tilt + utils.random(-35, 35), to: (el, i) => cards[i].tilt, duration: 900, ease: 'outBack(1.4)' },
        scale: { from: 1.18, to: 1, duration: 700, ease: 'outQuad' },
        delay: stagger(110),
        onComplete: () => {
          entered = true;
          measure();
          evaluate();
        },
      });
    },
    { threshold: 0.2 },
  );
}
