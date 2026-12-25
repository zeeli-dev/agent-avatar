// The last picture of whoever left. A page that comes back shows it at once, instead of empty places that fill one
// by one. A picture is kept as the canvas it is on, which costs nothing: it only changes hands.

const MOST = 4e6; // pixels, so 16 MB
let kept = []; // { who, wide, canvas }, the oldest first
/** Everybody on the page who has a picture. */
export const shown = new Set();

const whoIs = ({ character, color }) => `${character.name} ${color ?? ''}`;
const area = ({ canvas }) => canvas.width * canvas.height;

/** Puts a picture away. */
export const keep = (life) => {
  const { canvas, width } = life;
  const who = whoIs(life);
  canvas.remove();
  kept = kept.filter((one) => one.who !== who || one.wide !== width);
  kept.push({ who, wide: width, canvas });
  let all = kept.reduce((sum, one) => sum + area(one), 0);
  while (all > MOST) all -= area(kept.shift());
};
/** Whether this canvas is still here; then it is no longer. */
export const release = (canvas) => {
  const at = kept.findIndex((one) => one.canvas === canvas);
  if (at >= 0) kept.splice(at, 1);
  return at >= 0;
};
/** A picture of the same one, best of the same size, or nothing. */
export const take = (life) => {
  const who = whoIs(life);
  const apart = (one) => Math.abs(one.wide - life.width);
  const [best] = kept.filter((one) => one.who === who).sort((a, b) => apart(a) - apart(b));
  if (best) release(best.canvas);
  return best?.canvas;
};
/** Copies what somebody of the same kind shows right now. */
export const copy = (life) => {
  const who = whoIs(life);
  for (const other of shown) {
    if (other === life || whoIs(other) !== who) continue;
    const { canvas } = life;
    canvas.width = canvas.height = other.canvas.width;
    canvas.getContext('2d').drawImage(other.canvas, 0, 0);
    return true;
  }
  return false;
};
