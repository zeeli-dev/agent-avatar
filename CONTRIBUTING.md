# Contributing

Thanks for helping. Bug fixes, performance work and new characters are all welcome.

## Setup

Requires Node 22+ and pnpm (the version is pinned in `package.json`; `corepack enable` picks it up).

```sh
pnpm install
pnpm exec playwright install chromium   # once, for browser tests
pnpm dev                                # docs and playground at http://localhost:4173/docs/
```

There is no build step. The docs page imports `src/` directly, so a reload shows every change.

## Checks

| Command             | What it does                                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`         | Biome lint and format check                                                                                                            |
| `pnpm format`       | Apply Biome fixes and formatting                                                                                                       |
| `pnpm typecheck`    | Type tests in `tests/types` (valid usage compiles, invalid usage must fail)                                                            |
| `pnpm test`         | Registry checks for every character, plus an import without a DOM                                                                      |
| `pnpm size`         | Gzipped size of `src/` against the budget                                                                                              |
| `pnpm test:browser` | Playwright: element behavior, every character in every state, and the docs page                                                        |
| `pnpm check`        | All of the above. CI runs the same steps.                                                                                              |
| `pnpm media`        | Regenerate the README GIFs, set strips, colours and the social preview (needs ffmpeg; add names such as `set-reef.png` for only those) |
| `pnpm icons`        | Regenerate the favicons from Bloop                                                                                                     |
| `pnpm build:site`   | Assemble the docs site into `dist/`                                                                                                    |
| `pnpm deploy:site`  | Build and deploy the docs to https://avatars.zeeli.dev (Cloudflare Workers static assets)                                              |

## Project layout

```
src/
  index.js            entry: exports and registers <agent-avatar>
  index.d.ts          public types, including the React JSX element
  element.js          the custom element
  core/colors.js      the palette: twelve colours, each light, main and deep
  core/life.js        one avatar: its time, its face, where it looks, what it wants of its body
  core/loop.js        the one loop of the page: who has their turn, who is drawn first
  core/pace.js        how much this machine can give, measured, and what goes first when that is little
  core/page.js        what the page is busy with: scrolling, dragging, a tap, typing, being left
  core/moments.js     when somebody blinks or glances unasked, and who waits for whom in a crowd
  core/album.js       last pictures of those who left, for when they come back
  core/acting.js      what the body does in every state and moment
  core/parts.js       badges and sparkles
  core/styles.js      shared CSS: badges, sparkles, lite mode
  plush/shapes.js     the parts a character is sewn from, and their materials
  plush/face.js       the expression of every state and moment
  plush/plush.js      what a character file imports
  plush/rig.js        finds the limbs among the parts, and their joints
  plush/motion.js     the springs: weight, jumps, dents, limbs that hang
  plush/mesh.js       sews: turns the parts into a net of triangles, with the hair and the light in its knots, and plants the hairs
  plush/sewing.js     who sews: workers, or the page a slice at a time
  plush/nets.js       the nets on the graphics chip: a light one first, then one for the size of the picture
  plush/shaders.js    the programs: one draws a net, one the hairs on it, one the floor with the shadow
  plush/shade.js      where the shadow of a pose falls
  plush/clock.js      how long the graphics chip took for the last pictures
  plush/stage.js      the one graphics context every avatar shares
  characters/         one file per character, plus index.js (the registry)
docs/                 docs site: index.html, app.js, styles.css, favicons, 404 page, _headers
tests/                node:test suites, type tests, Playwright specs
scripts/              dev server, size budget, site build, README media and favicons
wrangler.jsonc        docs site deployment (Cloudflare Workers static assets)
```

## Sewing a character

A character is data: a short list of soft parts, each with a material, and a place for the face. No drawing, no images, no engine work.

1. Copy the file in `src/characters/` that is closest to your idea. `fuzz.js` is a good first read.
2. Import it in `src/characters/index.js` and add it to the list.
3. Add the name to `AvatarVariant` in `src/index.d.ts` and to the `variant` row of the README API table.
4. Look at it (see below), and look again.
5. Run `pnpm check`, then `pnpm media` to regenerate the README images.

```js
import { ball, limb, plush } from '../plush/plush.js';

