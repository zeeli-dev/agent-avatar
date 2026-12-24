import { ball, box, limb, plush } from '../plush/plush.js';

const PINK = '#ff3f9f';
const CYAN = '#25e6dc';
const patch = (at, half, c, o) => box(at, [...half, 9], 0.5, { c, mat: 'felt', paint: true, ...o });

export default plush({
  name: 'glitch',
  title: 'Glitch',
  set: 'edgy',
  description: 'Hooded hacker in a fleece two sizes too big. Glowing eyes, a few pixels out of place.',
  color: 'grape',
  accent: 'lime',
  motion: 'stiff',
  face: { y: 50, gap: 13, size: 1, eyes: 'led', mouth: 64 },
  parts: [
    ball([60, 82, -2], [36, 25, 29], { mat: 'knit' }),
    ball([60, 48, -2], [38, 36, 31], { mat: 'wool', k: 4 }),
    limb([60, 24, -8], [66, 11, -20], 15, 5, { mat: 'wool', k: 7, as: 'ear' }),
    ball([60, 52, 24], [29, 25, 11], { c: 'd', fur: 7, k: 1, as: 'body' }),
    ball([60, 52, 30], [23.5, 19.5, 9], { c: '#1a1233', mat: 'felt', k: 0.5, as: 'body' }),
    limb([32, 74, 4], [20, 90, 18], 9.5, 8, { mat: 'knit', k: 3, pair: true, as: 'arm' }),
    ball([19, 94, 22], [6.5, 6, 6.5], { c: '#2a1d4d', mat: 'felt', k: 0.8, pair: true, as: 'arm' }),
    box([60, 92, 23], [17, 8, 5], 4, { mat: 'knit', k: 1, as: 'body' }),
    limb([49, 76, 28], [47, 89, 31], 2, 2, { c: 'd', mat: 'felt', k: 0.6, pair: true, as: 'hang' }),
    ball([47, 91, 31], 3.4, { c: 'd', mat: 'wool', fur: 2, k: 0.6, pair: true, as: 'hang' }),
    ball([43, 104, 12], [13, 5.5, 14], { c: '#2a1d4d', mat: 'felt', k: 1, pair: true }),
    patch([28, 34, 14], [9, 3], CYAN),
    patch([24, 41, 14], [7, 3], PINK),
    patch([96, 62, 10], [8, 3], PINK),
    patch([92, 69, 12], [9, 3], CYAN),
    patch([80, 20, 8], [5, 3], CYAN),
    // The back says hello too.
    ...[
      [50, 40],
      [70, 40],
      [44, 52],
      [76, 52],
      [50, 58],
      [60, 58],
      [70, 58],
    ].map(([x, y]) => box([x, y, -30], [3.4, 3.2, 14], 0.5, { c: 'd', mat: 'felt', paint: true })),
  ],
});
