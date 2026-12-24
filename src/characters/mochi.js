import { ball, plush, star } from '../plush/plush.js';

export default plush({
  name: 'mochi',
  title: 'Mochi',
  set: 'characters',
  description: 'Rice cake drop, dusted with sugar. Squash-and-stretch, blushing cheeks.',
  color: 'grape',
  accent: 'clover',
  motion: 'hop',
  face: { y: 68, gap: 18, size: 1.15, mouth: 81 },
  parts: [
    ball([60, 71, 0], [45, 32, 37], { mat: 'wool', fur: 3 }),
    ball([60, 44, 0], [25, 18, 22], { mat: 'wool', fur: 3, k: 16, as: 'body' }),
    [
      [60, 22, 0, 26],
      [42, 40, 22, 9],
      [60, 40, 26, 7],
      [80, 42, 20, 9],
      [34, 40, -14, 9],
      [60, 42, -26, 10],
      [86, 40, -14, 9],
    ].map(([x, y, z, r]) => ball([x, y, z], r, { c: '#fffaf2', mat: 'wool', fur: 3.5, paint: true })),
    ball([36, 103, 4], [27, 3.6, 28], { c: 'd', mat: 'felt', k: 1, spin: [0, 0, 5], pair: true, as: 'foot' }),
    star([73, 28, 11.5], 11, 5, 5, 0.42, { c: 'bubblegum', mat: 'felt', k: 0.5, spin: [48, 20, 10], as: 'body' }),
    ball([74.5, 24.5, 15.5], 3, { c: 'honey', fur: 2, k: 0.5, as: 'body' }),
  ],
});
