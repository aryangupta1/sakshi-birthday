# Happy Birthday, Sakshi

A personalised, scroll-through birthday card for Sakshi, from Aryan. Envelope intro,
floating polaroids, a draggable memory wall with a hidden message, flip-to-reveal
wishes, a hand-signed letter, and a cake whose candles she can blow out — into the mic.

Vite + vanilla JS + [anime.js v5](https://animejs.com). Static site, deployed on Vercel.

## Quick start

```bash
npm i
npm run dev          # prints a Local and a Network URL
```

Open the **Network** URL (e.g. `http://192.168.1.20:5173`) on your phone — same Wi-Fi. It's built mobile-first.

Node 20+ (`.nvmrc` pins 22).

## Personalise it

Everything she sees comes from **one file: [`src/content.js`](src/content.js)**. Full guide: [docs/CONTENT.md](docs/CONTENT.md).

- [ ] Put 16 photos in `photos-src/` as `01.jpg`…`16.jpg` ([slot map](photos-src/README.md)), then `npm run photos`
- [ ] Put the song at `public/audio/song.mp3`; set `song.title` / `song.artist`
- [ ] Write 15 captions, 3 wishes, the 3-line hidden message and the letter
- [ ] Replace every placeholder: `grep -n TODO src/content.js` should print nothing
- [ ] Check it on your phone

Missing photos show a labelled placeholder, so you can fill slots gradually.

## Deploy

Push to GitHub and import in Vercel, or `npx vercel --prod`. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server on your LAN (`--host`) |
| `npm run photos` | Optimise `photos-src/` → `public/photos/` + `public/og.jpg` |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve `dist/` on your LAN |

## Project

```
index.html              section shells + meta tags
src/content.js          ← all text, photo slots, song (edit this)
src/main.js             mounts sections, wires global fx
src/sections/           intro, hero, wall, wishes, letter, finale
src/components/         cake, player, sticker
src/fx/                 page-wide effects (tap hearts, progress bar, mute)
src/lib/                photo, motion, confetti helpers
src/styles/base.css     design tokens + shared styles
scripts/                optimize-photos.mjs
photos-src/             your originals (git-ignored)
public/                 photos/, audio/, favicon.svg, og.jpg
docs/                   CONTENT, ARCHITECTURE, INTERACTIONS, DEPLOYMENT
```

More: [Architecture](docs/ARCHITECTURE.md) · [Interactions](docs/INTERACTIONS.md)
