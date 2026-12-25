<div align="center">

# Agent Avatar

**Plush avatars for AI agents, drawn live in 3D.** One zero-dependency web component, 74 characters, six states, twelve colours. By [Zeeli](https://zeeli.dev).

[![CI](https://github.com/zeeli-dev/agent-avatar/actions/workflows/ci.yml/badge.svg)](https://github.com/zeeli-dev/agent-avatar/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/agent-avatar?color=f45120)](https://www.npmjs.com/package/agent-avatar)
[![gzip size](https://img.shields.io/badge/gzip-108%20kB-6cb17b)](scripts/size.mjs)
[![license](https://img.shields.io/badge/license-MIT-94999f)](LICENSE)

[Docs and playground](https://avatars.zeeli.dev) · [Characters](#characters) · [Colours](#colours) · [API](#api) · [Contributing](CONTRIBUTING.md)

<img src="docs/assets/hero.gif" alt="Twelve plush toys turning their heads to follow the pointer" width="100%" />

</div>

## Why

Agent tools show a lot of status: this sub-agent is thinking, that one needs approval, another just finished. Agent Avatar turns that status into a small soft toy that blinks, looks around, types while it works, leans over and waves for your attention, jumps when it is done and dozes off when it is paused. It reads at 16px in a sidebar, and at 200px it shows its fur.

- **One tag, any framework.** A native custom element: plain HTML, React 19, Vue, Svelte, Solid, Angular.
- **Real 3D, real materials.** Fur, wool, felt and knit, drawn live with WebGL2. Hover one and its eyes, then its head, then its body turn to you.
- **It weighs something.** Press it and your finger leaves a dent, right there, while the rest of it leans away. It crouches before it jumps, its arms and ears arrive late, and when it twirls you see its back.
- **Twelve colours.** Every character can wear any of them.
- **Zero dependencies, 108 kB gzipped** for all 74 characters. No images or models to load.
- **Made for lists of agents.** All avatars share one graphics context, draw only as many pictures as a movement needs, take turns when many move at once, and stop when they scroll out of view.
- **Accessible.** Each avatar has an accessible label, and `prefers-reduced-motion` turns it into a still picture: only its face changes with the state. It does not follow, turn or blink.
- **Typed.** TypeScript types, including the React JSX element.

## Install

```sh
pnpm add agent-avatar    # or npm i / yarn add / bun add
```

## Usage

Import the package once. That registers `<agent-avatar>`.

```html
<script type="module">
  import 'agent-avatar';
</script>

<agent-avatar variant="bloop" state="working" size="40"></agent-avatar>
```

### React 19

```tsx
import 'agent-avatar';

export function AgentRow({ agent }) {
  return (
    <agent-avatar variant={agent.avatar} state={agent.status} size={28} label={`${agent.name} is ${agent.status}`} />
  );
}
```

### Without a bundler

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/agent-avatar/src/index.js"></script>
```

## States

<img src="docs/assets/states.gif" alt="Bloop, Axo, Telly and Fuzz in each of the six states" width="100%" />

| State       | Look                                                                     | Use it for              |
| ----------- | ------------------------------------------------------------------------ | ----------------------- |
| `idle`      | Blinks, breathes, turns a little there and back, looks around            | Waiting for work        |
| `working`   | Blue typing dots, eyes on the work, hands typing, now and then a thought | Running a task          |
| `attention` | Orange `!` badge, wide eyes, leans over and waves, waits, asks again     | Needs input or approval |
| `done`      | Green check badge, laughs, jumps, sparkles                               | Finished                |
| `sleeping`  | Eyes closed, sunk into itself, z z                                       | Paused or switched off  |
| `error`     | Red cross badge, worried, hangs its arms and sighs                       | Failed                  |

Badges cross-fade when the state changes. To follow your own theme, set `--agent-avatar-<state>-a`, `-b` and `-glow` on the element or any parent.

## Characters

The states look alike on everybody, so you learn them once; what they are and how they move at work differs. Try them all in the [playground](https://avatars.zeeli.dev/#playground).

### Jellies

<img src="docs/assets/set-jellies.png" alt="Bloop, Bean, Dewy, Starla, Petal, Lovey, Hexi and Squish" width="100%" />

### Fruit bowl

<img src="docs/assets/set-fruit.png" alt="Berry, Peachy, Zesty, Melon, Piney and Avo" width="100%" />

### Sweet shop

<img src="docs/assets/set-sweets.png" alt="Dona, Scoop, Cuppy, Maca, Flan and Popsi" width="100%" />

### Little bots

<img src="docs/assets/set-bots.png" alt="Telly, Gumbo, Tama, Rolo, Beat and Whirl" width="100%" />

### Reef

<img src="docs/assets/set-reef.png" alt="Puffy, Luma, Axo, Pinch, Wally and Shelly" width="100%" />

### Tiny monsters

<img src="docs/assets/set-monsters.png" alt="Fuzz, Moss, Yeti, Batsy, Impy and Loot" width="100%" />

### Sky

<img src="docs/assets/set-sky.png" alt="Sunny, Luna, Zoomy, Ringo, Iris and Terra" width="100%" />

### Garden

<img src="docs/assets/set-garden.png" alt="Prickle, Shroom, Helio, Dotty, Flutter and Sprout" width="100%" />

### Old friends

<img src="docs/assets/set-characters.png" alt="Mochi the rice cake, Byte the robot, Orbit the planet, Teddy the bear, Pip the penguin and Kero the frog" width="100%" />

### Party crew

<img src="docs/assets/set-party.png" alt="Boo the ghost, Neko the cat, Rex the dino, Boba the bubble tea, Octo the octopus and Buzz the bee" width="100%" />

### Wild bunch

<img src="docs/assets/set-wild.png" alt="Nimbus the cloud, Toasty the toaster, Quack the rubber duck, Zorp the alien, Turbo the rocket snail and Ember the baby dragon" width="100%" />

### Edgy crew

<img src="docs/assets/set-edgy.png" alt="Smokey the raccoon, Pugsy the pug, Spike the hedgehog, Glitch the hacker, Tagz the spray can and Chomp the shark" width="100%" />

## Colours

<img src="docs/assets/colors.png" alt="Bloop in all twelve colours" width="100%" />

`color` dresses any character in another colour of the palette: `cherry` `tangerine` `honey` `lime` `clover` `aqua` `sky` `indigo` `grape` `bubblegum` `cocoa` `cloud`. Leave it out and the character wears its own. The second colour and small fixed details, such as a green leaf, stay as they are.

```html
<agent-avatar variant="squish" color="grape"></agent-avatar>
```

## API

### Attributes

| Attribute | Values                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Default             |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `variant` | `bloop` `bean` `dewy` `starla` `petal` `lovey` `hexi` `squish` · `berry` `peachy` `zesty` `melon` `piney` `avo` · `dona` `scoop` `cuppy` `maca` `flan` `popsi` · `telly` `gumbo` `tama` `rolo` `beat` `whirl` · `puffy` `luma` `axo` `pinch` `wally` `shelly` · `fuzz` `moss` `yeti` `batsy` `impy` `loot` · `sunny` `luna` `zoomy` `ringo` `iris` `terra` · `prickle` `shroom` `helio` `dotty` `flutter` `sprout` · `mochi` `byte` `orbit` `teddy` `pip` `kero` · `boo` `neko` `rex` `boba` `octo` `buzz` · `nimbus` `toasty` `quack` `zorp` `turbo` `ember` · `smokey` `pugsy` `spike` `glitch` `tagz` `chomp` | `mochi`             |
| `state`   | `idle` · `working` · `attention` · `done` · `sleeping` · `error`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `idle`              |
| `color`   | One of the twelve [colours](#colours)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | The character's own |
| `badge`   | `off` hides the corner badge, for pages that show the state themselves                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `on`                |
| `watch`   | Present or not. Follows the pointer wherever it is on the page, and sways a little all the time. For one or a few big avatars, not a list                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Not set             |
| `area`    | Selector of an ancestor, such as `button` or `.card`. Hovering or pressing it counts as hovering the avatar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | The avatar          |
| `size`    | Number in px, or any CSS length. Numbers of 32 or less turn on lite mode.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `96px`              |
| `label`   | Accessible label                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `Agent <state>`     |

Style the host like any inline-block element. `--size` sets the size from CSS.

### Exports

```js
import { AgentAvatar, CHARACTERS, COLORS, SETS, STATES, VARIANTS } from 'agent-avatar';

VARIANTS; // ['bloop', 'bean', ...]
CHARACTERS.rex.title; // 'Rex'; also set and description
CHARACTERS.bloop.color; // 'aqua', what it wears by itself; accent is its second colour
SETS; // [{ id: 'jellies', title: 'Jellies' }, ...]
COLORS.sky; // ['#c0eaff', '#41b3ff', '#146fe6']: light, main and deep

document.querySelector('agent-avatar').greet(); // says hello, as when the pointer arrives
```

Importing in Node or during SSR is safe. The element only renders in the browser. React JSX types come from `@types/react`, an optional peer dependency.

## Performance

- All avatars on a page share one WebGL2 context. Each shows its picture on a small canvas of its own.
- A character is sewn once, in the background, as a net of triangles: a light one for the first picture, then a finer one for its size. Every other avatar of the same character reuses it. The sewing is done by up to four workers from a `blob:` address; under a security policy without `worker-src blob:` the page sews by itself, a little at a time, and nothing needs to change.
- A picture is drawn only when something moved far enough to be seen: up to every frame of a 60 Hz screen, 30 a second for what hardly moves, and 15 for avatars of 32px or less at rest. In a small list, and among eight or more, small idle avatars stand still between two moments, and the moments take turns.
- Movement always runs at real speed. A slow machine gets fewer and simpler pictures, never slow motion.
- The page goes first. While somebody scrolls, drags something or taps something open, avatars hold still, and they go on softly afterwards. While somebody types they move at a low rate. In a closed part of the page, off screen, in a hidden tab and on a page that is being left nothing is drawn.
- How much they take follows what it really costs: the time of the graphics chip and of the page's own thread, and how the page's frames do. Under pressure pictures get simpler first, then everybody gets half as many, evenly, then small idle ones stand still. If only the page's own thread is short of time, there are fewer pictures and they stay as fine. Android phones start a little lower and earn more.
- Whoever is on screen gets a first picture first, one new character a frame. An avatar that comes back to the page shows its last picture at once.
- Two of the same character that do the same share one picture.
- Hairs are drawn one by one, as many as a picture has pixels for. Avatars under 40px have none, which nobody could see, and cost far less.
- Every movement happens in the scene. Only badges and sparkles are CSS, and they only animate `transform` and `opacity`, never off screen.
- The first use of a drawing program holds up the whole page for a moment, whatever it draws, so before the first picture that happens one program a frame. A page that opens with an animation can get it over with first: `await getReady()` works without an avatar, and says whether there is a graphics chip.
- Lite mode (32px or smaller) fills the box with the toy, enlarges the face, and keeps badges still and sparkles away.

## Browser support

Chrome and Edge 88+, Firefox 101+, Safari 16.4+.

The toys need WebGL2. Without a graphics chip, on a virtual machine for example, nobody moves; pose and face change with the state. Without WebGL2 there is a plain round friend in the right colour, with the same badges.

## Contributing

New characters are very welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers the dev loop, how to sew a character and the checks each pull request must pass.

## License

[MIT](LICENSE). Created by Manno Beats for [Zeeli](https://zeeli.dev).
