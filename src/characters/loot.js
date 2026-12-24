import { ball, box, drum, limb, plush } from '../plush/plush.js';

const gold = { c: 'd', mat: 'felt', k: 0.5 };
const wine = { c: '#5a1743', mat: 'felt', k: 0.5 };
// A soft tooth, wide in the gum: `long` is down for the lid, up (negative) for the chest.
const tooth = (x, y, z, long, pair = true) =>
  limb([x, y, z], [x, y + long, z + 1], 4.4, 1.5, { c: '#fffaf0', mat: 'felt', fur: 0.8, k: 0.5, pair, as: 'body' });

export default plush({
  name: 'loot',
  title: 'Loot',
  set: 'monsters',
  description: 'A treasure chest that bites, but only bad ideas.',
  color: 'cocoa',
  accent: 'honey',
  motion: 'heavy',
  face: { y: 37, gap: 13.4, size: 1, eyes: 'pop', mouth: false },
  parts: [
    box([60, 85, 0], [41, 18, 27], 7, { mat: 'knit' }),
    box([60, 63, -3], [36, 12, 23], 6, wine),
    box([60, 62, -23], [38, 14, 5], 4.5, { mat: 'knit', k: 0.5 }),
    box([60, 36, 0], [41, 23, 25], 22, { fur: 10, k: 0.5 }),
    drum([31, 37, 0], [26, 26, 3.6], 3, { c: 'd', fur: 9, k: 1, spin: [0, 0, 90], pair: true }),
    tooth(36.5, 57, 23, 10),
    tooth(52.5, 57, 25, 10),
    tooth(44.5, 71, 25, -8, false),
    ball([67, 69, 25], [7.5, 4, 9], { c: 'bubblegum', mat: 'felt', k: 0.5, as: 'body' }),
    ball([67, 74, 30.5], [7.5, 8, 3.6], { c: 'bubblegum', mat: 'felt', k: 3, as: 'body' }),
    box([26, 85, 0], [5.5, 19, 28.5], 4, { ...gold, pair: true }),
    box([60, 92, 27], [8, 7, 4], 3.5, gold),
    ball([60, 91, 31], 2.8, { ...wine, as: 'body' }),
    ball([40, 105, 12], [10, 5, 13], { fur: 5, k: 1, pair: true }),
  ],
});
