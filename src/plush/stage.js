// Draws every avatar on the page with one graphics context. A character is sewn once into a net of triangles (nets.js);
// after that a picture costs one small rectangle, and only when something moved.

import { COLORS, rgb } from '../core/colors.js';
import { clockOf } from './clock.js';
import { floorOf, netOf, partsOf, wardrobe } from './nets.js';
import { getHelp } from './sewing.js';
import { standsAt } from './shade.js';
import { DARK, FLOOR, LISTS, NET, NOISE, NOISE_SIZE, NUMBERS, TOY, VERTEX } from './shaders.js';
import { MOST_PARTS } from './shapes.js';

/** The picture is this much wider than the avatar's box, so there is room to hop and to throw up arms. */
export const ROOM = 1.44;
const HAIRLESS = 96; // below this many pixels nobody can tell a hair
// What draws when there is no graphics chip.
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i;

const PATIENCE = 4000; // how long a lost graphics chip may stay away, in milliseconds

let gl;
let waiting;
let slow = false;
let patient = false; // whether pictures are fetched only once they are done
let owed = []; // those pictures
let clock; // what the graphics chip is at

let programs;
let making; // the programs while they compile
let beside; // the extension that says when they are done
let firsts = []; // what is slow the first time: one a frame, before any picture
let noise;
let floors; // the nets of the floor, a light one for small pictures
let nets; // those of everybody who was sewn
let shared; // the numbers of all pictures of a frame
let aligned; // the step between two pictures in there
let bigger; // how much bigger pictures are drawn than they are shown

// Compiling takes a moment, so it happens beside the page: `begin` starts it and `finish` collects it.
const begin = ([vertex, fragment]) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
};
const finish = (program) => {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(program).map((shader) => gl.getShaderInfoLog(shader));
    throw new Error(`agent-avatar: ${logs.join(' ') || gl.getProgramInfoLog(program)}`);
  }
  return { program, layer: gl.getUniformLocation(program, 'uLayer') };
};

// The block of random things, layer by layer.
const makeNoise = () => {
  const { program, layer } = programs.clouds;
  gl.useProgram(program);
  gl.bindVertexArray(floors[0].net);
  noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, noise);
  gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.viewport(0, 0, NOISE_SIZE, NOISE_SIZE);
  gl.disable(gl.SCISSOR_TEST);
  for (let i = 0; i < NOISE_SIZE; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, noise, 0, i);
    gl.uniform1f(layer, i);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(frame);
  gl.generateMipmap(gl.TEXTURE_3D);
};

const start = () => {
  gl = null;
  if (typeof WebGL2RenderingContext === 'undefined') return;
  const canvas = document.createElement('canvas');
  const wanted = { antialias: true, depth: true, powerPreference: 'low-power' };
  gl = canvas.getContext('webgl2', { ...wanted, failIfMajorPerformanceCaveat: true });
  if (!gl) {
    // No graphics chip: a still picture that stays on the canvas until it is fetched.
    slow = patient = true;
    gl = canvas.getContext('webgl2', { ...wanted, preserveDrawingBuffer: true });
  }
  if (!gl) return;
  const about = gl.getExtension('WEBGL_debug_renderer_info');
  if (about && SOFTWARE.test(gl.getParameter(about.UNMASKED_RENDERER_WEBGL))) slow = true;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    programs = making = undefined;
    waiting = setTimeout(giveUp, PATIENCE, new Error('agent-avatar: the graphics chip did not come back'));
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(waiting);
    if (!gl) return;
    prepare();
    for (const again of onBack) again();
  });
  prepare();
};
const prepare = () => {
  owed = [];
  clock = clockOf(gl);
  beside = gl.getExtension('KHR_parallel_shader_compile');
  floors = [28, 40].map((across) => floorOf(gl, across));
  nets = wardrobe(gl, sharpen);
  shared = gl.createBuffer();
  const step = gl.getParameter(gl.UNIFORM_BUFFER_OFFSET_ALIGNMENT);
  aligned = Math.ceil((LINES * 16) / step) * step;
  // Edges are smooth because every pixel is asked in a few places. Where a chip does not do that, pictures are bigger.
  bigger = gl.getParameter(gl.SAMPLES) > 1 ? 1 : 2;
  gl.frontFace(gl.CW);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (!slow) compile();
};
const compile = () => {
  getHelp();
  making = [
    [VERTEX, NOISE],
    [FLOOR, DARK],
    [NET, TOY],
  ].map(begin);
};
const collect = () => {
  if (beside && making.some((program) => !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR))) return;
  const [clouds, dark, toy] = making.map(finish);
  making = undefined;
  programs = { clouds, dark, toy };
  for (const { program } of [dark, toy])
    gl.uniformBlockBinding(program, gl.getUniformBlockIndex(program, 'Picture'), 0);
  // A program is only really made when it draws for the first time, so each draws nothing once.
  gl.uniformBlockBinding(toy.program, gl.getUniformBlockIndex(toy.program, 'Parts'), 1);
  const parts = partsOf(gl, new Float32Array(LISTS * MOST_PARTS * 4));
  const nothing = { parts, net: netOf(gl, new Uint8Array(120), new Uint16Array([0, 1, 2])).net, many: 3, under: 0 };
  const try_ = (draws) => () => {
    gl.bindBuffer(gl.UNIFORM_BUFFER, shared);
    gl.bufferData(gl.UNIFORM_BUFFER, aligned, gl.STREAM_DRAW);
    bindNoise();
    place({ x: 0, y: 0, px: 1 }, 0);
    draws();
  };
  firsts = [makeNoise, try_(() => drawFloor(floors[0])), try_(() => drawToy(nothing, false))];
};

