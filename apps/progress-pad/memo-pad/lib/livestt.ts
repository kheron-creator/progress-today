// Teleprompter "🎙 Voice (live)": the mic streamed to ElevenLabs Scribe v2 Realtime over a websocket.
// Works where the browser's own speech recognition doesn't (or barely does): iPhone Safari, home-screen apps,
// in-app browsers. The page gets a single-use token from /api/stt-token, so the API key never reaches the browser.
//
//   mic (getUserMedia, started from the ▶ tap) -> AudioContext -> AudioWorklet (ScriptProcessor fallback)
//   -> 16 kHz PCM16, ~100 ms chunks, base64 -> wss://api.elevenlabs.io/v1/speech-to-text/realtime
//   <- partial_transcript / committed_transcript -> onText(segment, text) -> the prompter's follow() matcher
//
// If the connection drops it reconnects by itself with a fresh token; the mic keeps running and the
// prompter keeps its place. Repeated failures, a refused mic or no token are reported through onFail.

export const LIVE_WS = 'wss://api.elevenlabs.io/v1/speech-to-text/realtime';
export const LIVE_MODEL = 'scribe_v2_realtime';
const RATE = 16000, CHUNK = 1600; // 100 ms of 16 kHz audio per message

export type LiveState = 'connecting' | 'live' | 'reconnecting' | 'stopped';
export type LiveFail = 'mic' | 'no_mic' | 'token' | 'sign_in' | 'not_configured' | 'bad_key' | 'down' | 'mic_ended';
type Opts = {
  token: () => Promise<{ token?: string; error?: string }>;
  onText: (segment: number, text: string) => void;
  onState: (s: LiveState) => void;
  onFail: (why: LiveFail, detail?: string) => void;
  wsUrl?: string; // tests point this at a local server
};

// the worklet: hands each block of mic samples to the page (kept as a string so it needs no separate file)
const WORKLET = `class MpTap extends AudioWorkletProcessor { process(i) { const c = i[0] && i[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; } } registerProcessor('mp-tap', MpTap);`;

/**
 * Downsample float audio at `from` Hz to 16 kHz PCM16 (averages each output sample's span, a simple low-pass).
 * Blocks rarely divide evenly (128-sample worklet blocks at 44.1 or 48 kHz), so the samples left over at the end of
 * one block are kept in `carry.rest` and put in front of the next one: nothing is dropped or read out of range.
 */
export type Carry = { pos: number; rest: Float32Array };
export const newCarry = (): Carry => ({ pos: 0, rest: new Float32Array(0) });
export function toPcm16(input: Float32Array, from: number, carry: Carry): Int16Array {
  const ratio = from / RATE;
  let data = input;
  if (carry.rest.length) { data = new Float32Array(carry.rest.length + input.length); data.set(carry.rest); data.set(input, carry.rest.length); }
  const out: number[] = [];
  let pos = carry.pos; // always 0 <= pos < 1 here: an offset into data[0]
  while (pos + ratio <= data.length) {
    const a = Math.floor(pos), b = Math.max(a + 1, Math.floor(pos + ratio));
    let sum = 0; for (let i = a; i < b; i++) sum += data[i];
    const v = Math.max(-1, Math.min(1, sum / (b - a))); out.push(v < 0 ? v * 0x8000 : v * 0x7fff);
    pos += ratio;
  }
  const keep = Math.floor(pos);
  carry.rest = data.slice(keep); carry.pos = pos - keep;
  return Int16Array.from(out);
}
const b64 = (pcm: Int16Array) => { const u8 = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000) as any); return btoa(s); };

/**
 * Call start() from the tap itself (iPhone only gives the mic to a tap). It opens the mic and the audio graph at once,
 * then fetches a token and connects. stop() closes everything, including the mic light.
 */
