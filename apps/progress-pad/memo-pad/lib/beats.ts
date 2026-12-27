import { at } from './base';
// MemoPad's own beats, made with Suno (Progress Today Pro plan, so they can be used in the app).
// They are plain audio files, so they loop, keep playing when you leave the app, and the Beat slider works on phones.
const BASE = at('/beats/');
// [name, sub, art class, file, genre]
const MOODS = [
  ['Afro sunrise', 'upbeat, guitar and piano', 'm-bright', 'afro-sunrise', 'Afro'],
  ['Afro bounce', 'upbeat, highlife piano', 'm-bright', 'afro-bounce', 'Afro'],
  ['Afro chill', 'smooth guitar, laid back', 'm-chill', 'afro-chill', 'Afro'],
  ['Amapiano', 'log drum, piano groove', 'm-bright', 'amapiano', 'Amapiano'],
  ['Amapiano soul', 'jazzy keys, mellow', 'm-lofi', 'amapiano-soul', 'Amapiano'],
  ['Afro pop', 'bright piano hook, pop', 'm-bright', 'afro-pop', 'Pop & dancehall'],
  ['Dancehall keys', 'riddim drums, warm piano', 'm-bright', 'dancehall-keys', 'Pop & dancehall'],
  ['Piano hip-hop', 'boom bap, soulful piano', 'm-lofi', 'piano-hiphop', 'Hip-hop & lofi'],
  ['Lofi hip-hop', 'chill boom bap', 'm-lofi', 'lofi-hiphop', 'Hip-hop & lofi'],
  ['Afro lofi', 'dusty piano, afro drums', 'm-chill', 'afro-lofi', 'Hip-hop & lofi'],
  ['Rainy lofi', 'rain and guitar', 'm-ai', 'rainy-lofi', 'Hip-hop & lofi'],
  ['Soulful', 'warm neo soul', 'm-bright', 'soulful', 'Keys & soul'],
  ['Gospel keys', 'warm organ and piano', 'm-calm', 'gospel-keys', 'Keys & soul'],
  ['Calm piano', 'soft and gentle', 'm-calm', 'calm-piano', 'Keys & soul'],
  ['Emotional', 'strings and piano', 'm-chill', 'emotional', 'Keys & soul'],
  ['Deep focus', 'minimal, steady pulse', 'm-synth', 'deep-focus', 'Focus & ambient'],
  ['Atmospheric', 'airy, ambient', 'm-synth', 'atmospheric', 'Focus & ambient'],
];
export const GENRES = ['Afro', 'Amapiano', 'Pop & dancehall', 'Hip-hop & lofi', 'Keys & soul', 'Focus & ambient'];
// Suno made two takes of each mood (amapiano, afro chill, gospel keys and deep focus added 18 Dec 2026;
// afro sunrise, afro bounce, afro pop, dancehall keys, piano hip-hop and afro lofi added 19 Dec 2026).
export const MP_BEATS = MOODS.flatMap(([name, sub, cls, f, genre]) => [1, 2].map(n => ({ name: `${name} ${n}`, sub, cls, genre, art: f, url: `${BASE}${f}${n === 2 ? '-2' : ''}.mp3` })));
// Ready-made playlists PT put together (by file name; "-2" is the second take)
const P = (...f) => f.map(x => `${BASE}${x}.mp3`);
export const MP_MIXES = [
  { id: 'mix:upbeat-afro', name: 'Upbeat Afro', sub: 'feel-good, keeps you moving', urls: P('afro-sunrise', 'afro-bounce', 'afro-pop', 'afro-sunrise-2', 'dancehall-keys', 'afro-bounce-2', 'amapiano', 'afro-pop-2', 'dancehall-keys-2', 'amapiano-2') },
  { id: 'mix:afro-chill', name: 'Afro chill', sub: 'laid back, smooth', urls: P('afro-chill', 'amapiano-soul', 'afro-lofi', 'afro-chill-2', 'amapiano-soul-2', 'afro-lofi-2') },
  { id: 'mix:piano-hiphop', name: 'Piano and hip-hop', sub: 'head-nod, confident', urls: P('piano-hiphop', 'lofi-hiphop', 'afro-lofi', 'piano-hiphop-2', 'soulful', 'lofi-hiphop-2', 'gospel-keys') },
  { id: 'mix:feel-good', name: 'Feel-good mix', sub: 'a bit of everything upbeat', urls: P('afro-sunrise', 'piano-hiphop', 'dancehall-keys', 'soulful', 'afro-pop', 'amapiano', 'lofi-hiphop', 'afro-bounce-2', 'gospel-keys-2') },
  { id: 'mix:deep-work', name: 'Deep work', sub: 'steady, no surprises', urls: P('deep-focus', 'lofi-hiphop', 'atmospheric', 'rainy-lofi', 'deep-focus-2', 'afro-lofi-2', 'calm-piano') },
  { id: 'mix:wind-down', name: 'Wind down', sub: 'soft, for the evening', urls: P('calm-piano', 'emotional', 'gospel-keys', 'atmospheric-2', 'calm-piano-2', 'rainy-lofi-2') },
];
export const mpTiles = () => MP_BEATS.map(b => `<button class="${b.cls}" data-beat="${b.url}" data-art="${b.art}"><i class="cv"></i><b>${b.name}</b><small>${b.sub}</small></button>`).join('');

