import { ball, box, drum, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'cuppy',
  title: 'Cuppy',
  set: 'sweets',
  description: 'A cupcake in its Sunday best. Always brings enough for the team.',
  color: 'sky',
  accent: 'bubblegum',
  face: { y: 48, gap: 17, size: 1.1, mouth: 59.5 },
  parts: [
    drum([60, 86, 0], [36, 27, 18], 5, { c: 'd', mat: 'knit' }),
    box([60, 84, 0], [3, 24, 50], 1, { c: '#fff6fb', mat: 'knit', paint: true }),
    box([43, 84, 0], [2.6, 24, 50], 1, { c: '#fff6fb', mat: 'knit', paint: true, spin: [0, 0, -7], pair: true }),
    ball([60, 51, 0], [44, 25, 38], { mat: 'wool', k: 2 }),
    ball([60, 27, 0], [28, 12, 24], { mat: 'wool', k: 2, as: 'body' }),
    ball([60, 15, 0], [15, 7.5, 13], { mat: 'wool', k: 2, as: 'ear' }),
    limb([60, 14, 0], [64, 10.5, 1], 6, 2, { mat: 'wool', k: 4, as: 'ear' }),
    limb([40, 27, 22.5], [44, 22, 22.5], 1.7, 1.7, { c: '#ffcb29', mat: 'felt', k: 0.5, as: 'body' }),
    limb([76, 20, 20], [81, 25, 21.5], 1.7, 1.7, { c: '#ff4a5e', mat: 'felt', k: 0.5, as: 'body' }),
    limb([57, 14, 18.5], [62, 16, 20], 1.7, 1.7, { c: '#fff6fb', mat: 'felt', k: 0.5, as: 'body' }),
    limb([49, 104, 10], [48, 105, 15], 6, 6, { mat: 'felt', k: 1, pair: true }),
    limb([57, 86, 34], [50, 86, 35], 2.5, 5.5, { c: '#ff4a5e', mat: 'felt', k: 1, pair: true, as: 'body' }),
    ball([60, 86, 36], 3, { c: '#ffcb29', mat: 'felt', k: 0.5, as: 'body' }),
  ],
});
