import { expect, smallChip, test } from './fixtures.js';

const HELLO = /laugh|wink|wow|wave|twirl/;
// Keeps every moment an avatar has from now on: a hello is over in a second.
const listen = (page, selector = 'agent-avatar') =>
  page.evaluate((selector) => {
    const a = document.querySelector(selector);
    const root = a.shadowRoot.firstElementChild;
    a.acts = [];
    new MutationObserver(() => root.dataset.act && a.acts.push(root.dataset.act)).observe(root, {
      attributes: true,
      attributeFilter: ['data-act'],
    });
  }, selector);
const acts = (page, selector = 'agent-avatar') =>
  page.evaluate((selector) => document.querySelector(selector).acts.join(' '), selector);

const mount = (page, attrs) =>
  page.evaluate((attrs) => {
    const a = document.createElement('agent-avatar');
    for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
    document.body.append(a);
    const root = a.shadowRoot.firstElementChild;
    return { s: root.dataset.s, label: root.getAttribute('aria-label'), width: getComputedStyle(a).width };
  }, attrs);

test('defaults to mochi, idle, 96px', async ({ lib }) => {
  expect(await mount(lib, {})).toEqual({ s: 'idle', label: 'Agent idle', width: '96px' });
});

test('invalid variant and state fall back', async ({ lib }) => {
  expect((await mount(lib, { variant: 'nope', state: 'nope' })).s).toBe('idle');
});

test('size: numbers are px, small numbers enable lite, removal resets', async ({ lib }) => {
  const r = await lib.evaluate(() => {
    const a = document.createElement('agent-avatar');
    document.body.append(a);
    const lite = () => a.shadowRoot.firstElementChild.hasAttribute('data-lite');
    const out = [];
    for (const size of ['48', '24', '24px', '2rem']) {
      a.setAttribute('size', size);
      out.push([size, getComputedStyle(a).width, lite()]);
    }
    a.removeAttribute('size');
    out.push(['removed', getComputedStyle(a).width, lite()]);
    return out;
  });
  expect(r).toEqual([
    ['48', '48px', false],
    ['24', '24px', true],
    ['24px', '24px', true],
    ['2rem', '32px', false],
    ['removed', '96px', false],
  ]);
});

test('a picture exactly as wide as a new canvas is square', async ({ lib }) => {
  const r = await lib.evaluate(async () => {
    const a = document.createElement('agent-avatar');
    a.setAttribute('size', '208');
    document.body.append(a);
    const canvas = a.shadowRoot.querySelector('canvas');
    const drawn = () => canvas.getContext('2d').getImageData(0, 0, 300, 150).data.some(Boolean);
    const end = performance.now() + 10_000;
    while (!drawn() && performance.now() < end) await new Promise(requestAnimationFrame);
    return [drawn(), canvas.width, canvas.height];
  });
  expect(r).toEqual([true, 300, 300]);
});

test('label attribute overrides and restores the accessible name', async ({ lib }) => {
  const r = await lib.evaluate(() => {
    const a = document.createElement('agent-avatar');
    a.setAttribute('label', 'Coder busy');
    document.body.append(a);
    const root = a.shadowRoot.firstElementChild;
    const custom = root.getAttribute('aria-label');
    a.removeAttribute('label');
    return [custom, root.getAttribute('aria-label'), root.getAttribute('role')];
  });
  expect(r).toEqual(['Coder busy', 'Agent idle', 'img']);
});

test('attributes set before connecting apply on connect, and after reconnecting', async ({ lib }) => {
  const r = await lib.evaluate(() => {
    const a = document.createElement('agent-avatar');
    a.setAttribute('variant', 'pip');
    a.setAttribute('state', 'working');
    const before = a.shadowRoot.childElementCount;
    document.body.append(a);
    const root = () => a.shadowRoot.firstElementChild;
    const connected = [!!root().querySelector('canvas'), root().dataset.s];
    a.remove();
    a.setAttribute('state', 'done');
    document.body.append(a);
    return [before, connected, root().dataset.s];
  });
  expect(r).toEqual([0, [true, 'working'], 'done']);
});

