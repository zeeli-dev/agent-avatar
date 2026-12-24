import { ball, heart, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'lovey',
  title: 'Lovey',
  set: 'jellies',
  description: 'A heart with a heartbeat. Cheers for everybody.',
  color: 'cherry',
  accent: 'bubblegum',
  motion: 'hop',
  face: { y: 48, gap: 17.5, size: 1.12, mouth: 62, cheeks: false },
  parts: [
    heart([60, 54, 0], 45, 24, { fur: 6.5 }),
    limb([22, 56, 4], [9, 46, 8], 4.6, 5, { c: 'd', mat: 'felt', k: 1, pair: true }),
    limb([51, 84, 0], [49, 98, 2], 5, 5, { c: 'd', mat: 'felt', k: 1, pair: true }),
    ball([47, 102, 7], [9, 5.5, 11.5], { c: 'd', mat: 'felt', k: 2, pair: true }),
    heart([85, 27, 23], 9, 3.5, { c: 'd', mat: 'felt', k: 0.6, spin: [-14, 10, 14], as: 'body' }),
    ball([35.5, 59.5, 20], [4.6, 3.6, 5], { c: 'bubblegum', fur: 2, k: 0.6, spin: [0, -30, 0], pair: true }),
    // Its back
    heart([60, 50, -27.6], 10, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [2, 0, 0] }),
  ],
});
