import { ball, drum, limb, plush, star } from '../plush/plush.js';

export default plush({
  name: 'dewy',
  title: 'Dewy',
  set: 'jellies',
  description: 'A raindrop that stayed. Wears boots, just in case.',
  color: 'sky',
  accent: 'honey',
  motion: 'wobble',
  face: { y: 56, gap: 17, size: 1.12, mouth: 70 },
  parts: [
    ball([60, 59, 0], [38, 31, 32], { fur: 3.2 }),
    limb([60, 48, 0], [63, 19, 0], 28, 7, { fur: 3.2, k: 10 }),
    limb([63, 19, 0], [74, 12, 0], 6.5, 3, { fur: 3.2, k: 4 }),
    limb([24, 62, 6], [13, 71, 10], 6, 5.5, { fur: 3.2, k: 5, pair: true }),
    drum([44, 96, 3], [9.5, 9.5, 8], 3, { c: 'd', mat: 'felt', k: 0.5, pair: true }),
    ball([44, 102, 8], [10, 5.6, 13], { c: 'd', mat: 'felt', k: 3, pair: true }),
    drum([44, 89, 3], [12, 12, 3], 2.8, { c: 'cloud', mat: 'wool', fur: 2.5, k: 0.5, pair: true }),
    // Its back
    star([60, 60, -33.8], 9, 3, 5, 0.42, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [-2, 0, 0] }),
  ],
});
