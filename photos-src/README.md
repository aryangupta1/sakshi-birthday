# photos-src — your original photos

Drop originals here, named by **slot number**, then run `npm run photos`.

- Names: `01.jpg` … `16.jpg` (unpadded `1.jpg` works too).
- Formats: `.heic .heif .jpg .jpeg .png .webp .avif`. iPhone HEIC is converted
  automatically with macOS `sips` (on other OSes, export as JPEG first).
- Size: at least **1400px** on the long edge. Bigger is fine; the script shrinks them.
- Framing: every slot is shown **square**. Set the crop per slot in `crops.json` (kept in git):
  `{ "03": { "x": 0.5, "y": 0.35, "size": 0.9 } }` — x/y = centre of the square as a fraction of
  width/height, size = square side as a fraction of the shorter edge. No entry → smart crop.
- Files in this folder are git-ignored (originals are large and can contain GPS data).
  Only the optimised, metadata-free copies in `public/photos/` get committed.

| Slot | Where it appears | Orientation tip |
|---|---|---|
| 01–04 | Hero — floating taped polaroids around the cake (01 is also the link-preview image) | Any; centre faces |
| 05–12 | 01 Memory wall — the draggable polaroids | Any; centre faces |
| 13–15 | 02 Wish cards — front of each flip card | Portrait or square works best |
| 16 | Music player album cover | Square |
| 01–15 | 04 Finale — clothesline marquee (reuses the above) | — |

Captions live in `src/content.js` — see [docs/CONTENT.md](../docs/CONTENT.md).
