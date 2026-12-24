import { ball, box, limb, plush, ring } from '../plush/plush.js';

const WHITE = 'cloud';
const BEAK = '#ff9a2e';

export default plush({
  name: 'pip',
  title: 'Pip',
  set: 'characters',
  description: 'Penguin clerk in a hand-knitted scarf. Files everything, loses nothing.',
  color: 'indigo',
  accent: 'cherry',
  motion: 'waddle',
  face: { y: 41, gap: 14, mouth: 57 },
  parts: [
    ball([60, 78, -1], [35, 28, 30], { fur: 5 }),
    ball([60, 43, 0], [35, 31, 31], { fur: 5, k: 3 }),
    limb([60, 16, 0], [53, 10, 2], 3.6, 2, { fur: 4.5, k: 3, as: 'ear' }),
    limb([60, 16, 0], [66, 9.5, 0], 3.6, 1.8, { fur: 4.5, k: 3, as: 'ear' }),
    ball([48, 45, 27], [16, 18, 15], { c: WHITE, fur: 3.5, paint: true, pair: true }),
    ball([60, 55, 28], [15, 11, 14], { c: WHITE, fur: 3.5, paint: true }),
    ball([60, 88, 24], [24, 21, 20], { c: WHITE, mat: 'wool', paint: true }),
    ball([60, 49, 31], [6.4, 3.8, 7], { c: BEAK, mat: 'felt', k: 0.6, as: 'body' }),
    ring([60, 70, 0], 28, 6, { c: 'd', mat: 'knit', k: 1, spin: [86, 0, -3] }),
    box([76, 85, 28], [6, 12, 2.8], 2.4, { c: 'd', mat: 'knit', k: 1, spin: [6, 14, -8], as: 'hang' }),
    limb([26, 73, 2], [13, 88, 8], 8, 4.5, { fur: 5, k: 3, pair: true }),
    ball([44, 103, 13], [13, 5, 15], { c: BEAK, mat: 'felt', k: 0.8, pair: true }),
    // Its back
    ball([60, 97, -25.9], 6, { fur: 5, k: 3, as: 'tail' }),
  ],
});
