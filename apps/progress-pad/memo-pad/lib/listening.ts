// What is being heard, for Mixpanel: tracks starting, passing 25/50/75% and finishing, beats starting, and the
// seconds heard with each mix of voice, beat and speed ("Listened"). It only watches the two players; it never changes them.
import type { BeatHow, BeatInfo, PlaylistKind } from '@progress-today/analytics';
import { track, trackInfo } from './analytics';

type Beat = { el: HTMLAudioElement; id: () => string; info: () => BeatInfo; how: () => BeatHow; playing: () => boolean; muted: () => boolean; vol: () => number };
type Opts = { audio: HTMLAudioElement; getCur: () => { id: string } | null; getPlaylist: () => PlaylistKind; voiceVol: () => number; beat: Beat };

const MARKS = [25, 50, 75] as const, LEAST = 3, MOST = 300; // seconds
const MAX_GAP = 120; // a tab in the background is only woken now and then; a longer gap means the device slept

export function watchListening({ audio, getCur, getPlaylist, voiceVol, beat }: Opts) {
  let started: { id: string } | null = null, lastT = 0, beatId = '';
  // true once the page has dealt with the voice starting (that is when it works out the playlist). The beat's own start can come just before
  let voiceOn = !audio.paused;
  let mix: { key: string; props: Omit<Parameters<typeof send>[0], 'seconds'>; sec: number } | null = null, at = Date.now();
  const send = (props: { seconds: number; mix: 'Voice and beat' | 'Voice only' | 'Beat only'; track: string; beat: string; genre: string; speed: number; voice_volume: number; beat_volume: number; playlist: PlaylistKind }) => track('Listened', props);

  function flush() { if (mix && mix.sec >= LEAST) send({ ...mix.props, seconds: Math.round(mix.sec) }); if (mix) mix.sec = 0; }

  function hearing() {
    const cur = getCur(), v = !!cur && voiceOn && !audio.paused && !audio.muted && voiceVol() > 0;
    const b = beat.playing() && !beat.el.muted && !beat.muted() && beat.vol() > 0;
    if (!v && !b) return null;
    const info = b ? beat.info() : { beat: 'None', genre: 'None' };
    const props = {
      mix: v && b ? 'Voice and beat' as const : v ? 'Voice only' as const : 'Beat only' as const,
      track: v ? trackInfo(cur!).track : 'None', ...info, speed: v ? +audio.playbackRate.toFixed(2) : 1, playlist: v ? getPlaylist() : 'None' as const,
    };
    return { key: JSON.stringify([props, v && cur!.id, b && beat.id()]), props: { ...props, voice_volume: v ? Math.round(voiceVol() * 100) : 0, beat_volume: b ? Math.round(beat.vol() * 100) : 0 } };
  }

  function tick() {
    const now = Date.now(), gap = (now - at) / 1000; at = now;
    if (mix && gap < MAX_GAP) mix.sec += gap;
    const h = hearing();
    if (h?.key !== mix?.key) { flush(); mix = h && { ...h, sec: 0 }; }
    else if (h && mix) { mix.props = h.props; if (mix.sec >= MOST) flush(); }

    const cur = getCur();
    if (cur && voiceOn && !audio.paused && started?.id !== cur.id) { started = cur; lastT = audio.currentTime; track('Track Started', { ...trackInfo(cur), playlist: getPlaylist(), from_start: lastT <= 5 }); }
    // el.muted without the mute button: the silent start that iPhones need, not a beat anyone hears
    if (beat.playing() && !(beat.el.muted && !beat.muted()) && beat.id() !== beatId) { beatId = beat.id(); track('Beat Started', { ...beat.info(), how: beat.how() }); }
  }

  audio.addEventListener('timeupdate', () => {
    const cur = getCur(), t = audio.currentTime, d = audio.duration, was = lastT; lastT = t;
    if (!cur || started?.id !== cur.id || !isFinite(d) || !d || t <= was || t - was > 5) return; // a jump isn't listening
    MARKS.forEach(percent => { const m = d * percent / 100; if (was < m && t >= m) track('Track Progress', { ...trackInfo(cur), percent }); });
  });
  // by now the next track may already be chosen, so this uses the one that was started
  audio.addEventListener('ended', () => { if (started) track('Track Finished', { ...trackInfo(started), playlist: getPlaylist() }); started = null; });

  audio.addEventListener('play', () => { voiceOn = true; });
  audio.addEventListener('pause', () => { voiceOn = false; });
  ['play', 'pause', 'ratechange', 'volumechange'].forEach(ev => audio.addEventListener(ev, tick));
  ['play', 'pause', 'volumechange'].forEach(ev => beat.el.addEventListener(ev, tick));
  setInterval(tick, 1000);
  // before Mixpanel's own last send (capture runs first), so nothing waits for the next visit
  const leaving = () => { tick(); flush(); };
  addEventListener('visibilitychange', () => { if (document.hidden) leaving(); }, true);
  addEventListener('pagehide', leaving, true);
}
