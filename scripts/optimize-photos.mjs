#!/usr/bin/env node
/**
 * Optimise card photos.
 *
 *   npm run photos
 *
 * Reads originals from /photos-src named by slot number (01–16, or 1–16):
 *   01.jpg, 2.png, 07.HEIC, 16.webp …   (jpg, jpeg, png, webp, avif, heic, heif)
 * Writes, for each slot found:
 *   public/photos/NN.webp      max 1400px long edge
 *   public/photos/NN-640.webp  max 640px long edge
 * plus public/og.jpg (1200×630 social preview) from slot 01.
 *
 * Every frame on the card is square, so each photo is square-cropped here:
 *   - photos-src/crops.json (optional) sets the square per slot:
 *       { "03": { "x": 0.5, "y": 0.35, "size": 0.9 } }
 *     x / y  = centre of the square as a fraction of image width / height (0–1)
 *     size   = side of the square as a fraction of the image's shorter edge (0–1, default 1)
 *     fit    = "blur" → don't crop: fit the whole photo inside the square over a blurred
 *              copy of itself (for wide shots where cropping would cut people out)
 *     _source = optional note of the original filename (ignored by the script)
 *   - slots without an entry use sharp's "attention" smart crop.
 *
 * HEIC/HEIF (iPhone) is converted with macOS `sips` when sharp can't decode it.
 * EXIF orientation is applied, all metadata is stripped. Safe to re-run.
 */
import { readdir, mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'photos-src');
const OUT = path.join(ROOT, 'public', 'photos');
const OG = path.join(ROOT, 'public', 'og.jpg');

const SLOTS = 16;
const EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif'];
const SIZES = [
  { suffix: '', width: 1400, quality: 80 },
  { suffix: '-640', width: 640, quality: 78 },
];
const IGNORE = new Set(['readme.md', '.ds_store', '.gitkeep', 'crops.json']);

/** Where each slot appears — mirrors docs/CONTENT.md. */
const USE = {
  1: 'Hero', 2: 'Hero', 3: 'Hero', 4: 'Hero',
  5: 'Memory wall', 6: 'Memory wall', 7: 'Memory wall', 8: 'Memory wall',
  9: 'Memory wall', 10: 'Memory wall', 11: 'Memory wall', 12: 'Memory wall',
  13: 'Wish card', 14: 'Wish card', 15: 'Wish card',
  16: 'Song cover',
};

