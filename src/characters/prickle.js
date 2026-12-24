import { ball, drum, heart, limb, plush, star } from '../plush/plush.js';

// Spines are soft white tufts: this one is for hugging.
const tuft = (at, as = 'body') => ball(at, 2.6, { c: '#ffffff', fur: 5, k: 0.5, pair: true, as });

export default plush({
  name: 'prickle',
  title: 'Prickle',
  set: 'garden',
  description: 'A cactus who hugs with care. Needs almost nothing, gives a lot.',
  color: 'clover',
  accent: 'bubblegum',
  motion: 'rock',
  face: { y: 51, gap: 14.5, size: 1.08, mouth: 64, cheeks: false },
  parts: [
    limb([60, 44, 0], [60, 80, 0], 28, 27, { mat: 'knit' }),
    // Cheeks sewn on
    ball([36.5, 63, 18], [5, 3.6, 9], { c: 'd', mat: 'felt', paint: true, pair: true }),
    limb([34, 62, 0], [17, 60, 4], 8, 8, { mat: 'knit', k: 3, pair: true, as: 'arm' }),
    limb([17, 60, 4], [15, 44, 6], 8, 8, { mat: 'knit', k: 3, pair: true, as: 'arm' }),
    tuft([42, 27, 17]),
    tuft([15, 38, 12], 'arm'),
    tuft([42, 38, -23]),
    tuft([46, 62, -25]),
    star([75, 18, 7], 13, 5, 5, 0.4, { c: 'd', mat: 'felt', k: 1, spin: [-20, 14, 18], as: 'body' }),
    ball([76, 17, 13], 4, { c: 'honey', mat: 'wool', fur: 2, k: 0.6, as: 'body' }),
    drum([60, 95, 0], [31, 24, 13], 4, { c: '#e2703a', mat: 'felt', k: 0.6 }),
    drum([60, 84, 0], [35, 35, 5.5], 4, { c: '#ff9358', mat: 'felt', k: 0.8 }),
    heart([60, 98, 28], 7, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body' }),
  ],
});
