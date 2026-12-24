import { ball, box, limb, plush, ring, star } from '../plush/plush.js';

const crater = (at, r) => [ball(at, r, { cut: true, k: 2 }), ball(at, r + 2.5, { mat: 'felt', paint: true })];

const stripe = (at, long, deg) =>
  box(at, [2.6, long, 45], 0.5, { c: '#ffffff', mat: 'knit', paint: true, spin: [0, 0, deg] });

export default plush({
  name: 'luna',
  title: 'Luna',
  set: 'sky',
  description: 'A moon in a nightcap. Keeps watch while you sleep.',
  color: 'indigo',
  accent: 'honey',
  motion: 'rock',
  resting: 'float',
  face: { y: 68, gap: 16.5, size: 0.95, eyes: 'pop', mouth: 85, cheeks: '#ff9adb' },
  parts: [
    ball([60, 66, 0], [39, 37, 35], { fur: 5 }),
    // Craters: dents lined with felt.
    crater([89, 88, 22], 8),
    crater([31, 91, 21], 6),
    crater([42, 66, -37], 11),
    crater([76, 88, -30], 8),
    crater([101, 66, -9], 7),
    // Nightcap, with white stripes and a star at the end
    box([60, 20, -2], [60, 27, 60], 1, { c: 'd', mat: 'knit', paint: true, spin: [0, 0, -4] }),
    ball([60, 41, -3], [38, 24, 36], { c: 'd', mat: 'knit', k: 1, as: 'body' }),
    limb([62, 28, -3], [92, 17, 0], 18, 8, { c: 'd', mat: 'knit', k: 6, as: 'body' }),
    limb([92, 17, 0], [106, 38, 6], 8, 3.5, { c: 'd', mat: 'knit', k: 4, as: 'hang' }),
    stripe([66, 29, -3], 20, -41),
    stripe([82, 20, -2], 15, -41),
    stripe([100, 30, 3], 9, 56),
    ring([60, 47, -2], 34.5, 4.6, { c: 'd', mat: 'wool', fur: 3, k: 1, spin: [80, 0, -4], as: 'body' }),
    star([104.5, 48, 8], 11, 5, 5, 0.42, { c: '#ffffff', mat: 'felt', fur: 2, k: 1, spin: [0, 0, 12], as: 'hang' }),
  ],
});
