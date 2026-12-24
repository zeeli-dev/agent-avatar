import { ball, box, heart, limb, plush } from '../plush/plush.js';

const CRUST = { c: '#b5642a', mat: 'felt' };
const CRUMB = { c: '#ffe2a6', mat: 'wool', fur: 2, k: 0.6 };

export default plush({
  name: 'toasty',
  title: 'Toasty',
  set: 'wild',
  description: 'Knitted toaster with two warm slices. Likes its releases golden brown.',
  color: 'cherry',
  accent: 'aqua',
  motion: 'stiff',
  face: { y: 62, gap: 17, size: 1.05, mouth: 74 },
  parts: [
    box([60, 70, 0], [42, 32, 28], 15, { mat: 'knit' }),
    box([60, 39, 0], [32, 3, 17], 3, { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    box([43, 28, -1], [14, 17, 5.5], 5, { ...CRUST, k: 1, spin: [0, 0, -7], as: 'ear-left' }),
    box([43, 28, 4.5], [10.5, 13.5, 2], 2, { ...CRUMB, spin: [0, 0, -7], as: 'ear-left' }),
    box([43, 28, -6.5], [10.5, 13.5, 2], 2, { ...CRUMB, spin: [0, 0, -7], as: 'ear-left' }),
    box([77, 31, -1], [14, 17, 5.5], 5, { ...CRUST, k: 1, spin: [0, 0, 6], as: 'ear-right' }),
    box([77, 31, 4.5], [10.5, 13.5, 2], 2, { ...CRUMB, spin: [0, 0, 6], as: 'ear-right' }),
    box([77, 31, -6.5], [10.5, 13.5, 2], 2, { ...CRUMB, spin: [0, 0, 6], as: 'ear-right' }),
    heart([43, 25, 7], 5, 2, { c: '#ffcb29', mat: 'felt', k: 0.6, spin: [0, 0, -7], as: 'ear-left' }),
    box([60, 97, 0], [43, 4, 29], 3.5, { c: 'd', mat: 'wool', fur: 4, k: 1, as: 'body' }),
    limb([99, 66, 0], [109, 66, 0], 3, 3, { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    ball([111, 66, 0], 5.5, { c: '#ffcb29', mat: 'wool', fur: 2.5, k: 0.8, as: 'body' }),
    ball([39, 104, 13], [11, 7, 13], { c: '#5b2a3c', mat: 'felt', k: 1, pair: true }),
    ball([88, 81, 27], [4.5, 4.5, 3.5], { c: '#ffcb29', mat: 'felt', k: 0.6, as: 'body' }),
  ],
});
