/**
 * Entry point. Loads fonts + base styles, then mounts each section into its
 * <section id> in index.html. Sections talk to each other only through
 * window CustomEvents (see docs/ARCHITECTURE.md):
 *
 *   'card:open'   — intro gate opened (user gesture; music may start). Hero runs its entrance.
 *   'card:wish'   — candles blown out in the finale.
 *   'card:relight'— candles relit.
 */
import '@fontsource-variable/fraunces';
import '@fontsource/caveat/500.css';
import '@fontsource/caveat/600.css';
import '@fontsource-variable/dm-sans';
import './styles/base.css';

import { content } from './content.js';
import { init as intro } from './sections/intro.js';
import { init as hero } from './sections/hero.js';
import { init as wall } from './sections/wall.js';
import { init as wishes } from './sections/wishes.js';
import { init as letter } from './sections/letter.js';
import { init as finale } from './sections/finale.js';
import { init as globalFx } from './fx/global.js';

const sections = { intro, hero, wall, wishes, letter, finale };

for (const [id, init] of Object.entries(sections)) {
  try {
    init(document.getElementById(id), content);
  } catch (err) {
    console.error(`[section:${id}] failed to mount`, err);
  }
}

try {
  globalFx(content);
} catch (err) {
  console.error('[fx] failed', err);
}
