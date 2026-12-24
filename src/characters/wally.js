import { ball, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'wally',
  title: 'Wally',
  set: 'reef',
  description: 'A pocket whale. Blows off steam so you do not have to.',
  color: 'sky',
  accent: 'cloud',
  motion: 'wobble',
  resting: 'float',
  face: { x: 53, y: 60, gap: 21, size: 1.12, mouth: 71 },
  parts: [
    ball([53, 65, 0], [42, 35, 35], { fur: 5 }),
    limb([80, 72, -6], [101, 56, -12], 16, 6, { fur: 5, k: 8, as: 'tail' }),
    ball([53, 88, 8], [44, 16, 36], { c: 'd', mat: 'knit', paint: true }),
    ball([94, 43, -13], [12, 6, 4.5], { mat: 'felt', k: 3, spin: [0, 0, 38], as: 'tail' }),
    ball([109, 46, -13], [10, 6, 4.5], { mat: 'felt', k: 3, spin: [0, 0, -50], as: 'tail' }),
    ball([17, 84, 14], [11, 5, 7], { mat: 'felt', k: 2, spin: [0, 0, -38], as: 'arm' }),
    ball([85, 88, 18], [11, 5, 7], { mat: 'felt', k: 2, spin: [0, 0, 38], as: 'arm-right' }),
    limb([53, 30, 0], [53, 19, 0], 3.2, 3, { c: '#8fe3ff', mat: 'felt', k: 1, as: 'ear' }),
    limb([53, 19, 0], [43, 12, 0], 3, 3.6, { c: '#8fe3ff', mat: 'wool', fur: 3, k: 1, as: 'ear' }),
    limb([53, 19, 0], [63, 12, 0], 3, 3.6, { c: '#8fe3ff', mat: 'wool', fur: 3, k: 1, as: 'ear' }),
  ],
});
