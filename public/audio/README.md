# public/audio — the song

1. Save your track here as **`song.mp3`** (exact name — it's served at `/audio/song.mp3`).
2. Aim for **128–192 kbps** and **under 8 MB** so it starts quickly on mobile data.
   A 3–4 minute song at 160 kbps is about 4 MB.
3. Set the title and artist shown in the player in `src/content.js`:

   ```js
   song: {
     src: '/audio/song.mp3',
     title: 'Your song title',
     artist: 'The artist',
     cover: photo(16, '', 'Album cover'), // cover art = photos-src/16.jpg
   },
   ```

The song starts when she taps the envelope (browsers block audio until a tap).
If the file is missing the card still works — the player just won't play.
Only use a track you're happy to host publicly on the deployed site.
