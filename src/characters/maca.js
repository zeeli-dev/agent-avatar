import { ball, drum, plush, ring } from '../plush/plush.js';

export default plush({
  name: 'maca',
  title: 'Maca',
  set: 'sweets',
  description: 'A macaron with a creamy secret. Crisp outside, soft inside.',
  color: 'clover',
  accent: 'bubblegum',
  motion: 'wobble',
  face: { y: 46, gap: 17, size: 1.05, mouth: 56 },
  parts: [
    drum([60, 78, 0], [39, 39, 8], 7, { c: 'd', fur: 7, as: 'body' }),
    drum([60, 98, 0], [41, 34, 9], 9, { mat: 'felt', fur: 1.8, k: 1, as: 'body' }),
    ring([60, 90, 0], 37, 3.5, { mat: 'wool', k: 1, spin: [90, 0, 0], as: 'body' }),
    ball([60, 48, 0], [46, 29, 41], { mat: 'felt', fur: 1.8, k: 1 }),
    ring([60, 67, 0], 36.5, 4.5, { mat: 'wool', k: 2, spin: [90, 0, 0], as: 'body' }),
    ball([48, 17, 6], [12, 8, 5.5], { c: 'd', mat: 'knit', k: 1, spin: [0, 0, 22], pair: true }),
    ball([60, 19, 9], [5, 5, 5], { c: 'd', mat: 'knit', k: 0.5, as: 'body' }),
  ],
});
