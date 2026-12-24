import { ball, limb, plush } from '../plush/plush.js';

const petal = (deg, r, far, z, c) => {
  const a = (deg * Math.PI) / 180;
  return ball([60 + far * Math.sin(a), 48 - far * Math.cos(a), z], r, {
    c,
    mat: 'felt',
    fur: 1.6,
    k: 0.8,
    as: 'body',
    spin: [-14, 0, deg],
  });
};
const around = (n, off) => Array.from({ length: n }, (_, i) => off + (i * 360) / n);

export default plush({
  name: 'helio',
  title: 'Helio',
  set: 'garden',
  description: 'A sunflower that turns towards whoever is talking.',
  color: 'honey',
  accent: 'clover',
  motion: 'rock',
  face: { y: 47, gap: 13.5, size: 1.02, mouth: 60 },
  parts: [
    limb([60, 70, -4], [60, 96, 0], 7, 13, { c: 'd', mat: 'knit', k: 1, as: 'body' }),
    ball([37, 90, 4], [17, 5, 9], { c: 'd', mat: 'felt', k: 2, spin: [0, 0, 28], pair: true, as: 'arm' }),
    ball([50, 104, 8], [9, 5, 11], { c: 'd', mat: 'felt', k: 1, pair: true, as: 'foot' }),
    ...around(10, 18).map((a) => petal(a, [11, 14.5, 5], 30.5, -8, 'tangerine')),
    ...around(10, 0).map((a) => petal(a, [10, 13.5, 5], 29, 0, 'c')),
    ball([60, 48, -10], [23, 23, 17], { c: 'd', mat: 'knit', k: 0.8 }),
    ball([60, 48, 9], [26, 26, 22], { c: '#a8622f', mat: 'wool', fur: 4, k: 0.8 }),
  ],
});