export function createLive(o: Opts) {
  let stream: MediaStream | null = null, ctx: AudioContext | null = null, node: AudioNode | null = null, src: MediaStreamAudioSourceNode | null = null;
  let ws: WebSocket | null = null, on = false, seg = 0, tries = 0, retryT = 0, buf: number[] = [];
  let carry = newCarry();

  const send = (pcm: Int16Array) => {
    for (let i = 0; i < pcm.length; i++) buf.push(pcm[i]);
    while (buf.length >= CHUNK) {
      const part = Int16Array.from(buf.splice(0, CHUNK));
      if (ws?.readyState === 1) ws.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: b64(part), commit: false, sample_rate: RATE }));
    }
  };
  const onAudio = (f: Float32Array) => { if (on && ctx) send(toPcm16(f, ctx.sampleRate, carry)); };

  async function openAudio() {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    ctx = new AC(); // made inside the tap, so it's allowed to run
    const gum = navigator.mediaDevices?.getUserMedia?.({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    if (!gum) throw Object.assign(new Error('no getUserMedia'), { why: 'no_mic' });
    ctx.resume?.().catch(() => {});
    // started without a tap (e.g. switching over from the browser engine mid-take): the next tap or key wakes the audio
    const wake = () => { if (on && ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
    setTimeout(() => { if (on && ctx?.state === 'suspended') { document.addEventListener('pointerdown', wake, { once: true, capture: true }); document.addEventListener('keydown', wake, { once: true, capture: true }); } }, 300);
    stream = await gum.catch(e => { throw Object.assign(e, { why: /NotFound|Overconstrained/.test(e?.name) ? 'no_mic' : 'mic' }); });
    if (!on) return;
    src = ctx.createMediaStreamSource(stream);
    try {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
      const w = new AudioWorkletNode(ctx, 'mp-tap'); w.port.onmessage = e => onAudio(e.data); node = w;
    } catch {
      const sp = ctx.createScriptProcessor(4096, 1, 1); sp.onaudioprocess = e => onAudio(e.inputBuffer.getChannelData(0)); node = sp;
    }
    const mute = ctx.createGain(); mute.gain.value = 0; // keeps the graph pulling without playing the mic back
    src.connect(node); node.connect(mute); mute.connect(ctx.destination);
    // phone calls, Siri or another app can take the mic: try to pick up again, or say so
    stream.getAudioTracks().forEach(t => { t.onended = () => { if (on) { o.onFail('mic_ended'); stop(); } }; });
    ctx.onstatechange = () => { if (on && ctx && (ctx.state as string) !== 'running' && (ctx.state as string) !== 'closed') ctx.resume().catch(() => {}); };
  }

  async function connect() {
    if (!on) return;
    o.onState(tries ? 'reconnecting' : 'connecting');
    let t: { token?: string; error?: string };
    try { t = await o.token(); } catch { t = { error: 'token' }; }
    if (!on) return;
    if (!t?.token) {
      const e = t?.error || 'token';
      if (e === 'not_configured' || e === 'bad_key' || e === 'sign_in') { o.onFail(e as LiveFail); stop(); return; }
      return retry();
    }
    const q = new URLSearchParams({ model_id: LIVE_MODEL, token: t.token, audio_format: 'pcm_16000', language_code: 'en', commit_strategy: 'vad' });
    const s = new WebSocket(`${o.wsUrl || LIVE_WS}?${q}`); ws = s;
    s.onmessage = ev => {
      let m: any; try { m = JSON.parse(ev.data); } catch { return; }
      const type = m.message_type || m.type;
      if (type === 'session_started') { tries = 0; o.onState('live'); return; }
      if (type === 'partial_transcript') { if (m.text) o.onText(seg, m.text); return; }
      if (type === 'committed_transcript' || type === 'committed_transcript_with_timestamps') { if (m.text) o.onText(seg, m.text); seg++; return; }
      if (/auth/i.test(type || '')) { o.onFail('bad_key', type); stop(); return; }
      if (/error|rate_limited/i.test(type || '')) { try { s.close(); } catch {} }
    };
    s.onclose = () => { if (ws === s) ws = null; if (on) retry(); };
    s.onerror = () => { try { s.close(); } catch {} };
  }
  function retry() {
    tries++;
    if (tries > 6) { o.onFail('down'); stop(); return; }
    o.onState('reconnecting');
    clearTimeout(retryT); retryT = window.setTimeout(connect, Math.min(5000, 400 * 2 ** (tries - 1)));
  }

  async function start() {
    if (on) return; on = true; seg = 0; tries = 0; buf = []; carry = newCarry();
    o.onState('connecting');
    const audio = openAudio().catch(e => { if (on) { o.onFail(e?.why || 'mic', e?.name); stop(); } });
    connect(); // token and socket while the mic opens
    await audio;
  }
  function stop() {
    if (!on && !stream && !ws) return;
    on = false; clearTimeout(retryT);
    try { ws?.close(); } catch {} ws = null;
    try { node?.disconnect(); src?.disconnect(); } catch {}
    stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); stream = null;
    try { ctx?.close(); } catch {} ctx = null; node = null; src = null;
    o.onState('stopped');
  }
  return { start, stop, get on() { return on; } };
}
