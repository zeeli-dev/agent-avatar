import { ball, box, plush, star } from '../plush/plush.js';

const corner = (angle, as, z = 2) => {
  const a = (angle * Math.PI) / 180;
  return ball([60 - 45 * Math.sin(a), 60 - 45 * Math.cos(a), z], 7.5, { c: 'd', fur: 6, k: 1, pair: true, as });
};

// Three cushions across each other make a hexagon.
const sides = [0, 60, 120].map((turn) =>
  box([60, 60, 0], [22, 38, 20], 11, { mat: 'felt', fur: 2, k: 4, spin: [0, 0, turn] }),
);

export default plush({
  name: 'hexi',
  title: 'Hexi',
  set: 'jellies',
  description: 'Six soft corners, zero sharp opinions.',
  color: 'lime',
  accent: 'bubblegum',
  motion: 'hop',
  face: { y: 57, gap: 17.5, size: 1.15, mouth: 71 },
  parts: [
    sides,
    ball([60, 60, 0], [38, 36, 31], { mat: 'felt', fur: 2, k: 6 }),
    corner(30, 'ear'),
    corner(90, 'arm'),
    corner(150, 'foot', 6),
    // Its back
    star([60, 58, -32.1], 12, 3, 5, 0.42, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [2, 0, 0] }),
  ],
});
