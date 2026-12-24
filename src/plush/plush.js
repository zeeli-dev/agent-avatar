// What a character file returns. See CONTRIBUTING.md for how to sew a new one.
export { ball, box, drum, heart, limb, ring, star } from './shapes.js';

/**
 * face: { x, y, gap, size, eyes: dot | pop | led, one, mouth: height or false, smile: smile | cat | fang,
 *         cheeks: true, false or a colour, brow: false for none, ink }
 * motion: how it is stuffed and moves (hop | waddle | heavy | rock | wobble | float | flutter | stiff);
 * resting: 'float' when it never touches the ground.
 */
export const plush = ({ accent = 'cloud', motion = 'hop', face = {}, ...character }) => ({
  ...character,
  accent,
  motion,
  face,
});
