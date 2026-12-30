/**
 * Music player — one shared <audio> for the whole card.
 *
 *   player.play()   → Promise<boolean> (never rejects; false if blocked / missing file)
 *   player.pause(), player.toggle()
 *   player.playing  → boolean
 *   player.missing  → true if the mp3 failed to load
 *   player.subscribe(fn) → unsubscribe; fn({ playing, missing }) on every state change
 *
 *   createPlayer(song) → the glassy pill UI (HTMLElement)
 */
import { animate, utils } from 'animejs';
import { content } from '../content.js';
import { createPhoto } from '../lib/photo.js';
import { reducedMotion, h } from '../lib/motion.js';
import './player.css';

let audio = null;
let missing = false;
let resumeOnVisible = false;
const listeners = new Set();

const emit = () => {
  const state = { playing: player.playing, missing };
  listeners.forEach((fn) => {
    try { fn(state); } catch (err) { console.error('[player] listener', err); }
  });
};

function ensureAudio(song = content.song) {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = 'metadata';
  audio.loop = true;
  audio.setAttribute('aria-hidden', 'true');
  audio.addEventListener('error', () => { missing = true; emit(); });
  audio.addEventListener('loadedmetadata', () => { missing = false; emit(); });
  audio.addEventListener('play', emit);
  audio.addEventListener('pause', emit);
  audio.addEventListener('ended', emit);
  if (song?.src) audio.src = song.src;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeOnVisible = player.playing;
      if (resumeOnVisible) audio.pause();
    } else if (resumeOnVisible) {
      resumeOnVisible = false;
      player.play();
    }
  });
  return audio;
}

