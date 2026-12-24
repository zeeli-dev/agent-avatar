import { ball, limb, plush, ring, star } from '../plush/plush.js';

// A wavy arm: down, out, in and out again.
const arm = (x, z, sway, o) => {
  const [a, b, c, d] = [
    [x, 68, z],
    [x - sway, 82, z],
    [x + sway * 0.3, 93, z],
    [x - sway * 0.8, 105, z],
  ];
  return [
    limb(a, b, 5, 4.4, { pair: true, k: 3, ...o }),
    limb(b, c, 4.4, 3.8, { pair: true, k: 4, ...o }),
    limb(c, d, 3.8, 2.6, { pair: true, k: 4, ...o }),
  ];
};

export default plush({
  name: 'luma',
  title: 'Luma',
  set: 'reef',
  description: 'A jellyfish that glows when it understands.',
  color: 'grape',
  accent: 'bubblegum',
  motion: 'float',
  resting: 'float',
  face: { y: 42, gap: 17, size: 1.02, eyes: 'pop', mouth: 55 },
  parts: [
    ball([60, 43, 0], [42, 34, 35], { fur: 4 }),
    ring([60, 69, 0], 31, 6, { c: 'd', mat: 'wool', fur: 5, k: 3, spin: [90, 0, 0] }),
    ball([38, 21, 18], 6, { c: 'd', fur: 4, paint: true }),
    ball([80, 19, 18], 8, { c: 'd', fur: 4, paint: true }),
    ball([95, 31, 14], 5, { c: 'd', fur: 4, paint: true }),
    ball([60, 14, -18], 9, { c: 'd', fur: 4, paint: true }),
    arm(34, 10, 7, { fur: 3 }),
    arm(50, 18, 3, { c: 'd', mat: 'wool', fur: 3.5 }),
    arm(44, -16, -5, { c: 'd', mat: 'wool', fur: 3.5 }),
    // Its back
    star([60, 48, -37], 9, 3, 5, 0.42, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [-9, 0, 0] }),
  ],
});
