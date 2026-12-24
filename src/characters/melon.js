import { ball, box, drum, limb, plush } from '../plush/plush.js';

const seeds = [
  [25, 47],
  [60, 41],
].map(([x, y]) =>
  ball([x, y, 0], [2.3, 3.6, 60], { c: '#4a1626', mat: 'felt', fur: 0.6, paint: true, pair: x !== 60 }),
);

const stripes = [-62, -31, 0, 31, 62].map((turn) =>
  box([60, 44, 0], [2.2, 70, 60], 2, { c: '#0c7f45', mat: 'knit', paint: true, spin: [0, 0, turn] }),
);

export default plush({
  name: 'melon',
  title: 'Melon',
  set: 'fruit',
  description: 'A slice of summer. Leaves a seed or two behind.',
  color: 'cherry',
  accent: 'clover',
  motion: 'heavy',
  face: { y: 56, gap: 17, size: 1.08, mouth: 69, cheeks: false },
  parts: [
    drum([60, 44, 0], [52, 52, 25], 17, { c: 'd', mat: 'knit', spin: [90, 0, 0] }),
    box([60, -5, 0], [80, 38, 60], 2, { cut: true, k: 9 }),
    stripes,
    drum([60, 40, 0], [46, 46, 60], 1, { c: '#fff6e0', mat: 'felt', paint: true, spin: [90, 0, 0] }),
    drum([60, 38, 0], [42, 42, 60], 1, { fur: 4, paint: true, spin: [90, 0, 0] }),
    seeds,
    limb([14, 66, 6], [6, 74, 12], 5, 4.5, { c: 'd', mat: 'knit', k: 3, pair: true }),
    ball([46, 100, 6], [10, 6, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
    limb([35, 68, 0], [35, 68, 60], 4, 4, { c: 'bubblegum', mat: 'felt', fur: 0.6, paint: true, pair: true }),
  ],
});
