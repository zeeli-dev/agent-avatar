import { ball, box, limb, plush, ring } from '../plush/plush.js';

const MASK = '#8d5a55';
const GOLD = '#ff9a0a';

export default plush({
  name: 'pugsy',
  title: 'Pugsy',
  set: 'edgy',
  description: 'Pug in a backwards cap and a gold chain. Snorts at bad code.',
  color: 'honey',
  accent: 'cherry',
  motion: 'waddle',
  face: { y: 52, gap: 18, size: 0.86, eyes: 'pop', mouth: 68.5, smile: 'cat' },
  parts: [
    ball([60, 86, -2], [30, 21, 25], { fur: 5 }),
    ball([60, 52, 0], [39, 32, 31], { fur: 5, k: 3 }),
    ball([60, 93, 18], [17, 17, 13], { c: '#ffeab0', fur: 4, paint: true }),
    ball([42.5, 53, 30], [12.5, 13, 16], { c: MASK, fur: 2.5, paint: true, pair: true }),
    ball([51.5, 67, 25], [13, 11.5, 12], { c: MASK, fur: 2.5, k: 3, pair: true, as: 'body' }),
    ball([60, 59, 35], [6, 4.2, 4], { c: '#1d1220', mat: 'smooth', k: 0.6 }),
    ball([60, 28, -2], [35, 20, 31], { c: 'd', mat: 'knit', k: 1, as: 'body' }),
    ball([60, 31.5, 28], [13, 10, 12], { fur: 4, paint: true }),
    limb([44, 34, 26], [60, 34.5, 31], 2.6, 2.6, { c: 'd', mat: 'felt', k: 0.8, pair: true, as: 'body' }),
    box([60, 34, -34], [21, 2.8, 11], 2.8, { c: 'd', mat: 'felt', k: 2, spin: [-14, 0, 0], as: 'body' }),
    ball([60, 9, -2], 4.4, { c: '#ffffff', mat: 'wool', fur: 3, k: 1, as: 'body' }),
    limb([29, 36, 4], [16, 54, 12], 9, 6.5, { c: '#4a2c33', mat: 'felt', k: 2, pair: true, as: 'ear' }),
    ring([60, 78, 2], 29, 3.2, { c: GOLD, mat: 'knit', k: 0.8, spin: [66, 0, 0] }),
    ball([60, 95, 28], [6.4, 6.4, 3], { c: GOLD, mat: 'felt', k: 0.8, as: 'body' }),
    limb([38, 88, 14], [36, 100, 20], 7.5, 7.5, { fur: 4, k: 3, pair: true, as: 'foot' }),
    ring([66, 80, -27], 6.5, 4, { fur: 4, k: 2, spin: [20, 0, 0], as: 'tail' }),
  ],
});
