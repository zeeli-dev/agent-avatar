import { ball, heart, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'teddy',
  title: 'Teddy',
  set: 'characters',
  description: 'The bear you had as a child, now with commit rights.',
  motion: 'waddle',
  color: 'cocoa',
  accent: 'cherry',
  face: { y: 43, gap: 16, size: 0.95, mouth: 62, smile: 'cat' },
  parts: [
    ball([60, 85, -2], [27, 22, 23], { mat: 'wool' }),
    ball([60, 47, 0], [38, 32, 30], { mat: 'wool', k: 3 }),
    ball([28, 21, -2], [13, 13, 8], { mat: 'wool', k: 3, pair: true }),
    ball([28.5, 22, 6], [8, 8, 3.5], { c: '#ffe0b8', mat: 'felt', k: 1, pair: true }),
    ball([60, 58, 26], [16, 12, 11], { c: '#ffe0b8', mat: 'felt', k: 1.5 }),
    ball([60, 51, 36], [6, 4, 4], { c: '#3b2030', mat: 'smooth', k: 0.6 }),
    ball([60, 92, 20], [18, 15, 14], { c: '#ffe0b8', fur: 3, paint: true }),
    limb([36, 78, 4], [24, 91, 14], 8, 7, { mat: 'wool', k: 4, pair: true }),
    limb([42, 98, 8], [35, 98.5, 26], 9, 9, { mat: 'wool', k: 3, pair: true }),
    ball([34.5, 99, 35], [6.5, 6.5, 2.5], { c: '#ffe0b8', mat: 'felt', k: 0.8, pair: true }),
    limb([57, 77, 30], [46, 76, 29], 2.6, 6, { c: 'd', mat: 'knit', k: 1, pair: true, as: 'body' }),
    ball([60, 77, 31], [4, 4.6, 4], { c: 'd', mat: 'knit', k: 0.8 }),
    heart([85.5, 99, 37], 4.4, 2, { c: 'd', mat: 'felt', k: 0.5 }),
    // Its back
    ball([60, 93, -26.6], 7, { mat: 'wool', as: 'tail' }),
  ],
});
