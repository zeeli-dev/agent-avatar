import { ball, limb, plush } from '../plush/plush.js';

// Soft felt spikes, pointing away from the middle: degrees round, degrees up.
const spike = (round, up) => {
  const [r, u] = [round, up].map((deg) => (deg * Math.PI) / 180);
  const out = [Math.sin(r) * Math.cos(u), -Math.sin(u), Math.cos(r) * Math.cos(u)];
  const at = (far) => out.map((v, i) => [60, 61, 0][i] + v * far * [1, 1, 0.88][i]);
  return limb(at(38), at(53), 5.5, 1.8, { c: 'd', mat: 'felt', k: 2, pair: true, as: 'body' });
};

export default plush({
  name: 'puffy',
  title: 'Puffy',
  set: 'reef',
  description: 'A pufferfish. Gets big when it matters, sorry in advance.',
  color: 'honey',
  accent: 'tangerine',
  motion: 'wobble',
  resting: 'float',
  face: { y: 57, gap: 19, size: 1.2, mouth: 72 },
  parts: [
    ball([60, 61, 0], [41, 40, 35], { mat: 'wool', fur: 4 }),
    ball([60, 92, 8], [36, 20, 34], { c: 'cloud', mat: 'wool', fur: 4, paint: true }),
    [
      [24, 68],
      [28, 40],
      [90, 60],
      [90, 27],
      [90, -32],
      [62, -62],
      [150, 55],
      [126, 8],
      [140, -30],
    ].map(([r, u]) => spike(r, u)),
    ball([13, 64, 4], [9, 7, 3.5], { c: 'd', mat: 'felt', k: 2, spin: [0, 20, 28], pair: true, as: 'arm' }),
    ball([60, 58, -39], [3.4, 16, 8], { c: 'd', mat: 'felt', k: 3, as: 'tail' }),
  ],
});
