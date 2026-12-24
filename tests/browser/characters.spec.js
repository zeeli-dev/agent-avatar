import { STATES } from '../../src/core/parts.js';
import { expect, test } from './fixtures.js';

// Every character in every state is really drawn: there is a figure in the middle, nothing touches the
// edge of the picture (it would be cut off), and it has more than a handful of shades: material, not plastic.
for (const state of STATES) {
  test(`every character is drawn ${state}`, async ({ lib }) => {
    test.setTimeout(240_000);
    const faults = await lib.evaluate(async (state) => {
      const { VARIANTS } = await import('/src/index.js');
      document.body.style.margin = '0';
      const all = VARIANTS.map((variant) => {
        const a = document.createElement('agent-avatar');
        for (const [k, v] of Object.entries({ variant, state, size: '64' })) a.setAttribute(k, v);
        return a;
      });
      document.body.replaceChildren(...all);
      const root = (a) => a.shadowRoot.firstElementChild;
      while (all.some((a) => !root(a).hasAttribute('data-drawn'))) await new Promise((r) => setTimeout(r, 50));
      return all.flatMap((a) => {
        const canvas = a.shadowRoot.querySelector('canvas');
        const { width: w, height: h } = canvas;
        const { data } = canvas.getContext('2d').getImageData(0, 0, w, h);
        const shades = new Set();
        let filled = 0;
        let edge = 0;
        for (let i = 0; i < w * h; i++) {
          if (data[i * 4 + 3] < 128) continue;
          filled++;
          shades.add((data[i * 4] >> 3) * 1024 + (data[i * 4 + 1] >> 3) * 32 + (data[i * 4 + 2] >> 3));
          const [x, y] = [i % w, Math.floor(i / w)];
          if (!x || !y || x === w - 1 || y === h - 1) edge++;
        }
        const share = filled / (w * h);
        const name = a.getAttribute('variant');
        return [
          share < 0.15 && `${name}: covers only ${Math.round(share * 100)}%`,
          edge > 0 && `${name}: cut off at the edge`,
          shades.size < 120 && `${name}: only ${shades.size} shades`,
        ].filter(Boolean);
      });
    }, state);
    expect(faults).toEqual([]);
  });
}
