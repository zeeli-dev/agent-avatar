import { ball, box, heart, limb, plush, ring } from '../plush/plush.js';

export default plush({
  name: 'byte',
  title: 'Byte',
  set: 'characters',
  description: 'A pocket robot in soft fleece. Bright eyes, warm scarf, and an antenna that never misses a signal.',
  color: 'cloud',
  accent: 'aqua',
  motion: 'stiff',
  face: { y: 53, gap: 16, size: 1, eyes: 'led', mouth: 64, ink: '#8dfff2' },
  parts: [
    ball([60, 90, 0], [21, 16, 18], { mat: 'wool', as: 'body' }),
    box([60, 52, 0], [40, 29, 30], 22, { mat: 'wool', k: 1 }),
    box([60, 53, 24], [31, 21.5, 11], 13, { c: '#1a1636', mat: 'felt', k: 0.5 }),
    ring([60, 81, 0], 18, 5.5, { c: 'd', mat: 'knit', k: 1, spin: [90, 0, 0], as: 'body' }),
    limb([70, 83, 19], [74, 97, 20], 4.5, 5, { c: 'd', mat: 'knit', k: 2, as: 'hang' }),
    ball([18, 53, 0], [7, 11, 11], { c: 'd', mat: 'knit', k: 1, pair: true, as: 'body' }),
    limb([60, 24, 0], [60, 14, 0], 2.2, 2.2, { c: '#9aa3c7', mat: 'felt', k: 1, as: 'ear' }),
    ball([60, 11.5, 0], 4.5, { c: 'd', fur: 3, k: 0.5, as: 'ear' }),
    limb([41, 87, 4], [32, 94, 9], 5, 5.5, { mat: 'wool', k: 3, pair: true, as: 'arm' }),
    ball([50, 105, 5], [9, 5, 12], { c: 'd', mat: 'felt', k: 1, pair: true, as: 'foot' }),
    // Its back
    heart([60, 52, -32.5], 10, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [0, 0, 0] }),
  ],
});
