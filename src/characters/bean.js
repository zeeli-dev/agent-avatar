import { ball, box, drum, heart, limb, plush } from '../plush/plush.js';

const stripe = (y) => box([60, y, 0], [60, 3.4, 60], 1, { c: 'd', mat: 'knit', paint: true, spin: [0, 0, -7] });

export default plush({
  name: 'bean',
  title: 'Bean',
  set: 'jellies',
  description: 'A jelly bean leaning in to hear you better.',
  color: 'grape',
  accent: 'bubblegum',
  motion: 'rock',
  face: { x: 65, y: 50, gap: 14.5, size: 1, eyes: 'pop', mouth: 67 },
  parts: [
    ball([66, 44, 0], [29, 28, 28], { mat: 'knit' }),
    ball([52, 78, 0], [31, 24, 27], { mat: 'knit', k: 16 }),
    stripe(77),
    stripe(90),
    limb([28, 72, 8], [15, 80, 12], 5.5, 5, { mat: 'knit', k: 5, as: 'arm' }),
    limb([88, 60, 6], [100, 52, 10], 5.5, 5, { mat: 'knit', k: 5, as: 'arm-right' }),
    ball([42, 101, 8], [10, 6, 12], { c: 'd', mat: 'felt', k: 1, as: 'foot' }),
    ball([67, 101, 8], [10, 6, 12], { c: 'd', mat: 'felt', k: 1, as: 'foot-right' }),
    drum([70, 17, 0], [3, 4, 3], 2, { mat: 'knit' }),
    ball([72, 13, 0], 6, { c: 'd', fur: 3.5, k: 1 }),
    // Its back
    heart([66, 42, -28.6], 8, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [4, 0, 0] }),
  ],
});
