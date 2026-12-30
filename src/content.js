/**
 * ─────────────────────────────────────────────────────────────
 *  CONTENT — the only file you need to edit to personalise the card.
 *  Full guide: docs/CONTENT.md
 * ─────────────────────────────────────────────────────────────
 *
 *  PHOTOS: 16 slots. Originals live in /photos-src as 01.jpeg … 16.jpeg
 *  (heic/jpg/png/webp all work); square crops are set in photos-src/crops.json.
 *  Run `npm run photos` → /public/photos/NN.webp + NN-640.webp.
 *  Any slot without a file shows a labelled placeholder automatically.
 *
 *  SONG: drop your mp3 at /public/audio/song.mp3 and fill in song.title / artist.
 *
 *  Captions, wishes, the secret message and the letter are drafts written from
 *  the photos — edit anything in your own words. `grep -n TODO` shows what's left.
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
    subtitle: 'To my favourite person in the whole world',
    scrollHint: 'Scroll down for birthday wishes',
    photos: [
      photo(1, 'Clifftop sunshine', 'Aryan and Sakshi on a sunny clifftop by the ocean'),
      photo(2, 'Date night, dressed up', 'Aryan and Sakshi at a candlelit bar'),
      photo(3, 'Throwback to 2024', 'Aryan and Sakshi in front of a colourful mural'),
      photo(4, 'Late-night dessert run', 'Aryan and Sakshi out at night with a dessert box'),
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
    title: 'Happy Birthday Sakshi',
    artist: 'From Aryan',
    cover: photo(16, '', 'Sakshi in a cap and sunglasses'),
  },

  /** Section 1 — drag-the-photos wall. Photos 05–12. Dragging them uncovers hiddenMessage. */
  wall: {
    kicker: '01 / Our memories',
    title: 'Moments worth celebrating',
    hint: 'Drag the photos to uncover a secret.',
    hiddenMessage: [
      'Every photo here',
      'is a day I got',
      'to love you more.',
    ],
    photos: [
      photo(5, 'Captain Sakshi', 'Sakshi in a life jacket on a boat'),
      photo(6, 'Crew of two', 'Aryan and Sakshi in life jackets on the water'),
      photo(7, 'Valentine’s puppy yoga', 'Aryan and Sakshi at puppy yoga'),
      photo(8, 'Gelato o’clock', 'Sakshi with a cup of gelato'),
      photo(9, 'Passenger princess', 'Sakshi in sunglasses in the car'),
      photo(10, 'My favourite Grinch', 'Sakshi in a Grinch hat and gloves'),
      photo(11, 'Golden hour glow', 'Sakshi at golden hour with the city behind'),
      photo(12, 'Lift selfie club', 'Aryan and Sakshi taking a mirror selfie in a lift'),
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
      {
        photo: photo(13, 'Festive & fabulous', 'Aryan and Sakshi dressed up in traditional outfits'),
        wish: 'May this year be as bright and beautiful as you — full of celebrations, big and small.',
      },
      {
        photo: photo(14, 'Puppy yoga day', 'Sakshi cuddling a puppy at puppy yoga'),
        wish: 'More adventures, more boat days, more puppies — and me right beside you for every one.',
      },
      {
        photo: photo(15, 'Extra olives, please', 'Sakshi with a martini at dinner'),
        wish: 'May every dream you’re chasing come true this year. You deserve the whole world, and then some.',
      },
    ],
    stickers: [
      { text: 'Wish granted', variant: 'burst' },
      { text: 'Open me', variant: 'ticket' },
    ],
  },

  /** Section 3 — the letter. Signature is hand-drawn in on scroll. */
  letter: {
    kicker: '03 / A note for you',
    greeting: 'My dearest Sakshi,',
    body: [
      'Happy birthday, my love. Making this little card meant scrolling back through our photos: boat days and clifftop walks, puppy yoga on Valentine’s, late-night dessert runs and far too many lift selfies. I smiled at every single one.',
      'You turn ordinary days into celebrations. Thank you for your laugh, your warmth, for dressing up as the Grinch and somehow still being the cutest person in the room, and for choosing me, every day.',
      'Here’s to another year of adventures together. I love you more than words (or websites) can say.',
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
    closing: 'Hope your birthday is full of everything you love!',
    footer: 'Made with love • Aryan',
  },
};

/** Every photo slot, in order (used by the clothesline recap). */
export const allPhotos = [
  ...content.hero.photos,
  ...content.wall.photos,
  ...content.wishes.cards.map((c) => c.photo),
];
