import { ball, drum, limb, plush } from '../plush/plush.js';

const petals = [0, 60, 120, 180, 240, 300].map((angle) => {
  const a = (angle * Math.PI) / 180;
  return ball([60 + 27 * Math.sin(a), 53 - 27 * Math.cos(a), -8], [17, 17, 13], { fur: 5, k: 1.2 });
});

export default plush({
  name: 'petal',
  title: 'Petal',
  set: 'jellies',
  description: 'A flower that opens wider when the work goes well.',
  color: 'bubblegum',
  accent: 'honey',
  motion: 'rock',
  face: { y: 50, gap: 13.5, size: 0.98, mouth: 62, cheeks: '#ff5a72' },
  parts: [
    petals,
    drum([60, 53, 6], [27, 27, 20], 13, { c: 'd', mat: 'wool', fur: 3.5, k: 1, spin: [90, 0, 0] }),
    ball([60, 53, -12], [27, 27, 15], { fur: 5, k: 1.2 }),
    limb([60, 80, -4], [60, 99, 0], 7, 8, { c: 'clover', mat: 'felt', k: 1 }),
    limb([54, 97, 2], [30, 91, 10], 5, 3.4, { c: 'clover', mat: 'felt', k: 3, pair: true }),
    ball([49, 103, 7], [9, 5, 11], { c: 'clover', mat: 'felt', k: 2, pair: true }),
  ],
});
