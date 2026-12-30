// Record your own memo (Kheron, 30 Dec): speak into the phone or computer, hear it back, name it,
// and it saves to My Affirmations like an uploaded file (compressed to MP3, waveform, chapters).
// Feature switch: record_memo (on for staging and previews, off on the live site until Kheron says).
type Opts = {
  save: (f: File) => Promise<unknown>; // main.ts addFile: compress, upload, add to the list
  signedIn: () => boolean;
  signUp: () => void;
};

const MAX_SECS = 60 * 60; // tracks stay under about an hour (same as uploads)
const pick = () => ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => window.MediaRecorder?.isTypeSupported?.(t)) || '';
const fmt = (s: number) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const defaultName = () => 'My memo · ' + new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function initRecMemo(o: Opts) {
  document.body.insertAdjacentHTML('beforeend', `<div class="cv" id="recDlg"><div class="box small recdlg" role="dialog" aria-labelledby="recH">
    <h3 id="recH">Record a memo</h3>
    <p class="lead" id="recLead">Speak your affirmations, a thought or a message to yourself. It saves to My Affirmations.</p>
    <input id="recName" class="recname" maxlength="80" aria-label="Memo name" placeholder="Name your memo" />
    <div class="recstage">
      <canvas id="recLvl" class="reclvl" width="600" height="80" aria-hidden="true"></canvas>
      <div class="rectime" id="recTime">0:00</div>
      <div class="recst" id="recSt">Tap the button to start</div>
      <div class="recbtns">
        <button type="button" class="recside" id="recPause" hidden aria-label="Pause">Pause</button>
        <button type="button" class="recbig" id="recGo" aria-label="Start recording"><i></i></button>
        <button type="button" class="recside" id="recRedo" hidden aria-label="Record again">Redo</button>
      </div>
      <audio id="recHear" controls hidden></audio>
    </div>
    <div class="acts"><button type="button" id="recClose">CANCEL</button><button type="button" class="go" id="recSave" disabled>SAVE TO MEMOPAD</button></div>
  </div></div>`);
  const $ = (id: string) => document.getElementById(id) as any;
  const dlg = $('recDlg'), go = $('recGo'), pauseB = $('recPause'), redo = $('recRedo'), hear = $('recHear') as HTMLAudioElement, saveB = $('recSave');
  let stream: MediaStream | null = null, rec: MediaRecorder | null = null, chunks: Blob[] = [], blob: Blob | null = null, url = '';
  let ac: AudioContext | null = null, an: AnalyserNode | null = null, raf = 0, tick = 0, secs = 0, lastT = 0, wake: any = null;
  const st = (t: string) => ($('recSt').textContent = t);
  const time = () => ($('recTime').textContent = fmt(secs));
  const state = (s: 'idle' | 'rec' | 'paused' | 'done') => {
    dlg.dataset.s = s;
    go.setAttribute('aria-label', s === 'rec' || s === 'paused' ? 'Stop recording' : s === 'done' ? 'Record a new memo' : 'Start recording');
    pauseB.hidden = !(s === 'rec' || s === 'paused'); pauseB.textContent = s === 'paused' ? 'Resume' : 'Pause';
    redo.hidden = s !== 'done'; go.hidden = s === 'done'; hear.hidden = s !== 'done'; saveB.disabled = s !== 'done';
    st(s === 'idle' ? 'Tap the button to start' : s === 'rec' ? 'Recording… tap the square to stop' : s === 'paused' ? 'Paused' : 'Listen back, then save');
  };

  function draw() {
    const c = $('recLvl') as HTMLCanvasElement, g = c.getContext('2d'); if (!g) return;
    const buf = new Uint8Array(an ? an.fftSize : 1024);
    const bars: number[] = (draw as any).bars || ((draw as any).bars = []);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      let v = 0;
      if (an && rec?.state === 'recording') { an.getByteTimeDomainData(buf); let s = 0; for (const x of buf) { const d = (x - 128) / 128; s += d * d; } v = Math.min(1, Math.sqrt(s / buf.length) * 4); }
      bars.push(v); if (bars.length > 60) bars.shift();
      g.clearRect(0, 0, c.width, c.height);
      const w = c.width / 60;
      bars.forEach((b, i) => { const h = Math.max(4, b * c.height); g.fillStyle = rec?.state === 'recording' ? '#25DD5F' : '#3a3a42'; g.beginPath(); (g as any).roundRect ? (g as any).roundRect(i * w + 2, (c.height - h) / 2, w - 4, h, 3) : g.rect(i * w + 2, (c.height - h) / 2, w - 4, h); g.fill(); });
    };
    cancelAnimationFrame(raf); loop();
  }
  function stopAll() {
    cancelAnimationFrame(raf); clearInterval(tick);
    stream?.getTracks().forEach(t => t.stop()); stream = null;
    ac?.close().catch(() => {}); ac = null; an = null;
    try { wake?.release(); } catch {} wake = null;
  }
  async function start() {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) { st('This browser can\'t record. Try Chrome or Safari.'); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch { st('Microphone not allowed. Allow it in your browser settings, then try again.'); return; }
    const type = pick(); chunks = []; blob = null;
    rec = type ? new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 128000 }) : new MediaRecorder(stream);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      blob = new Blob(chunks, { type: rec?.mimeType || type || 'audio/webm' }); rec = null; stopAll();
      if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); hear.src = url;
      state(secs < 1 ? 'idle' : 'done'); if (secs < 1) { st('That was too short. Tap to try again.'); blob = null; }
      (draw as any).bars = [];
    };
    try { ac = new AudioContext(); an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); } catch {}
    try { wake = await (navigator as any).wakeLock?.request('screen'); } catch {}
    rec.start(1000); secs = 0; lastT = performance.now(); time(); state('rec'); draw();
    tick = window.setInterval(() => {
      const now = performance.now(); if (rec?.state === 'recording') secs += (now - lastT) / 1000; lastT = now; time();
      if (secs >= MAX_SECS) { stop(); st('Stopped at one hour. Listen back, then save.'); }
    }, 250);
  }
  function stop() { if (rec && rec.state !== 'inactive') rec.stop(); }
  function reset() {
    if (rec) { rec.onstop = null; try { rec.stop(); } catch {} rec = null; }
    stopAll(); hear.pause(); hear.removeAttribute('src'); if (url) URL.revokeObjectURL(url); url = ''; blob = null; chunks = []; secs = 0; time(); (draw as any).bars = []; state('idle');
  }
  function close() { reset(); dlg.classList.remove('open'); }

  go.onclick = () => (rec ? stop() : start());
  pauseB.onclick = () => {
    if (!rec) return;
    if (rec.state === 'recording' && rec.pause) { rec.pause(); state('paused'); }
    else if (rec.state === 'paused') { lastT = performance.now(); rec.resume(); state('rec'); }
  };
  redo.onclick = () => { reset(); start(); };
  $('recClose').onclick = () => {
    if ((rec || blob) && !confirmDiscard()) return;
    close();
  };
  dlg.addEventListener('click', (e: Event) => { if (e.target === dlg && !rec && !blob) close(); });
  saveB.onclick = async () => {
    if (!blob) return;
    const name = ($('recName').value || '').trim() || defaultName();
    const ext = /mp4|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
    const f = new File([blob], name.replace(/[\\/]+/g, ' ') + '.' + ext, { type: blob.type });
    close();
    await o.save(f);
  };
  // a second tap on Cancel within 4 s throws a recording away (no pop-up, which would stop the page)
  let armed = 0;
  function confirmDiscard() {
    if (Date.now() - armed < 4000) return true;
    armed = Date.now(); $('recClose').textContent = 'TAP AGAIN TO DISCARD';
    setTimeout(() => { $('recClose').textContent = 'CANCEL'; }, 4000);
    return false;
  }

  return function open() {
    if (!o.signedIn()) { o.signUp(); return; }
    reset(); $('recName').value = defaultName(); $('recClose').textContent = 'CANCEL'; dlg.classList.add('open');
  };
}
