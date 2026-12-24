import { ball, heart, limb, plush } from '../plush/plush.js';

const leg = { mat: 'felt', k: 1.5, pair: true };

export default plush({
  name: 'pinch',
  title: 'Pinch',
  set: 'reef',
  description: 'A crab who walks around problems, literally.',
  color: 'cherry',
  accent: '#fff0df',
  motion: 'rock',
  face: { y: 60, gap: 18, size: 1.15, mouth: 74 },
  parts: [
    ball([60, 66, 0], [40, 30, 29], { mat: 'wool', fur: 4 }),
    ball([60, 92, 12], [26, 12, 24], { c: 'd', mat: 'felt', paint: true }),
    limb([26, 66, 2], [15, 54, 4], 6, 5, { mat: 'wool', fur: 3, k: 4, pair: true, as: 'arm' }),
    limb([14, 47, 4], [11, 28, 6], 9.5, 4, { fur: 4, k: 2, pair: true, as: 'arm' }),
    limb([18, 46, 6], [30, 33, 8], 7, 3.4, { fur: 4, k: 1, pair: true, as: 'arm' }),
    ball([9, 24, 6], [9, 9, 12], { c: 'd', fur: 4, paint: true, pair: true }),
    ball([32, 28, 8], [8, 8, 12], { c: 'd', fur: 4, paint: true, pair: true }),
    limb([34, 88, 8], [22, 103, 14], 5, 3, { ...leg, as: 'foot' }),
    limb([28, 84, -4], [12, 96, 0], 5, 3, { ...leg, as: 'foot-middle' }),
    limb([34, 88, -16], [20, 102, -20], 5, 3, { ...leg, as: 'foot-back' }),
    heart([107, 47, 16], 6.5, 3.5, { c: 'bubblegum', mat: 'felt', k: 0.5, spin: [0, 12, 10], as: 'arm' }),
  ],
});
