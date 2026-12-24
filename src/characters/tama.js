import { ball, box, plush, ring } from '../plush/plush.js';

export default plush({
  name: 'tama',
  title: 'Tama',
  set: 'bots',
  description: 'A pocket pet in an egg. Feed it tasks, it hums.',
  color: 'grape',
  accent: 'honey',
  motion: 'rock',
  face: { y: 56, gap: 13, size: 0.85, eyes: 'led', mouth: 65.5, smile: 'cat', ink: '#c8ff9a' },
  parts: [
    ball([60, 67, 0], [44, 38, 33], { fur: 4 }),
    ball([60, 44, 0], [33, 33, 27], { fur: 4, k: 14 }),
    box([60, 57, 27], [30, 24, 12], 14, { c: 'd', mat: 'wool', fur: 3.5, k: 1 }),
    box([60, 57, 33], [24, 18.5, 9], 9, { c: '#173a2a', mat: 'felt', k: 0.5 }),
    ball([42, 91, 29], 5.5, { c: '#ff7ac5', fur: 3, k: 0.5 }),
    ball([60, 94, 31], 5.5, { c: '#ffcb29', fur: 3, k: 0.5 }),
    ball([78, 91, 29], 5.5, { c: '#25d3c8', fur: 3, k: 0.5 }),
    ring([88, 17, 0], 8, 2.2, { c: '#c8cfe6', mat: 'knit', k: 0.5 }),
    ball([44, 104, 6], [10, 5, 12], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
