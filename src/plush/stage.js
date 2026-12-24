// Draws every avatar on the page with one graphics context. A character is baked once into a block of
// distances; after that a picture costs one small rectangle, and only when something moved.
import { COLORS, rgb } from '../core/colors.js';
import { BAKE, DRAW, NOISE, NOISE_SIZE, VERTEX } from './shaders.js';
import { MOST_COLORS, pack } from './shapes.js';

/** The picture is this much wider than the avatar's box, so ears and fluff may stick out. */
const ROOM = 1.3;
// More than there are characters: a page that shows them all would otherwise bake everybody again and again.
const KEPT = 80;
const GRID = [72, 72, 60];
const COARSE = [44, 44, 36];
// What draws when there is no graphics chip.
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i;

let gl;
let slow = false;
let programs;
let making; // the programs while they compile
let beside; // the extension that says when they are done
let noise;
let blocks = new Map(); // character name -> { texture, packed }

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
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(program, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
  }
  return { program, at };
};

const block = (format, kind, type, [w, h, d], wrap, fill) => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.texImage3D(gl.TEXTURE_3D, 0, format, w, h, d, 0, kind, type, null);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, wrap);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.viewport(0, 0, w, h);
  gl.disable(gl.SCISSOR_TEST);
  for (let i = 0; i < d; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, i);
    gl.uniform1f(fill.uLayer, i);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(frame);
  return texture;
};

const start = () => {
  gl = null;
  if (typeof WebGL2RenderingContext === 'undefined') return;
  const canvas = document.createElement('canvas');
  const wanted = { antialias: false, depth: false, powerPreference: 'low-power' };
  const context = (quickly) => canvas.getContext('webgl2', { ...wanted, failIfMajorPerformanceCaveat: quickly });
  gl = context(true);
  if (!gl) {
    // No graphics chip: still a picture, drawn when something changes and not in between.
    slow = true;
    gl = context(false);
  }
  if (!gl) return;
  const about = gl.getExtension('WEBGL_debug_renderer_info');
  if (about && SOFTWARE.test(gl.getParameter(about.UNMASKED_RENDERER_WEBGL))) slow = true;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    programs = making = undefined;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    prepare();
    for (const again of onBack) again();
  });
  prepare();
};
const prepare = () => {
  blocks = new Map();
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
    gl = null;
    return;
  }
  beside = gl.getExtension('KHR_parallel_shader_compile');
  gl.bindVertexArray(gl.createVertexArray());
  making = [NOISE, BAKE, DRAW].map(begin);
};
const collect = () => {
  if (beside && making.some((program) => !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR))) return;
  const [clouds, bake, draw] = making.map(finish);
  making = undefined;
  programs = { bake, draw };
  gl.useProgram(clouds.program);
  noise = block(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, [NOISE_SIZE, NOISE_SIZE, NOISE_SIZE], gl.REPEAT, clouds.at);
};

const onBack = new Set();
/** Called when the graphics chip came back and every picture has to be drawn again. */
export const whenBack = (again) => onBack.add(again);

/** Whether plush can be drawn on this machine at all. */
export const able = () => {
  if (gl === undefined) start();
  return gl !== null;
};
/** Whether it can be drawn right now; the first moments of a page go to getting ready. */
export const ready = () => {
  if (able() && making) collect();
  return !!programs;
};
/** Whether there is a graphics chip, so pictures may move. */
export const quick = () => !slow;

const giveParts = (at, packed) => {
  gl.uniform1i(at.uCount, packed.count);
  gl.uniform4fv(at.uAt, packed.at);
  gl.uniform4fv(at.uSize, packed.size);
  gl.uniform4fv(at.uSpin, packed.spin);
  gl.uniform4fv(at.uMore, packed.more);
};

const baked = (character) => {
  const kept = blocks.get(character.name);
  if (kept) {
    blocks.delete(character.name);
    blocks.set(character.name, kept);
    return kept;
  }
  const packed = pack(character.parts);
  gl.useProgram(programs.bake.program);
  giveParts(programs.bake.at, packed);
  const grid = slow ? COARSE : GRID;
  gl.uniform3f(programs.bake.at.uGrid, ...grid);
  const made = { packed, texture: block(gl.RG16F, gl.RG, gl.HALF_FLOAT, grid, gl.CLAMP_TO_EDGE, programs.bake.at) };
  blocks.set(character.name, made);
  if (blocks.size > KEPT) {
    const [oldest, { texture }] = blocks.entries().next().value;
    gl.deleteTexture(texture);
    blocks.delete(oldest);
  }
  return made;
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

const turned = (x, y, z) => {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // Turn left or right, then nod, then tilt. Written column by column.
  const a = [cx, 0, -sx, 0, 1, 0, sx, 0, cx];
  const nod = [1, 0, 0, 0, cy, -sy, 0, sy, cy];
  const tilt = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
  const times = (m, n) => {
    const r = [];
    for (let c = 0; c < 3; c++)
      for (let w = 0; w < 3; w++) r.push(m[w] * n[c * 3] + m[3 + w] * n[c * 3 + 1] + m[6 + w] * n[c * 3 + 2]);
    return r;
  };
  return times(tilt, times(nod, a));
};

/**
 * Draws one avatar into its canvas. `pose` holds turn [x, y, tilt] in radians, lag [x, y, z], zoom and the
 * face (see face.js); `size` is the width of the avatar's box in device pixels.
 */
export const draw = (canvas, character, color, pose, size) => {
  if (!ready()) return;
  const wide = Math.max(1, Math.round(size * ROOM));
  // Small pictures are drawn larger and scaled down, which keeps eyes crisp and hair calm.
  const over = slow || size > 260 ? 1 : size < 90 ? 2 : 1.5;
  const px = Math.round(wide * over);
  const { packed, texture } = baked(character);
  if (gl.canvas.width < px || gl.canvas.height < px) {
    gl.canvas.width = Math.max(gl.canvas.width, px);
    gl.canvas.height = Math.max(gl.canvas.height, px);
  }
  const { program, at } = programs.draw;
  gl.useProgram(program);
  gl.viewport(0, 0, px, px);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, 0, px, px);
  gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_3D, noise);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(at.uBody, 0);
  gl.uniform1i(at.uNoise, 1);
  giveParts(at, packed);
  gl.uniform3fv(at.uInk, paint(packed.inks, color ?? character.color, character.accent));
  const reach = (60 * ROOM) / (pose.zoom ?? 1);
  gl.uniform2f(at.uTile, (2 * reach) / px, reach);
  gl.uniformMatrix3fv(at.uTurn, false, turned(...pose.turn));
  gl.uniform3f(at.uLag, ...pose.lag);
  gl.uniform1f(at.uHair, Math.max(1.15, Math.min(3.4, ((2 * reach) / wide) * 2.5)));
  for (const [name, values] of Object.entries(pose.face)) {
    if (values.length) gl.uniform4f(at[name], ...values);
    else gl.uniform1f(at[name], values);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (canvas.width !== wide) canvas.width = canvas.height = wide;
  const pen = canvas.getContext('2d');
  pen.clearRect(0, 0, wide, wide);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(gl.canvas, 0, gl.canvas.height - px, px, px, 0, 0, wide, wide);
};
