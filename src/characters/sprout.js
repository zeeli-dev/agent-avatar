import { ball, box, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'sprout',
  title: 'Sprout',
  set: 'garden',
  description: 'A seed that just started. Watch this space.',
  color: 'cocoa',
  accent: 'lime',
  motion: 'hop',
  face: { y: 70, gap: 17, size: 1.15, mouth: 84 },
  parts: [
    ball([60, 71, 0], [36, 31, 32], { fur: 9 }),
    limb([60, 44, 0], [60, 24, 0], 4, 3, { c: 'd', mat: 'felt', k: 2 }),
    ball([38, 19, 0], [23, 5, 12], { c: 'd', mat: 'felt', fur: 2, k: 2, spin: [48, 0, 20], pair: true }),
    box([39, 19.4, 0], [16, 9, 1.4], 0.5, {
      c: '#6cab10',
      mat: 'felt',
      fur: 2,
      paint: true,
      spin: [48, 0, 20],
      pair: true,
    }),
    limb([28, 72, 6], [17, 82, 12], 7, 6, { fur: 6, k: 5, pair: true }),
    ball([45, 103, 8], [11, 6, 12], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
