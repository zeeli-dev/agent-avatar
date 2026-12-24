import { ball, limb, plush, star } from '../plush/plush.js';

const gill = { c: 'd', fur: 6, k: 2, pair: true, as: 'ear' };

export default plush({
  name: 'axo',
  title: 'Axo',
  set: 'reef',
  description: 'An axolotl, always smiling. Regrows from any merge conflict.',
  color: 'bubblegum',
  accent: 'grape',
  motion: 'hop',
  face: { y: 53, gap: 19.5, size: 1.12, mouth: 64, smile: 'cat' },
  parts: [
    ball([60, 48, 0], [38, 30, 30], { fur: 4 }),
    ball([60, 86, 0], [21, 18, 19], { fur: 4, k: 5 }),
    limb([32, 34, -6], [17, 17, -10], 4, 2.5, gill),
    limb([26, 47, -6], [10, 42, -10], 4, 2.5, gill),
    limb([28, 60, -6], [13, 66, -10], 4, 2.5, gill),
    limb([76, 92, -8], [97, 84, -16], 8, 4, { fur: 4, k: 6, as: 'tail' }),
    ball([99, 80, -17], [5, 9, 4], { c: 'd', fur: 5, spin: [0, 0, 25], as: 'tail' }),
    ball([60, 89, 18], [14, 12, 10], { c: 'cloud', mat: 'felt', paint: true }),
    limb([42, 80, 8], [33, 88, 14], 5, 4.5, { fur: 3, k: 4, pair: true }),
    ball([47, 102, 8], [9, 5.5, 12], { mat: 'felt', k: 1, pair: true }),
    star([82, 25, 17], 9, 4, 5, 0.42, { c: 'honey', mat: 'felt', k: 0.5, spin: [38, 28, 14], as: 'body' }),
  ],
});
