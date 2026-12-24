import { ball, box, limb, plush } from '../plush/plush.js';

const DARK = '#2f2766';
const spot = (at, r, pair = true) => ball(at, r, { c: DARK, mat: 'fur', fur: 4, paint: true, pair });

export default plush({
  name: 'dotty',
  title: 'Dotty',
  set: 'garden',
  description: 'A ladybug. Lucky, spotted, and very thorough.',
  color: 'cherry',
  accent: 'indigo',
  motion: 'hop',
  face: { y: 61, gap: 14, size: 1.02, mouth: 74 },
  parts: [
    ball([60, 62, -6], [45, 38, 32], { fur: 4.5 }),
    box([60, 60, -30], [1.4, 50, 24], 0.5, { c: DARK, mat: 'fur', fur: 4, paint: true }),
    spot([23, 44, 8], 8),
    spot([17, 72, 8], 8),
    spot([38, 42, -34], 9),
    spot([38, 76, -34], 10),
    // Hood and face
    ball([60, 56, 10], [33, 29, 22], { c: DARK, mat: 'wool', fur: 4, k: 1 }),
    ball([60, 62, 20], [28, 25, 16], { c: '#ffe1c9', mat: 'felt', k: 0.8 }),
    limb([48, 32, 8], [36, 15, 10], 2, 2, { c: DARK, mat: 'felt', k: 1, pair: true }),
    ball([34, 12, 10], 5, { c: 'd', fur: 3, k: 1, pair: true }),
    ball([42, 99, 8], [11, 7, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
