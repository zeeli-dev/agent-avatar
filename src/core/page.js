// What the page is busy with. Whoever scrolls, drags or taps gets the whole machine; avatars hold still and pick up
// again afterwards. Listens only while there is somebody on the page, and never reads the layout.

const now = () => performance.now();
const AFTER = 160; // so long after the last bit of scrolling or dragging it is over
const GLIDE = 4000; // a flick keeps a list rolling for this long, without a finger
const TAP = 130; // a finger that stays longer than this is no tap
const LEAVE = 320; // another page gets this long to come up
const ANSWER = 90; // and whatever else a tap does this long, where the browser says when a page opens
const TYPING = 500;
const TOY = 'agent-avatar';
const ROLLS = /^( |Arrow(Up|Down)|Page(Up|Down)|Home|End)$/;
const WRITES = 'input,textarea,select,[contenteditable]';
const FAR = 6; // pixels a pressed pointer moves before it is dragging something

let until = 0; // nobody draws before this
let typed = 0;
let input = -Infinity; // the last time a hand moved something
let scrolled = -Infinity;
let pressed;
let away = false; // the page is being left, or was put aside
let wake = () => {};
let sharpen = () => {};
/** Counts up whenever things may have changed their place on the screen. */
export let shifts = 0;
/** How far somebody zoomed in with two fingers, in whole steps: the page itself is not told that it is bigger. */
export let zoom = 1;
const CLOSEST = 4;
const zooms = () => {
  const now = Math.min(CLOSEST, Math.ceil((globalThis.visualViewport?.scale ?? 1) - 0.1)) || 1;
  if (now === zoom) return;
  zoom = now;
  sharpen();
};

const hold = (long) => {
  until = Math.max(until, now() + long);
};

const HEARD = {
  wheel: () => {
    input = now();
  },
  touchmove: () => {
    input = now();
  },
  // A page also scrolls by itself, for example to follow a text that is being written. That is no reason to stop.
  scroll: () => {
    shifts++;
    const at = now();
    const rolls = at - scrolled < AFTER && at - input < GLIDE;
    if (pressed || rolls || at - input < AFTER * 1.5) {
      scrolled = at;
      hold(AFTER);
    }
  },
  resize: () => {
    shifts++;
  },
  pointerdown: ({ clientX: x, clientY: y, pointerType, target }) => {
    const toy = target?.closest?.(TOY);
    // A tap on nothing but the toy opens nothing.
    const opens = !toy || toy.hasAttribute('area') || !!toy.closest('a,button,[role=button],[role=link]');
    pressed = { x, y, toy, opens: opens && pointerType === 'touch', drags: false };
    if (pressed.opens) hold(TAP);
    addEventListener('pointermove', dragged, QUIETLY);
  },
  pointerup: () => {
    if (pressed?.opens) hold(globalThis.navigation ? ANSWER : LEAVE);
    release();
  },
  pointercancel: () => {
    input = now();
    release();
  },
  dragover: () => hold(AFTER),
  keydown: ({ key, target }) => {
    if (ROLLS.test(key) && !target?.closest?.(WRITES)) input = now();
  },
  input: () => {
    typed = now() + TYPING;
  },
  visibilitychange: () => wake(),
  pagehide: () => {
    away = true;
  },
  pageshow: () => {
    away = false;
    wake();
  },
};
const QUIETLY = { passive: true, capture: true };
const dragged = ({ clientX, clientY, buttons }) => {
  // Whoever lets go of a scroll bar tells nobody.
  if (!buttons) release();
  if (!pressed || pressed.toy) return;
  if (!pressed.drags && Math.hypot(clientX - pressed.x, clientY - pressed.y) < FAR) return;
  pressed.drags = true;
  hold(AFTER);
};
const release = () => {
  pressed = undefined;
  removeEventListener('pointermove', dragged, QUIETLY);
};
const leaving = ({ navigationType, hashChange }) => {
  if (navigationType !== 'replace' && !hashChange) hold(LEAVE);
};

let listens = false;
/**
 * Pays attention to the page, or stops doing so. `again` is called when a page comes back, `closer` when somebody zooms,
 * so that everybody needs another picture.
 */
export const attend = (on, again = wake, closer = sharpen) => {
  wake = again;
  sharpen = closer;
  if (on === listens || typeof addEventListener === 'undefined') return;
  listens = on;
  const change = on ? 'addEventListener' : 'removeEventListener';
  for (const [type, hear] of Object.entries(HEARD)) globalThis[change](type, hear, QUIETLY);
  globalThis.visualViewport?.[change]('resize', zooms, QUIETLY);
  if (on) zooms();
  globalThis.navigation?.[change]?.('navigate', leaving);
  if (!on) release();
};

/** Whether nobody can see this page. */
export const hidden = () => away || document.hidden;
/** For how many milliseconds avatars still have to hold still. */
export const rests = (at) => Math.max(0, until - at);
/** Whether somebody types: then they may move, but hardly. */
export const types = (at) => at < typed;
