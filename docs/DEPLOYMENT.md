# Deployment

A static site: `npm run build` produces `dist/`, and Vercel serves it. There's no server and there are no env vars.

## Pre-deploy checklist

- [ ] `npm run photos` shows 16/16 filled (`public/photos/*.webp` and `public/og.jpg` exist)
- [ ] `public/audio/song.mp3` exists, and `song.title` / `song.artist` are set
- [ ] `grep -n TODO src/content.js` prints nothing
- [ ] `npm run build && npm run preview` works, and you've clicked through it on your phone
- [ ] The optimised photos are committed. `photos-src/` is git-ignored on purpose: the originals are big and can contain GPS location.

## Option A: Vercel dashboard

1. Push the repo to GitHub (it can be private).
2. On vercel.com, go to **Add New → Project** and import the repo. Framework is auto-detected as **Vite**. Leave the defaults.
3. Deploy. Every later push to `main` redeploys, and other branches get preview URLs.

## Option B: CLI

```bash
npx vercel          # first run: log in, link the project, get a preview URL
npx vercel --prod   # deploy to production
```

## What `vercel.json` does

| Setting | Why |
|---|---|
| `framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist` | Explicit, so the dashboard settings can't drift |
| `cleanUrls: true` | No `.html` in URLs |
| `/assets/*` → `max-age=31536000, immutable` | Vite fingerprints these filenames, so they can be cached forever |
| `/photos/*`, `/audio/*` → `max-age=604800, stale-while-revalidate=86400` | Not fingerprinted. They're cached a week, so a swapped photo can take a while to show for returning visitors. Rename the slot file or redeploy and hard-refresh. |
| `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` | Basic hardening |
| `Permissions-Policy: microphone=(self), camera=(), geolocation=(), …` | **Allows the mic** for the candle blow-out and denies everything else |

There's deliberately no Content-Security-Policy. The sections set inline styles and SVG from JS, and a strict CSP would break them.

## Asset sizes

| Asset | Target |
|---|---|
| Each `NN.webp` (1400px) | ~150–350 KB |
| Each `NN-640.webp` | ~40–90 KB |
| All 16 photos | < 6 MB total (phones mostly load the 640 versions) |
| `song.mp3` | 128–192 kbps, < 8 MB |
| JS + CSS bundle | `npm run build` prints gzip sizes. Fonts are self-hosted subsets. |

## HTTPS and the microphone

`getUserMedia` only works in a secure context: **any Vercel URL, or `http://localhost`**.
On your phone over the LAN (`http://192.168.x.x`), mic detection is unavailable and the **Make a wish**
button still works. Test the mic on the Vercel preview URL. iOS Safari asks for permission on the first blow.

## Testing on your phone

`npm run dev` and `npm run preview` both run with `--host`, so they print a **Network** URL:

```
➜  Local:   http://localhost:5173/
➜  Network: http://192.168.1.20:5173/
```

Open the Network URL on a phone on the same Wi-Fi. If it won't load, allow Node through the macOS
firewall (System Settings → Network → Firewall). To test the mic on a phone, deploy a preview (`npx vercel`).

## Keeping it private

The page already sends `noindex, nofollow`, so it stays out of search engines, but anyone with the link can open it.
Options:
- **Unguessable link.** Share the long `*-<hash>.vercel.app` deployment URL rather than a tidy project domain.
- **Vercel Deployment Protection.** Go to Project → Settings → Deployment Protection. Vercel Authentication
  limits access to people logged into your Vercel team, so it's mainly for previews. Password Protection
  gives a shared password and is a paid add-on.
- Remember the link preview (`og.jpg`, photo 01) is visible to anyone the link is pasted to.
