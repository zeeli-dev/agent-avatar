// Knows what the graphics chip is at, and how long it takes over pictures. A timer of its own tells that to the
// microsecond where there is one; else a fence behind everything that was sent off says when it is done.
// Safari stops the page until everything drawn so far is on its way, for every fence. There nobody asks: how long turns
// take and how late frames are has to do.
const DEAR = 0.3; // milliseconds a fence may cost,
const TRIES = 8; // on average of so many
const MOST = 8; // answers of the timer that may be on their way

/** `asks` says that somebody has to know when a picture is done, whatever that costs. */
export const clockOf = (gl, asks) => {
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  let exact = !!timer && gl.getQuery(timer.TIME_ELAPSED_EXT, timer.QUERY_COUNTER_BITS_EXT) > 0;
  let waiting = []; // questions to the timer, and how many pictures each is about
  let asked = false; // whether one is being asked right now
  let last; // what was sent off last: its fence, when that was, how long after it was last seen at it, how many pictures
  let sum = { chip: 0, pictures: 0 };
  let fences = 0; // how many there were, and what they cost
  let cost = 0;
  let blind = false; // whether they cost too much

  const count = (chip, pictures) => {
    sum = { chip: sum.chip + chip, pictures: sum.pictures + pictures };
  };
  /** Before pictures are drawn. */
  const begin = () => {
    asked = exact && waiting.length < MOST;
    if (!asked) {
      // A timer that never answers is none.
      exact = false;
      return;
    }
    const question = gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT, question);
    waiting.push({ question });
  };
  /** Sends off everything asked for so far, with so many pictures in it: none for what only happens once. */
  const send = (pictures = 0) => {
    if (asked) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      waiting.at(-1).pictures = pictures;
      asked = false;
    }
    if (last) gl.deleteSync(last.fence);
    last = undefined;
    if (!blind) {
      const from = performance.now();
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      const at = performance.now();
      last = { fence, pictures, at, looked: 0 };
      if (pictures) {
        cost += at - from;
        blind = !asks && !exact && ++fences >= TRIES && cost / fences > DEAR;
      }
    }
    gl.flush();
  };
  /** Whether the graphics chip is still at it. */
  const busy = () => {
    if (!last) return false;
    const { fence, pictures, at, looked } = last;
    if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) {
      last.looked = performance.now() - at;
      return true;
    }
    gl.deleteSync(fence);
    last = undefined;
    // It was done at some time since the last look, and the one before that is what is known: from one frame to the
    // next is a long time, and a chip that needs one millisecond must not be taken for one that needs sixteen.
    if (!exact && pictures) count(looked, pictures);
    return false;
  };
  /** How many milliseconds the chip was at pictures since this was last asked, and how many: nothing if unknown. */
  const spent = () => {
    if (waiting.length && gl.getParameter(timer.GPU_DISJOINT_EXT)) {
      // Something came in between: no answer that is on its way means anything.
      for (const { question } of waiting) gl.deleteQuery(question);
      waiting = [];
    }
    while (waiting.length && gl.getQueryParameter(waiting[0].question, gl.QUERY_RESULT_AVAILABLE)) {
      const { question, pictures } = waiting.shift();
      count(gl.getQueryParameter(question, gl.QUERY_RESULT) / 1e6, pictures);
      gl.deleteQuery(question);
    }
    const told = sum;
    sum = { chip: 0, pictures: 0 };
    return told.pictures ? told : undefined;
  };
  return { begin, send, busy, spent };
};
