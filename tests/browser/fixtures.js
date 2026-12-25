import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';

// Blank page with the library loaded and console errors collected.
export const test = base.extend({
  lib: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/tests/browser/blank.html');
    await page.waitForFunction(() => customElements.get('agent-avatar'));
    await use(page);
    expect(errors).toEqual([]);
  },
});

/**
 * Makes the page's graphics chip as small as WebGL 2 lets one be, as many Android phones are: 224 numbers of
 * four for a program, and four colours at once. A program that asks for more does not link there.
 */
export const smallChip = (page) =>
  page.addInitScript(() => {
    const chip = WebGL2RenderingContext.prototype;
    const { linkProgram, getProgramParameter, drawBuffers } = chip;
    const refused = new WeakSet();
    window.asked = [];
    chip.linkProgram = function (program) {
      linkProgram.call(this, program);
      const rows = { [this.FLOAT_MAT3]: 3, [this.FLOAT_MAT4x3]: 4 };
      const count = getProgramParameter.call(this, program, this.ACTIVE_UNIFORMS);
      const loose = Array.from({ length: count }, (_, i) => i).filter(
        (i) => this.getActiveUniforms(program, [i], this.UNIFORM_BLOCK_INDEX)[0] < 0,
      );
      const slots = loose
        .map((i) => this.getActiveUniform(program, i))
        .reduce((sum, { type, size }) => sum + size * (rows[type] ?? 1), 0);
      asked.push(slots);
      // What a vertex brings along has places of its own, 16 of them; colours have four.
      const source = this.getAttachedShaders(program)
        .filter((shader) => this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER)
        .map((shader) => this.getShaderSource(shader))
        .join();
      if (slots > 224 || /location\s*=\s*[4-9]/.test(source)) refused.add(program);
    };
    chip.getProgramParameter = function (program, name) {
      return name === this.LINK_STATUS && refused.has(program) ? false : getProgramParameter.call(this, program, name);
    };
    chip.drawBuffers = function (buffers) {
      if (buffers.length > 4) throw new Error(`${buffers.length} colours at once, this chip has 4`);
      drawBuffers.call(this, buffers);
    };
  });
/** Puts painter.js in the place of the graphics chip, and counts questions about the layout. */
export const painted = async (page) => {
  const path = fileURLToPath(new URL('./painter.js', import.meta.url));
  await page.route('**/src/plush/stage.js', (route) => route.fulfill({ path }));
  await page.addInitScript(() => {
    window.asked = 0;
    const { getBoundingClientRect } = Element.prototype;
    Element.prototype.getBoundingClientRect = function () {
      asked++;
      return getBoundingClientRect.call(this);
    };
    const { get } = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      get() {
        asked++;
        return get.call(this);
      },
    });
  });
};
export { expect };
