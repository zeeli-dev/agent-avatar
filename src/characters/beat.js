import { ball, box, drum, heart, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'beat',
  title: 'Beat',
  set: 'bots',
  description: 'A boom box with a beat for every deploy.',
  color: 'indigo',
  accent: 'bubblegum',
  motion: 'stiff',
  face: { y: 55, gap: 13, size: 0.92, eyes: 'led', mouth: 66, ink: '#ff9be0' },
  parts: [
    box([60, 64, 0], [52, 34, 28], 16, { mat: 'wool' }),
    box([60, 56, 22], [27, 21, 12], 9, { c: '#1a1636', mat: 'felt', k: 0.8 }),
    drum([22, 75, 25], [13.5, 13.5, 7], 4, { c: 'd', mat: 'knit', k: 1, spin: [90, 0, 0], pair: true, as: 'body' }),
    ball([22, 75, 32], [9.5, 9.5, 3], { c: '#1a1636', mat: 'felt', k: 0.5, pair: true, as: 'body' }),
    ball([22, 75, 35], 4, { c: 'd', fur: 3, k: 0.5, pair: true, as: 'body' }),
    limb([28, 32, 0], [32, 12, 0], 4, 4, { c: 'd', mat: 'knit', pair: true, as: 'body' }),
    limb([32, 12, 0], [88, 12, 0], 4.5, 4.5, { c: 'd', mat: 'knit', k: 3, as: 'body' }),
    ball([47, 27, 8], [5, 4.5, 5], { c: '#ffcb29', mat: 'felt', k: 0.5, as: 'body' }),
    ball([60, 27, 8], [5, 4.5, 5], { c: '#25d3c8', mat: 'felt', k: 0.5, as: 'body' }),
    ball([73, 27, 8], [5, 4.5, 5], { c: '#ff4a5e', mat: 'felt', k: 0.5, as: 'body' }),
    ball([36, 101, 6], [11, 6, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
    box([60, 64, -26], [21, 14, 5], 4, { c: 'd', mat: 'knit', k: 0.8 }),
    heart([60, 65, -31], 7, 2.5, { c: '#ffcb29', mat: 'felt', k: 0.5 }),
  ],
});