export const player = {
  /** Must be called synchronously inside a user gesture the first time (autoplay policy). */
  play() {
    const a = ensureAudio();
    if (missing) return Promise.resolve(false);
    try {
      const p = a.play();
      if (p && typeof p.then === 'function') {
        return p.then(() => true).catch((err) => {
          if (err?.name !== 'AbortError') console.info('[player] play blocked:', err?.name || err);
          emit();
          return false;
        });
      }
      return Promise.resolve(true);
    } catch (err) {
      return Promise.resolve(false);
    }
  },
  pause() {
    resumeOnVisible = false;
    if (audio) audio.pause();
  },
  toggle() {
    return player.playing ? (player.pause(), Promise.resolve(false)) : player.play();
  },
  get playing() {
    return !!audio && !audio.paused && !audio.ended;
  },
  get missing() {
    return missing;
  },
  /** @param {(state: {playing: boolean, missing: boolean}) => void} fn */
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

/* ───────────────────────── UI ───────────────────────── */

const fmt = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

const svg = (inner, cls = '') =>
  `<span class="player__ico ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" focusable="false">${inner}</svg></span>`;

const ICON_PLAY = '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/>';
const ICON_PAUSE = '<rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor"/>';
const ICON_PREV = '<rect x="5" y="5.5" width="2.6" height="13" rx="1" fill="currentColor"/><path d="M19 6.4v11.2a.9.9 0 0 1-1.4.75l-8.4-5.6a.9.9 0 0 1 0-1.5l8.4-5.6A.9.9 0 0 1 19 6.4Z" fill="currentColor"/>';
const ICON_NEXT = '<path d="M4.5 6.4v11.2a.9.9 0 0 0 1.4.75L12 14.2v3.4a.9.9 0 0 0 1.4.75l7.6-5.6a.9.9 0 0 0 0-1.5l-7.6-5.6A.9.9 0 0 0 12 6.4v3.4L5.9 5.65a.9.9 0 0 0-1.4.75Z" fill="currentColor"/>';

const SKIP = 15;

/**
 * @param {{ src: string, title: string, artist: string, cover: object }} song
 * @returns {HTMLElement}
 */
export function createPlayer(song = content.song) {
  const a = ensureAudio(song);

  const cover = createPhoto(song.cover, { sizes: '64px', className: 'player__cover-img' });
  const titleEl = h('p', { class: 'player__title', text: song.title });
  const artistEl = h('p', { class: 'player__artist', text: song.artist });

  const bars = [0, 1, 2, 3].map(() => h('i', { class: 'player__eq-bar' }));
  const eq = h('span', { class: 'player__eq', 'aria-hidden': 'true' }, bars);

  const btn = (cls, label, icon) => {
    const b = h('button', { type: 'button', class: `player__btn ${cls}`, 'aria-label': label });
    b.innerHTML = icon;
    return b;
  };
  const prevBtn = btn('player__btn--prev', 'Restart song', svg(ICON_PREV));
  const nextBtn = btn('player__btn--next', `Skip ahead ${SKIP} seconds`, svg(ICON_NEXT));
  const playBtn = btn('player__btn--play', 'Play song', svg(ICON_PLAY, 'player__icon player__icon--play') + svg(ICON_PAUSE, 'player__icon player__icon--pause'));
  const iconPlay = playBtn.querySelector('.player__icon--play');
  const iconPause = playBtn.querySelector('.player__icon--pause');

  const fill = h('span', { class: 'player__fill' });
  const thumb = h('span', { class: 'player__thumb' });
  const track = h('span', { class: 'player__track' }, fill, thumb);
  const slider = h(
    'div',
    {
      class: 'player__progress',
      role: 'slider',
      tabindex: '0',
      'aria-label': 'Song position',
      'aria-valuemin': '0',
      'aria-valuemax': '0',
      'aria-valuenow': '0',
      'aria-valuetext': '0:00',
      'data-no-pop': '',
    },
    track,
  );
  const curEl = h('span', { class: 'player__time player__time--cur', text: '0:00' });
  const durEl = h('span', { class: 'player__time player__time--dur', text: '0:00' });

  const el = h(
    'div',
    { class: 'player', 'data-no-pop': '', role: 'group', 'aria-label': 'Music player' },
    h('div', { class: 'player__cover' }, cover, eq),
    h('div', { class: 'player__meta' }, titleEl, artistEl),
    h('div', { class: 'player__controls' }, prevBtn, playBtn, nextBtn),
    h('div', { class: 'player__bar' }, curEl, slider, durEl),
  );

  /* ── equaliser ── */
  const eqAnims = reducedMotion
    ? []
    : bars.map((bar, i) =>
        animate(bar, {
          scaleY: [0.25, utils.random(0.65, 1, 2), 0.35, utils.random(0.55, 0.95, 2), 0.25],
          duration: utils.random(900, 1400),
          delay: i * 90,
          loop: true,
          ease: 'inOutSine',
          autoplay: false,
        }),
      );

  /* ── progress ── */
  let dragging = false;
  const duration = () => (Number.isFinite(a.duration) ? a.duration : 0);
  const render = (time = a.currentTime) => {
    const d = duration();
    const pct = d ? Math.min(1, Math.max(0, time / d)) : 0;
    fill.style.transform = `scaleX(${pct})`;
    thumb.style.left = `${pct * 100}%`;
    curEl.textContent = fmt(time);
    durEl.textContent = fmt(d);
    slider.setAttribute('aria-valuemax', String(Math.round(d)));
    slider.setAttribute('aria-valuenow', String(Math.round(time)));
    slider.setAttribute('aria-valuetext', `${fmt(time)} of ${fmt(d)}`);
  };
  const seek = (t) => {
    const d = duration();
    if (!d) return;
    a.currentTime = Math.min(Math.max(0, t), Math.max(0, d - 0.25));
    render(a.currentTime);
  };
  const timeFromPointer = (e) => {
    const r = track.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * duration();
  };

  a.addEventListener('timeupdate', () => { if (!dragging) render(); });
  a.addEventListener('loadedmetadata', () => render());
  a.addEventListener('durationchange', () => render());

  slider.addEventListener('pointerdown', (e) => {
    if (!duration()) return;
    dragging = true;
    slider.setPointerCapture?.(e.pointerId);
    el.classList.add('is-dragging');
    render(timeFromPointer(e));
  });
  slider.addEventListener('pointermove', (e) => {
    if (dragging) render(Math.max(0, Math.min(duration(), timeFromPointer(e))));
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('is-dragging');
    seek(timeFromPointer(e));
  };
  slider.addEventListener('pointerup', endDrag);
  slider.addEventListener('pointercancel', () => { dragging = false; el.classList.remove('is-dragging'); render(); });
  slider.addEventListener('keydown', (e) => {
    const t = a.currentTime;
    const map = {
      ArrowRight: t + 5, ArrowUp: t + 5, ArrowLeft: t - 5, ArrowDown: t - 5,
      PageUp: t + SKIP, PageDown: t - SKIP, Home: 0, End: duration(),
    };
    if (e.key in map) {
      e.preventDefault();
      seek(map[e.key]);
    }
  });

  /* ── buttons ── */
  const press = (b) => {
    if (reducedMotion) return;
    animate(b, { scale: [0.86, 1], duration: 500, ease: 'outElastic(1, .5)' });
  };
  playBtn.addEventListener('click', () => { press(playBtn); player.toggle(); });
  prevBtn.addEventListener('click', () => {
    press(prevBtn);
    seek(0);
    if (!player.playing) player.play();
  });
  nextBtn.addEventListener('click', () => {
    press(nextBtn);
    const d = duration();
    if (!d) return;
    seek(a.currentTime + SKIP >= d - 0.5 ? 0 : a.currentTime + SKIP);
  });

  /* ── state ── */
  let shownPlaying = null;
  const sync = ({ playing, missing: isMissing }) => {
    el.classList.toggle('is-playing', playing);
    el.classList.toggle('is-missing', isMissing);
    // Live site: no song yet → hide the player rather than show a setup hint.
    if (import.meta.env.PROD) el.hidden = isMissing;
    titleEl.textContent = isMissing ? 'Add song.mp3' : song.title;
    artistEl.textContent = isMissing ? song.src : song.artist;
    playBtn.disabled = isMissing;
    prevBtn.disabled = isMissing;
    nextBtn.disabled = isMissing;
    playBtn.setAttribute('aria-label', playing ? 'Pause song' : 'Play song');
    playBtn.setAttribute('aria-pressed', String(playing));

    eqAnims.forEach((an) => (playing ? an.play() : an.pause()));

    if (shownPlaying === playing) return;
    const first = shownPlaying === null;
    shownPlaying = playing;
    const show = playing ? iconPause : iconPlay;
    const hide = playing ? iconPlay : iconPause;
    if (first || reducedMotion) {
      utils.set(show, { opacity: 1, scale: 1, rotate: 0 });
      utils.set(hide, { opacity: 0, scale: 0.4, rotate: 0 });
      return;
    }
    animate(hide, { opacity: 0, scale: 0.4, rotate: playing ? -90 : 90, duration: 220, ease: 'inQuad' });
    animate(show, { opacity: [0, 1], scale: [0.4, 1], rotate: [playing ? 90 : -90, 0], duration: 520, delay: 80, ease: 'outBack(1.8)' });
  };
  player.subscribe(sync);
  sync({ playing: player.playing, missing });
  render();

  return el;
}