const pad = (n) => String(n).padStart(2, '0');
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Decode any supported file to an EXIF-oriented buffer (HEIC via macOS sips if needed). */
async function orientedBuffer(file) {
  try {
    return await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  } catch (err) {
    if (!/\.hei[cf]$/i.test(file)) throw err;
    if (process.platform !== 'darwin') {
      throw new Error('HEIC needs macOS (sips) or a JPEG export');
    }
    const tmp = path.join(os.tmpdir(), `sakshi-photo-${path.basename(file)}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '95', file, '--out', tmp], { stdio: 'ignore' });
    return await sharp(tmp).rotate().toBuffer({ resolveWithObject: true });
  }
}

/** Square region from a crop spec (fractions) for an image of w×h. */
function squareRegion(w, h, { x = 0.5, y = 0.5, size = 1 } = {}) {
  const side = Math.max(1, Math.round(Math.min(w, h) * Math.min(1, Math.max(0.1, size))));
  const left = Math.round(clamp01(x) * w - side / 2);
  const top = Math.round(clamp01(y) * h - side / 2);
  return {
    left: Math.min(Math.max(0, left), w - side),
    top: Math.min(Math.max(0, top), h - side),
    width: side,
    height: side,
  };
}

async function main() {
  if (!existsSync(SRC)) await mkdir(SRC, { recursive: true });
  await mkdir(OUT, { recursive: true });

  /** slot number → absolute source path */
  const found = new Map();
  const warnings = [];

  for (const name of (await readdir(SRC)).sort()) {
    if (name.startsWith('.') || IGNORE.has(name.toLowerCase())) continue;
    const ext = path.extname(name).toLowerCase();
    const base = path.basename(name, path.extname(name));
    const m = /^0?(\d{1,2})$/.exec(base);
    const n = m ? Number(m[1]) : NaN;

    if (!EXTS.includes(ext) || !(n >= 1 && n <= SLOTS)) {
      warnings.push(`ignored "${name}" — name it 01–16 with one of ${EXTS.join(' ')}`);
      continue;
    }
    if (found.has(n)) {
      warnings.push(`slot ${pad(n)} has more than one file — using "${path.basename(found.get(n))}", ignoring "${name}"`);
      continue;
    }
    found.set(n, path.join(SRC, name));
  }

  const cropsFile = path.join(SRC, 'crops.json');
  const crops = existsSync(cropsFile) ? JSON.parse(await readFile(cropsFile, 'utf8')) : {};

  const results = [];
  for (let n = 1; n <= SLOTS; n++) {
    const id = pad(n);
    const file = found.get(n);
    if (!file) {
      results.push({ id, status: 'missing', note: 'placeholder shown' });
      continue;
    }
    try {
      const { data, info } = await orientedBuffer(file);
      const spec = crops[id];
      const blurFit = spec?.fit === 'blur';
      const region = spec && !blurFit ? squareRegion(info.width, info.height, spec) : null;
      for (const { suffix, width, quality } of SIZES) {
        if (blurFit) {
          const side = Math.min(width, Math.max(info.width, info.height));
          const bg = await sharp(data).resize(side, side, { fit: 'cover' }).blur(side / 24).modulate({ brightness: 0.92 }).toBuffer();
          const fg = await sharp(data).resize(side, side, { fit: 'inside' }).toBuffer();
          await sharp(bg).composite([{ input: fg, gravity: 'center' }])
            .webp({ quality, effort: 5, smartSubsample: true })
            .toFile(path.join(OUT, `${id}${suffix}.webp`));
          continue;
        }
        let img = sharp(data);
        img = region
          ? img.extract(region).resize(width, width, { withoutEnlargement: true })
          : img.resize(width, width, { fit: 'cover', position: sharp.strategy.attention, withoutEnlargement: true });
        await img.webp({ quality, effort: 5, smartSubsample: true }).toFile(path.join(OUT, `${id}${suffix}.webp`));
      }
      const side = blurFit ? Math.max(info.width, info.height) : region ? region.width : Math.min(info.width, info.height);
      const mode = blurFit ? 'blur fit' : region ? 'crops.json' : 'smart crop';
      results.push({
        id,
        status: 'ok',
        note: `${path.basename(file)} (${info.width}×${info.height}, ${mode})${side < 700 ? ` — only ${side}px square, may look soft at large sizes` : ''}`,
      });
      found.set(n, data); // reuse the decoded buffer for og.jpg
    } catch (err) {
      results.push({ id, status: 'error', note: `${path.basename(file)}: ${err.message}` });
    }
  }

  // Social preview image (link previews in iMessage/WhatsApp).
  let ogNote;
  if (found.has(1) && results[0].status === 'ok') {
    await sharp(found.get(1))
      .rotate()
      .resize(1200, 630, { fit: 'cover', position: sharp.strategy.attention })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(OG);
    ogNote = 'public/og.jpg written from slot 01 (1200×630)';
  } else {
    ogNote = 'public/og.jpg skipped — add photos-src/01.jpg to get a link preview image';
  }

  // Report
  const icon = { ok: 'filled ', missing: 'missing', error: 'ERROR  ' };
  console.log('\nPhoto slots (photos-src → public/photos)\n');
  console.log('  slot  status   used in       source');
  console.log('  ----  -------  ------------  ------');
  for (const r of results) {
    console.log(`  ${r.id}    ${icon[r.status]}  ${USE[Number(r.id)].padEnd(12)}  ${r.note}`);
  }
  const filled = results.filter((r) => r.status === 'ok').length;
  const errors = results.filter((r) => r.status === 'error').length;
  console.log(`\n  ${filled}/${SLOTS} filled, ${SLOTS - filled - errors} missing${errors ? `, ${errors} failed` : ''}`);
  console.log(`  ${ogNote}`);
  for (const w of warnings) console.warn(`  warning: ${w}`);
  console.log('');

  if (errors) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
