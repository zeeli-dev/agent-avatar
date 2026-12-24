import { ball, limb, plush, star } from '../plush/plush.js';

export default plush({
  name: 'whirl',
  title: 'Whirl',
  set: 'bots',
  description: 'A tiny copter. Always one spin ahead of the problem.',
  color: 'lime',
  accent: 'grape',
  motion: 'float',
  resting: 'float',
  face: { y: 59, gap: 15.5, size: 0.95, eyes: 'led', mouth: 70.5, ink: '#eaff8a' },
  parts: [
    ball([60, 59, 0], [41, 32, 31], { mat: 'wool' }),
    ball([60, 59, 20], [32, 23.5, 20], { c: '#1a1636', mat: 'felt', k: 0.5 }),
    limb([60, 30, 0], [60, 16, 0], 4, 3, { c: 'd', mat: 'knit', k: 1, as: 'rotor' }),
    ball([37, 15, 5], [23, 3.4, 8], { c: 'd', mat: 'felt', k: 1, spin: [14, 12, 0], as: 'rotor' }),
    ball([83, 15, -5], [23, 3.4, 8], { c: 'd', mat: 'felt', k: 1, spin: [-14, 12, 0], as: 'rotor' }),
    ball([60, 13, 0], 5.5, { c: '#ffcb29', fur: 3, k: 0.5, as: 'rotor' }),
    limb([42, 86, 6], [36, 99, 8], 2.6, 2.6, { c: 'd', mat: 'knit', k: 1, pair: true }),
    limb([34, 101, -12], [34, 101, 24], 4, 4, { c: 'd', mat: 'felt', k: 1, pair: true }),
    limb([60, 58, -24], [60, 54, -40], 3, 3, { c: 'd', mat: 'knit', k: 1, as: 'body' }),
    star([60, 54, -41], 12, 3, 3, 0.6, { c: 'd', mat: 'felt', k: 0.5, spin: [0, 0, 20], as: 'body' }),
  ],
});
