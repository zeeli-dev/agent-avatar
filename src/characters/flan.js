import { ball, drum, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'flan',
  title: 'Flan',
  set: 'sweets',
  description: 'A caramel pudding. Jiggles when it has an idea.',
  color: 'honey',
  accent: 'cocoa',
  motion: 'wobble',
  face: { y: 68, gap: 17, size: 1.1, mouth: 81 },
  parts: [
    ball([60, 102, 0], [54, 6, 43.5], { c: '#eef2ff', mat: 'felt' }),
    drum([60, 67, 0], [30, 41, 32], 11, { fur: 4, k: 1 }),
    drum([60, 37, 0], [30, 33, 9], 8, { c: 'd', mat: 'felt', fur: 2, k: 1 }),
    limb([31, 42, 16], [28, 55, 18], 6, 5.5, { c: 'd', mat: 'felt', fur: 2, k: 4, as: 'body' }),
    limb([44, 42, 28], [43, 47, 32], 6, 5, { c: 'd', mat: 'felt', fur: 2, k: 4, as: 'body' }),
    limb([77, 42, 27], [79, 49, 30], 6, 5.5, { c: 'd', mat: 'felt', fur: 2, k: 4, as: 'body' }),
    limb([91, 42, 12], [94, 58, 12], 6, 5, { c: 'd', mat: 'felt', fur: 2, k: 4, as: 'body' }),
    limb([45, 42, -28], [43, 56, -31], 6, 5.5, { c: 'd', mat: 'felt', fur: 2, k: 4, as: 'body' }),
    limb([76, 42, -28], [78, 50, -31], 6, 5, { c: 'd', mat: 'felt', fur: 2, k: 4, as: 'body' }),
    ball([60, 24, 0], [16, 8, 15], { c: '#ffe0ea', mat: 'wool', k: 1, as: 'ear' }),
    limb([60, 17, 0], [62, 11, 0], 7, 3, { c: '#ffe0ea', mat: 'wool', k: 4, as: 'ear' }),
    ball([77, 20, 6], [9, 3, 5], { c: '#3ccb72', mat: 'felt', k: 0.5, spin: [20, 0, -30], as: 'ear' }),
  ],
});
