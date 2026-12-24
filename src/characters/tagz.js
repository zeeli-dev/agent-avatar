import { ball, box, drum, limb, plush, ring } from '../plush/plush.js';

const SILVER = '#dfe6ff';
const CLOTH = '#5a48ff';
const drip = (x, z, to) => limb([x, 40, z], [x, to, z], 3.4, 4.2, { c: 'd', fur: 2.2, k: 0.8, as: 'body' });
const dot = (x, y, z = 34) => ball([x, y, z], [1.8, 1.8, 6], { c: '#ffffff', mat: 'felt', paint: true });

export default plush({
  name: 'tagz',
  title: 'Tagz',
  set: 'edgy',
  description: 'Spray can in a bandana, dripping with yarn. Signs everything it touches.',
  color: 'bubblegum',
  accent: 'lime',
  face: { y: 57, gap: 14, size: 1, mouth: 68, smile: 'fang' },
  parts: [
    drum([60, 70, 0], [31, 32, 34], 7, { mat: 'knit' }),
    box([60, 102, 0], [50, 5, 50], 0.5, { c: SILVER, mat: 'felt', paint: true }),
    ball([60, 38, 0], [30, 13, 29], { c: SILVER, mat: 'felt', k: 1.5, as: 'body' }),
    ring([60, 41, 0], 29, 3.4, { c: 'd', fur: 2.4, k: 1, spin: [90, 0, 0] }),
    drum([60, 23, 0], [9, 12, 6], 3, { c: SILVER, mat: 'felt', k: 1.5, as: 'ear-can' }),
    drum([60, 13, 0], [9, 9, 7], 3, { c: 'd', mat: 'felt', k: 0.5, as: 'ear-can' }),
    limb([51, 13, 7], [36, 14, 14], 2.2, 6, { c: '#22dcd6', mat: 'wool', fur: 3.5, k: 0.8, as: 'ear-can' }),
    ball([27, 14, 17], [8, 7, 8], { c: '#22dcd6', mat: 'wool', k: 4, as: 'ear-can' }),
    drip(34, 18, 52),
    drip(89, 12, 60),
    drip(81, 23, 47),
    drip(44, -27, 62),
    drip(66, -30, 54),
    drip(29, -8, 60),
    ball([42, 96, 26], [9, 7, 14], { c: '#22dcd6', fur: 3, paint: true }),
    ball([62, 72, -28], [15, 11, 12], { c: '#ffcb29', fur: 3, paint: true }),
    ring([60, 84, 0], 31, 5, { c: CLOTH, mat: 'felt', k: 1, spin: [84, 0, 4] }),
    dot(60, 87),
    dot(48, 87),
    dot(72, 86),
    dot(37, 86, 22),
    ball([85, 84, 22], [5, 5, 5], { c: CLOTH, mat: 'felt', k: 1, as: 'hang' }),
    limb([87, 85, 23], [98, 94, 25], 2.6, 5.5, { c: CLOTH, mat: 'felt', k: 1, as: 'hang' }),
    limb([86, 87, 23], [88, 100, 27], 2.6, 5, { c: CLOTH, mat: 'felt', k: 1, as: 'hang' }),
    limb([29, 72, 6], [15, 82, 14], 6, 5.6, { mat: 'knit', k: 2, as: 'arm' }),
    limb([91, 70, 4], [105, 58, 12], 6, 5.6, { mat: 'knit', k: 2, as: 'arm-right' }),
    ball([45, 105, 12], [12, 5, 13], { c: '#2a1a40', mat: 'felt', k: 1, pair: true }),
  ],
});
