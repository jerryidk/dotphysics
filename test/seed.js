// Import first. Simulations use Math.random, and a test that compares averages with theory would
// otherwise fail by chance now and then. tools/playtest.js still plays with real randomness.
let a = 20261229;
Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