test('switching variant keeps state and the offscreen pause', async ({ lib }) => {
  await lib.evaluate(() => {
    const a = document.createElement('agent-avatar');
    a.id = 'far';
    a.setAttribute('state', 'done');
    a.style.cssText = 'position:absolute;top:5000px';
    document.body.append(a);
  });
  const root = (sel) =>
    lib.evaluate((sel) => document.getElementById('far').shadowRoot.firstElementChild[sel[0]](sel[1]), sel);
  await expect.poll(() => root(['hasAttribute', 'data-off'])).toBe(true);
  await lib.evaluate(() => document.getElementById('far').setAttribute('variant', 'boo'));
  expect(await root(['hasAttribute', 'data-off'])).toBe(true);
  expect(await root(['getAttribute', 'data-s'])).toBe('done');
  expect(await root(['hasAttribute', 'data-drawn'])).toBe(false);
});

test('reduced motion stops every animation', async ({ lib }) => {
  await lib.emulateMedia({ reducedMotion: 'reduce' });
  const running = await lib.evaluate(async () => {
    const a = document.createElement('agent-avatar');
    a.setAttribute('variant', 'rex');
    a.setAttribute('state', 'working');
    document.body.append(a);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [a.shadowRoot.getAnimations().length, a.shadowRoot.firstElementChild.hasAttribute('data-lite')];
  });
  expect(running).toEqual([0, true]);
});

test('color dresses everybody, and removing it brings the own colour back', async ({ lib }) => {
  const r = await lib.evaluate(async () => {
    const { COLORS } = await import('/src/index.js');
    const a = document.createElement('agent-avatar');
    a.setAttribute('variant', 'bloop');
    document.body.append(a);
    const main = () => getComputedStyle(a.shadowRoot.firstElementChild).getPropertyValue('--c2');
    const out = [main() === COLORS.aqua[1]];
    a.setAttribute('color', 'grape');
    out.push(main() === COLORS.grape[1]);
    a.setAttribute('color', 'nope');
    out.push(main() === COLORS.aqua[1]);
    a.setAttribute('color', 'sky');
    a.setAttribute('variant', 'hexi');
    out.push(main() === COLORS.sky[1]);
    return out;
  });
  expect(r).toEqual([true, true, true, true]);
});

test('badge="off" hides the badge and the z z', async ({ lib }) => {
  const shown = (attrs) =>
    lib.evaluate((attrs) => {
      const a = document.createElement('agent-avatar');
      for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
      document.body.append(a);
      return ['.b-done', '.zzz'].map((s) => {
        const one = a.shadowRoot.querySelector(s);
        return !!one && getComputedStyle(one).display !== 'none';
      });
    }, attrs);
  expect(await shown({ state: 'idle' })).toEqual([false, false]);
  expect(await shown({ state: 'done' })).toEqual([true, true]);
  expect(await shown({ state: 'done', badge: 'off' })).toEqual([false, false]);
  expect(await shown({ state: 'working', badge: 'off' })).toEqual([false, false]);
});

// Counts the moments one avatar has in a few seconds.
const moments = async (lib, attrs, style = '') => {
  await lib.evaluate(
    ({ attrs, style }) => {
      const a = document.createElement('agent-avatar');
      for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
      a.style.cssText += style;
      document.body.append(a);
    },
    { attrs, style },
  );
  await listen(lib);
  await lib.waitForTimeout(6000);
  return (await acts(lib)).split(' ').filter(Boolean).length;
};

test('an awake avatar has its moments, small ones too', async ({ lib }) => {
  await lib.evaluate(() => {
    // Left to chance it may only glance around for longer than a test waits.
    Math.random = () => 0.1;
    document.body.innerHTML = '<agent-avatar variant="bloop" size="24"></agent-avatar>';
  });
  await listen(lib);
  await expect.poll(() => acts(lib), { timeout: 20_000 }).toMatch(/blink|trick/);
});

