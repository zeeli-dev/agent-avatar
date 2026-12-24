import { ball, box, limb, plush } from '../plush/plush.js';

const WOOL = { mat: 'wool', fur: 3.4 };
const SPIKE = { c: 'd', mat: 'felt', k: 1 };

export default plush({
  name: 'rex',
  title: 'Rex',
  set: 'party',
  description: 'Tiny dino builder with a felt hammer. Knocks things into shape.',
  color: 'aqua',
  accent: 'tangerine',
  face: { y: 47, gap: 18, size: 1.05, mouth: 68, smile: 'fang' },
  parts: [
    ball([60, 80, -2], [32, 26, 27], WOOL),
    ball([60, 46, 0], [36, 29, 29], { ...WOOL, k: 6 }),
    ball([60, 63, 16], [27, 14, 20], { ...WOOL, k: 5 }),
    limb([42, 94, -14], [10, 97, -26], 13, 3.5, { ...WOOL, k: 5, as: 'tail' }),
    ball([60, 95, 22], [22, 18, 17], { c: '#fff0ae', fur: 2.5, paint: true }),
    ball([53, 57, 35], [2, 1.5, 4], { c: '#088e97', mat: 'felt', paint: true, pair: true }),
    ball([90, 68, 4], [6, 6, 9], { c: '#088e97', mat: 'wool', paint: true }),
    ball([92, 56, -8], [4.5, 4.5, 9], { c: '#088e97', mat: 'wool', paint: true }),
    limb([33, 78, 14], [27, 84, 25], 5.5, 5, { ...WOOL, fur: 3, k: 3, as: 'arm' }),
    ball([42, 101, 12], [12, 7, 15], { mat: 'felt', k: 2, pair: true }),
    limb([60, 22, 5], [60, 7, 3], 9, 1.6, { ...SPIKE, as: 'body' }),
    limb([42, 26, 3], [34, 12, 1], 8, 1.6, { ...SPIKE, pair: true, as: 'body' }),
    limb([60, 30, -22], [60, 23, -37], 9, 2, { ...SPIKE, as: 'body' }),
    limb([60, 50, -25], [60, 46, -41], 9, 2, { ...SPIKE, as: 'body' }),
    limb([59, 74, -24], [58, 70, -40], 9, 2, { ...SPIKE, as: 'body' }),
    limb([32, 87, -20], [28, 73, -23], 7, 1.8, { ...SPIKE, as: 'tail' }),
    limb([20, 91, -23], [15, 81, -26], 5, 1.6, { ...SPIKE, as: 'tail' }),
    limb([97, 98, 27], [104, 73, 24], 3, 3, { c: '#a8662f', mat: 'felt', k: 0.5, as: 'arm-tool' }),
    box([104.5, 69, 24], [10.5, 6.5, 6.5], 3.5, {
      c: '#ffcb29',
      mat: 'knit',
      k: 0.8,
      spin: [0, 0, 12],
      as: 'arm-tool',
    }),
    limb([88, 78, 14], [98, 87, 27], 5.5, 5.6, { ...WOOL, fur: 3, k: 1, as: 'arm-tool' }),
  ],
});
