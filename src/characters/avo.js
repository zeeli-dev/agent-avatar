import { ball, heart, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'avo',
  title: 'Avo',
  set: 'fruit',
  description: 'Half an avocado, twice the charm. Wears its pit like a belly.',
  color: 'lime',
  accent: 'cocoa',
  motion: 'rock',
  face: { y: 44, gap: 13.5, size: 0.98, mouth: 56 },
  parts: [
    ball([60, 70, 0], [38, 33, 30], { mat: 'wool' }),
    limb([60, 62, 0], [60, 34, 0], 30, 24, { mat: 'wool', k: 12 }),
    ball([60, 72, 24], [31, 26, 26], { c: '#fbf6b4', mat: 'felt', paint: true }),
    limb([60, 62, 21], [60, 38, 22], 24, 19.5, { c: '#fbf6b4', mat: 'felt', paint: true }),
    ball([60, 80, 25], [14.5, 13.5, 12], { c: 'd', fur: 4, k: 0.8 }),
    limb([25, 66, 6], [14, 75, 12], 6, 5.5, { mat: 'wool', k: 5, pair: true }),
    ball([45, 102, 8], [10, 6, 12], { c: 'd', mat: 'felt', k: 1, pair: true }),
    limb([60, 12, 0], [62, 5, 0], 2.4, 2.8, { c: 'd', mat: 'felt', k: 1 }),
    // Its back
    heart([60, 72, -32.5], 9, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [-4, 0, 0] }),
  ],
});
