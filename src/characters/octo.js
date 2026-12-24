import { ball, drum, limb, plush } from '../plush/plush.js';

const arm = (as, a, b, c, z) => [
  limb([...a, z[0]], [...b, z[1]], 7, 6, { fur: 4, k: 5, pair: true, as }),
  limb([...b, z[1]], [...c, z[2]], 6, 3.4, { fur: 4, k: 2, pair: true, as }),
];
const sucker = (at) => ball(at, [3, 3, 2], { c: 'cloud', mat: 'felt', k: 0.5, pair: true, as: 'arm' });

export default plush({
  name: 'octo',
  title: 'Octo',
  set: 'party',
  description: 'Octopus multitasker. Eight arms, and room for one more task.',
  color: 'bubblegum',
  accent: 'honey',
  motion: 'wobble',
  face: { y: 58, gap: 18, size: 1.15, mouth: 72 },
  parts: [
    ball([60, 54, 0], [37, 32, 32], { fur: 5 }),
    arm('arm', [38, 78], [22, 92], [9, 82], [4, 6, 8]),
    arm('foot', [50, 82], [42, 100], [28, 104], [16, 22, 24]),
    arm('foot-side', [42, 78], [30, 98], [16, 104], [-12, -20, -22]),
    arm('foot-back', [52, 80], [50, 98], [44, 104], [-20, -30, -34]),
    drum([71, 19, 0], [2.6, 14, 12], 2, { c: 'd', mat: 'felt', k: 0.5, spin: [0, 0, 18], as: 'body' }),
    [
      [66, 24],
      [75, 16],
      [79, 27],
    ].map(([x, y]) => ball([x, y, 10], [3, 3, 9], { c: 'aqua', mat: 'felt', paint: true })),
    sucker([20, 88, 12]),
    sucker([12.5, 83, 13]),
    ball([75, 8, 0], 3.6, { c: 'aqua', fur: 3, k: 0.5, as: 'body' }),
  ],
});
