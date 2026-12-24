import { ball, box, limb, plush } from '../plush/plush.js';

const quilt = [-26, 0, 26].flatMap((off) =>
  [35, -35].map((turn) => box([60, 69 + off, 0], [90, 1.6, 60], 1, { cut: true, k: 2.5, spin: [0, 0, turn] })),
);
const leaf = (x, y, z = 0) =>
  limb([60 + (x - 60) * 0.3, 32, z * 0.4], [x, y, z], 7, 1.5, { c: 'd', fur: 4, k: 1.5, as: 'ear' });

export default plush({
  name: 'piney',
  title: 'Piney',
  set: 'fruit',
  description: 'A pineapple with the best hair in the bowl.',
  color: 'honey',
  accent: 'clover',
  motion: 'hop',
  face: { y: 66, gap: 15, size: 1.1, mouth: 79 },
  parts: [
    ball([60, 69, 0], [35, 35, 33], { mat: 'knit' }),
    quilt,
    ball([60, 69, 0], [32, 32, 30], { mat: 'knit', k: 1 }),
    ball([60, 68, 6], [29, 22, 28], { mat: 'knit', k: 1.5 }),
    leaf(60, 9),
    leaf(39, 11),
    leaf(81, 11),
    leaf(23, 23),
    leaf(97, 23),
    leaf(60, 18, 24),
    leaf(60, 18, -24),
    ball([45, 102, 8], [9, 5, 11], { c: 'd', fur: 3, k: 1, pair: true }),
  ],
});