test('a sleeping avatar does not', async ({ lib }) => {
  expect(await moments(lib, { variant: 'bloop', state: 'sleeping' })).toBe(0);
});

test('neither does one that is off screen', async ({ lib }) => {
  expect(await moments(lib, { variant: 'bloop' }, 'position:absolute;top:5000px')).toBe(0);
});

test('with reduced motion nothing blinks, and nobody hops', async ({ lib }) => {
  await lib.emulateMedia({ reducedMotion: 'reduce' });
  expect(await moments(lib, { variant: 'bloop' })).toBe(0);
  expect(
    await lib.evaluate(() => {
      const a = document.querySelector('agent-avatar');
      a.greet();
      return a.shadowRoot.firstElementChild.hasAttribute('data-act');
    }),
  ).toBe(false);
});

test('says hello when the pointer arrives, but lets a sleeper sleep', async ({ lib }) => {
  await lib.evaluate(() => {
    document.body.innerHTML =
      '<agent-avatar id="up" variant="bloop"></agent-avatar><agent-avatar id="down" variant="bean" state="sleeping"></agent-avatar>';
  });
  for (const id of ['#up', '#down']) await listen(lib, id);
  await lib.locator('#up').hover();
  await expect.poll(() => acts(lib, '#up')).toMatch(HELLO);
  await lib.locator('#down').hover();
  expect(await acts(lib, '#down')).toBe('');
});

test('area: hovering the card counts, and a new parent takes over', async ({ lib }) => {
  await lib.evaluate(() => {
    document.body.innerHTML = ['one', 'two']
      .map((id) => `<div class="card" id="${id}" style="height:100px;padding-left:300px;width:100px"></div>`)
      .join('');
    document.getElementById('one').innerHTML =
      '<agent-avatar area=".card" variant="hexi" state="error" size="60"></agent-avatar>';
  });
  const at = async (id) => {
    const box = await lib.locator(`#${id}`).boundingBox();
    await lib.mouse.move(box.x + 20, box.y + 40);
  };
  await listen(lib);
  await at('one');
  await expect.poll(() => acts(lib)).toMatch(HELLO);
  await lib.evaluate(() => document.getElementById('two').append(document.querySelector('agent-avatar')));
  // Once the hello is over, leaving the old card or coming back to it means nothing any more.
  await expect
    .poll(() => lib.evaluate(() => document.querySelector('agent-avatar').shadowRoot.firstElementChild.dataset.act))
    .toBeUndefined();
  await lib.evaluate(() => (document.querySelector('agent-avatar').acts.length = 0));
  await at('two');
  await expect.poll(() => acts(lib)).toMatch(HELLO);
});

test('without graphics there is a plain friend, and no error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => delete window.WebGL2RenderingContext);
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  expect(await page.evaluate(async () => (await import('/src/index.js')).getReady())).toBe(false);
  expect((await mount(page, { state: 'done' })).s).toBe('done');
  expect(
    await page.evaluate(() => {
      const root = document.querySelector('agent-avatar').shadowRoot.firstElementChild;
      return [root.hasAttribute('data-plain'), getComputedStyle(root.querySelector('.art')).backgroundImage !== 'none'];
    }),
  ).toEqual([true, true]);
  expect(errors).toEqual([]);
});

const painted = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('agent-avatar')].map((a) => {
      const canvas = a.shadowRoot.querySelector('.art');
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      return data.filter((v, i) => i % 4 === 3 && v > 200).length / (data.length / 4) > 0.15;
    }),
  );

// The pictures were too much for the graphics chip of many Android phones, which left the avatar empty.
test('the smallest graphics chip there is draws every size', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await smallChip(page);
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  await mount(page, { variant: 'bloop', size: '28' });
  await mount(page, { variant: 'rolo', size: '208' });
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('agent-avatar').length)).toBe(2);
  await expect.poll(() => painted(page), { timeout: 15_000 }).toEqual([true, true]);
  expect(await page.evaluate(() => Math.max(...asked))).toBeLessThanOrEqual(224);
  expect(errors).toEqual([]);
});