export default plush({
  name: 'fuzz',
  title: 'Fuzz',
  set: 'monsters',
  description: 'One eye, a lot of fluff, and it sees every typo.',
  color: 'grape', // its own colour, from the palette
  accent: 'honey', // its second colour: from the palette, or '#rrggbb'
  motion: 'hop', // how it is stuffed, see Motion below
  face: { y: 52, one: true, size: 1.7, eyes: 'pop', mouth: 82, smile: 'fang' },
  parts: [
    ball([60, 60, 0], [36, 38, 33], { fur: 13 }),
    limb([44, 27, 0], [34, 12, 0], 2.6, 2.6, { mat: 'felt', pair: true }),
    ball([44, 104, 10], [11, 6, 13], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
```

Add `resting: 'float'` for somebody who never touches the ground.

### Space

The box is 120 units: x to the right, **y down**, z towards you. The middle of the body is near (60, 62, 0) and feet end around y = 106. Keep everything, hair included, inside x 2 to 118, y 4 to 112 and z -45 to 45; the browser tests fail when something is cut off.

Heads turn, so bodies are deep: 26 to 36 units from the middle to the front. A flat cut-out looks wrong as soon as somebody hovers it.

### Parts

| Part                                   | What it is                                                              |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `ball(at, r)`                          | A ball or an egg. `r` is one number or `[x, y, z]`                      |
| `limb(a, b, r, end)`                   | A soft tube from `a` to `b`, `r` wide at the start and `end` at the end |
| `box(at, half, round)`                 | A cushion: half sizes and how round the corners are                     |
| `drum(at, [top, bottom, half], round)` | A cup, a cone or a drum                                                 |
| `ring(at, wide, thick)`                | A ring facing you                                                       |
| `star(at, r, depth, points, dent)`     | A puffy star or flower                                                  |
| `heart(at, r, depth)`                  | A puffy heart                                                           |

Every part takes the same options as its last argument:

| Option  | Meaning                                                                                                                                                                                   |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `c`     | `'c'` the character's colour (the default), `'d'` its second colour, a palette name, or `'#rrggbb'`                                                                                       |
| `mat`   | `fur` (the default), `wool`, `felt`, `knit` or `smooth`                                                                                                                                   |
| `fur`   | How long the hairs are, in units                                                                                                                                                          |
| `k`     | How softly it melts into the parts before it: 0.5 to 1.5 for things sewn on, 4 to 8 for limbs that grow out of the body                                                                   |
| `spin`  | `[x, y, z]` in degrees                                                                                                                                                                    |
| `pair`  | `true` sews a second one, mirrored left to right                                                                                                                                          |
| `paint` | `true` adds no shape and only colours the surface inside it: a belly, spots, stripes. `soft` makes its edge that many units wide                                                          |
| `cut`   | `true` carves the part away, for a bite or a hole                                                                                                                                         |
| `as`    | Which limb it belongs to: `arm`, `ear`, `wing`, `tail`, `foot`, `hang` (the end of a scarf), `rotor`, or `body` for what must not move. A word after a dash keeps two apart: `'arm-back'` |

Limbs are found by themselves: whatever sticks out far enough hangs on a joint where it leaves the body. Use `as` only when that goes wrong, or to keep a thing and the hand that holds it together. There can be eight limbs.

Order matters: a part melts into, paints or cuts only what comes before it.

The limits: 40 parts (a pair counts twice) and 10 colours (`c` and `d` count). Most characters need 6 to 20 parts. Parts thinner than 2 units vanish.

### Materials

Materials are what makes it a toy. Everybody shows some texture; mix two or three.

- **fur**: 3 to 14 units long. The longer it is, the more it hides, so keep long fur away from small details, and off parts with tight corners: there it gets thin at the edge.
- **wool**: curly fleece, about 3 to 6 units.
- **felt**: short and dense. Feet, leaves, ears, icing.
- **knit**: rows of stitches. Scarves, hats, and things that are hard in real life, such as a television.
- **smooth**: only for tiny accents, such as a nose. `pnpm test` fails a character that is mostly smooth, because it looks like plastic.

Use `c` for the body so that `color` dresses it, `d` for the second colour, and fixed colours only for what must stay: a green leaf, a wooden stick, white teeth.

### Face

`face` says where the eyes and the mouth are. The six expressions, the blink and the gaze come by themselves.

| Key      | Meaning                                                                    | Default                  |
| -------- | -------------------------------------------------------------------------- | ------------------------ |
| `x`, `y` | The middle between the eyes, and their height                              | 60, 52                   |
| `gap`    | From the middle to each eye                                                | 16                       |
| `size`   | How big the eyes are                                                       | 1                        |
| `eyes`   | `dot`, `pop` (with white around the pupil) or `led` (glowing, for screens) | `dot`                    |
| `one`    | `true` for a single eye                                                    |                          |
| `mouth`  | Its height, or `false` for none                                            | `y` + 13                 |
| `smile`  | `smile`, `cat` or `fang`                                                   | `smile`                  |
| `cheeks` | `false` for none, or a `#rrggbb`                                           | `true`                   |
| `brow`   | `false` for none                                                           | `true`                   |
| `ink`    | The colour of the lines, `#rrggbb`                                         | dark, or light for `led` |

The face is laid on whatever is in front at that place. Make sure the surface there is smooth, faces forward and is wider than the eyes, so they stay on it when the head turns. Hair makes room for the eyes and the mouth by itself.

Big eyes, set fairly low and wide, on one big simple shape with tiny limbs: that reads at 16px and looks kind at any size.

### Motion

`motion` says how somebody is stuffed. All the rest, every state and every moment, comes from that.

| `motion`  | How it moves                              | Good for                 |
| --------- | ----------------------------------------- | ------------------------ |
| `hop`     | Light on its feet                         | Most of them             |
| `waddle`  | From one foot to the other                | Penguins, ducks, bears   |
| `heavy`   | Slow, low jumps, hard to stop             | Turtles, melons, chests  |
| `rock`    | Rolls over its round bottom               | Balls and eggs           |
| `wobble`  | Shakes for a while                        | Jelly and pudding        |
| `float`   | Hangs in the air                          | Ghosts, planets, clouds  |
| `flutter` | Beats its wings when it works             | Bats, bees, butterflies  |
| `stiff`   | Quick, with small stops, and hardly dents | Everything with a screen |

The rules, for new characters and for new acting:

1. **Nothing moves the finished picture.** No CSS on the figure. A movement that is not in the scene looks like paper.
2. **Say what it wants, not where it is.** `core/acting.js` gives aims; the springs in `plush/motion.js` get there, late and a little too far. Never write a curve that ends in a pose.
3. **It hardly squashes.** Stuffing gives 7% at most. Everything else is weight: it sinks onto its feet, leans forward, shifts to one side.
4. **Hard things stay whole.** Eyes, noses, buttons and screens ride on the soft body. They never bend, and no hair grows over them.
5. **Every movement has a cause and an order.** Down before up. Eyes, head, body. The body, then the arms, then the tip of the scarf.
6. **One settle.** It swings back once and is still.
7. **Calm is the default.** In a list of thirty nobody fidgets. Below 33px somebody idle only blinks.
8. **It has a back.** It twirls, so put something there.

### Time and pace

- Time passes in ticks of a 60th of a second (`TICK` in `plush/motion.js`), all of them, however rarely somebody is drawn. Never cap a time step and never count pictures: `tests/time.test.js` plays every state and moment at 60, 20 and 5 pictures a second and wants the same result.
- What a tick needs is written into lists that are there already. A new list in every tick is garbage hundreds of times a second.
- Nothing asks the page for its layout, except `Life.locate`, a few times a second and never while the page scrolls.
- `tests/browser/painter.js` stands in for the graphics chip and is as slow as a test says. Use it for everything that is about when something is drawn, not what it looks like.

### Looking at it

Run `pnpm dev`, pick the character in the playground and check:

- **Turned.** Move the pointer to every side of the big one, and press it. Nothing may float, poke through or slide off.
- **All the way round.** Wait for a twirl, or call `greet()` until it comes. The back is part of the toy.
- **All six states.** Closed eyes and the open mouth need room too.
- **Small.** 16px and 28px, in the dark and the light theme. You should know who it is by its outline.
- **Other colours.** `cloud`, `honey` and `indigo` find most mistakes.

Then ask whether somebody would want to have this toy. One detail that only this character has, such as a curl, a patch or a tiny scarf, does more than ten small parts.

## Commits and releases

- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `perf:`, `docs:`, `chore:`).
- Add a line to `CHANGELOG.md` under **Unreleased**.
- Maintainers release by bumping `version` in `package.json`, moving the changelog entries under the new version, and pushing a `vX.Y.Z` tag. The release workflow runs every check, publishes to npm with provenance and creates the GitHub release.

By contributing you agree to the [Code of Conduct](CODE_OF_CONDUCT.md) and to licensing your work under the [MIT License](LICENSE).
