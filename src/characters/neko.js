import { ball, limb, plush } from '../plush/plush.js';

const WHITE = '#fff0da';

export default plush({
  name: 'neko',
  title: 'Neko',
  set: 'party',
  description: 'Tabby cat with knitted headphones. Works best with the music on.',
  color: 'tangerine',
  accent: 'aqua',
  face: { y: 49, gap: 17, size: 1.05, mouth: 64, smile: 'cat', cheeks: '#ff3f7a' },
  parts: [
    ball([60, 87, -2], [26, 20, 22], { fur: 5 }),
    ball([60, 52, 0], [39, 31, 31], { fur: 5, k: 3 }),
    limb([36, 32, 0], [27, 12, 0], 11, 3, { fur: 3.5, k: 4, pair: true, as: 'ear' }),
    limb([37, 32, 8], [29.5, 17, 5], 6.5, 1.6, { c: '#ff9fc0', mat: 'felt', k: 0.8, pair: true, as: 'ear' }),
    limb([60, 22, 10], [60, 36, 29], 3.6, 3, { c: '#d9500a', fur: 4, paint: true }),
    limb([47, 24, 12], [50, 34, 25], 3.6, 2.8, { c: '#d9500a', fur: 4, paint: true, pair: true }),
    ball([54, 62, 26], [9, 7.5, 8], { c: WHITE, fur: 2.5, k: 2, pair: true, as: 'body' }),
    ball([60, 56.5, 33], [3.6, 2.6, 3], { c: '#ff6f9f', mat: 'smooth', k: 0.6, as: 'body' }),
    ball([60, 90, 18], [14, 15, 10], { c: WHITE, fur: 6, paint: true }),
    limb([82, 96, -14], [102, 88, -14], 6, 6, { fur: 6, k: 3, as: 'tail' }),
    limb([102, 88, -14], [106, 70, -12], 6, 5.5, { fur: 6, k: 3, as: 'tail' }),
    ball([106, 67, -12], [9, 9, 9], { c: WHITE, fur: 6, paint: true }),
    ball([46, 102, 14], [10, 6.5, 12], { c: WHITE, fur: 2.5, k: 2, pair: true }),
    limb([41, 80, 10], [38, 90, 20], 7, 6, { fur: 4, k: 3, pair: true }),
    ball([19, 52, 2], [7, 13, 13], { c: 'd', mat: 'knit', k: 1, pair: true, as: 'body' }),
    limb([19, 42, -3], [30, 22, -5], 3.4, 3.4, { c: 'd', mat: 'knit', k: 1, pair: true, as: 'body' }),
    limb([30, 22, -5], [44, 14, -5], 3.4, 3.4, { c: 'd', mat: 'knit', k: 1, pair: true, as: 'body' }),
    limb([44, 14, -5], [60, 12, -5], 3.4, 3.4, { c: 'd', mat: 'knit', k: 1, pair: true, as: 'body' }),
  ],
});