test('a graphics chip that draws but hands over nothing is read pixel by pixel', async ({ page }) => {
  await page.addInitScript(() => {
    const pen = CanvasRenderingContext2D.prototype;
    const { drawImage } = pen;
    pen.drawImage = function (image, ...rest) {
      if (!(image instanceof HTMLCanvasElement && image.getContext('webgl2'))) drawImage.call(this, image, ...rest);
    };
  });
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  await mount(page, { variant: 'bloop', size: '28' });
  await mount(page, { variant: 'rolo', size: '208' });
  await expect.poll(() => painted(page), { timeout: 15_000 }).toEqual([true, true]);
});

test('a graphics chip that is lost and stays away leaves a plain friend', async ({ page }) => {
  await page.addInitScript(() => {
    const make = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      const context = make.call(this, kind, ...rest);
      if (kind === 'webgl2') window.chip = context;
      return context;
    };
  });
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  await mount(page, { size: '48' });
  await expect.poll(() => painted(page), { timeout: 15_000 }).toEqual([true]);
  await page.evaluate(() => chip.getExtension('WEBGL_lose_context').loseContext());
  await page.waitForTimeout(1000);
  expect(await painted(page)).toEqual([true]);
  const plain = () =>
    page.evaluate(() => document.querySelector('agent-avatar').shadowRoot.firstElementChild.hasAttribute('data-plain'));
  expect(await plain()).toBe(false);
  await expect.poll(plain, { timeout: 8000 }).toBe(true);
});

test('a graphics chip that refuses the pictures leaves a plain friend', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const chip = WebGL2RenderingContext.prototype;
    const read = chip.getProgramParameter;
    chip.getProgramParameter = function (program, name) {
      return name === this.LINK_STATUS ? false : read.call(this, program, name);
    };
  });
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  await mount(page, {});
  const plain = (n) =>
    page.evaluate(
      (n) => document.querySelectorAll('agent-avatar')[n].shadowRoot.firstElementChild.hasAttribute('data-plain'),
      n,
    );
  await expect.poll(() => plain(0)).toBe(true);
  await mount(page, {});
  expect(await plain(1)).toBe(true);
  expect(errors).toEqual([]);
});

test('getReady tries every program before anybody is there, one a frame', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // A machine with a graphics chip, as far as the library can tell.
  await page.addInitScript(() => {
    const chip = WebGL2RenderingContext.prototype;
    const { getParameter } = chip;
    chip.getParameter = function (name) {
      return name === 37446 ? 'A graphics chip' : getParameter.call(this, name);
    };
    window.frame = 0;
    window.uses = new Map();
    const count = () => requestAnimationFrame(count, frame++);
    count();
    for (const how of ['drawArrays', 'drawElements']) {
      const draw = chip[how];
      chip[how] = function (...rest) {
        const program = this.getParameter(this.CURRENT_PROGRAM);
        if (!uses.has(program)) uses.set(program, frame);
        draw.apply(this, rest);
      };
    }
  });
  await page.goto('/tests/browser/blank.html');
  expect(await page.evaluate(async () => (await import('/src/index.js')).getReady())).toBe(true);
  const frames = await page.evaluate(() => [...uses.values()]);
  expect(frames).toHaveLength(3);
  expect(new Set(frames).size).toBe(3);
  await mount(page, { variant: 'rolo', size: '64' });
  await expect.poll(() => painted(page), { timeout: 15_000 }).toEqual([true]);
  expect(await page.evaluate(() => uses.size)).toBe(3);
  expect(errors).toEqual([]);
});

test('a page without an avatar never touches the graphics chip', async ({ page }) => {
  await page.addInitScript(() => {
    window.contexts = [];
    const make = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      contexts.push(kind);
      return make.call(this, kind, ...rest);
    };
  });
  await page.goto('/tests/browser/blank.html');
  await page.evaluate(() => import('/src/index.js'));
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => contexts)).toEqual([]);
  await page.evaluate(() => document.body.append(document.createElement('agent-avatar')));
  await expect.poll(() => page.evaluate(() => contexts)).toContain('webgl2');
});

