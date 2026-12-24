import { ball, limb, plush } from '../plush/plush.js';

// The thread of the shell winds inwards over the front, and again over the back.
const curl = (side) => {
  const at = (i) => {
    const a = 0.25 + i * 0.68;
    const r = 25 - i * 2;
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    return [48 + x, 48 + y, -4 + side * 27 * Math.sqrt(1 - (x / 36) ** 2 - (y / 34) ** 2)];
  };
  return Array.from({ length: 11 }, (_, i) => limb(at(i), at(i + 1), 3.3, 3.3, { c: 'd', mat: 'felt', k: 1 }));
};

export default plush({
  name: 'turbo',
  title: 'Turbo',
  set: 'wild',
  description: 'Rocket snail. Keeps a booster in its shell, for deadlines.',
  color: 'sky',
  accent: 'bubblegum',
  motion: 'heavy',
  face: { x: 82, y: 66, gap: 11.5, size: 0.86, mouth: 78 },
  parts: [
    ball([48, 48, -4], [36, 34, 27], { c: '#8f5bff', mat: 'wool', fur: 4 }),
    ball([54, 96, 2], [44, 10, 20], { fur: 3, k: 2, as: 'body' }),
    limb([24, 97, 0], [8, 101, 0], 7, 3, { fur: 3, k: 4, as: 'tail' }),
    ball([82, 74, 12], [25, 24, 22], { fur: 3, k: 5 }),
    limb([75, 56, 18], [70, 34, 27], 3.4, 3, { fur: 2, k: 3, as: 'ear-left' }),
    limb([91, 56, 16], [100, 34, 22], 3.4, 3, { fur: 2, k: 3, as: 'ear-right' }),
    ball([69, 28, 29], 6, { c: '#ffcb29', mat: 'wool', fur: 3, k: 1, as: 'ear-left' }),
    ball([101, 28, 24], 6, { c: '#ffcb29', mat: 'wool', fur: 3, k: 1, as: 'ear-right' }),
    curl(1),
    curl(-1),
  ],
});
