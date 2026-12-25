// Stands in for src/plush/stage.js: a graphics chip that is as slow as a test says, and draws a dot for everybody.
// What life.js and loop.js expect of the real one is all here.
export const ROOM = 1.44;
/** `cost` is how many milliseconds a million pixels take at each level. The rest is a diary. */
export const chip = { cost: [1, 0.5, 0.2], pictures: [], levels: [], fine: [], met: [], most: 0 };
window.chip = chip;

const met = new Map();
let until = 0;
let spentSoFar = 0;
let drawn = 0;
export const able = () => true;
export const quick = () => true;
export const busy = () => performance.now() < until;
export const ready = () => !busy();
export const getReady = async () => true;
/** A picture is drawn up to twice as big as the screen shows it, as `fine` says; it may be so much bigger already. */
export const pixelsFor = (size, _level, fine = 1, over = 1) =>
  Math.round(size * ROOM * (1 + fine * (Math.max(1, 2 / over) - 1)));
export const known = ({ name }) => met.get(name) === 3;
export const meet = ({ name }) => {
  met.set(name, (met.get(name) ?? 0) + 1);
  if (known({ name })) chip.met.push([performance.now(), name]);
  return known({ name });
};
export const whenBack = () => {};
export const whenGone = () => {};
export const spent = () => {
  if (busy() || !drawn) return;
  const told = { chip: spentSoFar, pictures: drawn };
  spentSoFar = drawn = 0;
  return told;
};
export const draw = (jobs) => {
  const now = performance.now();
  chip.most = Math.max(chip.most, jobs.length);
  drawn += jobs.length;
  for (const { canvases, size, level, fine, over } of jobs) {
    const wide = Math.round(size * ROOM);
    spentSoFar += (chip.cost[level] * pixelsFor(size, level, fine, over) ** 2) / 1e6;
    chip.fine.push(fine);
    chip.pictures.push(now);
    chip.levels.push(level);
    for (const canvas of canvases) {
      if (canvas.width !== wide || canvas.height !== wide) canvas.width = canvas.height = wide;
      const pen = canvas.getContext('2d');
      pen.fillStyle = '#8a7';
      pen.fillRect(wide / 4, wide / 4, wide / 2, wide / 2);
    }
  }
  until = now + spentSoFar;
};
