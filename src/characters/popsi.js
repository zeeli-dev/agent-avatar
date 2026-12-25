import { ball, box, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'popsi',
  title: 'Popsi',
  set: 'sweets',
  description: 'A twin popsicle. Stays cool when the build is hot.',
  color: 'cherry',
  accent: 'sky',
  face: { y: 43, gap: 17, size: 1.1, mouth: 56 },
  parts: [
    limb([44, 88, 0], [44, 104.5, 0], 5.5, 5.5, { c: '#e9c08e', mat: 'felt', pair: true }),
    box([60, 73, 0], [37, 18, 27], 14, { c: 'd', mat: 'wool', fur: 2.6, k: 1 }),
    box([60, 42, 0], [37, 32, 28], 24, { fur: 4, k: 2 }),
    limb([30, 66, 16], [30, 79, 17], 7, 6, { fur: 3.5, k: 4 }),
    limb([49, 66, 22], [49, 73, 23], 7, 6, { fur: 3.5, k: 4 }),
    limb([69, 66, 22], [69, 80, 23], 7, 6, { fur: 3.5, k: 4 }),
    limb([88, 66, 14], [89, 74, 14], 7, 6, { fur: 3.5, k: 4 }),
    limb([40, 66, -22], [40, 78, -24], 7, 6, { fur: 3.5, k: 4 }),
    limb([76, 66, -22], [76, 74, -24], 7, 6, { fur: 3.5, k: 4 }),
    ball([91, 14, 0], [13, 13, 40], { cut: true, k: 1 }),
    ball([81, 8, 0], [9, 9, 40], { cut: true, k: 1 }),
    ball([91, 14, 0], [15, 15, 40], { c: '#fff1d6', mat: 'felt', paint: true }),
    ball([81, 8, 0], [11, 11, 40], { c: '#fff1d6', mat: 'felt', paint: true }),
  ],
});
