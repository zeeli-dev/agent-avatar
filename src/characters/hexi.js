import { ball, box, plush } from '../plush/plush.js';

const corner = (angle, z = 2) => {
  const a = (angle * Math.PI) / 180;
  return ball([60 - 45 * Math.sin(a), 60 - 45 * Math.cos(a), z], 7.5, { c: 'd', fur: 6, k: 1, pair: true });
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
    corner(30),
    corner(90),
    corner(150, 6),
  ],
});
