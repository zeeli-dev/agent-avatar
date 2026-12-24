import { ball, box, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'telly',
  title: 'Telly',
  set: 'bots',
  description: 'A little television. Its favourite channel is you.',
  motion: 'stiff',
  color: 'aqua',
  accent: 'cherry',
  face: { y: 56.5, gap: 16.5, size: 1, eyes: 'led', mouth: 68, ink: '#8dfff2' },
  parts: [
    box([60, 61, 0], [47, 37, 27], 17, { mat: 'knit' }),
    box([60, 58, 22], [38.5, 27.5, 9], 13, { c: '#fff3df', mat: 'wool', fur: 3, k: 1 }),
    box([60, 58, 28], [32, 21.5, 8], 11, { c: '#1a1636', mat: 'felt', k: 0.5 }),
    limb([52, 26, 0], [36, 13, 0], 2.3, 2.3, { c: '#9aa3c7', mat: 'felt', k: 1, pair: true }),
    ball([35, 12, 0], 5, { c: 'd', fur: 4, k: 0.5, pair: true }),
    ball([80, 91, 25], [4, 4, 4], { c: 'd', mat: 'felt', k: 0.5 }),
    ball([91, 90, 23], [4, 4, 4], { c: '#ffcb29', mat: 'felt', k: 0.5 }),
    limb([28, 91, 24], [48, 91, 25], 1.8, 1.8, { c: 'd', mat: 'felt', k: 0.5 }),
    limb([36, 96, 4], [32, 105, 6], 6, 5, { c: 'd', mat: 'felt', k: 1, pair: true }),
    ...[45, 56, 67].map((y) => limb([42, y, -27], [78, y, -27], 2.2, 2.2, { c: 'd', mat: 'felt', k: 0.5 })),
  ],
});
