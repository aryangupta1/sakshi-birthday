/**
 * ─────────────────────────────────────────────────────────────
 *  CONTENT — the only file you need to edit to personalise the card.
 *  Full guide: docs/CONTENT.md
 * ─────────────────────────────────────────────────────────────
 *
 *  PHOTOS: 16 slots. Put originals in /photos-src named 01.jpg … 16.jpg
 *  (any of jpg/jpeg/png/webp), then run `npm run photos`.
 *  That writes optimised files to /public/photos/NN.webp + NN-640.webp.
 *  Any slot without a file shows a labelled placeholder automatically.
 *
 *  SONG: drop your mp3 at /public/audio/song.mp3
 *
 *  TODO(Aryan): every string marked TODO is a placeholder — replace it.
 */

/** Build a photo slot. `n` = slot number (1–16). */
const photo = (n, caption = '', alt = '') => {
  const id = String(n).padStart(2, '0');
  return {
    id,
    src: `/photos/${id}.webp`,
    srcSmall: `/photos/${id}-640.webp`,
    caption,
    alt: alt || caption || `Photo ${id}`,
  };
};

export const content = {
  to: 'Sakshi',
  from: 'Aryan',

  /** Full-screen "envelope" gate. Tapping it starts the music (browsers need a tap first). */
  intro: {
    kicker: 'A little something for',
    name: 'Sakshi',
    cta: 'Tap to open',
  },

  /** Section 0 — hero. Photos 01–04 float around the cake. */
  hero: {
    kicker: 'A little birthday celebration',
    title: 'Happy Birthday, Sakshi!',
    subtitle: 'Wishing you a day full of joy', // TODO(Aryan)
    scrollHint: 'Scroll down for birthday wishes',
    photos: [
      photo(1, 'TODO caption 01'),
      photo(2, 'TODO caption 02'),
      photo(3, 'TODO caption 03'),
      photo(4, 'TODO caption 04'),
    ],
    stickers: [
      { text: 'Birthday Girl', variant: 'burst' },
      { text: 'Hello you', variant: 'bubble' },
      { text: 'Admit one: Sakshi', variant: 'ticket' },
    ],
  },

  /** Music player under the hero cake. Cover = photo 16. */
  song: {
    src: '/audio/song.mp3',
    title: 'TODO song title',
    artist: 'TODO artist',
    cover: photo(16, '', 'Album cover'),
  },

  /** Section 1 — drag-the-photos wall. Photos 05–12. Dragging them uncovers hiddenMessage. */
  wall: {
    kicker: '01 / Our memories',
    title: 'A year worth celebrating',
    hint: 'Drag the photos to uncover a secret.',
    hiddenMessage: [
      'TODO line one of your secret message.', // TODO(Aryan)
      'TODO line two.',
      'TODO line three.',
    ],
    photos: [
      photo(5, 'TODO caption 05'),
      photo(6, 'TODO caption 06'),
      photo(7, 'TODO caption 07'),
      photo(8, 'TODO caption 08'),
      photo(9, 'TODO caption 09'),
      photo(10, 'TODO caption 10'),
      photo(11, 'TODO caption 11'),
      photo(12, 'TODO caption 12'),
    ],
    completeMessage: 'You found it ♥',
    progressLabel: 'moved',
    shuffleLabel: 'Shuffle back',
    stickers: [
      { text: 'Made with love', variant: 'bubble' },
      { text: 'Top secret', variant: 'note' },
    ],
  },

  /** Section 2 — tap-to-flip wish cards. Photos 13–15. */
  wishes: {
    kicker: '02 / Little wishes',
    title: 'Birthday wishes, just for you',
    hint: 'Tap a card to reveal a wish.',
    cards: [
      { photo: photo(13, 'TODO caption 13'), wish: 'TODO wish one.' },   // TODO(Aryan)
      { photo: photo(14, 'TODO caption 14'), wish: 'TODO wish two.' },
      { photo: photo(15, 'TODO caption 15'), wish: 'TODO wish three.' },
    ],
    stickers: [
      { text: 'Wish granted', variant: 'burst' },
      { text: 'Open me', variant: 'ticket' },
    ],
  },

  /** Section 3 — the letter. Signature is hand-drawn in on scroll. */
  letter: {
    kicker: '03 / A note for you',
    greeting: 'My dearest Sakshi,', // TODO(Aryan)
    body: [
      'TODO — write your letter here. Each string in this array is one paragraph.',
      'TODO — second paragraph.',
    ],
    signoff: 'All my love,',
    signature: 'Aryan',
  },

  /** Section 4 — clothesline recap (cycles photos 01–15) + blow-out-the-candles finale. */
  finale: {
    kicker: '04 / Make a wish',
    title: 'One more birthday surprise',
    candles: 5,
    button: 'Make a wish',
    relightButton: 'Light the candles again',
    micLabel: 'Or blow into your microphone',
    micListening: 'Listening… blow!',
    micDenied: 'No mic? No problem. Just tap the button ♥',
    micUnsupported: 'Your browser can’t hear you here. Tap the button instead ♥',
    micTimeout: 'I couldn’t hear a blow. Try again, or tap the button ♥',
    afterMessage: 'Your birthday wish is on its way ✨',
    closing: 'Hope your birthday is full of everything you love!', // TODO(Aryan)
    footer: 'Made with love • Aryan',
  },
};

/** Every photo slot, in order (used by the clothesline recap). */
export const allPhotos = [
  ...content.hero.photos,
  ...content.wall.photos,
  ...content.wishes.cards.map((c) => c.photo),
];
