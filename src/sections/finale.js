import { animate, createTimer, splitText, stagger, utils } from 'animejs';
import { reducedMotion, isTouch, onEnter, h, sectionHeader } from '../lib/motion.js';
import { createPolaroid } from '../lib/photo.js';
import { burst } from '../lib/confetti.js';
import { createCake } from '../components/cake.js';
import { allPhotos } from '../content.js';
import './finale.css';

/**
 * 04 / Make a wish — clothesline marquee, big cake, wish button + mic blow detection.
 * Dispatches `card:wish` (all candles out) and `card:relight` on window.
 * @param {HTMLElement} root  #finale
 * @param {typeof import('../content.js').content} content
 */
export function init(root, content) {
  if (!root) return;
  const c = content.finale;
  // Friendly fallbacks — add these keys to content.finale to customise.
  const copy = {
    micDenied: c.micDenied ?? 'No mic? No problem. Just tap the button ♥',
    micUnsupported: c.micUnsupported ?? 'Your browser can’t hear you here. Tap the button instead ♥',
    micTimeout: c.micTimeout ?? 'I couldn’t hear a blow. Try again, or tap the button ♥',
  };

  /* ───────── starfield ───────── */
  const stars = h('div', { class: 'finale__stars', 'aria-hidden': 'true' });
  for (let i = 0; i < 40; i++) {
    const s = h('i');
    s.style.setProperty('--x', `${utils.random(0, 100, 2)}%`);
    s.style.setProperty('--y', `${utils.random(0, 100, 2)}%`);
    s.style.setProperty('--s', `${utils.random(1, 3, 1)}px`);
    s.style.setProperty('--d', `${utils.random(2.2, 5.5, 2)}s`);
    s.style.setProperty('--delay', `${-utils.random(0, 5, 2)}s`);
    s.style.setProperty('--o', `${utils.random(0.35, 0.9, 2)}`);
    stars.append(s);
  }
  const sky = h('div', { class: 'finale__sky', 'aria-hidden': 'true' });

  /* ───────── clothesline ───────── */
  const line = buildClothesline(allPhotos);

  /* ───────── cake + controls ───────── */
  const status = h('p', { class: 'finale__status', 'aria-live': 'polite' });
  const after = h('p', { class: 'finale__after script', 'aria-hidden': 'true', text: c.afterMessage });
  const btn = h('button', { class: 'btn finale__btn', type: 'button', text: c.button });
  const micLabel = h('span', { class: 'finale__mic-label', text: c.micLabel });
  const meter = h('span', { class: 'finale__meter', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map(() => h('i')));
  const micBtn = h('button', { class: 'link-btn finale__mic', type: 'button' }, meter, micLabel);

  const cake = createCake({ candles: c.candles, size: 'lg', onAllOut: celebrate });

  const stage = h(
    'div',
    { class: 'finale__stage' },
    h('div', { class: 'finale__cake' }, cake.el),
    h('div', { class: 'finale__actions' }, btn, micBtn, status),
    after,
  );

  /* ───────── closing ───────── */
  const closing = h('p', { class: 'finale__closing script', text: c.closing });
  const footer = h('p', { class: 'finale__footer', text: c.footer });

  root.replaceChildren(
    stars,
    sky,
    sectionHeader({ kicker: c.kicker, title: c.title }, { dark: true }),
    line.el,
    stage,
    h('div', { class: 'finale__end' }, closing, footer),
  );

  // pause the starfield when the section is offscreen
  new IntersectionObserver(([e]) => root.classList.toggle('is-offscreen', !e.isIntersecting), {
    rootMargin: '100px 0px',
  }).observe(root);

  /* ───────── wish / relight ───────── */
  let relighting = false;
  btn.addEventListener('click', () => {
    if (relighting) return;
    if (cake.isLit) {
      stopMic();
      cake.blowOut(); // → onAllOut → celebrate()
    } else if (root.classList.contains('is-wished')) {
      relight();
    }
  });

  function celebrate() {
    stopMic();
    btn.textContent = c.relightButton;
    status.textContent = '';
    root.classList.add('is-wished');
    after.removeAttribute('aria-hidden');
    animate(after, reducedMotion ? { opacity: 1, duration: 0 } : { opacity: [0, 1], y: [16, 0], duration: 900, delay: 500, ease: 'outCubic' });
    confettiShow();
    if (!reducedMotion) {
      shootingStar();
      risingHearts();
      shimmer(1600);
    }
    window.dispatchEvent(new CustomEvent('card:wish'));
  }

  async function relight() {
    relighting = true;
    root.classList.remove('is-wished');
    after.setAttribute('aria-hidden', 'true');
    animate(after, { opacity: 0, duration: reducedMotion ? 0 : 300 });
    btn.textContent = c.button;
    window.dispatchEvent(new CustomEvent('card:relight'));
    await cake.relight();
    relighting = false;
  }

  function confettiShow() {
    const cr = cake.el.getBoundingClientRect();
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height * 0.25;
    burst({ x: cx, y: cy, count: 90, power: 1.1 });
    if (reducedMotion) return;
    const spots = [
      [0.18, 0.3],
      [0.82, 0.28],
      [0.35, 0.18],
      [0.65, 0.2],
      [0.5, 0.42],
    ];
    spots.forEach(([fx, fy], i) =>
      setTimeout(() => burst({ x: innerWidth * fx, y: innerHeight * fy, count: 55, power: 0.8, spread: 300 }), 260 + i * 220),
    );
    setTimeout(() => burst({ x: cx, y: cy, count: 26, hearts: true, power: 0.7 }), 1400);
  }

  function shootingStar() {
    const tail = h('i');
    const star = h('span', { class: 'finale__shooting' }, tail);
    sky.append(star);
    const w = root.clientWidth;
    const x0 = w * 0.05;
    const x1 = w * 0.95;
    const y0 = 40;
    const y1 = Math.min(260, root.clientHeight * 0.25);
    tail.style.rotate = `${(Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI}deg`;
    animate(star, {
      x: [x0, x1],
      y: [y0, y1],
      opacity: [{ to: 1, duration: 200 }, { to: 1, duration: 700 }, { to: 0, duration: 400 }],
      duration: 1300,
      delay: 300,
      ease: 'inOutQuad',
      onComplete: () => star.remove(),
    });
  }

  function risingHearts() {
    const sr = root.getBoundingClientRect();
    const cr = cake.el.getBoundingClientRect();
    const baseX = cr.left - sr.left + cr.width / 2;
    const baseY = cr.top - sr.top + cr.height * 0.3;
    for (let i = 0; i < 14; i++) {
      const el = h('span', { class: 'finale__heart', text: utils.randomPick(['♥', '♥', '✦', '♡']) });
      el.style.left = `${baseX}px`;
      el.style.top = `${baseY}px`;
      el.style.setProperty('--hue', utils.randomPick(['#f4b9c8', '#e9c6d2', '#fff1dc', '#f6d58b']));
      sky.append(el);
      const rise = utils.random(260, Math.max(320, baseY - 40));
      const drift = utils.random(-cr.width * 0.7, cr.width * 0.7);
      animate(el, {
        y: [0, -rise],
        x: [{ to: drift * 0.4, ease: 'inOutSine' }, { to: drift, ease: 'inOutSine' }],
        rotate: [utils.random(-20, 20), utils.random(-40, 40)],
        scale: [{ to: utils.random(0.9, 1.5), duration: 400 }, { to: 0.6, duration: 1800 }],
        opacity: [{ to: 1, duration: 300 }, { to: 1, duration: 1200 }, { to: 0, duration: 900 }],
        duration: utils.random(2200, 3200),
        delay: 400 + i * 110,
        ease: 'outSine',
        onComplete: () => el.remove(),
      });
    }
  }

  /* ───────── microphone blow detection ───────── */
  let mic = null; // { stream, ctx, raf, timeout }

  micBtn.addEventListener('click', () => {
    if (mic) {
      stopMic();
      return;
    }
    if (!cake.isLit) return;
    startMic();
  });

  async function startMic() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices?.getUserMedia || !AC) {
      status.textContent = copy.micUnsupported;
      return;
    }
    // create + resume the context inside the click (Safari needs the gesture)
    const ctx = new AC();
    ctx.resume?.();
    const session = { ctx, stream: null, raf: 0, timeout: 0 };
    mic = session;
    micBtn.classList.add('is-listening');
    micBtn.setAttribute('aria-pressed', 'true');
    micLabel.textContent = c.micListening;
    status.textContent = '';

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (err) {
      if (mic === session) stopMic();
      status.textContent = err && err.name === 'NotFoundError' ? copy.micUnsupported : copy.micDenied;
      return;
    }
    if (mic !== session) {
      // cancelled while the permission prompt was open
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    session.stream = stream;

    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    const bars = [...meter.children];
    const barGain = [0.6, 0.85, 1, 0.8, 0.65];

    const started = performance.now();
    let last = started;
    let floor = 0;
    let floorN = 0;
    let above = 0;
    let level = 0;

    const tick = (now) => {
      if (mic !== session) return;
      const dt = Math.min(now - last, 100);
      last = now;
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);

      // first ~400ms: learn the room's noise floor
      if (now - started < 400) {
        floor += rms;
        floorN++;
      }
      const threshold = Math.max(0.07, Math.min(0.3, (floorN ? floor / floorN : 0.01) * 4));

      if (now - started >= 400) {
        if (rms > threshold) above += dt;
        else above = Math.max(0, above - dt * 1.5);
      }

      const target = Math.min(1, rms / threshold);
      level += (target - level) * 0.35;
      bars.forEach((b, i) => {
        b.style.transform = `scaleY(${(0.18 + level * barGain[i] * (0.75 + Math.random() * 0.25)).toFixed(3)})`;
      });

      if (above >= 250) {
        stopMic();
        if (cake.isLit) cake.blowOut();
        return;
      }
      session.raf = requestAnimationFrame(tick);
    };
    session.raf = requestAnimationFrame(tick);
    session.timeout = setTimeout(() => {
      if (mic !== session) return;
      stopMic();
      status.textContent = copy.micTimeout;
    }, 12000);
  }

  function stopMic() {
    if (!mic) return;
    const { stream, ctx, raf, timeout } = mic;
    mic = null;
    cancelAnimationFrame(raf);
    clearTimeout(timeout);
    stream?.getTracks().forEach((t) => t.stop());
    ctx?.close?.().catch(() => {});
    micBtn.classList.remove('is-listening');
    micBtn.removeAttribute('aria-pressed');
    micLabel.textContent = c.micLabel;
    [...meter.children].forEach((b) => (b.style.transform = ''));
  }

  /* ───────── closing line shimmer ───────── */
  let chars = [];
  function shimmer(delay = 0) {
    if (!chars.length) return;
    animate(chars, {
      y: [0, -4, 0],
      scale: [1, 1.14, 1],
      opacity: [1, 0.55, 1],
      duration: 650,
      delay: stagger(32, { start: delay }),
      ease: 'inOutSine',
    });
  }

  if (reducedMotion) {
    root.classList.add('is-static');
  } else {
    chars = splitText(closing, { chars: true }).chars;
    utils.set(chars, { opacity: 0 });
    onEnter(
      closing,
      () => {
        animate(chars, {
          opacity: [0, 1],
          y: [14, 0],
          rotate: () => [utils.random(-14, 14), 0],
          duration: 800,
          delay: stagger(30),
          ease: 'outBack(1.6)',
        }).then(() => shimmer(200));
      },
      { threshold: 0.6 },
    );
    closing.addEventListener('click', () => shimmer());
  }
}

