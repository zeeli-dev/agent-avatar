import { ball, limb, plush, star } from '../plush/plush.js';

const scallop = (at, r) => ball(at, [r, r, 14], { cut: true, k: 0.6, pair: true });

export default plush({
  name: 'batsy',
  title: 'Batsy',
  set: 'monsters',
  description: 'Works nights. Hangs around until it is done.',
  color: 'indigo',
  accent: 'bubblegum',
  motion: 'flutter',
  face: { y: 58, gap: 15, size: 1.05, eyes: 'pop', mouth: 73, smile: 'fang' },
  parts: [
    ball([20, 57, -8], [19, 23, 4.5], { mat: 'felt', spin: [0, 0, 20], pair: true, as: 'wing' }),
    scallop([5, 74, -8], 11),
    scallop([22, 84, -8], 10),
    limb([32, 48, -8], [8, 31, -8], 4, 2.6, { mat: 'felt', k: 3, pair: true, as: 'wing' }),
    limb([8, 31, -8], [5, 25, -8], 2.6, 1.4, { c: 'd', mat: 'felt', k: 0.5, pair: true, as: 'wing' }),
    star([106, 56, -6], 8.5, 12, 5, 0.45, { c: 'honey', mat: 'felt', paint: true, spin: [0, 0, 14] }),
    ball([60, 63, 0], [29, 32, 27], { fur: 12 }),
    limb([42, 33, -2], [33, 13, -2], 10, 3, { fur: 4, k: 4, pair: true }),
    ball([37.5, 24, 5.5], [5, 10, 4], { c: 'd', mat: 'felt', k: 1, spin: [0, 0, -23], pair: true }),
    ball([49, 103, 8], [7.5, 5.5, 10], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
