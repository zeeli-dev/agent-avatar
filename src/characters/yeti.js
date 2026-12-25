import { ball, box, limb, plush, ring } from '../plush/plush.js';

const scarf = { c: 'cherry', mat: 'knit', k: 1 };
const horn = { c: 'd', mat: 'knit', pair: true };

export default plush({
  name: 'yeti',
  title: 'Yeti',
  set: 'monsters',
  description: 'Big, soft and a little shy. Keeps the build cool.',
  color: 'cloud',
  accent: 'sky',
  motion: 'heavy',
  face: { y: 51, gap: 15.5, size: 1.05, mouth: 63 },
  parts: [
    ball([60, 58, 0], [35, 40, 29], { fur: 13 }),
    ball([60, 86, 0], [33, 14, 28], { fur: 13, k: 8, as: 'body' }),
    ball([60, 53, 21], [28, 21, 13], { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    limb([51.5, 72, 28], [51.5, 66.5, 31], 2.6, 1.3, { c: '#fffaf0', mat: 'felt', k: 0.4, pair: true, as: 'body' }),
    limb([34, 30, 0], [19, 22, 0], 8, 5.5, { ...horn, k: 1, as: 'ear' }),
    limb([19, 22, 0], [18, 9, 0], 5.5, 2, { ...horn, k: 4, as: 'ear' }),
    ring([60, 79, 1], 35.5, 7, { ...scarf, spin: [82, 0, 0] }),
    box([76, 93, 39], [7, 12, 3], 2.6, { ...scarf, spin: [0, 14, -10], as: 'hang' }),
    box([77, 96, 39], [9, 1.8, 6], 1, { c: 'honey', mat: 'knit', paint: true, spin: [0, 14, -10] }),
    limb([22, 68, 0], [12, 84, 6], 7, 6, { fur: 9, k: 5, pair: true, as: 'arm' }),
    ball([45, 104, 10], [11, 6, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
    // Its back
    ball([60, 95, -25.4], 8, { fur: 9, k: 4, as: 'tail' }),
  ],
});
