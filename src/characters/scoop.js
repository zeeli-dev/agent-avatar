import { ball, box, drum, plush } from '../plush/plush.js';

const line = { c: '#c9701c', mat: 'knit', paint: true };

export default plush({
  name: 'scoop',
  title: 'Scoop',
  set: 'sweets',
  description: 'A scoop on a cone. Melts for good code.',
  color: 'bubblegum',
  accent: 'tangerine',
  motion: 'rock',
  face: { y: 49, gap: 17, size: 1.1, mouth: 62 },
  parts: [
    drum([60, 91, 0], [27, 7, 20], 5, { c: 'd', mat: 'knit', as: 'body' }),
    box([60, 78, 0], [50, 1.2, 50], 0.5, { ...line, spin: [0, 0, 33], pair: true }),
    box([60, 90, 0], [50, 1.2, 50], 0.5, { ...line, spin: [0, 0, 35], pair: true }),
    box([60, 102, 0], [50, 1.2, 50], 0.5, { ...line, spin: [0, 0, 35], pair: true }),
    ball([60, 50, 0], [41, 33, 37], { mat: 'wool', fur: 3, k: 1 }),
    ball([25, 66, 8], [9, 9, 9], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([42, 71, 21], [10, 9, 10], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([62, 72, 26], [11, 8, 10], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([82, 71, 19], [10, 12, 10], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([96, 65, 2], [9, 9, 10], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([43, 71, -20], [13, 10, 12], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([72, 72, -22], [15, 11, 12], { mat: 'wool', fur: 3, k: 5, as: 'body' }),
    ball([66, 14, 4], 8.8, { c: '#ff3b4f', mat: 'felt', k: 0.5, as: 'ear' }),
    ball([74, 8.5, 4], [6, 2.6, 4], { spin: [0, 0, -20], c: '#5d9c1c', mat: 'felt', k: 0.5, as: 'ear' }),
  ],
});