// Whoever was drawn from a light net is drawn anew once there is a finer one; those that come together, together.
const SHORT = 60;
let sharpens = false;
const sharpen = () => {
  if (sharpens) return;
  sharpens = true;
  setTimeout(() => {
    sharpens = false;
    for (const again of onBack) again();
  }, SHORT);
};

const onBack = new Set();
const onGone = new Set();
/** Called when every picture has to be drawn again: the graphics chip came back, or there are finer nets. */
export const whenBack = (again) => onBack.add(again);

/** Called when this graphics chip cannot draw them after all. */
export const whenGone = (goodbye) => onGone.add(goodbye);

const giveUp = (why) => {
  console.warn(why);
  gl = null;
  programs = making = undefined;
  for (const goodbye of onGone) goodbye();
};

/** Whether plush can be drawn on this machine at all. */
export const able = () => {
  if (gl === undefined) start();
  return gl !== null;
};
/** Whether the graphics chip is still at it; without one, pictures are handed over once they are done. */
export const busy = () => {
  if (!gl || clock.busy()) return !!gl;
  const jobs = owed;
  owed = [];
  if (jobs.length) handOver(jobs);
  else if (proof) look();
  return false;
};
/**
 * How many milliseconds the graphics chip was at pictures since this was last asked, and how many those were. Nothing
 * while that is not known: an answer may come a frame or two after its pictures.
 */
export const spent = () => (gl ? clock.spent() : undefined);
/** Whether it can be drawn right now; the first moments of a page go to getting ready. */
export const ready = () => {
  if (!able() || busy() || gl.isContextLost()) return false;
  if (!programs && !making) compile();
  // The helpers can sew while the programs compile.
  if (making || firsts.length) nets.hurry();
  if (making) {
    try {
      collect();
    } catch (error) {
      giveUp(error);
    }
  } else if (firsts.length) {
    // Sent off at once, or all of it would happen with the first picture.
    firsts.shift()();
    clock.send();
  }
  return !!programs && !firsts.length && !busy();
};
let soon;
/** Gets everything ready, a step a frame, and says whether pictures can move here. */
export const getReady = () => {
  soon ??= new Promise((done) => {
    const look = () => {
      if (!able() || slow) done(false);
      else if (ready()) done(true);
      else requestAnimationFrame(look);
    };
    look();
  });
  return soon;
};
/** Whether there is a graphics chip, so pictures may move. */
export const quick = () => !slow;

/** Whether somebody is sewn already, so that a picture costs only itself. Whoever is not is sewn as soon as there is time. */
export const known = (character) => nets.has(character);
/** Gets on with sewing somebody for a few milliseconds. Returns whether that is done. */
export const meet = (character) => nets.meet(character);

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Light, main and deep of any colour; the deep one is richer, never just darker.
const rampOf = (ink) => {
  if (COLORS[ink]) return COLORS[ink].map(rgb);
  const main = rgb(ink);
  const mean = (main[0] + main[1] + main[2]) / 3;
  return [blend(main, [1, 1, 1], 0.42), main, main.map((v) => Math.max(0, (v + (v - mean) * 0.45) * 0.64))];
};
const paint = (inks, own, second) =>
  inks.flatMap((ink) => rampOf(ink === 'c' ? own : ink === 'd' ? second : ink).flat());

