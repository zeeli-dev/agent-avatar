import { ball, limb, plush, ring } from '../plush/plush.js';

export default plush({
  name: 'dona',
  title: 'Dona',
  set: 'sweets',
  description: 'A glazed donut. The hole is where the doubts used to be.',
  color: 'bubblegum',
  accent: '#ffbe5c',
  motion: 'rock',
  face: { y: 69, gap: 20, size: 1.05, mouth: 80 },
  parts: [
    ring([60, 60, -5], 29.5, 18.5, { c: 'd', mat: 'wool', fur: 3.6, spin: [40, 0, 0] }),
    ring([60, 53, 1], 28.5, 18.5, { mat: 'felt', fur: 2.4, k: 1.5, spin: [40, 0, 0] }),
    limb([21, 62, 17], [19, 72, 13], 6, 5.5, { mat: 'felt', fur: 2.4, k: 5, as: 'body' }),
    limb([40, 81, 26], [39, 87, 21], 6, 5.5, { mat: 'felt', fur: 2.4, k: 5, as: 'body' }),
    limb([77, 81, 26], [78, 90, 19], 6, 5.5, { mat: 'felt', fur: 2.4, k: 5, as: 'body' }),
    limb([98, 63, 16], [101, 70, 11], 6, 5.5, { mat: 'felt', fur: 2.4, k: 5, as: 'body' }),
    limb([27, 48, 21], [31, 43, 20], 1.8, 1.8, { c: '#ffcb29', mat: 'felt', k: 0.5, as: 'body' }),
    limb([42, 32, 12], [47, 30, 12], 1.8, 1.8, { c: '#25d3c8', mat: 'felt', k: 0.5, as: 'body' }),
    limb([72, 29, 11], [77, 32, 11], 1.8, 1.8, { c: '#ffffff', mat: 'felt', k: 0.5, as: 'body' }),
    limb([90, 43, 20], [91, 49, 22], 1.8, 1.8, { c: '#6e80ff', mat: 'felt', k: 0.5, as: 'body' }),
    limb([58, 25, 9], [62, 24, 8], 1.8, 1.8, { c: '#ffcb29', mat: 'felt', k: 0.5, as: 'body' }),
    limb([31, 60, 26], [30, 65, 26], 1.8, 1.8, { c: '#ffffff', mat: 'felt', k: 0.5, as: 'body' }),
    ball([45, 102, 14], [9, 5.5, 11], { c: 'd', mat: 'felt', k: 1, pair: true, as: 'foot' }),
  ],
});
