import { ball, limb, plush } from '../plush/plush.js';

const light = (deg) => {
  const a = (deg * Math.PI) / 180;
  return ball([60 + 52 * Math.sin(a), 83, 40 * Math.cos(a)], 4.6, {
    c: 'honey',
    mat: 'wool',
    fur: 2.5,
    k: 0.8,
    as: 'body',
  });
};

export default plush({
  name: 'zorp',
  title: 'Zorp',
  set: 'wild',
  description: 'An alien in a soft saucer. Came for the crates, stayed for the hugs.',
  color: 'clover',
  accent: 'grape',
  motion: 'float',
  resting: 'float',
  face: { y: 48, gap: 14.5, size: 1.2, mouth: 63, cheeks: false },
  parts: [
    ball([60, 48, 0], [32, 30, 29], { fur: 5 }),
    ball([37, 60, 20], [5, 3.6, 10], { c: 'bubblegum', mat: 'felt', fur: 2, paint: true, pair: true }),
    limb([48, 24, 0], [40, 14, 0], 2, 2, { mat: 'felt', k: 1, pair: true }),
    ball([39, 12, 0], 5, { c: 'honey', mat: 'wool', fur: 3, k: 1, pair: true }),
    ball([60, 82, 0], [53, 12, 41], { c: 'd', mat: 'knit', k: 0.8, as: 'body' }),
    ball([60, 92, 0], [28, 12, 24], { c: 'd', mat: 'felt', k: 3, as: 'body' }),
    ...[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(light),
    limb([28, 70, 12], [23, 76, 25], 5.5, 5.5, { fur: 3, k: 3, pair: true }),
    // Its back
    ball([60, 48, -31.8], [8, 8, 3], { c: 'honey', mat: 'felt', k: 0.6, as: 'body', spin: [0, 0, 0] }),
  ],
});
