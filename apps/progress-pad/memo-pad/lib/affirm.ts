// Which parts of a track are affirmations (Kheron 26 Dec 2026): "Say each" and the pauses only work on clean
// affirmation lines, never in an introduction, a podcast or anything else people upload.
// An affirmation line is a short statement (3-30 words, one sentence, no question) said in the first person
// (I, my, me, we, our...). Lines spoken to "you" are introductions. The affirmations start at the first run of
// 4 affirmation lines in a row, or straight after "By Progress Today" when a script says it. A track only counts
// as affirmations if at least 40% of its lines are affirmation lines, so a talk or podcast plays straight through.
const isEnd = w => !!w && (!!w.p || (/[.!?…]["'”’)]*$/.test(w.text) && !/^\d+[.)]$/.test(w.text)));
const FIRST = /\b(i|i'm|i’m|i've|i’ve|i'll|i’ll|i'd|i’d|my|me|myself|mine|we|we're|we’re|our|us|ourselves)\b/i;
const YOU = /\b(you|your|you're|you’re|yourself)\b/i;
export type AffMap = { isAff: boolean; startWord: number; startT: number; ok: Uint8Array; lineOf: Int32Array };
export function affirmLine(text: string) {
  const n = text.trim().split(/\s+/).length;
  if (n < 3 || n > 30 || /\?/.test(text)) return false;
  if ((text.match(/[.!…](\s|$)/g) || []).length > 1) return false; // more than one sentence
  if (/^by progress today\b/i.test(text.trim())) return false;
  return FIRST.test(text) && !(YOU.test(text) && !/^(i|my|we|our)\b/i.test(text.trim()));
}
export function affirmMap(words: { text: string; start: number; p?: any }[]): AffMap {
  const N = words.length, ok = new Uint8Array(N), lineOf = new Int32Array(N);
  const L: [number, number][] = []; let a = 0;
  for (let i = 0; i < N; i++) { lineOf[i] = L.length; if (isEnd(words[i]) || i === N - 1) { L.push([a, i]); a = i + 1; } }
  const txt = L.map(([s, e]) => words.slice(s, e + 1).map(w => w.text).join(' '));
  const aff = txt.map(affirmLine);
  const share = L.length ? aff.filter(Boolean).length / L.length : 0;
  let start = -1;
  const by = txt.findIndex(t => /\bby progress today\b/i.test(t));
  const runFrom = (from: number) => { for (let k = Math.max(0, from); k + 3 < L.length; k++) if (aff[k] && aff[k + 1] && aff[k + 2] && aff[k + 3]) return k; return -1; };
  if (by >= 0) start = runFrom(by + 1);
  if (start < 0) start = runFrom(0);
  const isAff = share >= 0.4 && start >= 0;
  if (isAff) for (let k = start; k < L.length; k++) if (aff[k]) for (let i = L[k][0]; i <= L[k][1]; i++) ok[i] = 1;
  return { isAff, startWord: isAff ? L[start][0] : -1, startT: isAff ? words[L[start][0]].start : -1, ok, lineOf };
}