// Where each list of numbers begins in the buffer, counted in lines of four.
let LINES = 0;
const PLACES = Object.fromEntries(
  NUMBERS.map(([name, many, wide]) => {
    const place = [LINES * 4, wide];
    LINES += many;
    return [name, place];
  }),
);
/** Writes the numbers of one picture, whatever of them the programs know. */
const write = (all, from, numbers) => {
  for (const name in numbers) {
    const place = PLACES[name];
    if (!place) continue;
    const [at, wide] = place;
    const list = numbers[name];
    for (let i = 0; i < list.length; i++) all[from + at + Math.floor(i / wide) * 4 + (i % wide)] = list[i];
  }
};

/** Finds every picture its own place on the shared canvas, in rows. */
const lay = (jobs) => {
  let [x, y, row, wide] = [0, 0, 0, 0];
  for (const job of jobs) {
    job.wide = Math.max(1, Math.round(job.size * ROOM));
    job.px = job.wide * bigger;
    if (x && x + job.px > 2048) [x, y, row] = [0, y + row, 0];
    [job.x, job.y] = [x, y];
    x += job.px;
    [row, wide] = [Math.max(row, job.px), Math.max(wide, x)];
  }
  return [wide, y + row];
};
// How closely the eye looks through the hair, at every level: in how many steps at most, and how much longer they are.
const CARE = [
  [24, 1],
  [14, 1.7],
  [9, 2.6],
];
const SMALL = 150; // below this one step sees as much as two
/** Whether hairs show at all, and the care for them. */
const careFor = (size, level) => {
  const [most, longer] = CARE[level];
  if (size < SMALL) return [size < HAIRLESS || level ? 0 : 1, most / 2, longer * 2];
  return [1, most, longer];
};
const numbersOf = ({ character, color, pose, size, wide, px, level = 0 }, { inks, shapes }) => {
  const reach = (60 * ROOM) / pose.zoom;
  const unit = (2 * reach) / wide;
  return {
    ...pose,
    uMore: [(2 * reach) / px, reach, Math.max(1.15, Math.min(3.4, unit * 2.5)), pose.uHards],
    uFine: [...careFor(size, level), bigger > 1 ? 1 : 0.5],
    uInk: paint(inks, color ?? character.color, character.accent),
    uShape: shapes.flatMap((shape) => standsAt(shape, pose)),
    uGirth: shapes.flatMap(({ girth }) => girth),
  };
};
const bindNoise = () => {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, noise);
};
/** Turns to the place of one picture, and to its numbers. */
const place = ({ x, y, px }, i) => {
  gl.enable(gl.SCISSOR_TEST);
  gl.viewport(x, y, px, px);
  gl.scissor(x, y, px, px);
  gl.bindBufferRange(gl.UNIFORM_BUFFER, 0, shared, i * aligned, LINES * 16);
};
const drawFloor = ({ net, across, many }) => {
  for (const what of [gl.DEPTH_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.CULL_FACE]) gl.disable(what);
  gl.enable(gl.BLEND);
  gl.useProgram(programs.dark.program);
  gl.uniform1f(programs.dark.layer, across);
  gl.bindVertexArray(net);
  gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_SHORT, 0);
};
const drawToy = ({ net, many, under, parts }, turned) => {
  for (const what of [gl.DEPTH_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.CULL_FACE]) gl.enable(what);
  gl.useProgram(programs.toy.program);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, parts);
  gl.bindVertexArray(net);
  // Hair is seen through, so what is behind comes first: the net is there twice, once in each order.
  gl.uniform1f(programs.toy.layer, 1);
  gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_SHORT, turned ? many * 2 : 0);
  // And the skin around corners, where the eye may find its way between two coats.
  gl.uniform1f(programs.toy.layer, 0);
  if (under) gl.drawElements(gl.TRIANGLES, under, gl.UNSIGNED_SHORT, many * 4);
};

