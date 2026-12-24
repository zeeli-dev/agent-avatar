import { ball, limb, plush, star } from '../plush/plush.js';

export default plush({
  name: 'zesty',
  title: 'Zesty',
  set: 'fruit',
  description: 'A lemon with opinions. Sour for a second, sweet after.',
  color: 'honey',
  accent: 'clover',
  motion: 'rock',
  face: { y: 59, gap: 17, size: 1.12, mouth: 73 },
  parts: [
    ball([60, 62, 0], [38, 34, 32], { mat: 'wool', fur: 3.5 }),
    limb([90, 58, 0], [104, 54, 0], 12, 6, { mat: 'wool', fur: 3.5, k: 10, as: 'body' }),
    limb([30, 66, 0], [16, 70, 0], 12, 6, { mat: 'wool', fur: 3.5, k: 10, as: 'body' }),
    ball([74, 20, 0], [15, 4.5, 9], { c: 'd', mat: 'felt', k: 1, spin: [20, 0, -28], as: 'ear' }),
    star([42, 27.5, 17], 13, 4, 5, 0.5, { c: 'cloud', mat: 'felt', k: 0.6, spin: [24, -16, 0], as: 'body' }),
    ball([41.4, 26.5, 21.5], 3.2, { c: '#ffb52e', fur: 2.5, k: 0.5, as: 'body' }),
    ball([46, 100, 8], [10, 6, 12], { mat: 'wool', fur: 3.5, k: 1.5, pair: true }),
    // Its back
    star([54, 56, -33.2], 8, 3, 5, 0.42, { c: 'cloud', mat: 'felt', k: 0.6, as: 'body', spin: [9, 7, 0] }),
  ],
});
