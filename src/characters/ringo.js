import { ball, plush } from '../plush/plush.js';

export default plush({
  name: 'ringo',
  title: 'Ringo',
  set: 'sky',
  description: 'A planet with a ring and a very small gravity problem.',
  color: 'grape',
  accent: 'honey',
  motion: 'rock',
  resting: 'float',
  face: { y: 50, gap: 16, size: 0.95, eyes: 'pop', mouth: 65, cheeks: '#ff9adb' },
  parts: [
    ball([60, 58, 0], [36, 37, 34], { mat: 'wool', fur: 5 }),
    ball([57, 29, 0], [60, 3.4, 60], { c: 'bubblegum', mat: 'wool', fur: 5, paint: true, spin: [0, 0, -14] }),
    ball([64, 86, 0], [60, 4, 60], { c: 'bubblegum', mat: 'wool', fur: 5, paint: true, spin: [0, 0, -14] }),
    // The ring: a big felt collar with a woolly hem.
    ball([60, 65, 0], [53, 4, 42], { c: 'd', mat: 'felt', k: 0.8, spin: [-20, 0, -14], as: 'body' }),
    ball([60, 65, 0], [45, 9, 36], { c: 'tangerine', mat: 'felt', paint: true, spin: [-20, 0, -14] }),
    ball([102, 46, 12], 7, { c: '#ffffff', mat: 'wool', fur: 3, k: 1, as: 'body' }),
  ],
});
