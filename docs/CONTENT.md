# Personalising the card

Everything on the card comes from [`src/content.js`](../src/content.js). You never need to touch
another file. Save it while `npm run dev` is running and the page reloads.

**Done when:** `grep -n TODO src/content.js` prints nothing, `npm run photos` reports 16/16 filled,
and you've scrolled the whole card on your phone.

## 1. Photos

1. Copy originals into `photos-src/` named by slot: `01.jpg` … `16.jpg` (`1.jpg` also works).
   heic / heif / jpg / jpeg / png / webp / avif. iPhone HEIC is converted automatically (macOS `sips`).
2. Run `npm run photos`. It prints a table of filled / missing slots.
3. Re-run any time you add or swap a photo. It overwrites the old output.

Each slot is shown **square**. Crops are set per slot in `photos-src/crops.json`
(`{ "03": { "x": 0.5, "y": 0.35, "size": 0.9 } }`: x/y = centre of the square as a fraction of width/height,
size = side as a fraction of the shorter edge). Slots without an entry get sharp's smart "attention" crop.
Use at least 1400px on the long edge.
The script fixes phone rotation, strips EXIF/GPS, and writes `public/photos/NN.webp` (1400px) and
`NN-640.webp` (640px). Slot 01 also becomes `public/og.jpg`, the link-preview image in iMessage or WhatsApp.
A missing slot shows a soft "Photo NN" placeholder instead of a broken image.

To remove a photo, delete both `public/photos/NN*.webp` files. The script never deletes output.

### Slot map

| Slot | Section | Shown as | Caption field |
|---|---|---|---|
| 01 | Hero | Taped floating polaroid (+ link preview) | `hero.photos[0]` |
| 02 | Hero | Taped floating polaroid | `hero.photos[1]` |
| 03 | Hero | Taped floating polaroid | `hero.photos[2]` |
| 04 | Hero | Taped floating polaroid | `hero.photos[3]` |
| 05–12 | 01 Memory wall | Draggable polaroids covering the hidden message | `wall.photos[0]`–`[7]` |
| 13 | 02 Wishes | Front of flip card 1 | `wishes.cards[0].photo` |
| 14 | 02 Wishes | Front of flip card 2 | `wishes.cards[1].photo` |
| 15 | 02 Wishes | Front of flip card 3 | `wishes.cards[2].photo` |
| 16 | Hero player | Album cover (no caption) | `song.cover` |
| 01–15 | 04 Finale | Clothesline marquee (reuses the captions above) | n/a |

A caption is the second argument to `photo()`. An optional third argument is the alt text for screen readers. It defaults to the caption.

```js
photo(5, 'Our first trip ♥', 'Sakshi laughing on the beach at Bondi'),
```

## 2. Song

1. Save the track as `public/audio/song.mp3`, at 128–192 kbps and under 8 MB. See [public/audio/README.md](../public/audio/README.md).
2. Set `song.title` and `song.artist`.
3. The cover is photo slot 16.

Music starts when she taps the envelope. Browsers need that tap before audio can play.

## 3. Every field

| Field | What it is | Guide |
|---|---|---|
| `to`, `from` | Names used around the card | `'Sakshi'`, `'Aryan'` |
| `intro.kicker` / `name` / `cta` | Envelope gate: "A little something for / Sakshi / Tap to open" | Short |
| `hero.kicker` | Small line above the title | ≤ 40 chars |
| `hero.title` | Big animated headline, drawn in letter by letter | ≤ 28 chars reads best on a phone |
| `hero.subtitle` | Line under the title | ≤ 60 chars |
| `hero.scrollHint` | Nudge at the bottom of the hero | Short |
| `hero.photos` | Slots 01–04 + captions | Captions ≤ 28 chars |
| `hero.stickers` | `{ text, variant }`, where variant is `burst` (pink star), `bubble` (green speech), `ticket` (yellow) or `note` (sticky note) | ≤ 18 chars each |
| `song.src` / `title` / `artist` / `cover` | Music player | Keep `src` as is |
| `wall.kicker` / `title` / `hint` | Section 01 header | Short |
| `wall.hiddenMessage` | **3 strings = 3 lines** revealed as she drags photos away | ≤ 32 chars per line |
| `wall.photos` | Slots 05–12 + captions | Captions ≤ 28 chars |
| `wall.completeMessage` | Shown once the message is uncovered | Short |
| `wall.progressLabel` / `shuffleLabel` | Counter word ("3 / 8 moved") and the reset link | |
| `wall.stickers` | As above | |
| `wishes.kicker` / `title` / `hint` | Section 02 header | Short |
| `wishes.cards[n].photo` | Slots 13–15 + captions | Captions ≤ 28 chars |
| `wishes.cards[n].wish` | Text on the back of the card | **≤ 160 chars** |
| `wishes.stickers` | As above | |
| `letter.kicker` | Section 03 label | |
| `letter.greeting` | "My dearest Sakshi," | |
| `letter.body` | Array, **one string per paragraph** | 2–4 paragraphs, ~40–80 words each |
| `letter.signoff` | "All my love," | |
| `letter.signature` | Hand-drawn signature | One word works best |
| `finale.kicker` / `title` | Section 04 header | |
| `finale.candles` | Number of candles on the big cake | 1–9 |
| `finale.button` / `relightButton` | "Make a wish" / "Light the candles again" | |
| `finale.micLabel` / `micListening` | Mic prompt text | |
| `finale.micDenied` / `micUnsupported` / `micTimeout` | Friendly fallbacks if the mic is blocked, unavailable, or hears nothing | |
| `finale.afterMessage` | Shown after the candles go out | ≤ 60 chars |
| `finale.closing` | Final line of the card | ≤ 80 chars |
| `finale.footer` | Tiny footer | |

## 4. Writing tips

- **Captions** should be ≤ 28 characters so they fit on two handwritten lines. Write a place, a date or an inside joke: "Manly, Feb '25", "the dumpling place".
- **Hidden message** is three short lines that land together, for example "You make every day / feel like a birthday. / I love you." Keep each line short, because longer lines wrap behind the photos.
- **Wishes** are ≤ 160 characters, one idea each. They read best as "May this year…", "I hope you…", "Here's to…".
- **Letter** words fade in as she scrolls, so short paragraphs pace better than one long block. Avoid very long words or URLs.
- Emoji and `♥` work everywhere. Straight quotes inside a string need escaping (`'it\'s'`), or wrap the string in backticks instead.

## 5. Check it on your phone

1. Run `npm run dev` and open the **Network** URL on your phone (same Wi-Fi).
2. Tap the envelope. Music should start.
3. Drag every wall photo, flip every wish, and scroll the letter slowly.
4. Blow out the candles. The button works over LAN. The mic needs HTTPS, so test it with
   `localhost` on your laptop or on the Vercel URL. See [DEPLOYMENT.md](DEPLOYMENT.md#testing-on-your-phone).
5. Look for captions that wrap to three lines, and for faces cropped off by the square frames.
