// Draws every avatar on the page with one graphics context. A character is baked once into a block of
// distances; after that a picture costs one small rectangle, and only when something moved.
import { COLORS, rgb } from '../core/colors.js';
import { rigFor } from './rig.js';
import { BAKE, DRAW, LISTS, NOISE, NOISE_SIZE, SMALL, VERTEX } from './shaders.js';
import { MOST_COLORS, MOST_PARTS, pack } from './shapes.js';

/** The picture is this much wider than the avatar's box, so there is room to hop and to throw up arms. */
export const ROOM = 1.44;
// More than there are characters: a page that shows them all would otherwise bake everybody again and again.
const KEPT = 80;
const GRID = [72, 72, 60];
const LIMBS = [60, 60, 50];
const NEAR = [40, 40, 34];
// The same without a graphics chip.
const COARSE = { GRID: [44, 44, 36], LIMBS: [36, 36, 30], NEAR: [28, 28, 24] };
const BLOCKS = ['uNoise', 'uBody', 'uLimbsA', 'uLimbsB', 'uNear', 'uFar'];
const HAIRLESS = 96; // below this many pixels nobody can tell a hair
// What draws when there is no graphics chip.
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i;

// How vectors are handed to the shader: WebGL's own numbers for float, vec2, vec3 and vec4.
const SENDS = { 5126: 'uniform1fv', 35664: 'uniform2fv', 35665: 'uniform3fv', 35666: 'uniform4fv' };

const PATIENCE = 4000; // how long a lost graphics chip may stay away, in milliseconds

let gl;
let waiting;
let slow = false;
let patient = false; // whether pictures are fetched only when they are done, so that the page never waits
let owed; // what the graphics chip is not done with yet, with the fence behind it
// Who the programs are tried on.
const NOBODY = { name: '', color: 'indigo', accent: 'indigo' };

let programs;
let making; // the programs while they compile
let beside; // the extension that says when they are done
let firsts = []; // what a graphics chip does slowly the first time; one of them a frame, before any picture
let noise;
let blocks = new Map(); // character name -> { packed, parts, textures }

// Compiling takes a moment, so it happens beside the page: `begin` starts it and `finish` collects it.
const begin = (fragment) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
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
  const at = {};
  const kinds = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name, type } = gl.getActiveUniform(program, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
    kinds[name.replace('[0]', '')] = type;
  }
  return { program, at, kinds };
};

// Makes blocks of the same size in one go, layer by layer. `kept` tells the program which ones.
const blocksOf = (kinds, [w, h, d], wrap, fill, kept = 0) => {
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  const textures = kinds.map(([format, kind, type]) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texImage3D(gl.TEXTURE_3D, 0, format, w, h, d, 0, kind, type, null);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, wrap);
    return texture;
  });
  const slots = textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i);
  gl.drawBuffers(slots);
  gl.viewport(0, 0, w, h);
  gl.disable(gl.SCISSOR_TEST);
  gl.uniform3f(fill.uGrid ?? null, w, h, d);
  gl.uniform1i(fill.uKept ?? null, kept);
  for (let i = 0; i < d; i++) {
    for (const [n, slot] of slots.entries()) gl.framebufferTextureLayer(gl.FRAMEBUFFER, slot, textures[n], 0, i);
    gl.uniform1f(fill.uLayer, i);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(frame);
  return textures;
};

const start = () => {
  gl = null;
  if (typeof WebGL2RenderingContext === 'undefined') return;
  const canvas = document.createElement('canvas');
  const wanted = { antialias: false, depth: false, powerPreference: 'low-power' };
  gl = canvas.getContext('webgl2', { ...wanted, failIfMajorPerformanceCaveat: true });
  if (!gl) {
    // No graphics chip: still a picture, drawn when something changes and not in between. It stays on the canvas
    // until it is fetched.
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
  blocks = new Map();
  firsts = [];
  owed = undefined;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
    gl = null;
    return;
  }
  beside = gl.getExtension('KHR_parallel_shader_compile');
  gl.bindVertexArray(gl.createVertexArray());
  if (!slow) compile();
};
// Without a graphics chip there is one program for all sizes, and none before there is somebody to draw.
const compile = () => {
  making = [NOISE, BAKE, DRAW, ...(slow ? [] : [SMALL])].map(begin);
};
const collect = () => {
  if (beside && making.some((program) => !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR))) return;
  const [clouds, blocky, large, small = large] = making.map(finish);
  making = undefined;
  programs = { bake: blocky, large, small };
  for (const { program, at } of [large, small]) {
    gl.useProgram(program);
    for (const [i, name] of BLOCKS.entries()) gl.uniform1i(at[name], i);
  }
  const makeNoise = () => {
    gl.useProgram(clouds.program);
    [noise] = blocksOf(
      [[gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]],
      [NOISE_SIZE, NOISE_SIZE, NOISE_SIZE],
      gl.REPEAT,
      clouds.at,
    );
  };
  // Every program is finished only by its first use, however small, and the whole page waits for that.
  const dot = (size) => () => drawOne({ character: NOBODY, pose: { zoom: 1 }, size, wide: 1, px: 1, x: 0, y: 0 });
  const bakeNobody = () => bake(NOBODY.name, pack([]), { limbs: [], of: [], reach: [] });
  // Without a graphics chip the pictures themselves are the wait.
  if (slow) makeNoise();
  else firsts = [makeNoise, bakeNobody, dot(HAIRLESS), dot(1), () => forget(NOBODY.name)];
};

