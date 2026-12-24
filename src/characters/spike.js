import { ball, limb, plush, ring } from '../plush/plush.js';

const FACE = '#ffe3bf';
const STUD = { c: '#dfe6ff', mat: 'smooth', k: 0.5, as: 'body' };

export default plush({
  name: 'spike',
  title: 'Spike',
  set: 'edgy',
  description: 'Punk hedgehog with a neon mohawk and a studded collar. Soft to the touch, tell nobody.',
  color: 'aqua',
  accent: 'bubblegum',
  face: { y: 58, gap: 15, size: 1, mouth: 75, smile: 'fang' },
  parts: [
    ball([60, 62, -4], [40, 38, 33], { fur: 14 }),
    ball([60, 63, 23], [29, 25, 13], { c: FACE, fur: 3, k: 2 }),
    ball([60, 66, 37], [5, 4, 4.5], { c: '#2a1a30', mat: 'smooth', k: 0.8 }),
    limb([60, 28, 16], [60, 11, 22], 5.5, 1, { c: 'd', fur: 4.5, k: 2, as: 'ear' }),
    limb([54, 31, 10], [42, 14, 9], 5.5, 1, { c: 'd', fur: 4.5, k: 2, pair: true, as: 'ear' }),
    limb([60, 24, 2], [60, 6.5, 0], 7, 1, { c: 'd', fur: 4.5, k: 2, as: 'ear' }),
    limb([60, 26, -14], [60, 8, -22], 8, 2, { c: 'd', fur: 7, k: 2, as: 'body' }),
    limb([60, 40, -28], [60, 26, -40], 8, 2, { c: 'd', fur: 7, k: 2, as: 'body' }),
    limb([34, 42, -8], [18, 27, -14], 10, 2, { fur: 9, k: 3, pair: true, as: 'body' }),
    limb([28, 60, -10], [14, 54, -18], 10, 2, { fur: 9, k: 3, pair: true, as: 'body' }),
    ball([30, 36, 12], [8, 8, 5], { c: FACE, mat: 'felt', k: 1.5, pair: true, as: 'body' }),
    ring([60, 90, 3], 27, 4.4, { c: '#2a1a40', mat: 'felt', k: 0.8, spin: [84, 0, 0] }),
    limb([60, 93, 33], [60, 93, 40], 4, 1, { ...STUD, as: 'body' }),
    limb([46, 92, 30], [43, 92, 37], 4, 1, { ...STUD, pair: true, as: 'body' }),
    limb([35, 90, 20], [29, 90, 25], 4, 1, { ...STUD, pair: true, as: 'body' }),
    limb([24, 74, 14], [18, 84, 20], 6, 5.5, { c: FACE, mat: 'felt', k: 2, pair: true }),
    ball([45, 103, 12], [11, 6, 13], { c: FACE, mat: 'felt', k: 1, pair: true }),
  ],
});
