# Interactions

What she can do in each section, which anime.js v5 features drive it, and what changes under
`prefers-reduced-motion: reduce`. All imports come from `animejs`, for example `import { animate, createDraggable } from 'animejs'`.
Section owners: keep this file in sync if your implementation changes.

## Intro: envelope gate

| Interaction | anime.js |
|---|---|
| Envelope idles with a gentle bob and a pulsing "Tap to open" | `animate` with `loop`/`alternate` |
| Tap → flap opens, letter slides up, gate fades out, page unlocks | `createTimeline` |
| Starts the song (the tap is the gesture browsers require) and fires `card:open` | n/a |

Reduced motion: no idle loop. The tap fades the gate straight out.

## Hero (photos 01–04)

| Interaction | anime.js |
|---|---|
| "Happy Birthday, Sakshi!" animates in letter by letter | `splitText` + `stagger` in a `createTimeline` |
| Candles flicker on the illustrated cake | `animate` loops with `utils.random` per flame |
| 4 taped polaroids float and drift with pointer/tilt parallax | `animate` (float loop) + `createAnimatable` (parallax) |
| Tap a polaroid → it lifts, straightens and scales up; tap again to drop | `animate` with `spring` / `createSpring` |
| Stickers wiggle and pop on tap | `animate` |
| Music player: play/pause, seek, restart, equaliser bars | `animate` loops on bars, paused with the audio |

Reduced motion: the title appears whole, no float or parallax, flames are static, and the equaliser is still.
Tap-to-lift and the player work as normal.

## 01 Memory wall (photos 05–12)

| Interaction | anime.js |
|---|---|
| Drag polaroids around (touch and mouse), fling with release velocity, kept inside the wall; grabbed card jumps to the top | `createDraggable` (`container`, `containerFriction`, `releaseStiffness`/`releaseDamping`, `onGrab`/`onSettle`) |
| Message words fade in as they become uncovered; "N / 8 moved" counter (a card counts as moved once dragged ≥ half its width from its pile spot) | `onDrag` / `onSettle` + `stagger` |
| 6 of 8 moved → heart burst + `wall.completeMessage` + "Shuffle back" | `burst({ hearts: true })`, draggable `animate` back home |
| "Shuffle back" returns every photo to the pile | `animate` + `stagger` |

Reduced motion: dragging still works, with no fling or inertia. The heart burst is capped at 16 pieces.

## 02 Wish cards (photos 13–15)

| Interaction | anime.js |
|---|---|
| Cards drift in on scroll | `onEnter` → `animate` + `stagger` |
| Tap → 3D flip (`rotateY` 0→180) to reveal the wish; tap again to flip back | `animate` with `spring` |
| All 3 revealed → confetti | `burst()` |

Reduced motion: the flip becomes an instant swap or crossfade, and confetti is reduced.

## 03 Letter

| Interaction | anime.js |
|---|---|
| Words fade and rise in as she scrolls, tied to scroll position | `splitText` (words) + `onScroll` (`sync`) |
| Signature "Aryan" hand-draws itself | `svg.createDrawable` (`draw: '0 0' → '0 1'`) |

Reduced motion: the full letter and signature show immediately.

## 04 Finale

| Interaction | anime.js |
|---|---|
| Clothesline of photos 01–15 sways and scrolls as a marquee; swipe or drag to scrub and throw | `createTimer` loop + custom pointer handler (seamless wrap) |
| Big cake with flickering candles | `createCake({ size: 'lg' })` |
| "Make a wish" → flames out one by one, smoke curls, confetti | `createTimeline` + `stagger`, `burst()` |
| Or blow into the mic: a volume threshold triggers the same sequence | Web Audio `AnalyserNode`. Needs HTTPS or localhost |
| `finale.afterMessage` appears, then "Light the candles again" → relight | `animate`, fires `card:wish` / `card:relight` |

Reduced motion: the marquee is static but still swipeable, there's no sway, and flames go out with a fade and no smoke.
The mic and button work the same.

## Global

| Interaction | anime.js |
|---|---|
| Tap anywhere (outside controls) → small floating heart | `pop(x, y)` |
| Scroll progress bar along the top | `onScroll` or rAF, `scaleX` |
| Floating mute button toggles the song | `player.toggle()` |

Reduced motion: hearts pop without drift, and the progress bar still tracks.
