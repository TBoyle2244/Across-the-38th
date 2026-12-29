// Across the 38th's music and sound effects. "Arirang" is a traditional Korean folk song. "Taps" (1862) is in the public domain.
// The rest is original.
import { vamp } from './kit.js';

const LINE = 'Am Am F E | Am C Dm E';
const NORTH = 'C C G Am | F C D G | C C G Am | F G C C';
const SNOW = 'Em Em C C | Am Am B B';

export const SONGS = {
  arirang: { bpm: 84, tracks: [
    { inst: 'flute', vol: 0.24, play: 'd4:1.5 e4:.5 d4:.5 e4:.5 | g4:1.5 a4:.5 g4:.5 a4:.5 | b4:1 a4:.5 g4:.5 e4:.5 d4:.5 | d4:1.5 e4:.5 d4:.5 e4:.5 | g4:1.5 a4:.5 g4:.5 a4:.5 | b4:.5 a4:.5 g4:.5 e4:.5 d4:.5 e4:.5 | g4:1.5 a4:.5 g4:1 | g4:3 | d5:2 d5:1 | d5:1 b4:1 a4:1 | b4:1 a4:.5 g4:.5 e4:.5 d4:.5 | d4:1.5 e4:.5 d4:.5 e4:.5 | g4:1.5 a4:.5 g4:.5 a4:.5 | b4:.5 a4:.5 g4:.5 e4:.5 d4:.5 e4:.5 | g4:1.5 a4:.5 g4:1 | g4:3' },
    { inst: 'guitar', vol: 0.15, play: vamp('G G Em G G Em D G G Em Em G G Em D G', 'R:1 3:.5 5:.5 8:.5 5:.5') },
    { inst: 'strings', vol: 0.1, play: vamp('G G Em G G Em D G G Em Em G G Em D G', 'C:3') }] },
  // Holding the line: low, tense and quiet
  line: { bpm: 88, tracks: [
    { inst: 'strings', vol: 0.2, play: vamp(LINE, 'C:4') },
    { inst: 'bass', vol: 0.32, play: vamp(LINE, 'R:.5 -:.5 R:.5 R:.5 -:1 F:.5 R:.5') },
    { inst: 'piano', vol: 0.14, play: '-:4 | e5:1 c5:1 a4:2 | -:4 | b4:1 g#4:1 e4:2 | -:4 | g4:1 c5:1 e5:2 | f5:1 d5:1 a4:2 | g#4:4' },
    { inst: 'snare', vol: 0.07, play: '-:2 snare:.5 snare:.5 roll:1 -:4' }, { inst: 'boom', vol: 0.24, play: 'boom:4' }] },
  // Going north: a steady column on the road
  north: { bpm: 104, tracks: [
    { inst: 'brass', vol: 0.18, play: 'c4:1.5 e4:.5 g4:2 | g4:.75 a4:.25 g4:1 e4:2 | d4:1.5 g4:.5 b4:2 | a4:3 -:1 | c5:1.5 a4:.5 f4:2 | e4:.75 g4:.25 c5:1 g4:2 | f#4:1 a4:1 d5:2 | b4:3 -:1 | c4:1.5 e4:.5 g4:2 | g4:.75 a4:.25 g4:1 c5:2 | b4:1.5 g4:.5 d5:2 | c5:3 -:1 | a4:1 c5:1 f5:1 e5:1 | d5:1 b4:1 g4:1 b4:1 | c5:4 | -:4' },
    { inst: 'bass', vol: 0.28, play: vamp(NORTH, 'R:1 -:1 F:1 -:1') }, { inst: 'strings', vol: 0.11, play: vamp(NORTH, 'C:4') },
    { inst: 'snare', vol: 0.11, play: 'snare:1 snare:.5 snare:.5 snare:1 snare:.25 snare:.25 snare:.5' }, { inst: 'boom', vol: 0.2, play: 'boom:2' }] },
  // The winter war
  snow: { bpm: 60, tracks: [
    { inst: 'strings', vol: 0.22, play: vamp(SNOW, 'C:4') }, { inst: 'bass', vol: 0.2, play: vamp(SNOW, 'R:4') },
    { inst: 'flute', vol: 0.16, play: '-:2 b4:2 | e5:3 d5:1 | c5:2 g4:2 | e4:4 | -:2 a4:2 | c5:3 b4:1 | f#4:2 b4:2 | d#4:4' },
    { inst: 'boom', vol: 0.18, play: 'boom:8' }] },
  taps: { bpm: 54, tracks: [
    { inst: 'bugle', vol: 0.32, play: 'g4:.75 g4:.25 c5:3 | g4:.75 c5:.25 e5:3 | g4:.5 c5:.5 e5:1 g4:.5 c5:.5 e5:1 g4:.5 c5:.5 e5:3 | c5:.75 e5:.25 g5:2 e5:1 c5:1 g4:3 | g4:.75 g4:.25 c5:5' }] },
};