// Ambient sounds with no beat (made with ElevenLabs sound effects, 19 Dec 2026): 30-second seamless loops in /sounds/.
const SOUNDS = [
  ['Rainfall', 'steady gentle rain', 'm-ai', 'rainfall'],
  ['Thunderstorm', 'heavy rain, far thunder', 'm-synth', 'thunder'],
  ['Rain on a train', 'window rain, soft rumble', 'm-ai', 'train'],
  ['Birdsong', 'morning garden', 'm-chill', 'birdsong'],
  ['Forest stream', 'water, wind in trees', 'm-chill', 'stream'],
  ['Ocean waves', 'calm beach', 'm-calm', 'ocean'],
  ['Summer night', 'crickets, warm breeze', 'm-synth', 'night'],
  ['Fireplace', 'crackling logs', 'm-bright', 'fireplace'],
  ['City traffic', 'distant cars', 'm-lofi', 'traffic'],
  ['Office', 'typing, quiet voices', 'm-lofi', 'office'],
  ['Coffee shop', 'chatter, cups', 'm-bright', 'cafe'],
  ['Airy drone', 'atmosphere, no rhythm', 'm-calm', 'drone'],
  ['Deep space', 'slow cosmic drone, far stars', 'm-synth', 'space'], // added 26 Dec 2026
  ['Space station', 'soft hum, air vents', 'm-synth', 'station'], // added 26 Dec 2026
];
export const MP_SOUNDS = SOUNDS.map(([name, sub, cls, f]) => ({ name, sub, cls, url: at(`/sounds/${f}.mp3`) }));
export const soundTiles = () => `<h6 class="mpsh">Sounds · no beat</h6>` + MP_SOUNDS.map(b => `<button class="${b.cls}" data-beat="${b.url}" data-art="${b.url.split('/').pop().replace(/\.mp3$/, '')}"><i class="cv"></i><b>${b.name}</b><small>${b.sub}</small></button>`).join('');

