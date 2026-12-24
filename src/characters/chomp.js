import { ball, box, limb, plush, ring } from '../plush/plush.js';

const LENS = { c: '#1d1733', mat: 'smooth', k: 0.6 };
const GOLD = '#ffc21f';
const tooth = (x, z, c = '#ffffff') =>
  limb([x, 65, z], [x, 57.5, z + 1], 4, 0.8, { c, mat: 'felt', k: 0.8, as: 'body' });
const gill = (y) =>
  limb([25, y, 14], [29, y + 8, 14], 1.8, 1.8, { c: '#146fe6', mat: 'felt', paint: true, pair: true });

export default plush({
  name: 'chomp',
  title: 'Chomp',
  set: 'edgy',
  description: 'Loan shark with shades up top, a gold chain and one gold tooth. Bites bugs, not people.',
  color: 'sky',
  accent: 'cherry',
  face: { y: 49, gap: 19, size: 1, mouth: 70 },
  parts: [
    ball([60, 62, 0], [40, 41, 33], { fur: 3 }),
    limb([60, 30, -6], [60, 9, -21], 12, 3, { fur: 2.6, k: 5, as: 'body' }),
    ball([60, 86, 18], [36, 30, 28], { c: 'cloud', fur: 3, paint: true }),
    limb([28, 72, 0], [9, 91, 8], 10, 3, { fur: 3, k: 4, pair: true }),
    limb([60, 90, -24], [60, 88, -36], 11, 5, { fur: 3, k: 5, as: 'tail' }),
    limb([60, 88, -36], [76, 72, -40], 6, 2.5, { fur: 2.6, k: 3, pair: true, as: 'tail' }),
    tooth(36.5, 25),
    tooth(46, 29.5),
    tooth(55.3, 31.5),
    tooth(64.7, 31.5),
    tooth(74, 29.5, GOLD),
    tooth(83.5, 25),
    box([46, 23, 18], [11.5, 6.6, 2.6], 2.6, { ...LENS, spin: [-34, -14, -4], pair: true, as: 'body' }),
    limb([56, 22, 20], [64, 22, 20], 2, 2, { ...LENS, as: 'body' }),
    limb([35, 24, 15], [26, 32, -4], 2, 2, { ...LENS, pair: true, as: 'body' }),
    ring([60, 77, 1], 35, 2.8, { c: GOLD, mat: 'knit', k: 0.8, spin: [64, 0, 0] }),
    ball([60, 96, 29], [6.4, 6.4, 3], { c: GOLD, mat: 'felt', k: 0.8, as: 'hang' }),
    ball([43, 104, 11], [13, 5.5, 14], { mat: 'felt', k: 1, pair: true }),
    gill(62),
    gill(69),
  ],
});
