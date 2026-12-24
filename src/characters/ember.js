import { ball, limb, plush } from '../plush/plush.js';

const CREAM = '#ffe9b8';

const finger = (to, k) => limb([38, 66, -16], to, 9, 3, { c: 'd', mat: 'felt', k, pair: true, as: 'wing' });

export default plush({
  name: 'ember',
  title: 'Ember',
  set: 'wild',
  description: 'A baby dragon. Breathes warm air, toasts marshmallows, means no harm.',
  color: 'tangerine',
  accent: 'cherry',
  motion: 'waddle',
  face: { y: 50, gap: 16, size: 1.1, mouth: 64, smile: 'fang', cheeks: '#ff3f63' },
  parts: [
    ball([60, 52, 0], [36, 32, 31], { fur: 5 }),
    ball([60, 82, 0], [29, 23, 26], { fur: 5, k: 6 }),
    ball([60, 89, 20], [18, 14, 9], { c: CREAM, mat: 'wool', fur: 4, k: 1 }),
    limb([42, 26, 0], [34, 9, -2], 6, 2.5, { c: CREAM, mat: 'felt', k: 1, pair: true, as: 'body' }),
    // Felt wings
    finger([12, 44, -20], 1),
    finger([7, 62, -20], 6),
    finger([14, 79, -20], 6),
    // A ridge down the back
    limb([60, 24, -4], [60, 9, -8], 7, 2, { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    limb([60, 36, -26], [60, 26, -36], 7, 2, { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    limb([60, 64, -26], [60, 58, -37], 7, 2, { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    // Tail with a flame at the end
    limb([76, 94, -12], [100, 97, -4], 9, 5.5, { fur: 5, k: 4, as: 'tail' }),
    limb([102, 93, -4], [107, 79, -4], 7, 2.5, { c: 'honey', fur: 6, k: 1, as: 'tail' }),
    limb([34, 76, 12], [26, 84, 20], 6.5, 6, { fur: 4, k: 4, pair: true }),
    ball([44, 102, 8], [11, 7, 13], { mat: 'felt', k: 1, pair: true }),
  ],
});
