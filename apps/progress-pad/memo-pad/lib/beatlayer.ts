import { track } from './analytics';
import type { El } from './base';
import { at } from './base';
// Beat under the voice: on the main page, pick any beat (MemoPad's own Play beats, your saved beats,
// or any other track) to loop quietly under the track that is playing. When the track playing is a
// beat, it works the other way round: pick a voice to play over it. The voice keeps its own <audio>; the beat plays in a second one that
// starts, pauses and stops with it. Beat volume goes through Web Audio, because iPhones ignore
// audio.volume. Your pick is remembered per voice track, and the last pick is the default.
import { MP_BEATS, MP_SOUNDS, MP_MIXES, GENRES, SIMPLE_GENRES, AMBIENCE_LOOPS } from './beats';
import { beatOrder, setBeatOrder, adoptDeviceOrder } from './beatorder';
import { pref, setPref, resetPrefs, lovedBeats, setLoved, beatPls, setBeatPls, type Kind, type BeatPl } from './beatprefs';
import { shown } from './flags';
import { supabase } from './cloud';
import { saveBeat, beatTitle } from './mybeats';
import { BEATS as YT_BEATS, parseYt, loadYtApi } from './yt';
const KEY = 'mp.beat';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const store = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

/** 7e: the name of the area that holds voice, beat and speed. One place, so it is easy to change (options: Mix, Sound desk, Your mix, Controls). */
export const MIX_NAME = 'Mix';
export function initBeatLayer({ audio, getTracks, getCur, signedUrl, toast, esc, onSaved = async () => {}, onDelete = (_t?: any) => {}, onToLibrary = null, playVoice = () => {}, pickVoice = (_id: string) => {}, onChange = () => {} }) {
  const $ = id => document.getElementById(id);
  let st = { vol: 0.35, last: null, per: {}, mode: 'genre', list: null, pls: [], hidden: [], muted: [] as string[], sshuf: false, ...load() };
  st.muted ||= [];
  if (st.ord) { adoptDeviceOrder(st.ord); delete st.ord; store(st); } // older versions kept one order per device
  let moving = false; // move mode: tapping one of your own beats moves it to your library as a song (it has singing, so it is not a beat)
  let tidying = false; // remove mode: tapping a beat hides a MemoPad beat or deletes one of yours (both with Undo)
  let editing = null; // id of your playlist being edited: tapping beats then adds or removes them
  let sndLoops = 0; // rounds of the current sound loop (Ambience playlist)
  const el: any = new Audio(); el.loop = true; // stays true only for "Repeat beat"; otherwise the next beat follows when one ends
  // loading motion on the beat you tapped until it actually sounds (Kheron 26 Dec)
  let waitId = '', waitT: any = 0;
  const waitPaint = () => { document.querySelectorAll('#beatList [data-beat]').forEach(b => b.classList.toggle('bload', !!waitId && (b as HTMLElement).dataset.beat === waitId)); document.documentElement.classList.toggle('beatwait', !!waitId); };
  const waitOn = (id: string) => { waitId = id; clearTimeout(waitT); waitT = setTimeout(() => waitOff(), 15000); waitPaint(); };
  function waitOff() { if (!waitId) return; waitId = ''; clearTimeout(waitT); waitPaint(); }
  ['playing', 'error', 'emptied'].forEach(ev => el.addEventListener(ev, () => waitOff()));
  el.addEventListener('canplay', () => { if (el.paused) setTimeout(() => { if (el.paused) waitOff(); }, 400); });
  el.preload = 'auto'; el.crossOrigin = 'anonymous'; el.playsInline = true; el.setAttribute('playsinline', '');
  let ctx = null, gain = null, curBeat = null, loading = null;
  // YouTube beats play in YouTube's own player, in a labelled card under the main player; they follow the voice too
  let yp = null, ypReady = null, ypUrl = '';
  const isYt = t => !!t?.yt;
  function ytBox(on) { const b = $('ybBox'); if (b) b.hidden = !on; } // never move it: moving a YouTube frame restarts it and the player goes dead
  async function ytLoad(url) {
    const p = parseYt(url); if (!p) { toast('That YouTube link did not work. Try another.', true); return false; }
    ytBox(true);
    if (!yp) {
      ypReady = loadYtApi().then(YT => new Promise(res => { yp = new YT.Player('ybPlayer', { width: 320, height: 180, playerVars: { playsinline: 1, controls: 1, loop: 1, rel: 0, ...(p.list ? { listType: 'playlist', list: p.list } : { playlist: p.id }) }, videoId: p.id || undefined, events: { onReady: () => res(yp), onError: () => toast('That YouTube video will not play here. Pick another beat.', true) } }); }));
    }
    try { await ypReady; } catch { toast('YouTube did not load. Check your connection.', true); ytBox(false); return false; }
    if (ypUrl !== url) { ypUrl = url; if (p.list) yp.loadPlaylist({ list: p.list, listType: 'playlist' }); else yp.loadVideoById(p.id); if (audio.paused) setTimeout(() => yp.pauseVideo(), 400); }
    yp.setVolume(Math.round(st.vol * 100)); return true;
  }
  // iPhones let only one plain <audio>/<video> play at a time, so the voice paused the YouTube beat (or the other way round).
  // Reader and Play send the voice through Web Audio, which plays alongside YouTube. Do the same here, but only once a
  // YouTube beat is chosen (and from a tap), so plain listening keeps its lock-screen behaviour.
  let voiceRouted = false, vg = null, voiceOff = false, vVol = 1, vMuted = false; // voiceOff: "No voice", the beat plays on its own while the voice runs silently
  function routeVoice() {
    if (voiceRouted) return; graph(); if (!ctx) return;
    try {
      if (audio.crossOrigin !== 'anonymous') {
        const src = audio.currentSrc || audio.src, t = audio.currentTime, wasPlaying = !audio.paused;
        audio.crossOrigin = 'anonymous';
        if (src && !src.startsWith('blob:')) { audio.src = src; audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = t; } catch {} if (wasPlaying) audio.play().catch(() => {}); }, { once: true }); }
      }
      vg = ctx.createGain(); vg.gain.value = voiceOff || vMuted ? 0 : vVol; ctx.createMediaElementSource(audio).connect(vg); vg.connect(ctx.destination); voiceRouted = true;
    } catch {}
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  const ytPlay = () => { try { if (yp && isYt(curBeat)) { yp.setVolume(Math.round(st.vol * 100)); yp.playVideo(); } } catch {} };
  const ytPause = () => { try { yp && yp.pauseVideo(); } catch {} };

  function graph() {
    if (ctx) return;
    try { if ((navigator as any).audioSession) (navigator as any).audioSession.type = 'playback'; } catch {}
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext; ctx = new AC();
      gain = ctx.createGain(); gain.gain.value = st.vol; ctx.createMediaElementSource(el).connect(gain); gain.connect(ctx.destination);
      ctx.addEventListener?.('statechange', () => revive());
    } catch { ctx = null; gain = null; }
  }
  const setVol = v => { st.vol = v; store(st); try { yp && yp.setVolume(Math.round(v * 100)); } catch {} if (gain) { if (ctx) gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.value = bMuted ? 0 : v; } else el.volume = v; };
  // soft start and stop: the beat fades in when the voice starts and fades out when it pauses or ends
  let bMuted = false; // the beat player's mute button: the beat keeps playing silently
  const fade = (to, sec) => { if (bMuted) to = 0; if (!gain || !ctx) return; const g = gain.gain, t = ctx.currentTime; try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec); } catch { g.value = to; } };
  let stopT = 0;
  function stop(sec = 0.6) { if (isYt(curBeat)) { ytPause(); return; } clearTimeout(stopT); if (el.paused) return; fade(0, sec); stopT = window.setTimeout(() => { if (audio.paused || audio.ended) el.pause(); }, sec * 1000 + 50); }

  // iPhones only let a sound start straight from a tap. The voice starts from your tap, but the beat used to
  // start a moment later (from the voice's "play" event), so the iPhone blocked it. Now every tap also wakes
  // the beat: it starts silently inside the tap and then waits, so it is allowed to play when the voice does.
  let primed = '';
  let priming = false; // that silent start is under way: nobody pressed play on the beat, so it doesn't count as playing
  function unlock(e) {
    if (voiceRouted && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); // the voice runs through Web Audio (volume below 100%): wake it on any tap after a lock or app switch
    if (!curBeat) return;
    if (isYt(curBeat)) { routeVoice(); if (audio.paused && e?.type !== 'keydown' && e?.target?.closest?.('#play')) ytPlay(); return; }
    graph(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!el.src || primed === el.src || !el.paused) return;
    const src = el.src; el.muted = true; priming = true;
    el.play().then(() => { primed = src; if (!priming) return; priming = false; el.muted = bMuted; if (audio.paused || held) el.pause(); else start(); }).catch(() => { priming = false; el.muted = bMuted; }); // no longer priming: the same tap pressed play
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));
  // the phone may pause sound when the screen locks or a call comes in; pick up again when it can
  const revive = () => { if (ctx && ctx.state !== 'running' && !audio.paused && (curBeat || voiceRouted)) ctx.resume().catch(() => {}); if (curBeat && !audio.paused && el.paused) start(); };
  document.addEventListener('visibilitychange', revive);

  // MemoPad's own beats (the ones in Play) are plain files in /beats/, so they act like tracks with a url
  const ALL_BUILT = MP_BEATS.map(b => ({ id: 'mp:' + b.url, title: b.name, url: b.url, sub: b.sub, genre: b.genre, art: b.art }));
  let BUILT = [];
  // ---------- the launch panel: genre, then beat (switch "all_genres" off) ----------
  const simple = () => !shown('all_genres');
  // the same starting set for everyone (BASE), then each person's own changes on top (SIMPLE: beatprefs.ts, switch "own_beats")
  const BASE_SET = SIMPLE_GENRES.map(g => ({ ...g, beats: g.beats.map((x, i) => { const u = g.urls[i], b = ALL_BUILT.find(y => y.url === u); return { id: 'mp:' + u, title: x.name, url: u, sub: b?.sub || MP_SOUNDS.find(y => y.url === u)?.sub || g.sub, genre: g.name, art: b ? x.file.replace(/-2$/, '') : g.dir ? x.file : g.art }; }) }));
  const own = () => shown('own_beats');
  const p_ = (kind: Kind, id: string) => (own() ? pref(kind, id) : {}) as ReturnType<typeof pref>;
  const realGenres = () => BASE_SET.filter(g => !p_('genres', g.id).gone).map(g => ({ ...g, mine: false, name: p_('genres', g.id).name || g.name, beats: g.beats.filter(b => !p_('beats', b.id).gone).map(b => ({ ...b, title: p_('beats', b.id).name || b.title })) }));
  // Kheron 30 Dec: ♥ Loved beats and your own beat playlists, made from any genre, sit after the genres and play like one
  const ownGroups = (R: ReturnType<typeof realGenres>) => {
    if (!own()) return [];
    const all = R.flatMap(g => g.beats), find = (id: string) => all.find(b => b.id === id);
    const L = lovedBeats().map(find).filter(Boolean);
    return [{ id: 'loved', name: 'Loved', sub: L.length ? 'beats you love' : 'tap ♡ on a beat', art: 'loved', mine: true, beats: L },
      ...beatPls().map(p => ({ id: p.id, name: p.name, sub: 'your playlist', art: 'mypl', mine: true, beats: p.ids.map(find).filter(Boolean) }))] as any[];
  };
  const withMine = () => { const R = realGenres(); return [...R, ...ownGroups(R)]; };
  let SIMPLE = withMine();
  const REAL = () => SIMPLE.filter(g => !g.mine);
  const isLovedBeat = (id: string) => lovedBeats().includes(id);
  const myBpl = (id: string): BeatPl | undefined => beatPls().find(p => p.id === id);
  let building: string | null = null, browse: string | null = null; // a beat playlist being filled, and the genre shown while filling it
  const isMuted = (id: string) => (own() ? !!pref('beats', id).muted : st.muted.includes(id));
  const setMuted = (id: string, m: boolean) => { if (own()) setPref('beats', id, { muted: m }); else { st.muted = st.muted.filter(x => x !== id); if (m) st.muted.push(id); store(st); } };
  const simpleOf = id => SIMPLE.find(g => g.beats.some(b => b.id === id));
  // the genre or playlist the beat playing now was started from (a loved beat is in its genre and in ♥ Loved)
  const groupNow = () => { const id = curBeat?.id; return (id && SIMPLE.find(g => g.id === st.fg && g.beats.some(b => b.id === id))) || simpleOf(id) || simpleGenre; };
  const fromGroup = (g?: { id: string } | null) => { st.fg = g?.id || null; store(st); };
  // Kheron 26 Dec: drag the beats into the order they play. Saved per genre for each person (beatorder.ts); new beats go at the end.
  const ordered = g => { const o = beatOrder(g.id); if (!o.length) return g.beats; const pos = new Map(o.map((id, i) => [id, i]));
    return [...g.beats].sort((a, b) => (pos.has(a.id) ? pos.get(a.id) : 1e6 + g.beats.indexOf(a)) - (pos.has(b.id) ? pos.get(b.id) : 1e6 + g.beats.indexOf(b))); };
  let simpleGenre: (typeof SIMPLE)[number] | null = (st.last && SIMPLE.find(g => g.id === st.sg)) || null; // no beat chosen: "No beat" is the one selected
  const unhid = () => { BUILT = ALL_BUILT.filter(b => !st.hidden.includes(b.id)); }; 
  const SOUNDS = MP_SOUNDS.map(b => ({ id: 'mp:' + b.url, title: b.name, url: b.url, sub: b.sub }));
  const isBeat = t => !!t && t.category === 'Beats';
  const beats = () => getTracks().filter(t => isBeat(t) && t !== getCur());
  const voices = () => getTracks().filter(t => !isBeat(t) && t !== getCur());
  const pickFor = t => (simple() && t && !isBeat(t) ? st.last : t && st.per[t.id] !== undefined ? st.per[t.id] : isBeat(t) ? null : st.last) || null;
  const ytFromId = id => { const url = id.slice(3), p = YT_BEATS.find(b => b.url === url); return { id, yt: url, title: p ? p.name : (st.ytNames?.[url] || 'YouTube beat') }; };
  const byId = id => (id && id.startsWith('yt:') ? ytFromId(id) : (simple() && SIMPLE.flatMap(g => g.beats).find(b => b.id === id)) || (simple() && BASE_SET.some(g => g.beats.some(b => b.id === id))) ? SIMPLE.flatMap(g => g.beats).find(b => b.id === id) || null : ALL_BUILT.find(b => b.id === id) || SOUNDS.find(b => b.id === id) || getTracks().find(t => t.id === id) || null);

  async function loadBeat(t) {
    if (!t || !isYt(t)) { ytPause(); ytBox(false); }
    if (!t) { el.pause(); el.removeAttribute('src'); el.load(); curBeat = null; label(); return; }
    if (isYt(t)) { el.pause(); curBeat = t; label(); routeVoice(); if (!(await ytLoad(t.yt))) { curBeat = null; label(); } return; }
    if (curBeat && curBeat.id === t.id && el.src) { curBeat = t; return; }
    curBeat = t; sndLoops = 0; label();
    const job = loading = (async () => { await null; const u = t.url || (t.blob ? URL.createObjectURL(t.blob) : await signedUrl(t)); if (loading !== job) return; if (el.src !== new URL(u, location.href).href) el.src = u; })(); // the same file already set (a beat started straight from a tap) keeps playing
    try { await job; } catch { toast('Could not load that beat. Try again.', true); curBeat = null; label(); }
  }
  function label() {
    try { vbPaint(); } catch {}
    try { onChange(); } catch {}
    const b = $('beatBtn'); if (!b) return;
    // 7e: the button is the Mix (voice, beat and speed); the beat playing is the smaller line under it
    if (bm) { b.innerHTML = `<b>🎙 Voice</b><small>back to the voice</small>`; b.classList.add('mixchip'); b.classList.add('on'); b.setAttribute('aria-label', 'Back to the voice player'); try { bmPaint(); } catch {} return; }
    b.innerHTML = `<b>${MIX_NAME}</b><small>${voiceOff ? 'No voice · ' : ''}♪ ${esc(curBeat ? curBeat.title : isBeat(getCur()) ? 'Add a voice' : 'No beat')}</small>`;
    b.classList.add('mixchip'); b.classList.toggle('on', !!curBeat);
    b.setAttribute('aria-label', `${MIX_NAME}: voice, beat and speed. Beat: ${curBeat ? curBeat.title : 'none'}`);
  }
  async function syncToVoice() {
    const t = getCur(); const want = byId(pickFor(t));
    await loadBeat(want && want !== t ? want : null);
    if (curBeat && !audio.paused) start();
  }
  let held = false; // you paused the beat on its own (Beat switch): it stays quiet until you play it again
  function start() {
    if (held) return;
    if (isYt(curBeat)) return ytPlay();
    if (!curBeat || !el.src) return; clearTimeout(stopT); graph(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    const wasPaused = el.paused || priming; priming = false; el.muted = false; if (gain && wasPaused) gain.gain.value = 0;
    el.play().then(() => fade(st.vol, wasPaused ? 1 : 0.2)).catch(() => {});
  }

  audio.addEventListener('play', () => { if (voiceRouted && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); if (curBeat) start(); });
  // X3-2 lanes (Kheron 28 Dec): the voice and the beat are two separate players, so pausing the voice leaves the beat playing
  let independent = false;
  audio.addEventListener('pause', () => { if (!audio._gap && !independent) stop(0.6); });
  audio.addEventListener('ended', () => stop(1.5));
  audio.addEventListener('loadstart', () => { setTimeout(syncToVoice, 0); });

  function choose(id, keepList?) {
    held = false; const t = getCur();
    if (!keepList && st.list && !(listIds(st.list) || []).includes(id)) st.list = null; // a beat outside the playlist ends the playlist
    el.loop = loopOne();
    if (!id && simple()) { simpleGenre = null; st.sg = null; } // "No beat" and a genre are never both selected
    if (!isBeat(t)) st.last = id; if (t) st.per[t.id] = id; store(st);
    loadBeat(id ? byId(id) : null).then(() => { if (!audio.paused) start(); });
    render();
  }
  const len = d => d ? Math.floor(d / 60) + ':' + String(Math.round(d % 60)).padStart(2, '0') : '';
  const art = t => t.art || (t.url ? t.url.split('/').pop().replace(/(-2)?\.mp3$/, '') : t.category === 'Beats' ? 'mine' : 'voice');
  const on = t => !!curBeat && curBeat.id === t.id;
  function row(t) { const inPl = editing && myPl(editing)?.ids.includes(t.id); return `<button type="button" class="${editing ? (inPl ? 'on inpl' : '') : on(t) ? 'on' : ''}" data-beat="${esc(t.id)}" data-art="${esc(art(t))}"><i class="bart"></i><b>${esc(t.title)}</b><small>${inPl ? '✓ in this playlist' : esc(t.sub || len(t.duration))}</small></button>`; }
  const grid = (h, list) => `${h ? `<h6>${h}</h6>` : ''}<div class="moods">${list.join('')}</div>`;
  // 7e: a row you swipe, drag or move with the arrow keys; voice tracks and beats use the same cards
  const hgrid = (h, list, cls = '') => `${h ? `<h6>${h}</h6>` : ''}<div class="moods mixg ${cls}">${list.join('')}</div>`; // Kheron 26 Dec: no sideways sliding; everything fits the width
  const voiceRow = (head = true) => { const V = getTracks().filter(t => !isBeat(t)), c = getCur(); if (!V.length || isBeat(c)) return '';
    const off = `<button type="button" class="${voiceOff ? 'on' : ''}" data-voice="" data-art="none"><i class="bart"></i><b>No voice</b><small>beat only</small></button>`;
    return (head ? `<h5 class="vh">Voice</h5>` : '') + hgrid('', [off, ...V.map(t => `<button type="button" class="${t === c && !voiceOff ? 'on' : ''}" data-voice="${esc(t.id)}" data-art="voice"><i class="bart"></i><b>${esc(t.title)}</b><small>${t === c ? (voiceOff ? 'silent' : 'playing now') : len(t.duration) || 'voice'}</small></button>`)], 'mixv') + `<h5 class="bh">Beat</h5>`; };
  function setVoiceOn(on) { voiceOff = !on; audio.muted = voiceOff || vMuted; if (vg) vg.gain.value = voiceOff || vMuted ? 0 : vVol; label(); }
  // ---------- Edit: rename, mute, archive or delete genres and beats, just for you ----------
  let editSet = false;
  const setRow = (kind: Kind, x: { id: string }, name: string, was: string) => { const m = !!pref(kind, x.id).muted, n = esc(name); return `<div class="bset${m ? ' bmuted' : ''}" data-kind="${kind}" data-id="${esc(x.id)}"><input maxlength="40" value="${n}" placeholder="${esc(was)}" aria-label="Name of ${n}"><button type="button" data-set="mute" aria-pressed="${m}" title="${m ? 'Unmute' : 'Mute'}" aria-label="${m ? 'Unmute' : 'Mute'} ${n}">${m ? '🔇' : '🔊'}</button><button type="button" data-set="archived">Archive</button><button type="button" data-set="deleted" class="del">Delete</button></div>`; };
  function renderEdit() {
    const g = (simpleGenre && !simpleGenre.mine ? simpleGenre : REAL()[0]) || null; simpleGenre = g;
    const base = g && BASE_SET.find(x => x.id === g.id), arch = (kind: Kind, L: { id: string; t: string }[]) => L.filter(x => pref(kind, x.id).gone === 'archived').map(x => `<div class="bset" data-kind="${kind}" data-id="${esc(x.id)}"><span>${esc(pref(kind, x.id).name || x.t)}<small>${kind === 'genres' ? 'genre' : 'beat'}</small></span><button type="button" data-set="back">Bring back</button></div>`).join('');
    const archived = arch('genres', BASE_SET.map(x => ({ id: x.id, t: x.name }))) + arch('beats', BASE_SET.flatMap(x => x.beats.map(b => ({ id: b.id, t: b.title }))));
    $('beatList').innerHTML = `<div class="bsethd"><b>Edit genres and beats</b><button type="button" data-setedit="0">Done</button></div><p class="lead">Only you see these changes. Tap a name to rename it. Muted ones are skipped. Deleted ones come back only with Factory reset, in Settings.</p>
      <h6>Genres</h6>${REAL().map(x => setRow('genres', x, x.name, BASE_SET.find(y => y.id === x.id).name)).join('') || '<p class="lead">No genres left.</p>'}
      ${g ? `<h6>Beats in <select id="bsetG" aria-label="Genre">${REAL().map(x => `<option value="${x.id}"${x === g ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></h6>${ordered(g).map(b => setRow('beats', b, b.title, base.beats.find(y => y.id === b.id).title)).join('') || '<p class="lead">No beats left in this genre.</p>'}` : ''}
      ${archived ? `<h6>Archived</h6>${archived}` : ''}`;
  }
  // the set changed (here, on another device, or a switch): same genre open, same beat playing if they are still there
  function remake() {
    SIMPLE = withMine(); if (simpleGenre) simpleGenre = SIMPLE.find(g => g.id === simpleGenre.id) || null;
    if (curBeat && simple() && BASE_SET.some(g => g.beats.some(b => b.id === curBeat.id))) {
      const now = byId(curBeat.id);
      if (now) curBeat = now;
      else { const was = !el.paused && !held, nx = nextBeat(); el.pause(); if (nx) { loadBeat(nx).then(() => { if (was) playAlone(); }); st.last = nx.id; if (getCur()) st.per[getCur().id] = nx.id; store(st); } else choose(null); }
    }
    label(); render();
  }
  function onSetClick(t): boolean {
    const ed = t.closest('[data-setedit]'); if (ed) { editSet = ed.dataset.setedit === '1'; render(); return true; }
    const b = t.closest('[data-set]'); if (!b) return !!t.closest('.bset,#bsetG');
    const box = b.closest('.bset'), kind = box.dataset.kind as Kind, id = box.dataset.id, what = b.dataset.set, name = (kind === 'genres' ? SIMPLE.find(g => g.id === id)?.name : byId(id)?.title) || '';
    if (what === 'mute') setPref(kind, id, { muted: !pref(kind, id).muted });
    else if (what === 'back') setPref(kind, id, { gone: undefined });
    else { setPref(kind, id, { gone: what }); toast(`${what === 'archived' ? 'Archived' : 'Deleted'} "${name}".`, false, 6000, { label: 'UNDO', run: () => { setPref(kind, id, { gone: undefined }); remake(); } }); }
    remake(); return true;
  }
  addEventListener('mp:flags', () => { if (simple()) remake(); });
  $('beatDlg').addEventListener('change', e => {
    const t = e.target as El; if (t.id === 'bsetG') { simpleGenre = SIMPLE.find(g => g.id === t.value) || null; render(); return; }
    const box = t.closest('.bset') as HTMLElement; if (!box || t.tagName !== 'INPUT') return;
    const n = t.value.trim(); if (!n) t.value = t.placeholder; setPref(box.dataset.kind as Kind, box.dataset.id, { name: n && n !== t.placeholder ? n : undefined });
    SIMPLE = withMine(); if (simpleGenre) simpleGenre = SIMPLE.find(g => g.id === simpleGenre.id) || null; if (curBeat && simple()) curBeat = byId(curBeat.id) || curBeat; label(); // no redraw: the tap that ended the typing may be on another button
  });
  // ---------- your own beat playlist, filled from any genre (Kheron 30 Dec: "like a playlist of voice tracks") ----------
  function renderBuild() {
    const p = myBpl(building), R = REAL(), loved = SIMPLE.find(g => g.id === 'loved'), from = [...R, ...(loved?.beats.length ? [loved] : [])];
    const g = from.find(x => x.id === browse) || from[0]; browse = g?.id || null;
    $('beatTitle').textContent = 'Your playlist'; $('beatLead').textContent = 'Tap beats from any genre to add them. Tap again to take one out.';
    $('beatList').classList.add('bbuild');
    const chips = from.map(x => `<button type="button" data-bpbrowse="${esc(x.id)}" class="${x === g ? 'on' : ''}">${esc(x.name)}</button>`).join('');
    const rows = (g ? g.beats : []).map(b => { const inPl = p.ids.includes(b.id); return `<button type="button" class="${inPl ? 'on inpl' : ''}" data-beat="${esc(b.id)}" data-art="${esc(art(b))}" aria-pressed="${inPl}"><i class="bart"></i><b>${esc(b.title)}</b><small>${inPl ? '✓ in this playlist' : esc(b.sub || '')}</small></button>`; });
    const inIt = p.ids.map(id => SIMPLE.flatMap(x => x.beats).find(b => b.id === id)).filter(Boolean);
    $('beatList').innerHTML = `<div class="bpbar edit"><input id="bbName" maxlength="40" value="${esc(p.name)}" aria-label="Playlist name"><span>${inIt.length} beat${inIt.length === 1 ? '' : 's'} in this playlist</span><div class="bpacts"><button type="button" data-bpdel="${esc(p.id)}">Delete</button><button type="button" class="go" data-bpdone="1">Done</button></div></div>`
      + `<h6>Add from</h6><div class="bmodes bbrowse">${chips}</div>` + hgrid('', rows, 'bbrows')
      + (inIt.length ? `<h6>In this playlist, in play order</h6><p class="lead bbin">${inIt.map((b, i) => `${i + 1}. ${esc(b.title)}`).join(' · ')}</p><p class="lead">Drag ⠿ to change the order once you tap Done.</p>` : '');
  }
  function saveBpl(p: BeatPl) { setBeatPls(beatPls().map(x => (x.id === p.id ? p : x))); SIMPLE = withMine(); if (simpleGenre) simpleGenre = SIMPLE.find(g => g.id === simpleGenre.id) || null; }
  function bplName() { const p = building && myBpl(building), n = ($('bbName') as El)?.value?.trim(); if (p && n && n !== p.name) { saveBpl({ ...p, name: n.slice(0, 40) }); track('Memo Pad: Edited Beat Playlist', { beat_count: p.ids.length }); } }
  function bplDone() { bplName(); const id = building; building = null; $('beatList').classList.remove('bbuild'); const g = SIMPLE.find(x => x.id === id); if (g) { simpleGenre = g; st.sg = g.id; store(st); } }
  function toggleLoveBeat(id: string) {
    const on = !isLovedBeat(id), b = byId(id); setLoved(id, on);
    const g = simpleOf(id); track(on ? 'Memo Pad: Loved Beat' : 'Memo Pad: Unloved Beat', { beat: b?.title || '', genre: g?.name || '' });
    remake(); toast(on ? 'Added to ♥ Loved beats' : 'Removed from Loved beats', false, 1500);
  }
  function onOwnClick(t: any): boolean {
    const lv = t.closest('[data-love]'); if (lv) { toggleLoveBeat(lv.dataset.love); return true; }
    if (building) { const b = t.closest('[data-beat]'); if (b && b.dataset.beat) { const p = myBpl(building); if (!p) return true; const id = b.dataset.beat, had = p.ids.includes(id);
      bplName(); const q = myBpl(building); saveBpl({ ...q, ids: had ? q.ids.filter(x => x !== id) : [...q.ids, id] }); track('Memo Pad: Edited Beat Playlist', { beat_count: q.ids.length + (had ? -1 : 1) }); render(); return true; } }
    const x = t.closest('[data-bpnew],[data-bpedit],[data-bpdone],[data-bpdel],[data-bpbrowse]'); if (!x) return false;
    const d = x.dataset;
    if (d.bpnew) { const p = { id: 'bpl:' + Date.now().toString(36), name: `My beats ${beatPls().length + 1}`, ids: [] }; setBeatPls([...beatPls(), p]); SIMPLE = withMine(); building = p.id; browse = simpleGenre && !simpleGenre.mine ? simpleGenre.id : null; track('Memo Pad: Created Beat Playlist'); render(); setTimeout(() => { const n = $('bbName') as El; n?.focus(); n?.select?.(); }, 50); return true; }
    if (d.bpedit) { building = d.bpedit; browse = null; render(); if (d.rename) setTimeout(() => { const n = $('bbName') as El; n?.focus(); n?.select?.(); }, 50); return true; }
    if (d.bpbrowse) { bplName(); browse = d.bpbrowse; render(); return true; }
    if (d.bpdone) { bplDone(); render(); return true; }
    if (d.bpdel) {
      const all = beatPls(), i = all.findIndex(p => p.id === d.bpdel), p = all[i]; if (!p) return true;
      setBeatPls(all.filter(x => x !== p)); building = null; $('beatList').classList.remove('bbuild'); if (simpleGenre?.id === p.id) { simpleGenre = null; st.sg = null; store(st); }
      track('Memo Pad: Deleted Beat Playlist'); remake();
      toast(`Deleted "${p.name}". The beats stay in their genres.`, false, 6000, { label: 'UNDO', run: () => { const L = beatPls().slice(); L.splice(Math.min(i, L.length), 0, p); setBeatPls(L); remake(); } });
      return true;
    }
    return false;
  }
  // a beat tapped in a genre or one of your playlists: the next one follows from there
  document.getElementById('beatDlg')?.addEventListener('click', e => { const b = (e.target as any).closest?.('[data-beat]'); if (b && b.dataset.beat && simple() && !building && !(e.target as any).closest('[data-love]')) fromGroup(simpleGenre); }, true);
  function renderSimple() {
    { const m = document.getElementById('beatModes'); if (m) m.innerHTML = ''; }
    if (editSet && own()) { $('beatTitle').textContent = 'Beats'; $('beatLead').textContent = ''; renderEdit(); return; }
    if (building && own() && myBpl(building)) { renderBuild(); return; }
    building = null; $('beatList').classList.remove('bbuild');
    const vr = ''; // Kheron 26 Dec: no affirmation tracks in Mix, the beats sit right at the top (voice tracks stay in the playlist)
    $('beatTitle').textContent = vr ? 'Voice' : 'Beats';
    $('beatLead').textContent = vr ? 'Pick a voice track, or No voice. The beat keeps playing.' : 'Pick a genre, then a beat. It plays straight away, and the next beat in the genre follows on.';
    if (!simpleGenre && curBeat) simpleGenre = simpleOf(curBeat.id) || null;
    const none = `<button type="button" class="${!curBeat && !simpleGenre ? 'on' : ''}" data-beat="" data-art="none"><i class="bart"></i><b>No beat</b><small>voice only</small></button>`;
    const genres = SIMPLE.map(g => `<button type="button" class="${simpleGenre === g ? 'on' : ''}" data-sg="${g.id}" data-art="${g.art}"><i class="bart"></i><b>${esc(g.name)}</b><small>${esc(g.sub)}${g.mine && !g.beats.length ? '' : ` · ${g.beats.length} ${g.dir ? 'sounds' : g.beats.length === 1 ? 'beat' : 'beats'}`}</small></button>`).join('');
    const list = simpleGenre ? hgrid(`2. Pick a beat · ${esc(simpleGenre.name)}<small class="ordhint">Drag ⠿ to set the order they play${shown('beat_mute') ? ' · 🔊 mutes a beat so the playlist skips it' : ''}${beatOrder(simpleGenre.id).length ? ` · <button type="button" class="lnkbtn" data-ordreset="${simpleGenre.id}">Reset order</button>` : ''}</small>`, ordered(simpleGenre).map((b, i) => row(b).replace('<i class="bart"></i>', `<span class="bdrag" role="button" tabindex="0" aria-label="Move ${esc(b.title)}: arrow keys up or down" data-drag="${esc(b.id)}">⠿</span>${!shown('beat_mute') ? '' : `<span class="bmute" role="button" tabindex="0" aria-pressed="${isMuted(b.id)}" aria-label="${isMuted(b.id) ? 'Unmute' : 'Mute'} ${esc(b.title)} in the playlist" data-mute="${esc(b.id)}">${isMuted(b.id) ? '🔇' : '🔊'}</span>`}<i class="bart"></i><em class="bnum">${i + 1}</em>`).replace('<button type="button" class="', `<button type="button" class="${isMuted(b.id) ? 'bmuted ' : ''}`)), 'ordg') : '';
    // Kheron 26 Dec: Shuffle beside Repeat beat and Play on (plays every beat in the genre once, in a random order, then reshuffles)
    // its own setting (st.sshuf), so the order people dragged stays the default until they pick Shuffle
    const shuf = !loopOne() && !!st.sshuf;
    const modes = [['one', '↻ Repeat beat'], ['on', '→ Play on'], ['shuf', '⤨ Shuffle']].map(([m, l]) => `<button type="button" data-mode="${m}" class="${(m === 'one' ? loopOne() : m === 'shuf' ? shuf : !loopOne() && !shuf) ? 'on' : ''}">${l}</button>`).join('');
    const mineHead = simpleGenre?.mine ? (simpleGenre.id === 'loved' ? (simpleGenre.beats.length ? '' : '<p class="lead">Tap ♡ on any beat to keep it here. Your loved beats then play one after another, like a genre.</p>')
      : `<p class="bplhd"><button type="button" class="lnkbtn" data-bpedit="${esc(simpleGenre.id)}">${simpleGenre.beats.length ? 'Add or take out beats' : '＋ Add beats'}</button> · <button type="button" class="lnkbtn" data-bpedit="${esc(simpleGenre.id)}" data-rename="1">Rename</button> · <button type="button" class="lnkbtn" data-bpdel="${esc(simpleGenre.id)}">Delete</button></p>${simpleGenre.beats.length ? '' : '<p class="lead">Empty for now. Tap Add beats, then tap beats from any genre.</p>'}`) : '';
    const hearts = (html: string) => !own() ? html : html.replace(/<button type="button" class="([^"]*)" data-beat="([^"]+)"([^>]*)>/g, (m, c, id, rest) => { const on = isLovedBeat(id);
      return `<button type="button" class="${c} hasl" data-beat="${id}"${rest}><span class="blove${on ? ' on' : ''}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${on ? 'Remove from Loved' : 'Love this beat'}" title="${on ? 'Loved' : 'Love this beat'}" data-love="${id}">${on ? '♥' : '♡'}</span>`; });
    const newPl = own() ? `<button type="button" data-bpnew="1" data-art="plnew" class="bpnew"><i class="bart"></i><b>＋ New playlist</b><small>beats from any genre</small></button>` : '';
    $('beatList').innerHTML = vr + (vr ? '<p class="lead">Pick a genre, then a beat. It plays straight away, and the next beat in the genre follows on.</p>' : '') + grid(`1. Pick a genre${own() ? ' or playlist <button type="button" class="lnkbtn setedit" data-setedit="1">Edit</button>' : ''}`, [none, genres, newPl]) + (SIMPLE.length ? hearts(list).replace('</h6>', '</h6>' + mineHead) : '<p class="lead">You have no genres left. Tap Edit to bring back archived ones, or use Factory reset in Settings.</p>');
    $('beatModes').innerHTML = `<h6>When a beat ends</h6><div class="bmodes">${modes}</div>`; // Kheron 30 Dec: Mix reads voice/beat/speed, then when a beat ends, then the beats
    waitPaint();
    $('beatVolLbl').textContent = 'Beat';
    ($('beatVol') as El).value = String(Math.round(st.vol * 100)); $('beatVolTxt').textContent = Math.round(st.vol * 100) + '%';
  }
  function render() {
    if (simple()) return renderSimple();
    { const m = document.getElementById('beatModes'); if (m) m.innerHTML = ''; }
    const overBeat = isBeat(getCur()), B = beats(), V = voices();
    $('beatTitle').textContent = overBeat ? 'Voice over the beat' : 'Beat';
    $('beatLead').textContent = overBeat ? 'Pick a voice track to play over this beat. They start and stop together.' : 'Pick a beat or a playlist. It starts and stops with the voice, and keeps playing when you leave the app.';
    const none = `<button type="button" class="${!curBeat ? 'on' : ''}" data-beat="" data-art="none"><i class="bart"></i><b>${overBeat ? 'No voice' : 'No beat'}</b><small>${overBeat ? 'beat only' : 'voice only'}</small></button>`;
    const beatList = (shown('beat_playlists') ? playBar() : '') + grid('', [none]) + (B.length ? grid(`Your beats${onToLibrary ? ` <button type="button" class="lnkbtn" data-move="1">Is one a song? Move it to my library</button>` : ''}`, B.map(row)) : '') + GENRES.map(g => BUILT.filter(b => b.genre === g)).map((L, i) => L.length ? hgrid(GENRES[i], L.map(row)) : '').join('') + grid('Sounds · no beat', SOUNDS.filter(b => !st.hidden.includes(b.id)).map(row)) + (shown('make_beat') ? makeBox() : '');
    const voiceList = V.length ? grid('', [none, ...V.map(row)]) : '<p class="lead">No voice tracks yet. Make one in the Reader.</p>';
    $('beatList').innerHTML = overBeat ? voiceList + `<details><summary>Or layer another beat</summary>${beatList}</details>` : voiceRow() + beatList + (V.length ? `<details><summary>Use another track as the beat</summary>${grid('', V.map(row))}</details>` : '');
    $('ybTiles').innerHTML = YT_BEATS.map(b => `<button type="button" class="${curBeat?.yt === b.url ? 'on' : ''}" data-beat="yt:${esc(b.url)}" data-art="${b.art}"><i class="bart"></i><b>${esc(b.name)}</b><small>${esc(b.sub)}</small></button>`).join('');
    document.querySelectorAll('#beatDlg .yth, #ybTiles, #beatDlg .ybrow, #ybRes').forEach(x => { (x as El).hidden = overBeat; });
    $('beatVolLbl').textContent = overBeat ? 'Voice' : 'Beat';
    ($('beatVol') as El).value = String(Math.round(st.vol * 100)); $('beatVolTxt').textContent = Math.round(st.vol * 100) + '%';
  }

  // ---------- playlists and what plays after a beat ends ----------
  // mode: 'one' repeat this beat · 'on' play on (next in order) · 'genre' shuffle this genre · 'all' shuffle everything.
  // With a playlist playing: 'one' repeat beat, 'on' in order, 'genre'/'all' shuffle the playlist.
  const myPl = id => st.pls.find(p => p.id === id);
  const listIds = id => { const m = MP_MIXES.find(x => x.id === id); return m ? m.urls.map(u => 'mp:' + u) : myPl(id)?.ids || null; };
  const plName = id => MP_MIXES.find(x => x.id === id)?.name || myPl(id)?.name || 'Playlist';
  const loopOne = () => st.mode === 'one';
  const allBeats = () => [...getTracks().filter(isBeat).map(t => ({ ...t, genre: 'Your beats' })), ...BUILT];
  function pool() {
    if (simple()) { const g = groupNow(); if (!g) return []; const L = ordered(g), on = shown('beat_mute') || own() ? L.filter(b => !isMuted(b.id)) : L; return on.length ? on : L; } // muted beats are skipped
    if (st.list) return (listIds(st.list) || []).filter(id => !st.hidden.includes(id)).map(byId).filter(t => t && !isYt(t));
    const A = allBeats();
    if (st.mode === 'genre') { const g = A.find(b => b.id === curBeat?.id)?.genre; return g ? A.filter(b => b.genre === g) : A; }
    return A;
  }
  let bag: string[] = [];
  function nextBeat() {
    const P = pool(); if (!P.length) return null;
    const i = P.findIndex(b => b.id === curBeat?.id);
    const shuffle = simple() ? !loopOne() && !!st.sshuf : st.mode === 'genre' || st.mode === 'all';
    if (shuffle && P.length > 1) {
      if (simple()) { // a shuffled deck: every beat once before any repeats, and never the same beat twice in a row
        const ids = P.map(b => b.id); bag = bag.filter(id => ids.includes(id) && id !== curBeat?.id);
        if (!bag.length) { bag = ids.filter(id => id !== curBeat?.id); for (let k = bag.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [bag[k], bag[r]] = [bag[r], bag[k]]; } }
        const id = bag.shift(); return P.find(b => b.id === id) || P[(i + 1) % P.length];
      }
      let j; do j = Math.floor(Math.random() * P.length); while (j === i); return P[j];
    }
    return P[(i + 1) % P.length];
  }
  async function advance() {
    if (!curBeat || isYt(curBeat)) return;
    // sounds always loop; in the Ambience playlist each sound loops for about 5 minutes, then the next one plays
    const amb = simple() && (!!groupNow()?.dir || !!groupNow()?.mine) && !loopOne(); // a sound in your own playlist also moves on after about 5 minutes
    if (loopOne() || (SOUNDS.some(x => x.id === curBeat.id) && (!amb || ++sndLoops < AMBIENCE_LOOPS))) { el.currentTime = 0; el.play().catch(() => {}); return; }
    sndLoops = 0;
    await go(nextBeat());
  }
  // ---------- Voice | Beat switch under the player: the same row of buttons moves the voice or the beat ----------
  const hist = []; // beats you've heard, so "previous" works in shuffle too
  async function go(nx, back?) {
    if (!nx) return; const was = curBeat, wasPlaying = !el.paused;
    if (!back && was && !isYt(was)) { hist.push(was.id); if (hist.length > 30) hist.shift(); }
    await loadBeat(nx); if (!audio.paused || wasPlaying) { if (audio.paused) playAlone(); else start(); }
    if ($('beatDlg').classList.contains('open')) render(); vbPaint(); try { bmPaint(); } catch {}
  }
  function prevBeat() {
    if (el.currentTime > 4) return null; // like a music app: first press goes back to the start of this beat
    const id = hist.pop(); if (id) return byId(id);
    const P = pool(), i = P.findIndex(b => b.id === curBeat?.id); return P.length ? P[(i - 1 + P.length) % P.length] : null;
  }
  function playAlone() { held = false; priming = false; graph(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); el.muted = bMuted; if (gain) { if (ctx) gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.value = bMuted ? 0 : st.vol; } el.play().catch(() => {}); }
  let vbOn = 'voice';
  const ICON = { play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>', pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>' };
  const fmt = t => (t = Math.max(0, Math.floor(t || 0)), Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
  function vbPaint() {
    const box = $('vbSwitch'); if (!box) return;
    const show = !!curBeat && !isYt(curBeat); box.hidden = !show; if (!show && vbOn === 'beat') vbOn = 'voice';
    document.body.classList.toggle('vbbeat', vbOn === 'beat');
    $('vbVoice').classList.toggle('on', vbOn === 'voice'); $('vbBeat').classList.toggle('on', vbOn === 'beat');
    $('vbBeatName').textContent = curBeat ? curBeat.title : '';
    const playing = !el.paused && !held; $('bcPlayIc').innerHTML = playing ? ICON.pause : ICON.play; $('bcPlay').setAttribute('aria-label', playing ? 'Pause the beat' : 'Play the beat');
    const shuf = simple() ? !loopOne() && !!st.sshuf : st.mode === 'genre' || st.mode === 'all'; $('bcShuf').classList.toggle('on', shuf); $('bcShuf').title = shuf ? 'Shuffle is on' : 'Shuffle is off';
    vbTime();
  }
  function vbTime() {
    if (vbOn !== 'beat') return; const d = el.duration || 0, t = el.currentTime || 0;
    if (!dragging) ($('bcSeek') as El).value = d ? String(Math.round(t / d * 1000)) : '0';
    $('bcSeek').style.setProperty('--p', (d ? t / d * 100 : 0) + '%');
    $('bcNow').textContent = fmt(t); $('bcDur').textContent = fmt(d);
  }
  // ---------- Beat mode (Kheron 26 Dec): tapping Mix turns the whole main player into the beat player ----------
  // same layout as the voice player: beat name, time, progress line, back/next beat, ±15 s, and back/next playlist (genre).
  // Speed is hidden. Tapping the Mix button again (it says "Voice") goes back to the voice player.
  // The originals stay in the page and are hidden; twins with bm_ ids are driven from the beat.
  var bm = false, bmBuilt = false;
  const PLAY_D = 'M18 10 L54 32 L18 54 Z', PAUSE_D = 'M16 10 h10 v44 h-10 Z M38 10 h10 v44 h-10 Z';
  const twin = (id: string) => { const o = $(id); if (!o) return null; const c = o.cloneNode(true) as HTMLElement; c.id = 'bm_' + id; c.querySelectorAll('[id]').forEach(x => { x.id = 'bm_' + x.id; }); c.classList.add('bmtwin'); c.removeAttribute('hidden'); o.after(c); return c; };
  let bmHideT: any = 0;
  function bmVolShow() { const r = $('bm_muteRow'), mv = $('bm_muteVol') as any; if (!r || !mv) return; mv.value = String(Math.round(st.vol * 100)); r.classList.add('open'); clearTimeout(bmHideT); bmHideT = setTimeout(() => r.classList.remove('open'), 4000); }
  function bmMutePaint() { const b = $('bm_muteV'); if (!b) return; b.setAttribute('aria-pressed', String(bMuted)); const t = bMuted ? 'Unmute the beat' : 'Mute the beat'; b.title = t; b.setAttribute('aria-label', t); }
  function bmBuild() {
    if (bmBuilt) return; bmBuilt = true;
    ['nowT', 'clock', 'tline'].forEach(twin);
    const ctr = document.querySelector('.ctrls') as HTMLElement; if (ctr) { const c = ctr.cloneNode(true) as HTMLElement; c.querySelectorAll('[id]').forEach(x => { x.id = 'bm_' + x.id; }); c.classList.add('bmtwin', 'bmctrls'); ctr.after(c); }
    const pl = document.createElement('div'); pl.className = 'plnow bmtwin'; pl.id = 'bm_pl'; ($('bm_tline') || $('tline'))?.after(pl);
    { const mr = $('muteRow'); if (mr) { const c = mr.cloneNode(true) as HTMLElement; c.id = 'bm_muteRow'; c.querySelectorAll('[id]').forEach(x => { x.id = 'bm_' + x.id; }); c.classList.add('bmtwin'); mr.after(c); } } // the beat's mute, in the same place as the voice's
    const lab = (id, t) => { const b = $(id); if (b) { b.title = t; b.setAttribute('aria-label', t); } };
    lab('bm_prevCh', 'Previous beat'); lab('bm_nextCh', 'Next beat'); lab('bm_back', 'Back 15 seconds in the beat'); lab('bm_fwd', 'Forward 15 seconds in the beat'); lab('bm_play', 'Play the beat');
    $('bm_prevCh').onclick = () => { const p = prevBeat(); if (p) go(p, true); else { el.currentTime = 0; bmPaint(); } };
    $('bm_nextCh').onclick = () => go(nextBeat());
    $('bm_back').onclick = () => { el.currentTime = Math.max(0, el.currentTime - 15); bmTime(); };
    $('bm_fwd').onclick = () => { const d = el.duration || 0; el.currentTime = d ? Math.min(d - 0.5, el.currentTime + 15) : el.currentTime + 15; bmTime(); };
    { const b = $('bm_muteV'); if (b) { b.onclick = e => { e.stopPropagation(); bMuted = !bMuted; el.muted = bMuted; if (gain && ctx) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.value = bMuted ? 0 : (!el.paused && !held ? st.vol : gain.gain.value); } bmMutePaint(); if (matchMedia('(hover: none)').matches) bmVolShow(); track(bMuted ? 'Memo Pad: Beat Muted' : 'Memo Pad: Beat Unmuted'); }; bmMutePaint(); }
      // the beat's volume bar: same setting as the Beat slider in Mix (st.vol)
      const mv = $('bm_muteVol') as any; if (mv) { mv.setAttribute('aria-label', 'Beat volume'); mv.addEventListener('click', e => e.stopPropagation()); mv.closest('.mwrap')?.addEventListener('pointerenter', () => { mv.value = String(Math.round(st.vol * 100)); });
        mv.addEventListener('input', e => { e.stopPropagation(); if (bMuted && +mv.value > 0) { bMuted = false; el.muted = false; bmMutePaint(); } setVol(+mv.value / 100); const bv = $('beatVol') as any; if (bv && $('beatVolLbl')?.textContent !== 'Voice') { bv.value = mv.value; $('beatVolTxt').textContent = mv.value + '%'; } bmVolShow(); }); } }
    $('bm_play').onclick = () => { if (!curBeat) { openSheet(); return; } if (el.paused || held) playAlone(); else { held = true; fade(0, 0.4); setTimeout(() => el.pause(), 420); } setTimeout(bmPaint, 450); };
    const L = $('bm_tline'); if (L) { L.querySelectorAll('.tlbar em').forEach(e => e.remove());
      const seek = (x: number) => { const r = L.querySelector('.tlbar').getBoundingClientRect(), d = el.duration || 0; if (!d || !isFinite(d)) return; el.currentTime = Math.min(d - 0.3, Math.max(0, (x - r.left) / r.width * d)); bmTime(); };
      let dn = false; L.addEventListener('pointerdown', e => { dn = true; L.classList.add('drag'); try { L.setPointerCapture(e.pointerId); } catch {} seek(e.clientX); });
      L.addEventListener('pointermove', e => { if (dn) seek(e.clientX); }); const up = () => { dn = false; L.classList.remove('drag'); }; L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up); }
    $('bm_pl').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; if (b.dataset.love) { toggleLoveBeat(b.dataset.love); bmPaint(); } else if (b.dataset.g) genreStep(+b.dataset.g); else if (b.dataset.list) { graph(); render(); $('beatDlg').classList.add('open'); } });
  }
  function genreStep(dir: number) {
    const G = SIMPLE.filter(g => g.beats.length && !p_('genres', g.id).muted); if (!G.length) return; const now = groupNow() || G[0];
    const g = G[(Math.max(0, G.indexOf(now)) + dir + G.length) % G.length]; simpleGenre = g; st.sg = g.id; fromGroup(g); const first = ordered(g)[0]; if (first) go(first);
  }
  function bmTime() {
    if (!bm || !bmBuilt) return; const d = isFinite(el.duration) ? el.duration || 0 : 0, t = el.currentTime || 0, f = d ? Math.min(1, t / d) : 0;
    const ck = $('bm_clock'); if (ck) ck.textContent = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    const L = $('bm_tline'); if (L) { (L.querySelector('.tlbar i') as HTMLElement).style.width = f * 100 + '%'; (L.querySelector('.tlbar b') as HTMLElement).style.left = f * 100 + '%'; L.setAttribute('aria-valuenow', String(Math.round(f * 100))); }
    if ($('bm_tlA')) { $('bm_tlA').textContent = fmt(t); $('bm_tlB').textContent = d ? '-' + fmt(d - t) : ''; }
  }
  function bmPaint() {
    if (!bm) return; bmBuild();
    const g = groupNow(), L = g ? ordered(g) : [], i = L.findIndex(b => b.id === curBeat?.id);
    { const n = $('bm_nowT'); if (n) { n.textContent = curBeat ? curBeat.title : 'Pick a beat'; const sm = document.createElement('small'); sm.textContent = curBeat ? [g?.name, curBeat.sub].filter(Boolean).join(' · ') : ''; n.appendChild(sm); } }
    $('bm_pl').innerHTML = `<button type="button" data-g="-1" title="Previous playlist" aria-label="Previous beat playlist">‹</button> ${esc(g ? g.name : 'Beats')}${i >= 0 ? ` · ${i + 1} of ${L.length}` : ''} <button type="button" data-g="1" title="Next playlist" aria-label="Next beat playlist">›</button><button type="button" data-list="1" class="bmlist" title="All beats" aria-label="See all beats">☰</button>${own() && curBeat && BASE_SET.some(x => x.beats.some(y => y.id === curBeat.id)) ? (lv => `<button type="button" data-love="${esc(curBeat.id)}" class="bmlove${lv ? ' on' : ''}" aria-pressed="${lv}" title="${lv ? 'Loved' : 'Love this beat'}" aria-label="${lv ? 'Remove this beat from Loved' : 'Love this beat'}">${lv ? '♥' : '♡'}</button>`)(isLovedBeat(curBeat.id)) : ''}`;
    const playing = !el.paused && !held; $('bm_playIcon')?.setAttribute('d', playing ? PAUSE_D : PLAY_D); $('bm_play')?.classList.toggle('on', playing);
    $('bm_play')?.setAttribute('aria-label', playing ? 'Pause the beat' : 'Play the beat');
    bmTime();
  }
  function setBeatMode(on: boolean) {
    bm = on; document.body.classList.toggle('beatmode', on);
    if (on) {
      bmBuild();
      // Kheron 27 Dec: stays silent until a beat is picked from the list (no beat chosen or played for them)
      bmPaint();
      window.dispatchEvent(new CustomEvent('mp:beatmode')); // Kheron 27 Dec: the beat list opens straight away so a beat can be chosen
    }
    label(); if (on) track('Memo Pad: Beat Player Opened'); else track('Memo Pad: Beat Player Closed');
  }
  ['timeupdate', 'durationchange', 'loadedmetadata'].forEach(ev => el.addEventListener(ev, bmTime));
  ['play', 'pause', 'emptied', 'loadstart'].forEach(ev => el.addEventListener(ev, () => { try { bmPaint(); } catch {} }));
  let dragging = false;
  if ($('vbSwitch')) {
    $('vbVoice').onclick = () => { vbOn = 'voice'; vbPaint(); };
    $('vbBeat').onclick = () => { vbOn = 'beat'; vbPaint(); };
    $('bcRestart').onclick = () => { el.currentTime = 0; vbTime(); };
    $('bcPrev').onclick = () => { const p = prevBeat(); if (p) go(p, true); else { el.currentTime = 0; vbTime(); } };
    $('bcNext').onclick = () => go(nextBeat());
    $('bcPlay').onclick = () => { if (el.paused || held) playAlone(); else { held = true; fade(0, 0.4); setTimeout(() => el.pause(), 420); } setTimeout(vbPaint, 450); };
    $('bcShuf').onclick = () => { if (simple()) { st.sshuf = !st.sshuf; if (st.mode === 'one') st.mode = 'on'; } else st.mode = (st.mode === 'genre' || st.mode === 'all') ? 'on' : 'genre'; el.loop = loopOne(); store(st); vbPaint(); toast((simple() ? !st.sshuf : st.mode === 'on') ? 'Shuffle off: beats play in order.' : 'Shuffle on: beats from this genre.', false, 1800); };
    $('bcSeek').addEventListener('input', () => { dragging = true; const d = el.duration || 0; if (d) { el.currentTime = +($('bcSeek') as El).value / 1000 * d; vbTime(); } });
    $('bcSeek').addEventListener('change', () => { dragging = false; });
    ['timeupdate', 'durationchange', 'play', 'pause', 'loadedmetadata'].forEach(ev => el.addEventListener(ev, ev === 'timeupdate' ? vbTime : vbPaint));
  }
  // soften the join between beats (tempos differ): fade out over the last few seconds, the next one fades in
  let joining = false;
  el.addEventListener('timeupdate', () => { const d = el.duration; if (joining || loopOne() || held || !d || !isFinite(d) || d < 30) return; const left = d - el.currentTime; if (left < 3.5) { joining = true; fade(0, Math.max(0.3, left)); } });
  el.addEventListener('seeked', () => { if (joining && el.duration - el.currentTime > 3.5) { joining = false; fade(st.vol, 0.3); } });
  el.addEventListener('playing', () => { if (joining) { joining = false; fade(st.vol, 2.5); } });
  el.addEventListener('ended', advance);
  function playList(id) {
    const ids = (listIds(id) || []).filter(x => byId(x) && !st.hidden.includes(x)); if (!ids.length) { toast('This playlist is empty. Tap Edit to add beats.'); return; }
    st.list = id; if (st.mode === 'one') st.mode = 'on';
    const first = st.mode === 'on' ? ids[0] : ids[Math.floor(Math.random() * ids.length)];
    choose(first, true); track('Memo Pad: Played Beat Playlist', { own: !!myPl(id) });
  }
  const MODES = [['one', '↻ Repeat beat'], ['on', '→ Play on'], ['genre', '⤨ Shuffle genre'], ['all', '⤨ Shuffle all']];
  const LMODES = [['one', '↻ Repeat beat'], ['on', '→ In order'], ['all', '⤨ Shuffle']];
  function playBar() {
    if (moving) return `<div class="bpbar edit"><b>Move a song to your library</b><span>Tap one of Your beats that is really a song. It moves to your MemoPad library under Songs, where the voice plays as the main track and you can add a beat under it.</span><div class="bpacts"><button type="button" class="go" data-move="0">Done</button></div></div>`;
    if (tidying) return `<div class="bpbar edit"><b>Remove beats</b><span>Tap a beat to remove it. MemoPad beats are hidden (you can bring them back), your own beats are deleted. Both have Undo.</span><div class="bpacts">${st.hidden.length ? `<button type="button" data-unhide="1">Bring back hidden (${st.hidden.length})</button>` : ''}<button type="button" class="go" data-tidy="0">Done</button></div></div>`;
    if (editing) { const p = myPl(editing); return `<div class="bpbar edit"><input id="bplName" maxlength="40" value="${esc(p?.name || '')}" aria-label="Playlist name"><span>Tap beats to add or take them out (${p?.ids.length || 0})</span><div class="bpacts"><button type="button" data-pldel="${esc(editing)}">Delete</button><button type="button" class="go" data-pldone="1">Done</button></div></div>`; }
    const modes = (st.list ? LMODES : MODES).map(([m, l]) => `<button type="button" data-mode="${m}" class="${(st.mode === m || (st.list && m === 'all' && st.mode === 'genre')) ? 'on' : ''}">${l}</button>`).join('');
    const tile = (id, name, sub, mine?) => `<button type="button" class="${st.list === id ? 'on' : ''}" data-pl="${esc(id)}" data-art="${mine ? 'mypl' : esc(id.slice(4))}"><i class="bart"></i><b>${esc(name)}</b><small>${esc(sub)}</small></button>`;
    const now = st.list ? `<p class="bpnow">Playing <b>${esc(plName(st.list))}</b>${myPl(st.list) ? ` · <button type="button" class="lnkbtn" data-pledit="${esc(st.list)}">Edit</button>` : ''} · <button type="button" class="lnkbtn" data-plx="1">Stop playlist</button></p>` : '';
    return `<h6>When a beat ends</h6><div class="bmodes">${modes}</div>${now}<h6>Playlists</h6><div class="moods">${MP_MIXES.map(m => tile(m.id, m.name, m.sub)).join('')}${st.pls.map(p => tile(p.id, p.name, `${p.ids.length} beat${p.ids.length === 1 ? '' : 's'} · yours`, true)).join('')}<button type="button" data-plnew="1" data-art="plnew"><i class="bart"></i><b>＋ New playlist</b><small>pick your own beats</small></button></div><p class="bpnow"><button type="button" class="lnkbtn" data-tidy="1">Remove beats I don't want</button></p>`;
  }
  // ---------- make a beat from a description (ElevenLabs Music through /api/music), saved to Your beats ----------
  const IDEAS = ['Upbeat afrobeats with piano, shakers and bright guitar', 'Piano hip-hop, boom bap drums, confident', 'Chill lofi with dusty piano and vinyl crackle', 'Dancehall riddim with warm piano chords', 'Afro pop with a catchy piano hook'];
  let making = false;
  const opts = (L, v) => L.map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>${l}</option>`).join('');
  function makeBox() {
    return `<h6>✨ Make a beat</h6><div class="bmake"><textarea id="bmkQ" rows="2" maxlength="300" placeholder="Describe your beat, e.g. upbeat afrobeats with piano and shakers">${esc(($('bmkQ') as El)?.value || '')}</textarea>
      <div class="bideas">${IDEAS.map(x => `<button type="button" data-idea="${esc(x)}">${esc(x.split(',')[0])}</button>`).join('')}</div>
      <div class="bmkrow"><select id="bmkMood" aria-label="Feel">${opts([['upbeat', 'Upbeat'], ['calm', 'Calm']], ($('bmkMood') as El)?.value || 'upbeat')}</select><select id="bmkLen" aria-label="Length">${opts([['60', '1 min'], ['120', '2 min'], ['180', '3 min']], ($('bmkLen') as El)?.value || '120')}</select><button type="button" class="go" data-make="1" ${making ? 'disabled' : ''}>${making ? 'Making…' : 'Make it'}</button></div>
      <p class="lead" id="bmkInfo">${making ? 'Making your beat… this takes about a minute. You can keep listening.' : 'It saves to Your beats, on every device.'}</p></div>`;
  }
  async function makeBeat() {
    const q = ($('bmkQ') as El).value.trim(), info = $('bmkInfo');
    if (!q) { info.textContent = 'Describe your beat first, or tap an idea.'; return; }
    const { data } = supabase ? await supabase.auth.getSession() : { data: null }; const tk = data?.session?.access_token;
    if (!tk) { info.textContent = 'Sign in to MemoPad first to make beats.'; return; }
    making = true; render();
    try {
      const r = await fetch(at('/api/music'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: JSON.stringify({ prompt: q, mood: ($('bmkMood') as El).value, seconds: +($('bmkLen') as El).value }) });
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error({ sign_in: 'please sign in again', not_configured: 'beat making is not switched on yet' }[e.error] || `the music service said no (${e.status || r.status})`); }
      const blob = await r.blob();
      const dur = await new Promise(res => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(a.duration || 0); a.onerror = () => res(0); a.src = URL.createObjectURL(blob); });
      const { id } = await saveBeat(blob, beatTitle(q), dur, null);
      track('Memo Pad: Made Beat With AI', { mood: ($('bmkMood') as El).value, seconds: +($('bmkLen') as El).value });
      await onSaved(); making = false; ($('bmkQ') as El).value = '';
      toast('Your beat is saved in Your beats.'); choose(id);
    } catch (err) { making = false; render(); $('bmkInfo').textContent = 'Could not make the beat: ' + (err.message || err); return; }
    render();
  }
  function onSheetClick(e) {
    if (onSetClick(e.target)) return true;
    if (simple() && onOwnClick(e.target)) return true;
    const vv = e.target.closest('[data-voice]'); if (vv) { if (!vv.dataset.voice) { setVoiceOn(false); playVoice(); if (!curBeat) toast('No voice now. Pick a beat to hear something.', false); } else { setVoiceOn(true); pickVoice(vv.dataset.voice); } setTimeout(render, 300); return true; }
    const g = e.target.closest('[data-sg]'); if (g) { simpleGenre = SIMPLE.find(x => x.id === g.dataset.sg) || null; st.sg = simpleGenre?.id; store(st); render(); return true; }
    const t = e.target.closest('[data-mode],[data-pl],[data-plnew],[data-pledit],[data-pldone],[data-pldel],[data-plx],[data-make],[data-idea],[data-tidy],[data-unhide],[data-move]'); if (!t) return false;
    const d = t.dataset;
    if (d.tidy) { tidying = d.tidy === '1'; moving = false; editing = null; }
    else if (d.move) { moving = d.move === '1'; tidying = false; editing = null; }
    else if (d.unhide) { st.hidden = []; unhid(); store(st); }
    else if (d.mode) { if (simple()) { st.sshuf = d.mode === 'shuf'; st.mode = d.mode === 'one' ? 'one' : 'on'; } else st.mode = d.mode; el.loop = loopOne(); store(st); }
    else if (d.pl) playList(d.pl);
    else if (d.plnew) { const p = { id: 'pl:' + Date.now().toString(36), name: `My playlist ${st.pls.length + 1}`, ids: [] }; st.pls.push(p); editing = p.id; store(st); track('Memo Pad: Created Beat Playlist'); }
    else if (d.pledit) editing = d.pledit;
    else if (d.pldone) { const p = myPl(editing), n = ($('bplName') as El)?.value.trim(); if (p && n) p.name = n.slice(0, 40); editing = null; store(st); if (p) track('Memo Pad: Edited Beat Playlist', { beat_count: p.ids.length }); }
    else if (d.pldel) { st.pls = st.pls.filter(p => p.id !== d.pldel); if (st.list === d.pldel) st.list = null; editing = null; store(st); track('Memo Pad: Deleted Beat Playlist'); }
    else if (d.plx) { st.list = null; store(st); }
    else if (d.idea) { ($('bmkQ') as El).value = d.idea; return true; }
    else if (d.make) { makeBeat(); return true; }
    render(); return true;
  }
  function removeBeat(id) {
    if (!id || id.startsWith('yt:')) return;
    const t = byId(id); if (!t) return;
    if (ALL_BUILT.some(b => b.id === id) || SOUNDS.some(b => b.id === id)) {
      st.hidden = [...st.hidden, id]; unhid(); store(st); if (curBeat?.id === id) choose(null); render();
      toast(`Hid "${t.title}".`, false, 6000, { label: 'UNDO', run: () => { st.hidden = st.hidden.filter(x => x !== id); unhid(); store(st); render(); } });
    } else { if (curBeat?.id === id) choose(null); onDelete(t); setTimeout(render, 50); }
  }
  // only MemoPad's own beats and sounds are named in Mixpanel
  function logBeat(id) {
    if (!id) return; const mp = ALL_BUILT.find(b => b.id === id), snd = SOUNDS.find(b => b.id === id);
    track('Memo Pad: Chose Beat', { type: mp ? 'memopad' : snd ? 'sound' : id.startsWith('yt:') ? 'youtube' : 'own', beat: (mp || snd)?.title ?? null });
  }
  async function moveBeat(id) {
    const t = byId(id); if (!t || !isBeat(t) || !onToLibrary) { if (t) toast('Only your own beats can move to your library.', false, 2500); return; }
    if (curBeat?.id === id) choose(null);
    await onToLibrary(t); moving = false; render();
  }
  function togglePl(id) { const p = myPl(editing); if (!p || !id) return; p.ids = p.ids.includes(id) ? p.ids.filter(x => x !== id) : [...p.ids, id]; store(st); render(); }
  // YouTube search (needs YOUTUBE_API_KEY on the server; without it, a link to search on YouTube) and pasted links
  async function ytFind() {
    const q = (($('ybQ') as El).value as any).trim() || 'lofi hip hop', R = $('ybRes'); R.innerHTML = '<p class="lead">Searching…</p>';
    try {
      const r = await fetch(at('/api/yt-search?q=') + encodeURIComponent(q));
      if (r.status === 503) { R.innerHTML = `<p class="lead">Search inside MemoPad isn't switched on yet. <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}" target="_blank" rel="noopener">Search on YouTube</a>, copy a video's link and paste it below.</p>`; return; }
      const items = r.ok ? (await r.json()).items || [] : [];
      R.innerHTML = items.length ? items.map(x => `<button type="button" data-beat="yt:https://www.youtube.com/watch?v=${esc(x.id)}" data-name="${esc(x.title)}"><img src="${esc(x.thumb)}" alt="" loading="lazy"><span><b>${esc(x.title)}</b><small>${esc(x.channel)}${x.live ? ' · live' : ''}</small></span></button>`).join('') : '<p class="lead">Nothing found. Try other words.</p>';
    } catch { R.innerHTML = '<p class="lead">Search did not work just now. Paste a YouTube link instead.</p>'; }
  }
  $('ybFind').onclick = ytFind; $('ybQ').onkeydown = e => { if (e.key === 'Enter') ytFind(); };
  $('ybLoad').onclick = () => { const u = (($('ybUrl') as El).value as any).trim(); if (!parseYt(u)) { toast('Paste a YouTube link, like youtube.com/watch?v=…', true); return; } choose('yt:' + u); };
  $('ybStop').onclick = () => choose(null);
  const openSheet = () => { graph(); render(); $('beatDlg').classList.add('open'); };
  $('beatBtn').onclick = () => { if (simple()) { if (independent) { if (bm) setBeatMode(false); window.dispatchEvent(new CustomEvent('mp:beatmode')); return; } setBeatMode(!bm); return; } openSheet(); };
  if ($('beatDone')) $('beatDone').onclick = () => $('beatClose').click();
  $('beatClose').onclick = () => { $('beatDlg').classList.remove('open'); tidying = moving = false; if (building) bplDone(); if (editing) { const p = myPl(editing), n = ($('bplName') as El)?.value.trim(); if (p && n) p.name = n.slice(0, 40); editing = null; store(st); if (p) track('Memo Pad: Edited Beat Playlist', { beat_count: p.ids.length }); } };
  $('beatDlg').addEventListener('click', e => { if ((e.target as El).id === 'beatDlg') { $('beatDlg').classList.remove('open'); tidying = moving = false; if (editing) { editing = null; store(st); } } if (onSheetClick(e)) return; const b = (e.target as El).closest('[data-beat]'); if (b) { if ((b as El).dataset.name) { st.ytNames = { ...(st.ytNames || {}), [(b as El).dataset.beat.slice(3)]: (b as El).dataset.name.slice(0, 60) }; store(st); } if (tidying) return removeBeat((b as El).dataset.beat); if (moving) return moveBeat((b as El).dataset.beat); if (editing && !(b as El).dataset.beat.startsWith('yt:')) return togglePl((b as El).dataset.beat); if ((b as El).dataset.beat && (b as El).dataset.beat !== curBeat?.id) waitOn((b as El).dataset.beat); choose((b as El).dataset.beat || null); logBeat((b as El).dataset.beat); if (simple() && (b as El).dataset.beat && audio.paused) { if (bm || independent) setTimeout(() => { if (el.paused || held) playAlone(); bmPaint(); }, 300); else playVoice(); } } }); // beat player: a new beat plays on its own and the paused voice stays where it was (Kheron 27 Dec)
  $('beatVol').oninput = e => { setVol(+(e.target as El).value / 100); $('beatVolTxt').textContent = (e.target as El).value + '%'; };
  unhid(); el.loop = loopOne(); label();
  // ---------- drag ⠿ to reorder the beats in a genre (mouse, touch and pen; arrow keys too). Only the handle grabs, so the list still scrolls. ----------
  { let dg = null;
    const saveOrder = G => { const g = SIMPLE.find(x => x.id === simpleGenre?.id); if (!g) return; setBeatOrder(g.id, [...G.querySelectorAll('[data-drag]')].map(x => (x as El).dataset.drag)); };
    const renum = G => G.querySelectorAll('.bnum').forEach((n, i) => { n.textContent = String(i + 1); });
    $('beatDlg').addEventListener('pointerdown', e => {
      const h = (e.target as any).closest?.('.bdrag'); if (!h) return;
      e.preventDefault(); e.stopPropagation();
      const tile = h.closest('button'), G = tile.parentElement; tile.classList.add('dragging'); G.classList.add('sorting');
      let sc = G.parentElement; while (sc && sc !== document.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
      dg = { tile, G, id: e.pointerId, sc: sc && sc !== document.body ? sc : document.scrollingElement }; try { h.setPointerCapture(e.pointerId); } catch {}
    }, true);
    addEventListener('pointermove', e => {
      if (!dg || e.pointerId !== dg.id) return; e.preventDefault();
      { const r = dg.sc === document.scrollingElement ? { top: 0, bottom: innerHeight } : dg.sc.getBoundingClientRect(); // near an edge: scroll the list along
        if (e.clientY < r.top + 48) dg.sc.scrollTop -= 12; else if (e.clientY > r.bottom - 48) dg.sc.scrollTop += 12; }
      const over = (document.elementFromPoint(e.clientX, e.clientY) as any)?.closest?.('.ordg > button');
      if (!over || over === dg.tile || over.parentElement !== dg.G) return;
      const r = over.getBoundingClientRect(), after = dg.G.firstElementChild && getComputedStyle(dg.G).gridTemplateColumns.split(' ').length > 1 ? e.clientX > r.left + r.width / 2 || e.clientY > r.bottom - 4 : e.clientY > r.top + r.height / 2;
      over.insertAdjacentElement(after ? 'afterend' : 'beforebegin', dg.tile); renum(dg.G);
    }, { passive: false });
    const end = () => { if (!dg) return; dg.tile.classList.remove('dragging'); dg.G.classList.remove('sorting'); saveOrder(dg.G); const d = dg; dg = null; d.tile.dataset.justDragged = '1'; setTimeout(() => delete d.tile.dataset.justDragged, 0); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    $('beatDlg').addEventListener('click', e => { const t = e.target as any; if (t.closest?.('.bdrag') || t.closest?.('[data-just-dragged]')) { e.stopPropagation(); e.preventDefault(); return; }
      const mu = t.closest?.('[data-mute]'); if (mu) { e.stopPropagation(); e.preventDefault(); const id = mu.dataset.mute; setMuted(id, !isMuted(id)); render(); return; }
      const r = t.closest?.('[data-ordreset]'); if (r) { e.stopPropagation(); setBeatOrder(r.dataset.ordreset, null); render(); } }, true);
    $('beatDlg').addEventListener('keydown', e => { const m = (e.target as any).closest?.('.bmute,.blove'); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); m.click(); return; } const h = (e.target as any).closest?.('.bdrag'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); e.stopPropagation(); const tile = h.closest('button'), G = tile.parentElement, up = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
      const sib = up ? tile.previousElementSibling : tile.nextElementSibling; if (!sib) return; sib.insertAdjacentElement(up ? 'beforebegin' : 'afterend', tile); renum(G); saveOrder(G); h.focus(); }, true);
  }
  // 7e: rows of cards move with a mouse drag and the arrow keys too (touch and trackpads scroll them already)
  { let drag = null;
    $('beatDlg').addEventListener('pointerdown', e => { const r = (e.target as any).closest?.('.hrow'); if (!r || e.pointerType !== 'mouse') return; drag = { r, x: e.clientX, s: r.scrollLeft, moved: false }; });
    addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; drag.r.scrollLeft = drag.s - dx; });
    addEventListener('pointerup', () => { if (drag) setTimeout(() => (drag = null), 0); });
    $('beatDlg').addEventListener('click', e => { if (drag?.moved) { e.stopPropagation(); e.preventDefault(); } }, true);
    $('beatDlg').addEventListener('keydown', e => { const r = (e.target as any).closest?.('.hrow'); if (!r || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); const w = (r.firstElementChild as any)?.offsetWidth || 200; r.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * (w + 8), behavior: 'smooth' }); });
    const h = document.querySelector('#beatDlg .shead b'); if (h) h.textContent = MIX_NAME; document.querySelector('#beatDlg .box')?.setAttribute('aria-label', MIX_NAME + ': voice, beat and speed');
  }
  // 1a: what the chapter panel needs (same state, nothing copied)
  const groups = () => simple() ? SIMPLE.map(g => ({ name: g.name, beats: g.beats })) : [...(beats().length ? [{ name: 'Your beats', beats: beats() }] : []), ...GENRES.map(g => ({ name: g, beats: BUILT.filter(b => b.genre === g) })).filter(g => g.beats.length)];
  const pick = id => { choose(id || null); if (id) playVoice(); };
  // voice volume through Web Audio, so it works on iPhones too (they ignore audio.volume). Kheron 26 Dec.
  function voiceVol(v: number) { vVol = Math.max(0, Math.min(1, v)); if (vVol < 1 || voiceRouted) routeVoice(); if (vg) vg.gain.value = voiceOff || vMuted ? 0 : vVol; }
  // the voice player's mute (Kheron 27 Dec: didn't work on iPhone). Once the voice runs through Web Audio (volume below 100%), iPhone Safari ignores audio.muted, so the gain is set to 0 as well
  function voiceMute(m: boolean) { vMuted = m; if (vg) vg.gain.value = voiceOff || vMuted ? 0 : vVol; }
  // what the X3-2 voice and beat lanes need (lib/lanes.ts): the beat as its own player
  const starter = () => { const sun = b => /\/afro-sunrise\.mp3$/.test(b.url || ''), all = SIMPLE.flatMap(g => g.beats); return simple() ? all.find(sun) || all.find(b => !isMuted(b.id)) || all[0] : ALL_BUILT.find(sun); };
  const beat = {
    firstTitle: () => starter()?.title || 'No beat',
    el,
    has: () => !!curBeat && !isYt(curBeat),
    title: () => (curBeat ? curBeat.title : ''),
    group: () => (simple() ? groupNow()?.name || '' : curBeat?.genre || ''),
    url: () => (el.src as string) || '',
    playing: () => !el.paused && !held && !priming,
    play: () => { if (!curBeat) return; playAlone(); },
    // Kheron 29 Dec: play on the beat player with no beat picked starts Afro sunrise straight away (it used to open the list and stay silent).
    // The file is set and played inside the tap, so iPhones allow it.
    first: () => {
      if (curBeat) { playAlone(); return; }
      const t = starter(); if (!t) { openSheet(); return; }
      const g = SIMPLE.find(x => x.beats.includes(t)); if (g && simple()) { simpleGenre = g; st.sg = g.id; fromGroup(g); }
      graph(); el.src = t.url; choose(t.id); playAlone();
    },
    pause: () => { held = true; fade(0, 0.3); setTimeout(() => { if (held) el.pause(); }, 320); },
    hold: (v: boolean) => { held = v; }, // switched out on the decks: the voice starting doesn't start it
    vol: () => st.vol,
    setVol: (v: number) => { v = Math.max(0, Math.min(1, v)); if (bMuted && v > 0) { bMuted = false; el.muted = false; } setVol(v); const bv = $('beatVol') as any; if (bv && $('beatVolLbl')?.textContent !== 'Voice') { bv.value = String(Math.round(v * 100)); const tx = $('beatVolTxt'); if (tx) tx.textContent = Math.round(v * 100) + '%'; } },
    setIndependent: (on: boolean) => { independent = on; if (on && bm) setBeatMode(false); },
    // D1 Twin decks (Kheron 29 Dec): mute on the beat's volume knob, and ⏮ ⏭ for the beat
    muted: () => bMuted,
    setMuted: (m: boolean) => { bMuted = m; el.muted = m; if (gain && ctx) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.value = m ? 0 : (!el.paused && !held ? st.vol : gain.gain.value); } try { bmMutePaint(); } catch {} },
    // a beat that was paused stays paused on the new one (go() would start it while the voice plays)
    skip: async (d: number) => {
      if (!curBeat) { beat.first(); return; }
      const was = !el.paused && !held;
      if (d > 0) await go(nextBeat());
      else { const p = prevBeat(); if (p) await go(p, true); else { el.currentTime = 0; return; } } // like a music app: first press goes back to the start of this beat
      if (!was && !el.paused) { held = true; el.pause(); }
      // remember it, so the next voice track keeps this beat instead of going back to the last one picked
      if (curBeat) { const t = getCur(); if (!isBeat(t)) st.last = curBeat.id; if (t) st.per[t.id] = curBeat.id; store(st); }
    },
  };
  // Settings
  const editGenres = () => { editSet = true; render(); };
  const factoryReset = () => { resetPrefs(); SIMPLE_GENRES.forEach(g => setBeatOrder(g.id, null)); st.muted = []; st.hidden = []; st.pls = []; st.list = null; st.mode = 'on'; st.sshuf = false; el.loop = false; editSet = false; unhid(); store(st); remake(); };
  // sharing what you're listening to (Kheron 30 Dec): the beat playing and its volume go with the link
  const shareInfo = () => (curBeat && !held ? { id: curBeat.id as string, title: curBeat.title as string, vol: st.vol, own: !!getTracks().find(t => t.id === curBeat.id) } : null);
  // opening a link someone shared: their beat (and volume) under this track, the same as picking it yourself
  function useShared(id: string, vol?: number) { if (vol != null && isFinite(vol)) setVol(Math.max(0, Math.min(1, vol))); if (!byId(id)) return false; choose(id); return true; }
  return { shareInfo, useShared, remake, editGenres, factoryReset, refresh: syncToVoice, label, groups, pick, beatId: () => curBeat?.id || '', render, voiceVol, voiceMute, openSheet, beatMode: () => bm, beat };
}