const onBack = new Set();
const onGone = new Set();
/** Called when the graphics chip came back and every picture has to be drawn again. */
export const whenBack = (again) => onBack.add(again);

/** Called when this graphics chip cannot draw them after all. */
export const whenGone = (goodbye) => onGone.add(goodbye);

const giveUp = (why) => {
  console.warn(why);
  gl = null;
  programs = making = owed = undefined;
  for (const goodbye of onGone) goodbye();
};

/** Whether plush can be drawn on this machine at all. */
export const able = () => {
  if (gl === undefined) start();
  return gl !== null;
};
/** Sends off everything asked for so far. `jobs` are the pictures in it, for when it is done. */
const send = (jobs) => {
  owed = { jobs, fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) };
  gl.flush();
};
/** Whether the graphics chip is still at it. Hands the pictures over once they are done. */
export const busy = () => {
  if (!owed) return false;
  if (gl.getSyncParameter(owed.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
  const { jobs, fence } = owed;
  owed = undefined;
  gl.deleteSync(fence);
  if (jobs.length) handOver(jobs);
  return false;
};
/** Whether it can be drawn right now; the first moments of a page go to getting ready. */
export const ready = () => {
  if (!able() || busy() || gl.isContextLost()) return false;
  if (!programs && !making) compile();
  if (making) {
    try {
      collect();
    } catch (error) {
      giveUp(error);
    }
  } else if (firsts.length) {
    // Sent off at once: what waits in line would all happen together with the first picture.
    firsts.shift()();
    send([]);
  }
  return !!programs && !firsts.length && !owed;
};
let soon;
/**
 * Gets everything ready before there is anybody to draw, a step a frame, and says whether pictures can move here.
 * A page asks for this while nothing on it moves: the first use of a program holds up the whole page.
 */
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

/** A character's parts, on the graphics chip. */
const partsOf = (packed, { of, reach }) => {
  const limb = of.flatMap((limb, i) => [limb, reach[i] ** 2, 0, 0]);
  const all = new Float32Array(LISTS.length * MOST_PARTS * 4);
  for (const [i, list] of [packed.at, packed.size, packed.spin, packed.more, limb].entries()) {
    all.set(list, i * MOST_PARTS * 4);
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.UNIFORM_BUFFER, buffer);
  gl.bufferData(gl.UNIFORM_BUFFER, all, gl.STATIC_DRAW);
  return buffer;
};
const giveParts = (at, { packed, parts }) => {
  gl.uniform1i(at.uCount, packed.count);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, parts);
};

const forget = (name) => {
  const { parts, textures } = blocks.get(name);
  gl.deleteBuffer(parts);
  for (const texture of textures) gl.deleteTexture(texture);
  blocks.delete(name);
};
const bake = (name, packed, rig) => {
  const { at } = programs.bake;
  gl.useProgram(programs.bake.program);
  const parts = partsOf(packed, rig);
  giveParts(at, { packed, parts });
  const each = (number) =>
    Array.from({ length: 8 }, (_, slot) => rig.limbs.find((limb) => limb.slot === slot)).flatMap((limb) =>
      limb ? number(limb) : [0, 0, 0, 1],
    );
  gl.uniform4fv(
    at.uRoot,
    each(({ root, long }) => [...root, long]),
  );
  gl.uniform4fv(
    at.uWay,
    each(({ way }) => [...way, 0]),
  );
  const edge = gl.CLAMP_TO_EDGE;
  const skin = [gl.RG16F, gl.RG, gl.HALF_FLOAT];
  const weight = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const fine = slow ? COARSE : { GRID, LIMBS, NEAR };
  const textures = [
    ...blocksOf([skin], fine.GRID, edge, at),
    ...blocksOf([skin, skin], fine.LIMBS, edge, at, 1),
    ...blocksOf([weight, weight], fine.NEAR, edge, at, 2),
  ];
  const made = { packed, parts, textures };
  blocks.set(name, made);
  if (blocks.size > KEPT) forget(blocks.keys().next().value);
  return made;
};
/** Whether somebody's blocks are there already, so that a picture costs only itself. */
export const known = ({ name }) => blocks.has(name);
const baked = (character) => {
  const { name } = character;
  const kept = blocks.get(name);
  if (!kept) return bake(name, pack(character.parts), rigFor(character));
  blocks.delete(name);
  blocks.set(name, kept);
  return kept;
};

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Light, main and deep of any colour; the deep one is richer, never just darker.
const rampOf = (ink) => {
  if (COLORS[ink]) return COLORS[ink].map(rgb);
  const main = rgb(ink);
  const mean = (main[0] + main[1] + main[2]) / 3;
  return [blend(main, [1, 1, 1], 0.42), main, main.map((v) => Math.max(0, (v + (v - mean) * 0.45) * 0.64))];
};
const paint = (inks, own, second) => {
  const all = new Float32Array(MOST_COLORS * 9);
  for (const [i, ink] of inks.entries()) all.set(rampOf(ink === 'c' ? own : ink === 'd' ? second : ink).flat(), i * 9);
  return all;
};

/** Hands over numbers, however many of what the shader asks for. */
const give = ({ at, kinds }, name, v) => {
  if (!at[name]) return;
  if (kinds[name] === gl.INT) gl.uniform1i(at[name], v);
  else if (kinds[name] === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at[name], false, v);
  else if (kinds[name] === gl.FLOAT_MAT4x3) gl.uniformMatrix4x3fv(at[name], false, v);
  else if (v.length) gl[SENDS[kinds[name]]](at[name], v);
};

// Small pictures are drawn larger and scaled down, which keeps eyes crisp and hair calm. One of many in a fast
// movement (`brisk`) makes do with less: nobody can count hairs that fly past.
const sharper = ({ size, brisk }) => {
  if (slow || size > 260) return 1;
  return (size < 90 ? 2 : 1.5) * (brisk ? 0.76 : 1);
};
/** Finds every picture its own place on the shared canvas, in rows. */
const lay = (jobs) => {
  let [x, y, row, wide] = [0, 0, 0, 0];
  for (const job of jobs) {
    job.wide = Math.max(1, Math.round(job.size * ROOM));
    job.px = Math.round(job.wide * sharper(job));
    if (x && x + job.px > 2048) [x, y, row] = [0, y + row, 0];
    [job.x, job.y] = [x, y];
    x += job.px;
    [row, wide] = [Math.max(row, job.px), Math.max(wide, x)];
  }
  return [wide, y + row];
};
const drawOne = ({ character, color, pose, size, wide, px, x, y }) => {
  const who = baked(character);
  const { packed, textures } = who;
  const how = size < HAIRLESS ? programs.small : programs.large;
  const { at } = how;
  gl.useProgram(how.program);
  gl.enable(gl.SCISSOR_TEST);
  gl.viewport(x, y, px, px);
  gl.scissor(x, y, px, px);
  for (const [i, texture] of [noise, ...textures].entries()) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_3D, texture);
  }
  gl.activeTexture(gl.TEXTURE0);
  giveParts(at, who);
  gl.uniform3fv(at.uInk, paint(packed.inks, color ?? character.color, character.accent));
  const { zoom, ...numbers } = pose;
  const reach = (60 * ROOM) / zoom;
  gl.uniform4f(at.uTile, (2 * reach) / px, reach, x, y);
  gl.uniform1f(at.uHair, Math.max(1.15, Math.min(3.4, ((2 * reach) / wide) * 2.5)));
  for (const [name, values] of Object.entries(numbers)) give(how, name, values);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

