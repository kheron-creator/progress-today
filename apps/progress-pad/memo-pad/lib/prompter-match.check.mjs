// Checks for the teleprompter's voice follow. Run: node memo-pad/lib/prompter-match.check.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import { tokenize, follow, makeFollower, norm, sim, newState } from './prompter-match.ts';

const SCRIPT = `Morning. Here's the thing nobody tells you about progress: it's quiet.
You won't always feel it. But if you write down six small wins tonight, you'll see it.
That's the whole idea behind a Done List. Did you get the message?`;
const { key } = tokenize(SCRIPT);
const at = (p) => key[p];
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('✓', name); };

ok('norm tidies words and numbers', () => {
  assert.equal(norm("Here's"), 'heres'); assert.equal(norm('progress:'), 'progress'); assert.equal(norm('6'), 'six'); assert.equal(norm('Café'), 'cafe');
});
ok('sim: exact, close and far', () => {
  assert.equal(sim('progress', 'progress'), 1); assert.ok(sim('nobody', 'nobodys') > 0.8); assert.ok(sim('morning', 'banana') < 0.5);
});
ok('reading word by word moves one at a time', () => {
  let p = 0; for (const w of ['morning', 'heres', 'the', 'thing']) p = follow(key, p, [w]); assert.equal(p, 4); assert.equal(at(p), 'nobody');
});
ok('skipping a couple of words still follows', () => {
  const p = follow(key, 4, ['nobody', 'progress']); // skipped "tells you about"
  assert.equal(at(p), 'its');
});
ok('a stray short word far ahead does not jump', () => {
  assert.equal(follow(key, 0, ['the', 'a', 'and']), 0);
});
ok('digits heard match the written number word', () => {
  const p = key.indexOf('six'); assert.equal(follow(key, p, [norm('6')]), p + 1);
});
ok('mis-heard words (recogniser slips) still count', () => {
  const p = key.indexOf('whole'); assert.equal(follow(key, p, ['hole', 'idear']), p + 2);
});
ok('nothing beyond the look-ahead window is matched', () => {
  assert.equal(follow(key, 0, ['message']), 0);
});
ok('never moves backwards', () => {
  const p = key.indexOf('tonight'); assert.equal(follow(key, p, ['morning', 'progress']), p);
});
ok('follower uses each interim word once', () => {
  const f = makeFollower(key);
  f.hear(0, 'morning'); f.hear(0, 'morning heres'); f.hear(0, 'morning heres the'); f.hear(0, 'morning heres the thing');
  assert.equal(f.pos, 4);
  f.hear(0, 'morning heres the thing'); assert.equal(f.pos, 4); // the final copy of the same phrase
  f.hear(1, 'nobody tells you'); assert.equal(f.pos, 7);
  f.pos = 0; assert.equal(f.pos, 0); f.hear(2, 'morning'); assert.equal(f.pos, 1);
});
ok('reaches the end and stays there', () => {
  const f = makeFollower(key); f.hear(0, SCRIPT); assert.equal(f.pos, key.length);
});
ok('a skip of more than 12 words: three heard words in a row find the place again', () => {
  // from the start, jump to "Thats the whole idea" (over 20 words ahead)
  const f = makeFollower(key), target = key.indexOf('thats');
  assert.ok(target > 20);
  f.hear(0, 'thats the'); assert.equal(f.pos, 0, 'two words are not enough to jump that far');
  f.hear(0, 'thats the whole'); assert.equal(f.pos, target + 3);
  f.hear(0, 'thats the whole idea behind'); assert.equal(at(f.pos), 'a');
});
ok('one far-away word alone, or three not in a row, does not jump', () => {
  assert.equal(follow(key, 0, ['message']), 0);
  assert.equal(follow(key, 0, ['message', 'whole', 'tonight'], undefined, newState()), 0);
});
ok('a split word ("well-being" said as "well being") does not jump to a later "being"', () => {
  const k2 = tokenize('Your well-being matters. Being kind to yourself is being strong.').key;
  const f = makeFollower(k2);
  f.hear(0, 'your well being matters'); assert.equal(k2[f.pos], 'being'); assert.equal(f.pos, 3);
  f.hear(0, 'your well being matters being kind'); assert.equal(k2[f.pos], 'to');
});
ok('one heard word covering two script words ("wellbeing" for "well being")', () => {
  const k3 = tokenize('Your well being matters today.').key;
  assert.equal(k3[follow(k3, 0, ['your', 'wellbeing'])], 'matters');
});
console.log(`\n${n} checks passed`);
