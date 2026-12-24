import { ball, limb, plush } from '../plush/plush.js';

const puff = (at, r, pair) => ball(at, r, { mat: 'wool', fur: 6, k: 3, pair, as: 'body' });
const drop = (x, y, z) => [
  ball([x, y, z], [5.5, 6, 5.5], { c: 'd', mat: 'felt', k: 0.8, as: `hang-${x}` }),
  limb([x, y, z], [x, y - 10, z], 4.6, 1.6, { c: 'd', mat: 'felt', k: 1, as: `hang-${x}` }),
];

export default plush({
  name: 'nimbus',
  title: 'Nimbus',
  set: 'wild',
  description: 'A weather cloud. Rains a little, thunders rarely, always clears up.',
  color: 'cloud',
  accent: 'sky',
  motion: 'float',
  resting: 'float',
  face: { y: 60, gap: 16, size: 1.12, mouth: 74 },
  parts: [
    ...drop(38, 101, 4),
    // A felt bolt
    limb([64, 84, 8], [56, 96, 9], 4, 3.2, { c: 'honey', mat: 'felt', k: 0.8, as: 'hang-bolt' }),
    limb([56, 96, 9], [65, 97, 9], 3.2, 3.2, { c: 'honey', mat: 'felt', k: 0.8, as: 'hang-bolt' }),
    limb([65, 97, 9], [57, 109, 8], 3.2, 1.4, { c: 'honey', mat: 'felt', k: 0.8, as: 'hang-bolt' }),
    ...drop(82, 101, 4),
    puff([60, 62, 0], [36, 26, 32]),
    puff([48, 38, -3], [20, 19, 20]),
    puff([76, 42, -5], [17, 16, 18]),
    puff([24, 66, 0], [15, 16, 18], true),
    puff([40, 56, -22], [15, 14, 13], true),
  ],
});