// The launch beat panel (switch "all_genres" off): pick one of three genres, then a beat.
// Beats in a genre play on, one after another, and start again from the top, so a 40-minute track never runs out.
// New launch beats (Suno, Dec 2026) live in /beats/launch/; the rest are MemoPad's older beats.
// Calm and the extra hip hop tracks are still being made: until they land, Calm uses the closest older beats.
// Each beat: [file under /beats/, name shown].
const B = (f: string, name: string) => ({ file: f, name });
export const SIMPLE_GENRES = [
  { id: 'hiphop', name: 'Hip hop', sub: 'head-nod, confident', art: 'piano-hiphop', beats: [
    B('piano-hiphop', 'Piano hip hop'), B('lofi-hiphop', 'Lofi hip hop'), B('rainy-lofi', 'Rainy lofi'),
    B('piano-hiphop-2', 'Piano hip hop 2'), B('lofi-hiphop-2', 'Lofi hip hop 2'), B('rainy-lofi-2', 'Rainy lofi 2'),
    B('launch/jazz-hop', 'Jazz hop Sunday'), B('launch/soul-guitar-boombap', 'Soul guitar boom bap'), B('launch/late-night-keys', 'Late night keys'), B('launch/morning-choir-flip', 'Morning choir flip'),
    B('launch/jazz-hop-2', 'Jazz hop Sunday 2'), B('launch/soul-guitar-boombap-2', 'Soul guitar boom bap 2'), B('launch/late-night-keys-2', 'Late night keys 2'), B('launch/morning-choir-flip-2', 'Morning choir flip 2'),
    B('launch/gentle-lofi', 'Lofi keys'),
  ] },
  { id: 'afro', name: 'Afro', sub: 'upbeat, warm groove', art: 'afro-sunrise', beats: [ // Kheron 26 Dec: "I want the afro"
    // Kheron's hearted 6-minute Afro beats (26 Dec), first, with the two takes of a track kept apart
    B('launch/afro-palm-wine', 'Palm wine morning'), B('launch/afro-soul-porch', 'Afro soul porch'), B('launch/afro-rnb-glow', 'Afro R&B glow'), B('launch/afro-marimba', 'Marimba market day'),
    B('launch/afro-soul-porch-2', 'Afro soul porch 2'), B('launch/afro-rnb-glow-2', 'Afro R&B glow 2'), B('launch/afro-marimba-2', 'Marimba market day 2'),
    B('afro-sunrise', 'Afro sunrise'), B('afro-bounce', 'Afro bounce'), B('afro-chill', 'Afro chill'), B('afro-pop', 'Afro pop'), B('afro-lofi', 'Afro lofi'), B('dancehall-keys', 'Dancehall keys'),
    B('afro-sunrise-2', 'Afro sunrise 2'), B('afro-bounce-2', 'Afro bounce 2'), B('afro-chill-2', 'Afro chill 2'), B('afro-pop-2', 'Afro pop 2'), B('afro-lofi-2', 'Afro lofi 2'), B('dancehall-keys-2', 'Dancehall keys 2'),
    // amapiano comes after the Afrobeats
    B('amapiano', 'Amapiano'), B('amapiano-soul', 'Amapiano soul'), B('amapiano-2', 'Amapiano 2'), B('amapiano-soul-2', 'Amapiano soul 2'),
  ] },
  { id: 'gentle', name: 'Gentle', sub: 'soft and warm', art: 'calm-piano', beats: [
    B('launch/gentle-guitar', 'Morning guitar'), B('launch/gentle-piano', 'Piano brushes'), B('launch/gentle-rhodes', 'Rhodes soul'),
    B('launch/gentle-kalimba', 'Kalimba garden'), B('launch/gentle-harp', 'Harp and strings'),
    B('calm-piano', 'Calm piano'), B('soulful', 'Soulful'), B('gospel-keys', 'Gospel keys'), B('emotional', 'Strings and piano'),
    B('calm-piano-2', 'Calm piano 2'), B('soulful-2', 'Soulful 2'), B('gospel-keys-2', 'Gospel keys 2'), B('emotional-2', 'Strings and piano 2'),
  ] },
  { id: 'calm', name: 'Calm', sub: 'still and spacious', art: 'atmospheric', beats: [
    B('launch/calm-water', 'Still water'), B('launch/calm-piano', 'Felt piano'), B('launch/calm-kora', 'Kora glow'), B('launch/calm-cello', 'Cello light'),
    B('launch/calm-handpan', 'Handpan breath'), B('launch/calm-water-lofi', 'Still water lofi'), B('launch/calm-flute', 'Flute horizon'), B('launch/calm-evening', 'Evening glow'),
    B('atmospheric', 'Atmospheric'), B('deep-focus', 'Deep focus'), B('atmospheric-2', 'Atmospheric 2'), B('deep-focus-2', 'Deep focus 2'),
  ] },
  // Kheron 26 Dec: an atmosphere tab in Mix with space, office, fireplace and the rest as one playlist.
  // These are the 30-second sound loops in /sounds/; each one plays for AMBIENCE_LOOPS rounds (about 5 minutes) before the next.
  { id: 'ambience', name: 'Ambience', sub: 'space, office, fireplace', art: 'space', dir: at('/sounds/'), beats: [
    B('space', 'Deep space'), B('station', 'Space station'), B('office', 'Office'), B('fireplace', 'Fireplace'),
    B('cafe', 'Coffee shop'), B('rainfall', 'Rainfall'), B('train', 'Rain on a train'), B('thunder', 'Thunderstorm'),
    B('stream', 'Forest stream'), B('ocean', 'Ocean waves'), B('birdsong', 'Birdsong'), B('night', 'Summer night'),
    B('traffic', 'City traffic'), B('drone', 'Airy drone'),
  ] },
].map((g: any) => ({ ...g, urls: g.beats.map(b => `${g.dir || BASE}${b.file}.mp3`) }));
export const AMBIENCE_LOOPS = 10; // 10 × 30 s = 5 minutes of each sound
