import { ball, box, limb, plush } from '../plush/plush.js';

const DARK = '#43263a';

export default plush({
  name: 'buzz',
  title: 'Buzz',
  set: 'party',
  description: 'Bumblebee courier. Carries your work from flower to flower.',
  color: 'honey',
  accent: 'sky',
  motion: 'flutter',
  face: { y: 52, gap: 16, size: 1.05, mouth: 64 },
  parts: [
    ball([60, 62, 0], [40, 35, 34], { fur: 8 }),
    box([60, 79, 0], [60, 5, 60], 1, { c: DARK, fur: 8, paint: true }),
    box([60, 98, 0], [60, 4, 60], 1, { c: DARK, fur: 8, paint: true }),
    ball([24, 26, -14], [17, 21, 5], { c: 'd', mat: 'felt', k: 1.5, spin: [0, 20, -38], pair: true, as: 'wing' }),
    ball([24, 26, -10], [10, 13, 3.5], {
      c: '#ffffff',
      mat: 'wool',
      fur: 2.5,
      k: 1,
      spin: [0, 20, -38],
      pair: true,
      as: 'wing',
    }),
    limb([50, 30, 8], [42, 12, 12], 2.2, 2.2, { c: DARK, mat: 'felt', k: 1, pair: true }),
    ball([41, 11, 12], 5, { c: DARK, mat: 'wool', fur: 2.5, k: 1, pair: true }),
    limb([22, 66, 8], [15, 74, 14], 5, 4.5, { c: DARK, mat: 'felt', k: 2, pair: true }),
    ball([47, 97, 12], [7, 6, 8], { c: DARK, mat: 'felt', k: 1, pair: true }),
    limb([60, 78, -30], [60, 82, -42], 5, 1.4, { c: DARK, mat: 'felt', k: 1.5, as: 'body' }),
  ],
});
