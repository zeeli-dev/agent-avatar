import { ball, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'fuzz',
  title: 'Fuzz',
  set: 'monsters',
  description: 'One eye, a lot of fluff, and it sees every typo.',
  color: 'grape',
  accent: 'honey',
  face: { y: 52, one: true, size: 1.7, eyes: 'pop', mouth: 82, smile: 'fang' },
  parts: [
    ball([60, 60, 0], [36, 38, 33], { fur: 13 }),
    limb([44, 27, 0], [34, 12, 0], 2.6, 2.6, { mat: 'felt', pair: true }),
    ball([33, 9, 0], 6, { c: 'd', fur: 3.5, pair: true }),
    limb([25, 64, 4], [14, 76, 8], 7, 6, { fur: 9, k: 6, pair: true }),
    ball([44, 104, 10], [11, 6, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
    // Its back
    ball([60, 92, -21.6], 8, { c: 'd', fur: 5, k: 1, as: 'tail' }),
  ],
});
