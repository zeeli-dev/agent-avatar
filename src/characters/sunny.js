import { ball, limb, plush } from '../plush/plush.js';

const at = (deg, r) => [60 + r * Math.sin((deg * Math.PI) / 180), 58 - r * Math.cos((deg * Math.PI) / 180)];
const ray = (deg, i) =>
  limb([...at(deg, 32), -2], [...at(deg, i % 2 ? 46 : 50), -2], 9.5, 2.5, {
    c: i % 2 ? 'c' : 'd',
    mat: 'felt',
    k: 1.5,
    as: 'body',
  });

export default plush({
  name: 'sunny',
  title: 'Sunny',
  set: 'sky',
  description: 'Up first, every day. Warm to everybody.',
  color: 'honey',
  accent: 'tangerine',
  motion: 'rock',
  face: { y: 61, gap: 16, size: 1.12, mouth: 75 },
  parts: [
    ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(ray),
    ball([60, 58, 0], [34, 34, 32], { mat: 'fur', fur: 7, k: 1 }),
    // Sunglasses, pushed up
    ball([47, 36, 27], [10, 7.5, 4], { c: 'd', mat: 'felt', k: 1, spin: [38, -14, -6], pair: true, as: 'body' }),
    ball([47, 35, 29.5], [7.5, 5.2, 4], {
      c: '#2b2150',
      mat: 'smooth',
      k: 0.5,
      spin: [38, -14, -6],
      pair: true,
      as: 'body',
    }),
    limb([53, 34, 32], [67, 34, 32], 2, 2, { c: 'd', mat: 'felt', k: 1, as: 'body' }),
  ],
});
