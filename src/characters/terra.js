import { ball, heart, limb, plush } from '../plush/plush.js';

const land = (at, r, spin) => ball(at, r, { c: 'd', mat: 'wool', fur: 6, paint: true, spin });

export default plush({
  name: 'terra',
  title: 'Terra',
  set: 'sky',
  description: 'A small planet with a big heart. Thinks globally.',
  color: 'sky',
  accent: 'clover',
  motion: 'rock',
  resting: 'float',
  face: { y: 67, gap: 17, size: 1.12, mouth: 81 },
  parts: [
    ball([60, 62, 0], [42, 42, 38], { fur: 3 }),
    land([28, 32, 14], [15, 11, 20], [0, 0, -45]),
    land([22, 52, 6], [9, 14, 14]),
    heart([60, 36, 31], 11, 4.5, { c: 'd', mat: 'wool', fur: 2.5, k: 0.6, spin: [30, 0, 0], as: 'body' }),
    land([92, 86, 12], [15, 11, 18], [0, 0, -40]),
    land([37, 94, 18], [17, 10, 20], [0, 0, 18]),
    land([44, 52, -36], [18, 15, 14], [0, 0, 20]),
    land([78, 84, -30], [13, 16, 14], [0, 0, 20]),
    land([99, 48, -2], [10, 18, 18], [0, 0, -14]),
    ball([60, 19, -10], [18, 6, 14], { c: '#ffffff', mat: 'wool', fur: 5, paint: true }),
    limb([84, 29, -2], [98, 17, 2], 1.8, 1.8, { c: '#ffffff', mat: 'felt', k: 1, as: 'ear-flag' }),
    ball([101, 16, 3], 7.5, { c: '#ffffff', mat: 'wool', fur: 4, k: 1, as: 'ear-flag' }),
  ],
});