// Some Android drivers draw but hand the page an empty picture. The first one tells, looked at very small and only
// once the chip is done with it, so nobody waits. If it is empty, pixels are read back, which is slower; and without
// any pixels nothing can be drawn at all.
let handsOver; // whether the page gets what the graphics chip drew; unknown until the first picture
let proof; // the first picture, very small
const prove = ({ x, y, px }) => {
  proof = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d');
  proof.drawImage(gl.canvas, x, gl.canvas.height - y - px, px, px, 0, 0, 8, 8);
};
const look = () => {
  handsOver = proof.getImageData(0, 0, 8, 8).data.some((v) => v);
  proof = undefined;
  if (handsOver) return;
  slow = true;
  for (const again of onBack) again();
};
const pixels = ({ x, y, px }) => {
  const all = new Uint8Array(px * px * 4);
  gl.readPixels(x, y, px, px, gl.RGBA, gl.UNSIGNED_BYTE, all);
  return all;
};
/** What a job drew: the picture, and where in it. */
const pictureOf = (job) => {
  const { x, y, px } = job;
  if (handsOver !== false) return [gl.canvas, x, gl.canvas.height - y - px];
  const all = pixels(job);
  if (!all.some((v) => v)) giveUp(new Error('agent-avatar: this graphics chip draws nothing'));
  const page = Object.assign(document.createElement('canvas'), { width: px, height: px });
  const image = new ImageData(px, px);
  // Upside down, and see-through colours are darker there.
  for (let i = 0; i < all.length; i += 4) {
    const to = i + (px - 1 - 2 * Math.floor(i / 4 / px)) * px * 4;
    const a = all[i + 3];
    for (let c = 0; c < 3; c++) image.data[to + c] = a && (all[i + c] * 255) / a;
    image.data[to + 3] = a;
  }
  page.getContext('2d').putImageData(image, 0, 0);
  return [page, 0, 0];
};

// The shared canvas is as big as it has to be: all of it is cleared and handed over, whatever is on it. It grows at
// once and shrinks when it has been too big for a while.
const ROUGHLY = 64;
const WHILE = 12;
let roomy = 0; // for how many batches it was too big
const fit = (w, h) => {
  const { canvas } = gl;
  const [wide, high] = [w, h].map((v) => Math.ceil(v / ROUGHLY) * ROUGHLY);
  roomy = wide * high * 2 < canvas.width * canvas.height ? roomy + 1 : 0;
  if (canvas.width >= wide && canvas.height >= high && roomy < WHILE) return;
  const grows = roomy < WHILE;
  canvas.width = grows ? Math.max(wide, canvas.width) : wide;
  canvas.height = grows ? Math.max(high, canvas.height) : high;
  roomy = 0;
};

/**
 * Draws some avatars, each into one canvas or more. A job is { canvases, character, color, pose, size }: `pose` holds
 * the numbers of motion.js and face.js by name and the zoom, `size` the width of the avatar's box in device pixels,
 * `level` how fine it is: 0 the best, 2 what a small phone can do.
 */
export const draw = (jobs) => {
  if (!ready() || !jobs.length) return;
  fit(...lay(jobs));
  const all = new Float32Array((jobs.length * aligned) / 4);
  for (const [i, job] of jobs.entries()) {
    job.net = nets.get(job.character, job.size);
    write(all, (i * aligned) / 4, numbersOf(job, job.net));
  }
  gl.bindBuffer(gl.UNIFORM_BUFFER, shared);
  gl.bufferData(gl.UNIFORM_BUFFER, all, gl.STREAM_DRAW);
  bindNoise();
  clock.begin();
  gl.disable(gl.SCISSOR_TEST);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  for (const [i, job] of jobs.entries()) {
    place(job, i);
    drawFloor(floors[job.size < HAIRLESS ? 0 : 1]);
    drawToy(job.net, job.pose.uTurn[8] < 0);
  }
  clock.send(jobs.length);
  if (patient) owed = jobs;
  else handOver(jobs);
};
const handOver = (jobs) => {
  // Lost while it drew: what the page shows stays.
  if (gl.isContextLost()) return;
  if (handsOver === undefined) prove(jobs[0]);
  for (const job of jobs) {
    const { canvases, wide, px } = job;
    const [picture, x, y] = pictureOf(job);
    if (!gl) return;
    for (const canvas of canvases) {
      // Both: a new canvas is 300 by 150, so for a picture 300 wide the width alone looks right already.
      if (canvas.width !== wide || canvas.height !== wide) canvas.width = canvas.height = wide;
      const pen = canvas.getContext('2d');
      pen.clearRect(0, 0, wide, wide);
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(picture, x, y, px, px, 0, 0, wide, wide);
    }
  }
};
