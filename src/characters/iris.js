import { ball, drum, plush } from '../plush/plush.js';

// Discs stacked from the back to the front, one per colour of the rainbow.
const band = (c, y, r, deep, mat, fur) =>
  drum([60, y, 0], [r, r, deep], 5, { c, mat, fur, k: 0.6, spin: [90, 0, 0], as: 'body' });
const puff = (at, r, k, pair) => ball(at, r, { c: 'd', mat: 'wool', fur: 4, k, pair, as: 'body' });

export default plush({
  name: 'iris',
  title: 'Iris',
  set: 'sky',
  description: 'A rainbow with cloud shoes. Shows up right after the storm.',
  color: 'cherry',
  accent: 'cloud',
  motion: 'rock',
  face: { y: 63, gap: 14, size: 1.05, mouth: 76 },
  parts: [
    band('c', 58, 46, 14, 'fur', 4),
    band('tangerine', 60.5, 41, 17, 'wool', 3),
    band('honey', 63, 36.5, 20, 'fur', 3),
    band('clover', 65, 32.5, 22, 'wool', 3),
    ball([60, 67, 0], [30, 30, 38], { c: 'sky', fur: 3, k: 0.6, as: 'body' }),
    puff([60, 98, 0], [22, 8, 30], 1),
    puff([37, 95, 0], [14, 11, 30], 1.5, true),
    puff([18, 96, 0], [12, 11, 20], 1.5, true),
    puff([27, 85, 6], [11, 9, 13], 2, true),
  ],
});
