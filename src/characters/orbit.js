import { ball, plush, ring } from '../plush/plush.js';

const moon = (at, r, c) => ball(at, r, { c, fur: 3, k: 0.5, as: 'body' });
const cloud = (at, r, c) => ball(at, r, { c, fur: 8, paint: true });

export default plush({
  name: 'orbit',
  title: 'Orbit',
  set: 'characters',
  description: 'A pocket galaxy. Stardust in its fur, and a ring of pompom moons.',
  color: 'indigo',
  accent: 'aqua',
  motion: 'float',
  resting: 'float',
  face: { y: 54, gap: 16, size: 1.15, mouth: 67 },
  parts: [
    ball([60, 59, 0], [35, 35, 32], { fur: 5.5 }),
    cloud([42, 34, 20], [22, 9, 26], '#ff7ac5'),
    cloud([52, 27, 16], [18, 6, 24], 'd'),
    cloud([84, 80, 14], [22, 10, 24], '#ff7ac5'),
    cloud([74, 89, 14], [18, 6, 22], 'd'),
    cloud([72, 42, -26], [22, 10, 14], '#ff7ac5'),
    cloud([52, 58, -30], [20, 8, 10], 'd'),
    ring([60, 61, 0], 46, 1.8, { c: '#ffffff', mat: 'knit', k: 0.5, spin: [55, 0, -14], as: 'body' }),
    moon([105, 53.5, 5], 7, 'd'),
    moon([100, 67, 22], 4, '#ffcb29'),
    moon([86.5, 78.5, 33.5], 5.5, '#ff7ac5'),
    moon([65, 87, 37.5], 3.5, '#ffffff'),
    moon([44.5, 89, 33.5], 5, 'd'),
    moon([24.5, 83.5, 19], 3.5, '#ffcb29'),
    moon([15.5, 73, 1.5], 6.5, '#ff7ac5'),
    moon([22.5, 52, -25], 4.5, '#ffffff'),
    moon([47.5, 37, -37.5], 4.5, 'd'),
    moon([80.5, 33.5, -31], 5, '#ffcb29'),
  ],
});
