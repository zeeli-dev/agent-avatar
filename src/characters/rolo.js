import { ball, drum, limb, plush, ring } from '../plush/plush.js';

export default plush({
  name: 'rolo',
  title: 'Rolo',
  set: 'bots',
  description: 'A ball on the move. Balances the hard parts for you.',
  color: 'sky',
  accent: 'tangerine',
  motion: 'stiff',
  face: { y: 54, gap: 15.5, size: 0.95, eyes: 'led', mouth: 65, ink: '#a5e4ff' },
  parts: [
    ball([60, 54, 0], [40, 34, 34], { fur: 8 }),
    ball([60, 54, 22], [32, 24, 20], { c: '#1a1636', mat: 'felt', k: 0.5 }),
    drum([17, 56, 0], [12, 13, 5], 4, { c: 'd', mat: 'knit', k: 1, spin: [0, 0, 90], pair: true, as: 'body' }),
    limb([60, 24, 0], [60, 14, 0], 2.2, 2.2, { c: '#9aa3c7', mat: 'knit', k: 1 }),
    ball([60, 11.5, 0], 4.5, { c: 'd', fur: 3, k: 0.5 }),
    ring([60, 97, 0], 8, 6, { c: '#4a5288', mat: 'knit', k: 1, as: 'body' }),
    ball([60, 97, 0], [5, 5, 7], { c: 'd', mat: 'felt', k: 0.5, as: 'body' }),
    // Its back
    ball([60, 56, -38.4], [10, 10, 3], { c: 'd', mat: 'knit', k: 0.6, as: 'body', spin: [-4, 0, 0] }),
  ],
});
