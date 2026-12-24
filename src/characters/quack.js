import { ball, limb, plush, ring } from '../plush/plush.js';

const BILL = '#ff7f1f';

export default plush({
  name: 'quack',
  title: 'Quack',
  set: 'wild',
  description: 'The rubber duck, gone fluffy. Listens to your code and never interrupts.',
  color: 'honey',
  accent: 'cherry',
  motion: 'waddle',
  face: { y: 41, gap: 17, size: 1.05, mouth: 57.5 },
  parts: [
    ball([60, 80, -2], [33, 24, 30], { fur: 8 }),
    ball([60, 43, 2], [32, 29, 28], { fur: 7, k: 4 }),
    limb([60, 19, 2], [54, 11, 4], 4, 1.6, { fur: 6, k: 3 }),
    limb([60, 19, 2], [67, 11, 0], 4, 1.6, { fur: 6, k: 3 }),
    limb([60, 76, -24], [60, 62, -40], 11, 3, { fur: 7, k: 4 }),
    ball([60, 58, 28], [15, 9, 11], { c: BILL, mat: 'felt', k: 0.8 }),
    ring([60, 88, 0], 33, 9, { c: 'd', mat: 'knit', k: 1, spin: [90, 0, 0] }),
    ball([60, 88, 40], [10, 13, 13], { c: '#fffaf2', mat: 'knit', paint: true }),
    ball([60, 88, -40], [10, 13, 13], { c: '#fffaf2', mat: 'knit', paint: true }),
    ball([20, 88, 0], [13, 13, 10], { c: '#fffaf2', mat: 'knit', paint: true, pair: true }),
    limb([28, 74, 2], [14.5, 77, 8], 9, 4.5, { fur: 7, k: 3, pair: true }),
    ball([45, 104, 10], [12, 5, 14], { c: BILL, mat: 'felt', k: 0.8, pair: true }),
  ],
});