// Some Android drivers draw but hand the page an empty picture. The first one tells, looked at very small: then
// pixels are read back, which is slower. Without any pixels nothing can be drawn at all.
let handsOver; // whether the page gets what the graphics chip drew; unknown until the first picture
const look = ({ x, y, px }) => {
  const small = Object.assign(document.createElement('canvas'), { width: 8, height: 8 });
  const pen = small.getContext('2d');
  pen.drawImage(gl.canvas, x, gl.canvas.height - y - px, px, px, 0, 0, 8, 8);
  handsOver = pen.getImageData(0, 0, 8, 8).data.some((v) => v);
  if (handsOver) return;
  slow = true;
  if (!pixels({ x, y, px }).some((v) => v)) giveUp(new Error('agent-avatar: this graphics chip draws nothing'));
};
const pixels = ({ x, y, px }) => {
  const all = new Uint8Array(px * px * 4);
  gl.readPixels(x, y, px, px, gl.RGBA, gl.UNSIGNED_BYTE, all);
  return all;
};
/** What a job drew: the picture, and where in it. */
const pictureOf = (job) => {
  const { x, y, px } = job;
  if (handsOver) return [gl.canvas, x, gl.canvas.height - y - px];
  const all = pixels(job);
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

/**
 * Draws some avatars, each into one canvas or more. A job is { canvases, character, color, pose, size }: `pose` holds
 * the numbers of motion.js and face.js by name and the zoom, `size` the width of the avatar's box in device pixels,
 * `brisk` says that it moves fast.
 */
export const draw = (jobs) => {
  if (!ready() || !jobs.length) return;
  const [w, h] = lay(jobs);
  if (gl.canvas.width < w) gl.canvas.width = w;
  if (gl.canvas.height < h) gl.canvas.height = h;
  gl.disable(gl.BLEND);
  for (const job of jobs) drawOne(job);
  if (!patient) {
    handOver(jobs);
    return;
  }
  send(jobs);
};
const handOver = (jobs) => {
  // Lost while it drew: what the page shows stays.
  if (gl.isContextLost()) return;
  if (handsOver === undefined) look(jobs[0]);
  if (!gl) return;
  for (const job of jobs) {
    const { canvases, wide, px } = job;
    const [picture, x, y] = pictureOf(job);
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
