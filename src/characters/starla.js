import { ball, plush, star } from '../plush/plush.js';

export default plush({
  name: 'starla',
  title: 'Starla',
  set: 'jellies',
  description: 'A plump star who takes every wish seriously.',
  color: 'honey',
  accent: 'indigo',
  motion: 'rock',
  face: { y: 59, gap: 15, size: 1.05, mouth: 72 },
  parts: [
    star([60, 65, 0], 49, 28, 5, 0.4, { fur: 5 }),
    ball([60, 63, 0], [31, 29, 29], { fur: 5, k: 8 }),
    ball([31, 102, 0], [17, 14, 40], { c: 'd', mat: 'knit', paint: true, spin: [0, 0, 36], pair: true }),
    ball([60, 13, 0], 6, { c: 'd', fur: 3.5, k: 0.6 }),
  ],
});
