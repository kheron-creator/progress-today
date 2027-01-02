// Teleprompter voice follow: which word of the script you've just said.
// Pure functions (no DOM), so they can be checked on their own: node memo-pad/lib/prompter-match.check.mjs
//
// How it works: the script is split into words. `pos` is the next word you're expected to say.
// Each new word heard is looked for a little way ahead (LOOK words); the nearest close-enough match
// moves `pos` past it. Short, common words ("a", "the", "and") only count right next to `pos`,
// and a longer jump needs a longer word, so a stray "the" can't throw the script forward.

export const LOOK = 12;

const NUM: Record<string, string> = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten',
  '11': 'eleven', '12': 'twelve', '13': 'thirteen', '14': 'fourteen', '15': 'fifteen', '16': 'sixteen', '17': 'seventeen', '18': 'eighteen', '19': 'nineteen',
  '20': 'twenty', '30': 'thirty', '40': 'forty', '50': 'fifty', '60': 'sixty', '70': 'seventy', '80': 'eighty', '90': 'ninety', '100': 'hundred',
};

/** One word for matching: lower case, letters and digits only ("Don't," -> "dont", "6" -> "six"). */
export function norm(w: string): string {
  const s = String(w || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '');
  return NUM[s] || s;
}

/** Split text into the words shown on screen (kept as written) and their matching forms. */
export function tokenize(text: string): { raw: string[]; key: string[] } {
  const raw = String(text || '').split(/\s+/).filter(Boolean);
  // "well-being" or "and/or" said aloud is two words; keep the shown word whole, match on the joined form
  return { raw, key: raw.map(norm) };
}

/** Words heard, ready to match (a number said as digits becomes its word). */
export const heard = (transcript: string) => String(transcript || '').split(/[\s\-/]+/).map(norm).filter(Boolean);

function lev(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** How alike a script word and a heard word are, 0 to 1. */
export function sim(script: string, said: string): number {
  if (!script || !said) return 0;
  if (script === said) return 1;
  // "wellbeing" in the script, "well" + "being" heard: a heard word that starts the script word counts (4+ letters)
  if (said.length >= 4 && script.startsWith(said)) return 0.85;
  if (script.length >= 4 && said.startsWith(script)) return 0.85;
  return 1 - lev(script, said) / Math.max(script.length, said.length);
}

/** What follow() remembers between heard words: the unfinished part of a split word, and recent words that matched nothing. */
export type FollowState = { rest: string; miss: string[] };
export const newState = (): FollowState => ({ rest: '', miss: [] });

const need = (w: string) => (w.length <= 3 ? 1 : w.length <= 5 ? 0.78 : 0.72);

/**
 * Move `pos` on for the heard words. Returns the new position (never goes back).
 * - Near: each word is looked for within the next `look` words (short words only right where you are).
 * - Split words: "well-being" heard as "well" + "being" finishes the one script word; "wellbeing" heard for
 *   "well being" covers both script words.
 * - Lost: after a bigger skip, nothing matches nearby. Then the last three heard words are looked for, in a row,
 *   up to FAR words ahead; three in a row is the proof needed before jumping that far.
 */
export const FAR = 80;
export function follow(key: string[], pos: number, said: string[], look = LOOK, st: FollowState = newState()): number {
  for (const w of said) {
    if (pos >= key.length) break;
    // finishing a split word: the next heard word fills in the rest of the script word just started
    if (st.rest) {
      const r = st.rest;
      if (r.startsWith(w) || (w.length >= 3 && sim(r, w) >= need(w)) || (r.length >= 3 && w.startsWith(r))) { st.rest = r.startsWith(w) ? r.slice(w.length) : ''; continue; }
      st.rest = '';
    }
    let hit = -1;
    const end = Math.min(key.length, pos + look);
    for (let j = pos; j < end; j++) {
      const gap = j - pos;
      // right where you are, a 3+ letter start of the word counts (the rest may come as the next word)
      if (gap === 0 && w.length >= 3 && key[j].length > w.length && key[j].startsWith(w)) { hit = j; break; }
      if (w.length <= 3 && gap > 1) break;   // short words only count right where you are
      if (gap > 4 && w.length < 5) break;    // a long jump needs a longer, rarer word
      if (sim(key[j], w) >= need(w)) { hit = j; break; }
    }
    if (hit < 0) {
      st.miss = [...st.miss, w].slice(-6);
      const m = st.miss.length, [a, b, c] = st.miss.slice(-3);
      if (m >= 3 && Math.max(a.length, b.length, c.length) >= 4) {
        const far = Math.min(key.length - 2, pos + FAR);
        for (let j = pos; j < far; j++) {
          if (sim(key[j], a) >= need(a) && sim(key[j + 1], b) >= need(b) && sim(key[j + 2], c) >= need(c)) { pos = j + 3; st.miss = []; break; }
        }
      }
      continue;
    }
    st.miss = [];
    pos = hit + 1;
    const k = key[hit];
    if (k.length > w.length && k.startsWith(w)) st.rest = k.slice(w.length);        // "well" of "wellbeing"
    else if (w.length > k.length && w.startsWith(k)) {                                // "wellbeing" for "well" + "being"
      let rem = w.slice(k.length);
      while (rem && pos < key.length && key[pos] && rem.startsWith(key[pos])) { rem = rem.slice(key[pos].length); pos++; }
    }
  }
  return pos;
}

/**
 * Speech recognition sends the words of each phrase again and again as it firms up.
 * This keeps count of what's already been used per phrase, so each word moves the script once.
 */
export function makeFollower(key: string[], look = LOOK) {
  let pos = 0; const used = new Map<number, number>(); let st = newState();
  return {
    get pos() { return pos; },
    set pos(p: number) { pos = Math.max(0, Math.min(key.length, p)); used.clear(); st = newState(); },
    /** The words of phrase number `index` in this listening session, so far. */
    hear(index: number, text: string) {
      const w = heard(text), k = used.get(index) || 0;
      if (w.length <= k) return pos;
      used.set(index, w.length);
      pos = follow(key, pos, w.slice(k), look, st);
      return pos;
    },
    reset() { used.clear(); },
  };
}
