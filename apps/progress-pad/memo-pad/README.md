# MemoPad · Did you get the message?

Voice memo affirmations by Progress Today: a colourful waveform, chapters, a live transcript, search, and a built-in converter and compressor. Part of the combined Progress Today site, served at `/memo-pad`.

| Folder | What's in it |
|---|---|
| `../app/memo-pad/` | Pages and server functions (`api/`), Next.js App Router |
| `components/` | What each screen looks like (`.tsx`) |
| `lib/` | What each screen does (`.ts`): `main.ts` is the home page, then `create`, `mix`, `reader`, `listen`, `sweep` |
| `styles/` | One stylesheet per screen |
| `../public/memo-pad/` | Images, beats, sounds, the offline worker (`sw.js`) and the MP3 encoder (`lame.js`, third party) |
| `supabase/` | Database changes MemoPad added to the shared Progress Pad project |

Each component draws its screen once; the matching file in `lib/` then finds its elements by id and updates them directly. So keep the ids, and don't add React state to those components.

- **Login:** the shared Progress Today sign-in (see `packages/auth`).
- **Audio:** compressed on the device (lamejs MP3 encoder in a Web Worker), uploaded to `memopad-audio/{user_id}/{memo_id}.mp3`, and played through signed URLs. IndexedDB keeps an offline copy.

Run it from the project root with `npm run dev`. Settings come from `apps/progress-pad/.env.local`. Never put the service-role key in this app.

## Credits

MP3 encoding: [lamejs](https://github.com/zhuker/lamejs) 1.2.1 (LGPL-3.0), served unmodified as `public/memo-pad/lame.js`. Transcription: Whisper via [transformers.js](https://github.com/huggingface/transformers.js), downloaded on first use.
