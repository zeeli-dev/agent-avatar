import { ball, box, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'flutter',
  title: 'Flutter',
  set: 'garden',
  description: 'A butterfly. Turns big changes into small wingbeats.',
  color: 'sky',
  accent: 'bubblegum',
  motion: 'flutter',
  face: { y: 50, gap: 13.5, size: 1, mouth: 62 },
  parts: [
    // Felt wings, bent a little forward, with fluffy spots.
    ball([30, 38, -8], [27, 24, 6], { c: 'd', mat: 'felt', fur: 2, k: 1, spin: [0, 18, 38], pair: true, as: 'wing' }),
    ball([33, 80, -8], [21, 17, 6], {
      c: 'd',
      mat: 'felt',
      fur: 2,
      k: 4,
      spin: [0, 18, -40],
      pair: true,
      as: 'wing-low',
    }),
    ball([21, 32, -6], [10, 11, 14], { mat: 'wool', fur: 4, paint: true, pair: true }),
    ball([28, 84, -6], [7.5, 7.5, 14], { c: 'honey', mat: 'wool', fur: 4, paint: true, pair: true }),
    ball([60, 84, 0], [16, 22, 16], { mat: 'knit', k: 1 }),
    ...[84, 97].map((y) => box([60, y, 0], [17, 2.4, 30], 0.5, { c: 'd', mat: 'knit', paint: true })),
    ball([60, 50, 4], [27, 25, 25], { fur: 6, k: 1 }),
    limb([51, 28, 4], [42, 14, 6], 2, 2, { mat: 'felt', k: 1, pair: true }),
    ball([40, 12, 6], 4.6, { c: 'd', fur: 3, k: 1, pair: true }),
  ],
});