const shell = (k, t, v) => { k.slide(t, 120, 34, 0.7, v, 'sine', true); k.noise(t, 0.55, v * 0.8, 1300, 'lowpass', { f2: 100, room: true }); };
const burst = (k, t, n, v) => { for (let i = 0; i < n; i++) k.noise(t + i * 0.085, 0.05, v, 2300, 'lowpass', { f2: 900, room: true }); };
const teletype = (k, t, n) => { for (let i = 0; i < n; i++) k.noise(t + i * 0.06, 0.022, 0.17, i % 5 === 4 ? 1500 : 2800, 'bandpass', { q: 2.5 }); k.slide(t + n * 0.06, 1900, 1880, 0.4, 0.12, 'triangle'); };
// Each effect gets the instruments, the start time and sometimes a size from 0 to 1. It returns its length in seconds.
export const FX = {
  tap: (k, t) => { k.noise(t, 0.025, 0.14, 1800, 'bandpass', { q: 2 }); },
  pick: (k, t) => { k.noise(t, 0.09, 0.1, 2400, 'bandpass'); k.slide(t + 0.08, 1150, 1150, 0.06, 0.1, 'square'); },
  move: (k, t) => { for (const f of [52, 78, 105]) k.slide(t, f, f * 1.35, 0.9, 0.13, 'sawtooth'); k.noise(t, 0.8, 0.12, 300, 'lowpass', { a: 0.2 }); },
  dig: (k, t) => { for (const d of [0, 0.24, 0.48]) k.noise(t + d, 0.13, 0.26, 1100, 'bandpass', { f2: 500, a: 0.02 }); },
  plane: (k, t) => { for (const f of [92, 95, 186]) { k.slide(t, f * 1.22, f * 0.86, 1.7, 0.15, 'sawtooth', true); } k.noise(t, 1.6, 0.16, 900, 'bandpass', { f2: 350, a: 0.7 }); return 1.8; },
  strike: (k, t) => { FX.plane(k, t); shell(k, t + 1.1, 0.6); shell(k, t + 1.35, 0.7); return 2.2; },
  battle: (k, t, size = 0.5) => { const n = 3 + Math.round(size * 4); k.slide(t, 1500, 420, 0.5, 0.1, 'sine', true); for (let i = 0; i < n; i++) shell(k, t + 0.5 + i * (1.9 / n) + Math.random() * 0.12, 0.45 + Math.random() * 0.25);
    for (let i = 0; i < 3 + size * 4; i++) burst(k, t + 0.6 + Math.random() * 1.6, 4 + Math.floor(Math.random() * 4), 0.1 + Math.random() * 0.06); return 3; },
  landing: (k, t) => { k.noise(t, 1.6, 0.28, 400, 'lowpass', { f2: 1400, a: 0.8 }); FX.battle(k, t + 0.9, 0.8); return 4; },
  // A landing nobody opposes: surf and boat engines only
  ashore: (k, t) => { k.noise(t, 1.6, 0.28, 400, 'lowpass', { f2: 1400, a: 0.8 }); for (const f of [62, 93, 124]) k.slide(t + 0.3, f, f * 1.12, 1.8, 0.09, 'sawtooth'); return 2.2; },
  // Two shell blasts a long way off
  blast: (k, t) => { shell(k, t, 0.4); shell(k, t + 0.6, 0.32); return 1.3; },
  barrage: (k, t) => { for (let i = 0; i < 7; i++) shell(k, t + i * 0.27 + Math.random() * 0.08, 0.3 + Math.random() * 0.12); return 2.5; },
  probe: (k, t) => { burst(k, t, 3, 0.07); burst(k, t + 0.45, 2, 0.05); burst(k, t + 0.7, 4, 0.06); },
  // Returns no length, so the music does not dip for it. Size 1 opens a briefing, 0 is a faint gust.
  wind: (k, t, size = 1) => { const v = 0.035 + size * 0.03; k.noise(t, 4.6, v, 320, 'bandpass', { f2: 720, a: 2.2, q: 1.4 }); k.noise(t + 0.9, 3.6, v * 0.5, 950, 'bandpass', { f2: 480, a: 1.6, q: 3 }); },
  // Faint static and a few Morse beeps
  radio: (k, t) => { k.noise(t, 1.5, 0.035, 2600, 'bandpass', { f2: 1700, a: 0.15, q: 1.2 }); [0.09, 0.09, 0.24, 0.09, 0.24].reduce((at, d) => { k.slide(at, 820, 815, d, 0.07); return at + d + 0.07; }, t + 0.2); return 1.5; },
  cable: (k, t) => { teletype(k, t, 12); return 1.1; },
  bugles: (k, t) => { [['a4', 0.22], ['d5', 0.22], ['a4', 0.22], ['e5', 0.9]].reduce((at, [n, d]) => { k.note('bugle', n, at, d, 0.24); return at + d; }, t); [['a4', 0.22], ['d5', 0.8]].reduce((at, [n, d]) => { k.note('bugle', n, at, d, 0.12); return at + d; }, t + 0.8); k.play.boom(t + 1.6, 0, 0, 0.6); return 2.2; },
  alarm: (k, t) => { for (const d of [0, 0.75]) { k.slide(t + d, 380, 780, 0.7, 0.14, 'sawtooth', true); } return 1.6; },
  turn: (k, t) => { k.play.roll(t, 0, 0.45, 0.22); k.play.boom(t + 0.47, 0, 0, 0.45); teletype(k, t + 0.6, 7); return 1.3; },
  good: (k, t) => { [['g4', 0.14], ['c5', 0.14], ['e5', 0.45]].reduce((at, [n, d]) => { k.note('bugle', n, at, d, 0.3); return at + d; }, t); },
  bad: (k, t) => { [['e4', 0.3], ['d#4', 0.7]].reduce((at, [n, d]) => { k.note('brass', n, at, d, 0.3); return at + d; }, t); },
  medal: (k, t) => { [['c5', 0.13], ['e5', 0.13], ['g5', 0.13], ['c6', 0.7]].reduce((at, [n, d]) => { k.note('brass', n, at, d, 0.28); return at + d; }, t); return 1.2; },
};
