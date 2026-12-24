import { ball, drum, heart, limb, plush, ring } from '../plush/plush.js';

const sheet = { mat: 'wool', fur: 4 };
const hem = (x, z) => ball([x, 93, z], [8.5, 12, 8.5], { ...sheet, k: 4, as: 'body' });

export default plush({
  name: 'boo',
  title: 'Boo',
  set: 'party',
  description: 'Coffee-powered ghost. Never far from a steaming mug.',
  color: 'cloud',
  accent: 'tangerine',
  motion: 'float',
  resting: 'float',
  face: { x: 53, y: 47, gap: 15.5, size: 1.15, mouth: 61 },
  parts: [
    ball([53, 45, 0], [33, 33, 30], sheet),
    drum([53, 68, 0], [31, 34, 22], 10, { ...sheet, k: 10 }),
    [
      [25, 4],
      [40, 21],
      [62, 22],
      [80, 5],
      [69, -20],
      [37, -20],
    ].map(([x, z]) => hem(x, z)),
    limb([23, 62, 6], [10, 51, 12], 7, 6, { ...sheet, k: 5, as: 'arm' }),
    limb([82, 70, 6], [93, 78, 20], 7, 6, { ...sheet, k: 5, as: 'arm-cup' }),
    drum([102, 70, 22], [9, 8, 10], 2, { c: 'd', mat: 'felt', k: 0.5, as: 'arm-cup' }),
    ball([102, 58, 22], [7, 4, 7], { c: '#5b2e1c', mat: 'felt', paint: true }),
    ring([112, 70, 22], 4, 1.7, { c: 'd', mat: 'felt', k: 0.5, as: 'arm-cup' }),
    heart([102, 70, 31], 4.4, 1.8, { c: 'cherry', mat: 'felt', k: 0.3, as: 'arm-cup' }),
    limb([102, 53, 22], [99, 47, 22], 2.4, 2.6, { c: '#cfe0ff', mat: 'wool', fur: 2.5, k: 0.5, as: 'arm-cup' }),
    limb([99, 47, 22], [104, 40, 22], 2.6, 1.6, { c: '#cfe0ff', mat: 'wool', fur: 2.5, k: 1, as: 'arm-cup' }),
    // Its back
    heart([60, 56, -29.9], 8, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [5, -12, 0] }),
  ],
});
