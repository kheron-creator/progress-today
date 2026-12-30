// Reader-style playback for a recorded track, using its read-along word timings:
// "say each line" 1×, 2× or 3× (jumps back to the line's start), and an extra pause after each line.
// a line ends at . ! ? or where the track marks the end of an affirmation (p), so a repeat never runs into the next one
const isEnd = w => !!w && (!!w.p || (/[.!?…]["'”’)]*$/.test(w.text) && !/^\d+[.)]$/.test(w.text)));
export const RATES = [0.8, 0.9, 1, 1.1, 1.25, 1.5];
export function lineRepeater(audio, getWords, skip = () => false, lineOk: (j: number) => boolean = () => true) {
  let n = 1, gap = 0, st = null, gt = 0, pt = 0;
  function line(t) {
    const W = getWords(); if (!W?.length) return null;
    const i = W.findIndex(w => w.end > t); if (i < 0) return null;
    let j = i, k = i; while (j > 0 && !isEnd(W[j - 1])) j--; while (k < W.length - 1 && !isEnd(W[k])) k++;
    // stop just after the last word, and never later than just before the next line starts
    const e = k + 1 < W.length ? Math.min(W[k].end + 0.05, Math.max(W[k].end, W[k + 1].start - 0.12)) : W[k].end + 0.05;
    return { j, s: W[j].start, e, done: 0, na: !lineOk(j) }; // na: not an affirmation (intro, talk): plays straight through
  }
  function next() { // after a pause (or none): say the line again, or move on to the next one
    if (!st) return; st.wait = false;
    if (st.done < n - 1) { st.done++; audio.currentTime = Math.max(0, st.s - 0.05); return; }
    const nx = line(audio.currentTime); if (nx && nx.j !== st.j) st = nx; else st.fin = true;
  }
  function check() {
    if ((n <= 1 && gap <= 0) || skip()) { st = null; return; }
    if (audio.paused) return;
    const t = audio.currentTime;
    if (!st || t < st.s - 0.6 || t > st.e + 1.5) { st = line(t); return; } // started, or you moved somewhere else
    if (st.na) { if (t >= st.e) st = null; return; }
    if (st.wait || st.fin) return;
    if (t < st.e) { // close to the end of the line: a timer stops it on the spot, not up to a frame (or, screen locked, a quarter second) late
      if (!pt && st.e - t < 0.35) pt = window.setTimeout(() => { pt = 0; check(); }, Math.max(0, (st.e - t) * 1000 / (audio.playbackRate || 1)));
      return;
    }
    if (gap > 0) {
      st.wait = true; audio._gap = true; audio.pause();
      wait(gap * 1000 / (audio.playbackRate || 1));
      return;
    }
    next();
  }
  // the pause between lines: remembers when it ends, so a new pause length can take over mid-pause
  let gEnd = 0, gLen = 0;
  function wait(ms) { clearTimeout(gt); gLen = ms; gEnd = performance.now() + ms; gt = window.setTimeout(resume, ms); }
  function resume() { gt = 0; gEnd = 0; audio._gap = false; next(); audio.play().catch(() => {}); }
  function cancel() { if (!gt) return false; clearTimeout(gt); gt = 0; audio._gap = false; if (st) st.wait = false; return true; }
  let raf = 0; const loop = () => { raf = 0; check(); if (!audio.paused) raf = requestAnimationFrame(loop); };
  audio.addEventListener('play', () => { if (cancel()) next(); if (!raf) raf = requestAnimationFrame(loop); });
  audio.addEventListener('timeupdate', check); // keeps working with the screen locked, when frames stop
  audio.addEventListener('emptied', () => { cancel(); st = null; });
  return {
    // Changing these while a track plays carries on smoothly (Kheron, Dec 2026): the line being said keeps its place,
    // so there's no jump back, no restart and no extra repeat. A pause that is running gets the new length straight away.
    set(v) {
      n = Math.max(1, Math.min(3, +v || 1));
      if (st) { st.done = Math.min(st.done, n - 1); if (st.fin && st.done < n - 1) st.fin = false; }
    }, get n() { return n; },
    gap(v) {
      const old = gap; gap = Math.max(0, +v || 0);
      if (gt) { // in a pause right now
        if (gap <= 0) { clearTimeout(gt); resume(); return; }
        const done = gLen - Math.max(0, gEnd - performance.now()), want = gap * 1000 / (audio.playbackRate || 1);
        wait(Math.max(0, want - done));
      } else if (old <= 0 && gap > 0 && st) st.fin = false;
    }, get g() { return gap; },
    inGap: () => !!gt, cancel, reset() { cancel(); st = null; },
  };
}
