import { ball, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'bloop',
  title: 'Bloop',
  set: 'jellies',
  description: 'A round drop of jelly that never quite stops wobbling.',
  color: 'aqua',
  accent: 'cloud',
  motion: 'wobble',
  face: { y: 57, gap: 19, size: 1.2, mouth: 72 },
  parts: [
    ball([60, 62, 0], [41, 37, 34], { fur: 9 }),
    limb([22, 64, 6], [12, 74, 10], 7, 6, { fur: 6, k: 6, pair: true }),
    limb([60, 24, 0], [62, 13, 0], 4, 3, { fur: 5, k: 6 }),
    limb([62, 13, 0], [70, 11, 0], 3, 2.4, { fur: 5, k: 2 }),
    ball([88, 33, 20], 5.5, { c: 'd', fur: 3, k: 0.6 }),
    ball([98, 45, 15], 3.4, { c: 'd', fur: 2.4, k: 0.6 }),
    ball([78, 24, 17], 3, { c: 'd', fur: 2.4, k: 0.6 }),
    ball([36, 42, -25], 5, { c: 'd', fur: 3, k: 0.6, as: 'body' }),
    ball([48, 31, -24], 3, { c: 'd', fur: 2.4, k: 0.6, as: 'body' }),
    ball([44, 102.5, 9], [11, 5.5, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
