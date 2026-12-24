import { ball, limb, plush, ring } from '../plush/plush.js';

const DARK = '#3d3760';
const MASK = '#716d9e';
const SMOKE = { c: '#c9c2ee', mat: 'wool', fur: 3, k: 2 };

export default plush({
  name: 'smokey',
  title: 'Smokey',
  set: 'edgy',
  description: 'Trash panda in a beanie, with a felt stub and a wool cloud.',
  color: 'indigo',
  accent: 'cherry',
  face: { y: 50, gap: 17, size: 0.84, eyes: 'pop', mouth: 68 },
  parts: [
    ball([60, 87, -2], [27, 20, 23], { fur: 7 }),
    limb([42, 95, -14], [18, 92, -19], 9, 10, { fur: 8, k: 4, as: 'tail' }),
    limb([18, 92, -19], [13, 62, -18], 11, 7, { fur: 8, k: 3, as: 'tail' }),
    ball([17, 87, -19], [14, 4, 16], { c: DARK, fur: 6, paint: true }),
    ball([15, 73, -18], [14, 3.6, 16], { c: DARK, fur: 6, paint: true }),
    ball([13, 57, -18], [14, 6, 14], { c: DARK, fur: 6, paint: true }),
    ball([60, 52, 0], [38, 29, 30], { fur: 7, k: 3 }),
    limb([30, 60, 6], [21, 65, 4], 13, 5, { c: 'cloud', fur: 8, k: 4, pair: true, as: 'body' }),
    limb([34, 32, 0], [25, 17, 0], 11, 4, { fur: 5, k: 3, pair: true, as: 'ear' }),
    limb([34, 33, 8], [27, 21, 5], 6.5, 2, { c: DARK, mat: 'felt', k: 1, pair: true, as: 'ear' }),
    ball([42, 41, 28], [13.5, 10, 18], { c: 'cloud', fur: 6, paint: true, pair: true, spin: [0, 0, -14] }),
    ball([42, 53, 30], [15, 11, 20], { c: MASK, fur: 6, paint: true, pair: true, spin: [0, 0, -18] }),
    ball([60, 65, 25], [15, 10.5, 12], { c: 'cloud', fur: 3, k: 2 }),
    ball([60, 60, 36], [5, 3.6, 3.6], { c: '#1d1220', mat: 'smooth', k: 0.6 }),
    ball([60, 25, -3], [25, 16, 25], { c: 'd', mat: 'knit', k: 1, as: 'body' }),
    ring([60, 29, -3], 24, 4.6, { c: 'd', mat: 'wool', fur: 3, k: 1, spin: [86, 0, 0], as: 'body' }),
    ball([60, 93, 18], [15, 14, 11], { c: 'cloud', fur: 6, paint: true }),
    limb([38, 82, 12], [36, 91, 22], 7, 6.5, { fur: 5, k: 2, as: 'arm' }),
    limb([84, 82, 10], [102, 83, 22], 7, 6.5, { fur: 5, k: 2, as: 'arm-right' }),
    limb([102, 82, 27], [105, 70, 29], 2.8, 2.8, { c: '#ffffff', mat: 'felt', k: 0.5, as: 'arm-right' }),
    ball([105.4, 68, 29.3], 3.2, { c: '#ff7a2e', mat: 'felt', k: 0.5, as: 'arm-right' }),
    limb([106, 62, 29], [111, 53, 27], 3, 4, { ...SMOKE, as: 'arm-right' }),
    limb([111, 53, 27], [107, 42, 25], 4, 6, { ...SMOKE, as: 'arm-right' }),
    ball([45, 103, 12], [11, 6, 13], { c: DARK, fur: 3, k: 1.5, pair: true }),
  ],
});
