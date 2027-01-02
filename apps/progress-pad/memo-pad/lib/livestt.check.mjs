// Checks for the live voice resampler. Run: node memo-pad/lib/livestt.check.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import { toPcm16, newCarry } from './livestt.ts';

for (const rate of [48000, 44100, 16000, 22050]) {
  const carry = newCarry(); let out = 0, zeros = 0, min = 1e9, max = -1e9;
  const blocks = 2000, block = new Float32Array(128).fill(0.5); // a steady tone-free level: every output sample should be the same
  for (let i = 0; i < blocks; i++) { const pcm = toPcm16(block, rate, carry); out += pcm.length; for (const v of pcm) { if (v === 0) zeros++; if (v < min) min = v; if (v > max) max = v; } }
  const expect = blocks * 128 * 16000 / rate;
  assert.equal(zeros, 0, `${rate} Hz: no dropped (zero) samples`);
  assert.equal(min, max, `${rate} Hz: constant in, constant out`);
  assert.ok(Math.abs(out - expect) <= 1, `${rate} Hz: ${out} samples out, expected about ${expect}`);
  assert.ok(carry.pos >= 0 && carry.pos < 1 && carry.rest.length < rate / 16000 + 1, `${rate} Hz: leftover stays small and in range`);
  console.log(`✓ ${rate} Hz: ${out} samples from ${blocks} blocks, no zeros, all ${max}`);
}
// odd block sizes (ScriptProcessor 4096, and uneven ones) keep the count right too
{
  const carry = newCarry(); let out = 0; const sizes = [4096, 127, 1, 333, 4096, 2048];
  for (let r = 0; r < 50; r++) for (const n of sizes) out += toPcm16(new Float32Array(n).fill(-0.25), 44100, carry).length;
  const total = 50 * sizes.reduce((a, b) => a + b, 0), expect = total * 16000 / 44100;
  assert.ok(Math.abs(out - expect) <= 1, `uneven blocks: ${out} vs ${expect}`);
  console.log('✓ uneven block sizes keep the sample count');
}
console.log('\nall resampler checks passed');
