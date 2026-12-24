import { ball, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'peachy',
  title: 'Peachy',
  set: 'fruit',
  description: 'A soft peach that blushes at every compliment.',
  color: 'tangerine',
  accent: 'clover',
  motion: 'hop',
  face: { y: 60, gap: 18, size: 1.15, mouth: 74, cheeks: '#ff3f74' },
  parts: [
    ball([43, 56, 0], [30, 34, 32], { fur: 3.4 }),
    ball([77, 56, 0], [30, 34, 32], { fur: 3.4, k: 0.8 }),
    ball([60, 74, 2], [31, 27, 29], { fur: 3.4, k: 6 }),
    limb([60, 33, 0], [62, 13, 0], 3, 2.6, { c: '#8a5a34', mat: 'felt', k: 1, as: 'ear' }),
    ball([78, 16, 2], [16, 4, 8.5], { c: 'd', mat: 'felt', k: 1, spin: [20, 0, -18], as: 'ear' }),
    ball([46, 20, 2], [11, 3.4, 6.5], { c: 'd', mat: 'felt', k: 1, spin: [20, 0, 22], as: 'ear' }),
    limb([18, 66, 8], [9, 76, 12], 6, 5.5, { fur: 3.4, k: 5, pair: true }),
    ball([44, 101, 8], [11, 6, 13], { c: 'bubblegum', mat: 'felt', k: 1, pair: true }),
  ],
});
