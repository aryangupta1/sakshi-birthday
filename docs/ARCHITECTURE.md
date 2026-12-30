# Architecture

A static, single-page Vite app with no framework. Each section is a module that renders into its own
`<section>` shell in `index.html`, reads its data from `src/content.js`, and talks to the other sections
only through `window` events. anime.js v5 handles all animation.

## Files

| Path | Purpose |
|---|---|
| `index.html` | Meta tags (OG, noindex, favicon) and empty section shells: `#intro`, `#hero`, `#wall`, `#wishes`, `#letter`, `#finale`. Preloads the song. |
| `src/main.js` | Imports fonts + `base.css`, calls each section's `init(root, content)` in order, then `fx/global.js`. Every mount is wrapped in `try/catch`, so one broken section can't blank the card. |
| `src/content.js` | **All copy, photo slots and the song.** The only file a non-developer edits. Exports `content` and `allPhotos` (slots 01–15 in order). |
| `src/sections/intro.js` | Envelope gate. Dispatches `card:open`. |
| `src/sections/hero.js` | Title, cake, floating polaroids 01–04, stickers, music player. |
| `src/sections/wall.js` | Draggable memory wall (05–12) over the hidden message. |
| `src/sections/wishes.js` | Three 3D flip cards (13–15). |
| `src/sections/letter.js` | Scroll-revealed letter + self-drawing signature. |
| `src/sections/finale.js` | Clothesline marquee, big cake, wish button + mic blow detection. Dispatches `card:wish` / `card:relight`. |
| `src/components/cake.js` | Illustrated cake with candles (used by hero + finale). |
| `src/components/player.js` | Audio singleton + glassy player UI. |
| `src/components/sticker.js` | Scrapbook stickers. |
| `src/fx/global.js` | Page-wide effects: tap-anywhere hearts, scroll progress bar, floating mute button. |
| `src/lib/photo.js` | `createPhoto`, `createPolaroid`. |
| `src/lib/motion.js` | `reducedMotion`, `isTouch`, `isMobile`, `onEnter`, `h`, `sectionHeader`. |
| `src/lib/confetti.js` | `burst`, `pop`. |
| `src/styles/base.css` | Design tokens, reset, shared components (polaroid, tape, photo placeholder, sticker, section head). Section-specific styles live next to their section. |
| `scripts/optimize-photos.mjs` | `npm run photos`: originals → WebP + `og.jpg`. |
| `public/` | Served as-is: `photos/`, `audio/`, `favicon.svg`, `og.jpg`. |

## Mount flow

```
index.html → src/main.js
  ├─ fonts + base.css
  ├─ intro.init(#intro)    body has .is-locked (no scroll) until opened
  ├─ hero.init(#hero)      builds DOM, waits for card:open to play its entrance
  ├─ wall / wishes / letter / finale .init(...)   build DOM, animate on scroll via onEnter()
  └─ globalFx(content)
```

Every `init(root, content)` is synchronous: it builds DOM and binds listeners. Anything heavy, such as
autoplaying timelines or the mic, starts later, on a user event or when the section scrolls into view.

## Window events

| Event | Fired by | When | Listeners |
|---|---|---|---|
| `card:open` | intro | Envelope tapped. This is a user gesture, so `player.play()` is allowed here. Removes `body.is-locked`. | hero (entrance), player, global fx |
| `card:wish` | finale | All candles out (button or mic) | global fx / any section that wants to celebrate |
| `card:relight` | finale | "Light the candles again" | finale cake, anything that reset on `card:wish` |

```js
window.dispatchEvent(new CustomEvent('card:open'));
window.addEventListener('card:wish', () => { /* … */ });
```

## Shared helpers

**Photos** (`src/lib/photo.js`)
- `createPhoto(photo, { sizes, eager, className })` returns `<div class="photo">` with a `srcset` of
  `/photos/NN-640.webp 640w, /photos/NN.webp 1400w`. On a load error it becomes a labelled placeholder
  (`.photo--placeholder`, `data-label="Photo NN"`). Adds `.photo--loaded` on load.
- `createPolaroid(photo, { tape, caption, sizes, eager, tilt })` returns `<figure class="polaroid">` with
  the paper frame, optional tape and a handwritten caption. `tilt` sets `--tilt`.

**Stickers** (`src/components/sticker.js`)
- `createSticker({ text, variant }, style)` takes a variant of `burst | bubble | ticket | note`. You position it
  yourself through `style` (absolute positioning, `--rot` for rotation). It wiggles when tapped.

