// Keep captions on time with the voice (Kheron, 26 Dec 2026: "ensure they're synced across the board").
// Uses the track's loudness outline (peaks, BPS bins a second) to find where the voice actually speaks,
// then lines each affirmation up with its stretch of speech, one chapter at a time.
// Only steps in when the saved word timings are clearly out; otherwise the words are left alone.

type W = { text: string; start: number; end: number; p?: number };
type Ch = { t: number };

const isEnd = (w: W) => !!w.p || /[.!?…]["'”’)]*$/.test(w.text);

function speechRuns(peaks: ArrayLike<number>, bps: number, minGap = 0.45) {
  const n = peaks.length; if (n < bps * 5) return [];
  const s = Array.from(peaks).sort((a, b) => a - b), lo = s[Math.floor(n * 0.08)], hi = s[Math.floor(n * 0.75)];
  if (!(hi > lo)) return [];
  const thr = lo + (hi - lo) * 0.22, need = Math.max(2, Math.round(minGap * bps));
  const runs: number[][] = []; let st = -1, quiet = 0;
  for (let i = 0; i < n; i++) {
    if (peaks[i] > thr) { if (st < 0) st = i; quiet = 0; }
    else if (st >= 0 && ++quiet >= need) { runs.push([st / bps, (i - quiet + 1) / bps]); st = -1; quiet = 0; }
  }
  if (st >= 0) runs.push([st / bps, (n - quiet) / bps]);
  return runs.filter(r => r[1] - r[0] >= 0.15);
}

function linesOf(words: W[]) {
  const out: number[][] = []; let a = 0, marked = words.some(w => w.p); // tracks from the Reader mark each line; others go by full stops
  words.forEach((w, i) => { if ((marked ? !!w.p : isEnd(w)) || i === words.length - 1) { out.push([a, i]); a = i + 1; } });
  return out;
}

/** How far, on average, each line's caption starts from where the voice starts (seconds). */
export function syncError(words: W[], peaks: ArrayLike<number> | null, bps: number) {
  if (!peaks || !words?.length) return 0;
  const runs = speechRuns(peaks, bps); if (runs.length < 4) return 0;
  const starts = runs.map(r => r[0]), L = linesOf(words); if (L.length < 4) return 0;
  let sum = 0, n = 0;
  for (const [a] of L) { const t = words[a].start; let best = 1e9; for (const s of starts) { const d = Math.abs(s - t); if (d < best) best = d; else if (s > t) break; } sum += Math.min(best, 3); n++; }
  return n ? sum / n : 0;
}

/** New word timings lined up with the voice, or null when the old ones are already fine or it can't tell. */
export function realign(words: W[], peaks: ArrayLike<number> | null, bps: number, chapters: Ch[] = []) {
  if (!peaks || !words?.length) return null;
  const before = syncError(words, peaks, bps); if (before < 0.3) return null;
  const runs = speechRuns(peaks, bps), L = linesOf(words); if (runs.length < L.length * 0.6) return null;
  const C = [...chapters.map(c => c.t).filter(t => t > 0.5), 1e9].sort((a, b) => a - b); C.unshift(0);
  const out = words.map(w => ({ ...w })); let fixed = 0;
  for (let ci = 0; ci < C.length - 1; ci++) {
    const a = C[ci], b = C[ci + 1];
    const Ls = L.filter(l => words[l[0]].start >= a - 0.5 && words[l[0]].start < b - 0.5);
    const S = runs.filter(r => r[0] >= a - 1.5 && r[0] < b - 1.5);
    if (!Ls.length || S.length < Ls.length) continue;
    const len = (l: number[]) => words[l[1]].end - words[l[0]].start;
    const R = S.reduce((s, r) => s + r[1] - r[0], 0) / (Ls.reduce((s, l) => s + len(l), 0) || 1);
    const nL = Ls.length, nS = S.length, INF = 1e18;
    if (nL * nS > 400000) continue; // very long chapter: leave it
    const dp = Array.from({ length: nL + 1 }, () => new Float64Array(nS + 1).fill(INF)), bk = Array.from({ length: nL + 1 }, () => new Uint8Array(nS + 1));
    dp[0][0] = 0;
    for (let i = 1; i <= nL; i++) {
      const exp = len(Ls[i - 1]) * R;
      for (let j = 1; j <= nS; j++) for (let k = 1; k <= 4 && j - k >= 0; k++) {
        const prev = dp[i - 1][j - k]; if (prev >= INF) continue;
        const c = prev + Math.abs(S[j - 1][1] - S[j - k][0] - exp) + 0.3 * (k - 1);
        if (c < dp[i][j]) { dp[i][j] = c; bk[i][j] = k; }
      }
    }
    if (dp[nL][nS] >= INF) continue;
    let j = nS; const asg: number[][] = [];
    for (let i = nL; i > 0; i--) { const k = bk[i][j]; asg.push([S[j - k][0], S[j - 1][1]]); j -= k; }
    asg.reverse();
    Ls.forEach((l, x) => {
      const ls = words[l[0]].start, le = words[l[1]].end, [s0, s1] = asg[x], f = (s1 - s0) / Math.max(0.01, le - ls);
      for (let q = l[0]; q <= l[1]; q++) { out[q].start = +(s0 + (words[q].start - ls) * f).toFixed(3); out[q].end = +(s0 + (words[q].end - ls) * f).toFixed(3); }
      fixed++;
    });
  }
  if (!fixed) return null;
  const after = syncError(out, peaks, bps);
  return after < before * 0.6 ? { words: out, before, after } : null;
}
