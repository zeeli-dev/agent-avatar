import { ball, drum, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'moss',
  title: 'Moss',
  set: 'monsters',
  description: 'Three eyes, one swamp, endless patience.',
  color: 'lime',
  accent: 'clover',
  motion: 'heavy',
  face: { y: 56, gap: 15.5, size: 1.02, eyes: 'pop', mouth: 74 },
  parts: [
    ball([60, 62, 0], [30, 29, 28], { fur: 12 }),
    ball([60, 85, 0], [37, 14, 30], { fur: 13, k: 12 }),
    limb([60, 38, 0], [60, 28, 0], 9, 5, { fur: 7, k: 6, as: 'ear' }),
    ball([60, 25, 1.5], [8, 3.4, 8], { mat: 'felt', k: 0.5, as: 'ear' }),
    ball([60, 16, 3], 9.5, { c: '#f8f8ff', mat: 'smooth', k: 0.5, as: 'ear' }),
    ball([60, 17, 10], [5, 5.4, 3.6], { c: '#170f29', mat: 'smooth', k: 0.3, as: 'ear' }),
    ball([61.9, 15, 13], 1.7, { c: '#f8f8ff', mat: 'smooth', k: 0.2, as: 'ear' }),
    ball([60, 13.5, 1.6], [10.4, 8.6, 10], { c: 'd', mat: 'felt', k: 0.4, as: 'ear' }),
    ball([60, 77, 24], [19, 10, 12], { mat: 'felt', k: 2, as: 'body' }),
    limb([49.5, 81, 34], [49.5, 75.5, 36.5], 3, 1.5, { c: '#fffaf0', mat: 'felt', k: 0.4, pair: true, as: 'body' }),
    limb([92, 54, 0], [101, 42, 0], 3, 2.8, { mat: 'felt', k: 1, as: 'arm' }),
    drum([102, 39, 0], [4, 11, 5.5], 3.4, { c: 'cherry', mat: 'felt', k: 0.5, spin: [0, 0, 32], as: 'arm' }),
    ball([102, 36, 5], [2.6, 2.6, 6], { c: '#fff1d6', mat: 'felt', paint: true }),
    ball([46, 104, 14], [11, 6, 12], { c: 'd', mat: 'felt', k: 1, pair: true, as: 'foot' }),
    // Its back
    ball([70, 52, -29.3], [6, 6, 3], { c: 'cherry', mat: 'felt', k: 0.6, as: 'body', spin: [21, -19, 0] }),
    ball([52, 66, -31.3], [4, 4, 3], { c: 'cherry', mat: 'felt', k: 0.6, as: 'body', spin: [-7, 14, 0] }),
  ],
});
