import { ball, limb, plush, star } from '../plush/plush.js';

export default plush({
  name: 'zoomy',
  title: 'Zoomy',
  set: 'sky',
  description: 'A comet with somewhere to be. Leaves warm trails.',
  color: 'tangerine',
  accent: 'honey',
  motion: 'float',
  resting: 'float',
  face: { x: 72, y: 68, gap: 15.5, size: 1.08, mouth: 82, cheeks: '#ff3f63' },
  parts: [
    limb([56, 52, -6], [24, 22, -12], 22, 5, { c: 'd', fur: 13, k: 1, as: 'tail' }),
    limb([48, 66, -4], [17, 48, -8], 15, 3, { c: 'cherry', fur: 12, k: 5, as: 'tail' }),
    limb([70, 44, -6], [50, 19, -10], 15, 3, { c: 'd', fur: 12, k: 5, as: 'tail' }),
    ball([72, 70, 0], [34, 33, 32], { mat: 'wool', fur: 5, k: 1 }),
    star([80, 43, 21], 9, 4, 5, 0.45, { c: 'cherry', mat: 'felt', k: 0.8, spin: [38, 8, 10], as: 'body' }),
  ],
});
