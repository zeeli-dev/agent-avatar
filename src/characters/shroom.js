import { ball, drum, plush } from '../plush/plush.js';

const dot = (at, r, pair = true) => ball(at, r, { c: '#fff4e2', mat: 'wool', fur: 4, k: 0.8, pair, as: 'body' });

export default plush({
  name: 'shroom',
  title: 'Shroom',
  set: 'garden',
  description: 'A mushroom with a big hat and small, solid advice.',
  color: 'cherry',
  accent: 'cloud',
  motion: 'hop',
  face: { y: 79, gap: 14, size: 1, mouth: 91 },
  parts: [
    drum([60, 38, 0], [20, 47, 20], 11, { fur: 5 }),
    ball([60, 31, 0], [36, 21, 34], { fur: 5, k: 10 }),
    ball([60, 57, 0], [37, 5, 36], { c: '#ffe3c4', mat: 'felt', k: 1 }),
    ball([60, 80, 2], [30, 27, 28], { c: 'd', mat: 'wool', fur: 2.4, k: 1 }),
    dot([60, 17, 24], [9, 8, 6], false),
    dot([28, 31, 20], [8, 9, 7]),
    dot([42, 44, 41], [6.5, 6, 5]),
    dot([36, 25, -26], [9, 8, 7]),
    dot([64, 41, -42], [9, 8, 6], false),
    ball([46, 103, 10], [10, 6, 12], { mat: 'felt', k: 1, pair: true, as: 'foot' }),
  ],
});