test('a lost graphics chip comes back with every picture', async ({ lib }) => {
  const drawn = await lib.evaluate(async () => {
    const make = HTMLCanvasElement.prototype.getContext;
    let gl;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      const context = make.call(this, kind, ...rest);
      if (kind === 'webgl2' && context) gl = context;
      return context;
    };
    document.body.innerHTML = '<agent-avatar variant="bloop" size="48"></agent-avatar>';
    const root = document.querySelector('agent-avatar').shadowRoot.firstElementChild;
    const drawn = async () => {
      while (!root.hasAttribute('data-drawn')) await new Promise((r) => setTimeout(r, 20));
    };
    await drawn();
    const { loseContext, restoreContext } = gl.getExtension('WEBGL_lose_context');
    const lose = gl.getExtension('WEBGL_lose_context');
    loseContext.call(lose);
    await new Promise((r) => setTimeout(r, 100));
    root.removeAttribute('data-drawn');
    restoreContext.call(lose);
    await drawn();
    return true;
  });
  expect(drawn).toBe(true);
});

test('says hello in a different way each time', async ({ lib }) => {
  const seen = await lib.evaluate(async () => {
    document.body.innerHTML = '<agent-avatar variant="bloop"></agent-avatar>'.repeat(12);
    await new Promise((r) => requestAnimationFrame(r));
    return [...document.querySelectorAll('agent-avatar')].map((a) => {
      a.greet();
      return a.shadowRoot.firstElementChild.dataset.act;
    });
  });
  for (const [i, act] of seen.entries()) if (i) expect(act).not.toBe(seen[i - 1]);
});

// Follows the picture for a while: how often it was drawn, and whether CSS ever moved it.
const film = (page, attrs, seconds = 2) =>
  page.evaluate(
    async ({ attrs, seconds }) => {
      document.body.innerHTML = '';
      const all = attrs.map((one) => {
        const a = document.createElement('agent-avatar');
        for (const [k, v] of Object.entries(one)) a.setAttribute(k, v);
        document.body.append(a);
        return a;
      });
      const root = (a) => a.shadowRoot.firstElementChild;
      while (all.some((a) => !root(a).hasAttribute('data-drawn'))) await new Promise((r) => setTimeout(r, 20));
      await new Promise((r) => setTimeout(r, 2500));
      let drawn = 0;
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...rest) {
        drawn++;
        return draw.apply(this, rest);
      };
      await new Promise((r) => setTimeout(r, seconds * 1000));
      const art = all[0].shadowRoot.querySelector('.art');
      return { drawn: drawn / seconds, moved: art.getAnimations().length, transform: getComputedStyle(art).transform };
    },
    { attrs, seconds },
  );

test('everything moves in the scene: CSS never touches the picture', async ({ lib }) => {
  const { drawn, ...css } = await film(lib, [{ variant: 'teddy', state: 'working' }]);
  expect(css).toEqual({ moved: 0, transform: 'none' });
  // At work it takes 30 pictures a second. Without a graphics chip, as in CI, only a glance takes one.
  expect(drawn).toBeLessThan(45);
});

test('asleep in a list nobody is drawn again', async ({ lib }) => {
  expect((await film(lib, [{ variant: 'teddy', state: 'sleeping' }])).drawn).toBe(0);
});

test('reaching its card with the keyboard says hello too', async ({ lib }) => {
  await lib.evaluate(() => {
    document.body.innerHTML = '<button><agent-avatar area="button" variant="bloop"></agent-avatar></button>';
  });
  await listen(lib);
  await lib.keyboard.press('Tab');
  // Where the processor draws, the first picture can take longer than a poll waits.
  await expect.poll(() => acts(lib), { timeout: 20_000 }).toMatch(HELLO);
});