**Confetti** (`src/lib/confetti.js`)
- `burst({ x, y, count, spread, power, hearts })` returns a `Promise` that resolves when every piece has landed.
  The pieces go into a shared fixed `.fx-layer`. Under reduced motion it caps out at 16 pieces.
- `pop(x, y, glyph = '♥')` makes a small floating glyph for tap feedback.

**Motion** (`src/lib/motion.js`)
- `reducedMotion` (boolean, read once), `isTouch`, `isMobile()`.
- `onEnter(el, cb, ioOpts)` runs `cb` once when `el` scrolls into view. It returns a disconnect function.
- `h(tag, attrs, ...children)` is a tiny DOM builder. It supports `class`, `text`, `html`, a `style` object and `onX` listeners.
- `sectionHeader({ kicker, title, hint }, { dark })` builds the standard section header.

## Component contracts

**Cake** (`src/components/cake.js`)

```js
const cake = createCake({ candles: 5, size: 'md' | 'lg', onAllOut: () => {} });
cake.el          // HTMLElement to append
cake.isLit       // boolean
await cake.blowOut()   // flames out → smoke; calls onAllOut once all are out
await cake.relight()   // flames back on
```

**Player** (`src/components/player.js`)

```js
import { player, createPlayer } from './components/player.js';
player.play()    // Promise. Call from a user gesture (card:open) or it may be rejected.
player.pause()
player.toggle()
player.playing   // boolean getter
hero.append(createPlayer(content.song)); // UI: cover, title/artist, play/pause, seek, restart, equaliser
```

There is exactly one `<audio>` element. The mute button in `fx/global.js` and the hero player both drive the same singleton.

## Design tokens

Defined on `:root` in `src/styles/base.css`. Use the variables and never hard-code hex values.

| Token | Value | Use |
|---|---|---|
| `--cream` | `#f7f0e5` | Page background |
| `--plum` | `#693649` | Primary text |
| `--rose` | `#91445e` | Accent text |
| `--pink` | `#e9c6d2` | Buttons, card backs |
| `--pink-soft` | `#efd9dc` | Wall background |
| `--beige` | `#efe9de` | Letter background |
| `--paper` | `#fffdf8` | Polaroid paper |
| `--night` / `--night-2` | `#251d2b` / `#2f2536` | Finale background |
| `--light` | `#fff1dc` | Text on dark |
| `--sage`, `--butter`, `--tape`, `--pin`, `--muted` | | Stickers, tape, pins |
| `--font-serif` | Fraunces | Headlines |
| `--font-script` | Caveat | Captions, hints, signature |
| `--font-sans` | DM Sans | Body/UI |
| `--shadow-polaroid`, `--shadow-lift` | | Resting vs lifted/dragged |
| `--radius`, `--gutter`, `--maxw` | `14px`, `clamp(16px,4vw,48px)`, `1200px` | Layout |

## Conventions

- **Reduced motion.** Import `reducedMotion`. When it's true, skip loops, parallax and sway, and jump
  reveals to their end state. Interactions (drag, flip, blow out) must still work.
- **Mobile-first.** Design at 375px wide, then enhance up. Tap targets ≥ 44px. Use `pointer` events,
  not mouse events. Use `touch-action` on draggables so dragging doesn't scroll the page.
- **Transforms and opacity only.** Animate `x/y/scale/rotate/opacity`, never `top/left/width`.
  Set `will-change` only while something is moving.
- **Content-driven.** Sections never hard-code copy. If you need new text, add a field to `content.js`
  and document it in [CONTENT.md](CONTENT.md).
- **Isolated.** A section touches only its own root, plus the shared `.fx-layer` and `window` events.
- **Clean up.** Pause looping animations off-screen (`onEnter` or IntersectionObserver) to save battery.

## Adding a section

1. Add a shell to `index.html`: `<section id="gallery" class="section section--gallery" aria-label="…"></section>`.
2. Create `src/sections/gallery.js` exporting `init(root, content)`. Start with `root.append(sectionHeader(content.gallery))`.
3. Add `gallery: { kicker, title, hint, … }` to `content.js`.
4. Register it in `src/main.js`. The order of the `sections` object is the mount order.
5. Put its CSS in `src/sections/gallery.css`, imported from the module, using the tokens above.
6. Document its fields in [CONTENT.md](CONTENT.md) and its interactions in [INTERACTIONS.md](INTERACTIONS.md).