/* ───────────────────────── clothesline ───────────────────────── */
function buildClothesline(photos) {
  const track = h('div', { class: 'clothesline__track' });
  const el = h(
    'div',
    { class: 'clothesline', role: 'region', 'aria-label': 'Photo clothesline. Drag sideways to browse.' },
    h('span', { class: 'clothesline__string', 'aria-hidden': 'true' }),
    track,
  );

  const makeItem = (photo, i, clone) => {
    const pol = createPolaroid(photo, { tape: false, sizes: '(max-width: 640px) 34vw, 170px' });
    const hang = h('div', { class: 'cl-hang' }, h('span', { class: 'cl-peg', 'aria-hidden': 'true' }), pol);
    const item = h('div', { class: 'cl-item', 'aria-hidden': clone ? 'true' : null }, hang);
    item.style.setProperty('--drop', `${(i % 3) * 6}px`);
    return item;
  };

  const set = photos.map((p, i) => makeItem(p, i, false));
  track.append(...set);

  if (reducedMotion) {
    el.classList.add('is-static');
    return { el };
  }

  const clones = photos.map((p, i) => makeItem(p, i, true));
  track.append(...clones);
  const hangs = [...track.querySelectorAll('.cl-hang')];

  /* pendulum sway, staggered */
  const swings = hangs.map((hg, i) =>
    animate(hg, {
      rotate: [utils.random(-3.5, -1.5), utils.random(1.5, 3.5)],
      duration: utils.random(1800, 2600),
      delay: (i % photos.length) * 140,
      loop: true,
      alternate: true,
      ease: 'inOutSine',
      autoplay: false,
    }),
  );

  /* marquee + drag + inertia, all in one ticker */
  let setWidth = 0;
  const measure = () => {
    setWidth = clones[0].offsetLeft - set[0].offsetLeft || track.scrollWidth / 2;
  };
  new ResizeObserver(measure).observe(track);

  const AUTO = -0.045; // px per ms (≈45px/s, leftwards)
  let speedMul = 1;
  let pos = 0;
  let vel = AUTO;
  let dragging = false;
  let lastX = 0;
  let lastT = 0;
  let sway = 0;
  let lastFrame = performance.now();

  const render = () => {
    if (setWidth > 0) pos = utils.wrap(pos, -setWidth, 0);
    track.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;
  };

  const ticker = createTimer({
    autoplay: false,
    onUpdate: () => {
      const now = performance.now();
      const dt = Math.min(now - lastFrame, 64);
      lastFrame = now;
      if (!dragging) {
        const target = AUTO * speedMul;
        // ease velocity back toward the auto-scroll speed (inertia after a throw)
        vel = target + (vel - target) * Math.pow(0.94, dt / 16.67);
        pos += vel * dt;
      }
      // photos lean against the motion a little
      const wantSway = utils.clamp(-(vel - AUTO) * 9, -9, 9);
      sway += (wantSway - sway) * Math.min(1, dt / 120);
      if (Math.abs(sway) < 0.02) sway = 0;
      track.style.setProperty('--sway', `${sway.toFixed(2)}deg`);
      render();
    },
  });

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    lastX = e.clientX;
    lastT = performance.now();
    vel = 0;
    el.classList.add('is-grabbing');
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    const dt = Math.max(1, now - lastT);
    pos += dx;
    vel = vel * 0.6 + (dx / dt) * 0.4;
    lastX = e.clientX;
    lastT = now;
    render();
  });
  const release = (e) => {
    if (!dragging) return;
    dragging = false;
    // a stale pointer (paused before release) shouldn't fling
    if (performance.now() - lastT > 90) vel = AUTO;
    vel = utils.clamp(vel, -3, 3);
    el.classList.remove('is-grabbing');
    el.releasePointerCapture?.(e.pointerId);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
  if (!isTouch) {
    el.addEventListener('pointerenter', () => (speedMul = 0.35));
    el.addEventListener('pointerleave', () => (speedMul = 1));
  }

  /* run only while visible */
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        measure();
        lastFrame = performance.now();
        ticker.play();
        swings.forEach((s) => s.play());
      } else {
        ticker.pause();
        swings.forEach((s) => s.pause());
      }
    },
    { rootMargin: '80px 0px' },
  ).observe(el);

  return { el };
}
