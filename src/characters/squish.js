import { ball, box, heart, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'squish',
  title: 'Squish',
  set: 'jellies',
  description: 'A soft cube. Give it a poke, it does not mind.',
  color: 'tangerine',
  accent: 'aqua',
  motion: 'wobble',
  face: { y: 57, gap: 19, size: 1.18, mouth: 71, smile: 'cat', cheeks: '#ff4d6d' },
  parts: [
    box([60, 58, 0], [39, 37, 32], 19, { mat: 'wool' }),
    limb([22, 62, 8], [12, 72, 12], 7, 6.5, { mat: 'wool', k: 5, pair: true }),
    ball([42, 100, 8], [11, 6.5, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
    box([86, 34, 24], [10, 9, 9], 3, { c: 'd', mat: 'knit', paint: true, spin: [0, 0, 12] }),
    // Its back
    heart([70, 52, -34.5], 10, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [0, 0, 0] }),
  ],
});
