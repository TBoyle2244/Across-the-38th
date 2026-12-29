import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeBand, parse, songBeats } from '../js/sound/kit.js';
import { SONGS, FX } from '../js/sound/sounds.js';

// A stand-in for the browser's audio system that rejects bad numbers, so a broken note fails here and not on a phone
const param = () => new Proxy({ value: 0 }, { get: (o, k) => (k === 'value' ? o.value : (...a) => a.forEach(x => assert.ok(Number.isFinite(x), `${String(k)} got ${x}`))) });
const node = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : ['gain', 'frequency', 'detune', 'Q'].includes(k) ? (o[k] = param()) : (...a) => a.forEach(x => typeof x === 'number' && assert.ok(Number.isFinite(x) && x >= 0, `${String(k)} got ${x}`))), set: (o, k, v) => { o[k] = v; return true; } });
const ctx = { sampleRate: 100, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), createConvolver: node, createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node };

test('every tune can be played, and its parts line up', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    const total = songBeats(song);
    for (const t of song.tracks) { const times = total / parse(t.play).beats; assert.ok(Math.abs(times - Math.round(times)) < 0.01, `${name}: ${t.inst} is out of step`); }
    makeBand(ctx, node()).tune(song, 0);
  }
});
test('every sound effect plays at any size', () => { for (const f of Object.values(FX)) for (const size of [undefined, 0, 1]) f(makeBand(ctx, node()), 0, size); });
test('every sound the game asks for exists', () => {
  const src = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const asked = [...src.matchAll(/(?:sfx|later)\('([a-z]+)'/g)].map(m => m[1]);
  assert.ok(asked.length > 4); for (const n of asked) assert.ok(FX[n], n);
  // Names chosen by a ? : expression, even when the condition has quotes in it
  const either = [...src.matchAll(/(?:sfx|later)\([^;?]*\?\s*'([a-z]+)'\s*:\s*'([a-z]+)'/g)].flatMap(m => [m[1], m[2]]);
  for (const n of ['ashore', 'landing', 'strike', 'plane', 'pick', 'tap', 'good', 'bad', 'medal']) assert.ok(either.includes(n), `not checked: ${n}`);
  for (const n of either) assert.ok(FX[n], n);
  for (const n of ['probe', 'wind', 'radio']) assert.ok(asked.includes(n), `not asked for: ${n}`);
});
test('every decision sound exists', () => {
  const src = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const table = /const CHOICE=\{([^}]*)\}/.exec(src)[1], names = [...table.matchAll(/'([a-z]+)'/g)].map(m => m[1]);
  assert.equal(names.length, 11); for (const n of names) assert.ok(FX[n], n);
});
