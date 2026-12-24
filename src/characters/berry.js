import { ball, box, limb, plush, star } from '../plush/plush.js';

// Seeds run from the middle outwards, so they sit on the skin all the way around.
const seeds = [
  [0, 41],
  [48, 46],
  [88, 60],
  [130, 45],
  [180, 58],
  [32, 85],
  [100, 82],
  [150, 80],
].map(([turn, y]) => {
  const a = (turn * Math.PI) / 180;
  return box([60 + 28 * Math.sin(a), y, 28 * Math.cos(a)], [1.9, 3.1, 27], 1.8, {
    c: '#ffe08a',
    mat: 'felt',
    fur: 0.6,
    paint: true,
    spin: [0, turn, 0],
    pair: turn % 180 > 0,
  });
});

export default plush({
  name: 'berry',
  title: 'Berry',
  set: 'fruit',
  description: 'A strawberry with freckles and a very good hat.',
  color: 'cherry',
  accent: 'clover',
  motion: 'hop',
  face: { y: 60, gap: 17, size: 1.1, mouth: 73, cheeks: false },
  parts: [
    limb([60, 54, 0], [60, 83, 0], 38, 19, { fur: 3.5 }),
    seeds,
    star([60, 21.5, 0], 36, 6, 6, 0.6, { c: 'd', mat: 'felt', k: 0.8, spin: [82, 0, 0] }),
    ball([60, 19, 0], [16, 8, 16], { c: 'd', mat: 'knit', k: 3 }),
    limb([60, 14, 0], [64, 7.5, 0], 3, 3, { c: 'd', mat: 'knit', k: 2 }),
    ball([47, 102, 6], [9, 5.5, 11], { c: 'd', mat: 'felt', k: 1, pair: true }),
    limb([36, 72, 0], [36, 72, 60], 3.9, 3.9, { c: 'bubblegum', mat: 'felt', fur: 0.6, paint: true, pair: true }),
  ],
});
