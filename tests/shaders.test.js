// What every graphics chip can build. On Windows a vertex shader that picks a number out of a vector by a counted
// place ends the graphics process as soon as the net's packed numbers come in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as shaders from '../src/plush/shaders.js';

// Only what places the net is built again; what colours it is built once.
const PROGRAMS = Object.entries(shaders)
  .filter(([, value]) => typeof value === 'string' && value.includes('gl_Position'))
  .map(([name, source]) => [name, source.replace(/\/\/.*/g, '')]);

// Names that stand for a row of vectors, not for one: `vec4 uInk[21]`.
const rows = (source) => new Set([...source.matchAll(/(\w+)\[\d+\]\s*[;,=]/g)].map(([, name]) => name));

test('no vertex shader counts inside a vector', () => {
  assert.ok(PROGRAMS.length > 1);
  for (const [name, source] of PROGRAMS) {
    const known = rows(source);
    const counted = [...source.matchAll(/(\w+)\[(?!\d+\])[^\]]+\]/g)].filter(([, of]) => !known.has(of));
    assert.deepEqual(
      counted.map(([found]) => found),
      [],
      name,
    );
  }
});
