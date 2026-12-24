import { ball, drum, limb, plush, ring } from '../plush/plush.js';

const gum = (at, r, c) => ball(at, r, { c, fur: 3, k: 0.5, as: 'body' });

export default plush({
  name: 'gumbo',
  title: 'Gumbo',
  set: 'bots',
  description: 'A gumball machine. One good idea for every coin.',
  color: 'cherry',
  accent: 'honey',
  motion: 'stiff',
  face: { y: 45, gap: 14, size: 0.9, eyes: 'led', mouth: 54.5, ink: '#c9f6ff' },
  parts: [
    ball([60, 46, 0], [39, 36, 36], { c: '#d3ecff', fur: 4 }),
    ball([60, 44, 20], [30, 24, 19], { c: '#1a1636', mat: 'felt', k: 0.5 }),
    drum([60, 90, 0], [27, 35, 14], 6, { mat: 'knit', k: 1 }),
    ring([60, 77, 0], 27, 5.5, { c: 'd', mat: 'felt', k: 1, spin: [90, 0, 0] }),
    drum([60, 11, 0], [15, 20, 6], 4, { mat: 'knit', k: 1, as: 'body' }),
    ball([60, 91, 31], [10, 9, 5], { c: 'd', mat: 'felt', k: 1, as: 'body' }),
    limb([56, 91, 36], [64, 91, 36], 1.8, 1.8, { c: '#1a1636', mat: 'felt', k: 0.5, as: 'body' }),
    gum([30, 62, 20], 8, '#ff7ac5'),
    gum([45, 70, 27], 7.5, '#41b3ff'),
    gum([61, 72, 31], 7.5, '#ffcb29'),
    gum([76, 69, 27], 8, '#3ccb72'),
    gum([90, 61, 19], 7.5, '#ae66ff'),
    gum([24, 50, 14], 6.5, '#ff8a2b'),
    gum([96, 49, 14], 6.5, '#ff7ac5'),
    gum([40, 67, -24], 8, '#3ccb72'),
    gum([60, 70, -28], 8, '#ff7ac5'),
    gum([80, 66, -24], 8, '#41b3ff'),
    ball([44, 105, 12], [11, 6, 14], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
