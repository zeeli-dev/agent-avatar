import { ball, limb, plush, ring, star } from '../plush/plush.js';

const plate = (at, r) => ball(at, r, { mat: 'felt', paint: true });

export default plush({
  name: 'shelly',
  title: 'Shelly',
  set: 'reef',
  description: 'A turtle who ships early by starting early.',
  color: 'lime',
  accent: 'aqua',
  motion: 'heavy',
  face: { y: 72, gap: 15.5, size: 1.08, mouth: 84 },
  parts: [
    ball([60, 54, -4], [46, 44, 34], { c: 'd', mat: 'knit' }),
    plate([60, 19, 16], [12, 9, 14]),
    plate([32, 30, 12], [10, 11, 14]),
    plate([88, 30, 12], [10, 11, 14]),
    plate([16, 56, 4], [9, 11, 11]),
    plate([104, 56, 4], [9, 11, 11]),
    plate([60, 40, -38], 14),
    plate([33, 60, -30], 12),
    plate([87, 60, -30], 12),
    plate([60, 74, -34], 11),
    ring([60, 70, 18], 34, 5, { c: '#fff1d0', mat: 'wool', fur: 3.5, k: 1.5, spin: [20, 0, 0] }),
    ball([60, 73, 16], [29, 25, 23], { fur: 4, k: 1 }),
    ball([27, 101, 14], [12, 7, 14], { fur: 3, k: 2, pair: true }),
    limb([60, 90, -28], [60, 95, -39], 5.5, 2.5, { fur: 3 }),
    star([84, 19, 7], 10, 3.6, 5, 0.42, { c: 'bubblegum', mat: 'felt', k: 0.5, spin: [40, 28, 0] }),
    ball([85.5, 16.5, 10], 3, { c: 'honey', fur: 2, k: 0.5 }),
  ],
});
