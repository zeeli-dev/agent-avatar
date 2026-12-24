import { ball, limb, plush, ring } from '../plush/plush.js';

export default plush({
  name: 'kero',
  title: 'Kero',
  set: 'characters',
  description: 'Frog detective. Never without a magnifying glass, and very patient with bugs.',
  color: 'clover',
  accent: 'honey',
  motion: 'waddle',
  face: { y: 38, gap: 20, size: 0.95, eyes: 'pop', mouth: 63, cheeks: false },
  parts: [
    ball([60, 68, 0], [43, 33, 33], { fur: 2.6 }),
    ball([40, 36, 6], [17, 17.5, 16.5], { fur: 2.6, k: 7, pair: true, as: 'body' }),
    ball([60, 94, 24], [27, 22, 18], { c: '#fff3ab', fur: 3, paint: true }),
    ball([34, 64, 26], [6, 4.4, 9], { c: '#ff8fb0', mat: 'felt', paint: true, pair: true }),
    ball([48, 50, -26], [7, 6, 9], { c: '#119156', mat: 'felt', paint: true }),
    ball([70, 62, -31], [9, 8, 9], { c: '#119156', mat: 'felt', paint: true }),
    ball([46, 74, -30], [5, 4.5, 9], { c: '#119156', mat: 'felt', paint: true }),
    limb([22, 77, 8], [19, 90, 17], 7, 6.4, { fur: 2.6, k: 5, as: 'arm' }),
    limb([98, 76, 8], [101, 87, 21], 7, 6.4, { fur: 2.6, k: 5, as: 'arm-net' }),
    ball([41, 101, 12], [14, 6, 15], { mat: 'felt', k: 2, pair: true }),
    limb([103, 96, 27], [102, 79, 27], 2.8, 2.8, { c: '#8a4b22', mat: 'felt', k: 0.5, as: 'arm-net' }),
    ball([102, 68, 27], [9.5, 9.5, 2.4], { c: '#c8f1ff', mat: 'smooth', k: 0.5, as: 'arm-net' }),
    ring([102, 68, 27], 10, 2.5, { c: 'd', mat: 'felt', k: 0.5, as: 'arm-net' }),
    ball([101, 88, 28], [6, 5, 5.5], { fur: 2.6, k: 1, as: 'arm-net' }),
  ],
});
