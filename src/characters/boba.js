import { ball, drum, heart, limb, plush } from '../plush/plush.js';

const PEARL = { c: '#4a2420', mat: 'felt', k: 0.6, as: 'body' };

export default plush({
  name: 'boba',
  title: 'Boba',
  set: 'party',
  description: 'Taro bubble tea in a cream-foam hat. The pearls do the thinking, the straw does the talking.',
  color: 'grape',
  accent: 'bubblegum',
  face: { y: 58, gap: 15, mouth: 69 },
  parts: [
    drum([60, 70, 0], [35, 25, 36], 9, { fur: 3 }),
    ball([60, 36, 0], [38, 9, 37], { c: '#fffaf0', mat: 'wool', k: 1.5, as: 'body' }),
    ball([58, 30, 0], [25, 9, 24], { c: '#fffaf0', mat: 'wool', k: 5, as: 'body' }),
    ball([61, 42, 32], [7, 7, 5], { c: '#fffaf0', mat: 'wool', k: 4, as: 'body' }),
    ball([89, 43, 18], [7, 8, 7], { c: '#fffaf0', mat: 'wool', k: 4, as: 'body' }),
    limb([70, 32, -2], [80.5, 9.5, -4], 5.4, 5.4, { c: 'd', mat: 'knit', k: 0.8, as: 'ear' }),
    ball([60, 88, 25], 5.4, PEARL),
    ball([46, 86, 22], 5.4, { ...PEARL, pair: true }),
    ball([53, 97, 21], 5.4, { ...PEARL, pair: true }),
    ball([34, 90, 10], 5.4, { ...PEARL, pair: true }),
    ball([39, 98, 10], 5, { ...PEARL, pair: true }),
    ball([35, 88, -9], 5.4, { ...PEARL, pair: true }),
    ball([47, 93, -21], 5.4, { ...PEARL, pair: true }),
    ball([60, 87, -26], 5.4, PEARL),
    limb([27, 70, 6], [18, 77, 12], 5, 4.6, { fur: 3, k: 4, pair: true }),
    // Its back
    heart([60, 62, -30.9], 10, 3, { c: 'd', mat: 'felt', k: 0.6, as: 'body', spin: [12, 0, 0] }),
  ],
});
