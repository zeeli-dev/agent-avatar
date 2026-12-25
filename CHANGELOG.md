# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.11.0] - 2026-12-25

The toys look like the plush you would want to touch, and on phones they look as good as everywhere else.

### Changed

- Fur is made of hairs. Up to 70,000 of them grow out of a toy, each with its own length, bend and shade; they lie the way they are combed, curl in wool, catch the light and end in a point. Until now a coat was a pattern that only looked like fur from far away. From 80 device pixels on every avatar has them, and smaller pictures get fewer and thicker ones.
- Hairs are trimmed around the eyes and the mouth wherever they would hang in front of them, from every side.
- Light leaves off softly, so the bright side of a coat keeps its colour and its texture instead of ending in white. White things have a warm shade instead of a grey one.
- On a screen with one device pixel to one of the page avatars from 40px on have twice as many pixels, so they are as smooth as on a fine screen. A page that is zoomed in with two fingers gets sharper pictures.
- Small pictures are drawn up to twice as big as they are shown, so hairs and outlines are smooth. With many avatars at once that is the first thing to go, before anybody gets fewer pictures.
- The first picture of a character is as well shaped as the later ones. The rough one before it, with corners where there should be none, is gone. Up to four workers sew where there are cores for them.
- Screens with three device pixels to one of the page get all three, up to 180px; bigger avatars at least two.
- Where one coat meets another the hairs mix, where arms used to end in a straight line.
- Avatars move at up to 60 pictures a second, also when they only breathe or work. Until now breathing got 15 at most and work 30, small ones fewer still, and that looked like stuttering. What hardly moves gets 30.
- Under pressure pictures get simpler first, and then everybody gets half as many, evenly. A busy page no longer makes the texture simpler, which never helped it.
- Where a turn costs the same however many are in it, as in Safari, everybody whose turn is near is drawn in the same one.
- Popsi and Scoop have shorter fur, and Rolo's ears and Yeti's scarf sit better.
- The size budget is 109 kB gzipped, up from 104.

### Fixed

- Movement on iPhones stuttered. Asking the graphics chip when it was done stopped the page in Safari for milliseconds each time, and that was taken for a slow phone, which then got fewer and fewer pictures. Where asking is that dear nobody asks any more.
- Movement jerked where frames come a little early and late in turn: one picture moved nothing and the next one twice as far.
- A few slow turns while characters arrive no longer make everybody be drawn one at a time.
- Every iPhone started with the simplest pictures: Safari says four cores for all of them, which was taken for a weak phone.
- In Safari avatars went down to the lowest step within seconds, and idle ones stood still, on a page with a steady 60 frames a second. Frames that come a little early made ordinary ones look late, and a picture of one millisecond was taken for one of a whole frame.
- Colours no longer run from something sewn on into the fur around it, and painted patches have clean edges.
- `pnpm media` and `pnpm icons` hung.

## [0.10.2] - 2026-12-25

### Fixed

- On Windows, Chrome, Edge and Electron could not build one of the shaders of 0.10: the graphics process ended, and everybody became a plain round friend. All 74 characters are drawn there now, on a computer without a graphics card too.

## [0.10.1] - 2026-12-25

### Fixed

- Beside a hard face or a scarf, long fur had holes in big pictures, and what is behind it showed through: Rolo's ear, for example.

## [0.10.0] - 2026-12-25

Avatars take about a tenth of the work of the graphics chip they took, and never get in the way of the page.

### Added

- An avatar that comes back to the page, for example when somebody goes back to a list, shows its last picture at once instead of an empty place. A new one borrows the picture of another one like it until it has its own.
- Avatars that are about to scroll into view get their first picture before they do.

### Changed

- The toys are drawn as triangles instead of being searched for along every pixel's line of sight. It is the same fur, felt, wool and knit in the same light, for a fraction of the work of the graphics chip.
- Every character is sewn in the background and shared by everybody who looks like that for as long as the page lives. A light net comes first, so that there is a picture soon; a finer one for the size of the picture takes its place moments later.
- The sewing is done by up to two workers made from a `blob:` address. A page whose security policy has no `worker-src blob:` needs no change: there the page sews by itself, a little at a time.
- The size budget is 104 kB gzipped, up from 68: what sews the characters and what keeps the pace now come with the package.
- Movement always runs at real speed. Late frames used to be played late, so that everything on a slow device was in slow motion; now the same movement is at the same place at the same time at 60, 20 or 5 pictures a second. After a long gap an avatar is where it would have been, and nothing plays late.
- The page goes first. While somebody scrolls, drags or taps something open, avatars hold still and go on softly afterwards; while somebody types they move at a low rate. In a part of the page that is closed or faded out they rest.
- How much avatars take follows the time of the graphics chip and of the page's own thread, not only the time between frames. Under pressure there are fewer pictures of who only breathes, then simpler pictures, then fewer of everything, then small idle ones stand still. Phones start in the middle and earn more.
- Pictures are drawn as often as something moves far enough to be seen, so small avatars take fewer.
- Among eight or more, idle avatars under 64px stand still between two moments, and the moments take turns.
- Working out a movement takes a third of the time it did, and makes less than half the garbage. Where an avatar is on the page is asked a few times a second at most, and never while it scrolls.
- Badges fade from one state to the next instead of blending their colours, which only takes `opacity` and `transform`. Sparkles stop after ten rounds, and nothing repeats off screen.

### Fixed

- Somebody new is set down from a little height again, as it was meant to be when `variant` changes.

## [0.9.0] - 2026-12-24

### Added

- `getReady()` gets the drawing ready before there is an avatar on the page, so that a page can do it while nothing on it moves. It says whether there is a graphics chip.

### Changed

- The first pictures no longer hold up the page for half a second: the programs are used for the first time one a frame, and one new character a frame is made. Every picture is the same as before, to the pixel.
- Without a graphics chip the page no longer stands still while the first pictures are drawn, which took seconds: they are fetched once they are done.

## [0.8.2] - 2026-12-24

### Fixed

- Avatars were empty on many Android phones: the drawing programs asked for about 300 uniform vectors and five colours at once, and a phone only has to have 224 and four. A character's parts now come in a buffer, and nothing draws more than two colours at once. Every picture is the same as before, to the pixel.
- Whenever a graphics chip refuses the programs, draws nothing or is lost for good, there is a plain friend instead of an empty space.
- Where a graphics chip draws but hands an empty picture to the page, the pixels are read back.

### Changed

- The size budget is 68 kB gzipped, up from 66.

## [0.8.1] - 2026-12-24

### Fixed

- An avatar whose picture is exactly 300 device pixels wide (208px on an ordinary screen) was drawn twice as tall as its box and cut off. A new canvas is 300 by 150, and only its width was compared.

## [0.8.0] - 2026-12-24

The toys have weight now. The shapes were 3D, but they still moved like drawings: CSS stretched, tilted and shifted the finished picture. All of that is gone. Whatever moves, moves in the scene, on springs that know gravity, and the attributes, states and exports are the same as before.

### Added

- Limbs. Arms, ears, wings, tails, feet, scarves and drawstrings hang on joints, arrive late and swing out. Rotors turn.
- Every character has a back: a tail, a patch, vents, a hood. You see it when somebody twirls.
- Eight builds instead of four (`motion` in a character file): `waddle`, `heavy`, `flutter` and `stiff` join `hop`, `rock`, `wobble` and `float`. Each works, jumps and settles in its own way.
- A wave, as one more way to say hello.
- `as` in a character file says which limb a part belongs to, for the few that are not found by themselves.
- The rules of motion, in CONTRIBUTING.md.

### Changed

- A press dents the toy where the finger is, and leans it away from there. Its height never changes by more than 7%. Eyes, noses and buttons go along whole.
- A jump is a jump: down on its feet, off, an arc, and one small settle. The shadow on the floor comes from the real pose.
- The eyes go first, then the head, then the body.
- Every state is acted out anew: working hands and a thought now and then, a wave for attention, a sigh when something failed.
- An idle avatar turns a little there and back, so you see that it is round. In small sizes it stands still.
- One strong light from the upper left, with a real shadow side.
- A greeting is no longer lost when the pointer arrives during a blink or a trick.
- Fewer pictures: 30 a second for work, 15 for breathing, none for sleepers in a list, and one for all that look the same.
- Without a graphics chip an avatar takes the pose of its state, and holds it. The page gets a pause after each picture. With `prefers-reduced-motion` the body stays still and only the face changes, as before.
- The size budget is 66 kB gzipped, up from 48, for the limbs, the backs and the motion. A page that imports the library and shows no avatar still starts nothing: no graphics context, no shaders.

### Removed

- Every CSS animation of the figure, and its CSS shadow.

## [0.7.0] - 2026-12-23

The avatars are plush toys now. They were flat drawings in SVG; every character is sewn again from soft parts in 3D, with fur, wool, felt and knit, and drawn live with WebGL2.

### Added

- Eight new sets with 50 characters: Jellies, Fruit bowl, Sweet shop, Little bots, Reef, Tiny monsters, Sky and Garden. There are 74 characters in 12 sets.
- Real depth: hovering an avatar turns its head towards the pointer, on a spring, and its hair trails behind. Pressing squashes it.
- `color`: every character can wear any of twelve colours. The palette is exported as `COLORS`, and `CHARACTERS` tells the own `color` and `accent` of each.
- States `sleeping` and `error`, for every character.
- Avatars blink, look around and hop at their own random moments, at every size, and say hello in a different way each time the pointer or the keyboard reaches them. `greet()` does the same from code.
- Expressions melt into each other when the state changes, and changing `variant` pops the new character in.
- `area`: a whole card or button can be what you hover, not only the avatar.
- `watch`: follows the pointer anywhere on the page.
- `badge="off"` hides the corner badge.
- `--agent-avatar-<state>-<a|b|glow>` variables replace the colours of a state.

### Changed

- The toys need WebGL2. Without a graphics chip heads do not turn; without WebGL2 there is a plain round friend in the right colour.
- All avatars on a page share one graphics context, draw only when something moved, and take turns when many move at once.
- The first six characters are one set, Old friends (`characters`), and the catalog starts with the new sets, so the order of `VARIANTS` and `SETS` changed.
- At 32px and below the character fills the box and its face grows, and an idle avatar still blinks.
- The size budget is 48 kB gzipped, for three times the characters.
- Contributing a character means listing soft parts instead of drawing SVG. See CONTRIBUTING.md.

### Removed

- `svg`, `css` and `html` on `CHARACTERS`. There is no markup to read any more.
- The set `abstract`; Mochi, Byte and Orbit are in `characters`.
- The props that moved on their own in some states. A character now works, cheers and worries with its whole body and face.

## [0.6.0] - 2026-09-27

First public release, published to npm as `agent-avatar`.

### Added

- Open-source release as `agent-avatar` under the MIT license. The project is now called Agent Avatar, matching the `<agent-avatar>` tag.
- Biome lint and format, type tests, registry tests, a size budget and Playwright browser tests.
- CI and npm release with provenance workflows.
- Docs site at https://avatars.zeeli.dev on Cloudflare Workers, with favicons, social preview, a 404 page and security headers.
- Contributing guide, code of conduct, security policy, and issue and pull request templates.

### Changed

- The docs page is split into `index.html`, `app.js` and `styles.css`.
- `pnpm dev` runs a zero-dependency Node server instead of Python.
- Tooling on the latest releases: pnpm 12, Biome 2.5, Playwright 1.63, TypeScript 7, Wrangler 4.141, and v7 of the checkout, setup-node and upload-artifact actions. CI tracks the current Node LTS.
- Node 22 or newer is required for development.

## [0.5.0] - 2026-09-27

### Added

- Edgy crew set: Smokey, Pugsy, Spike, Glitch, Tagz and Chomp.
- Wild bunch set: Nimbus, Toasty, Quack, Zorp, Turbo and Ember.
- Docs site with sidebar navigation, a playground, and syntax highlighting.

### Fixed

- Removing the `size` attribute now resets the size and lite mode.
- The offscreen pause survives a variant switch.
- Importing in Node or during SSR no longer throws.
- Reduced motion reuses lite mode's static fallbacks.
- React JSX types accept `ref`, `id`, `className` and event handlers.

## [0.3.0] - 2026-09-27

### Added

- Party crew set: Boo, Neko, Rex, Boba, Octo and Buzz.
- One file per character with a registry (`CHARACTERS`, `SETS`, `VARIANTS`).

### Changed

- Rebuilt for performance: compositor-only body motion, no SVG filters, state-scoped animations, offscreen pause and lite mode.

## [0.1.0] - 2026-09-27

### Added

- `<agent-avatar>` web component with Mochi, Byte, Orbit, Teddy, Pip and Kero, each with four states.

[Unreleased]: https://github.com/zeeli-dev/agent-avatar/compare/v0.11.0...HEAD
[0.11.0]: https://github.com/zeeli-dev/agent-avatar/compare/v0.10.2...v0.11.0
[0.10.2]: https://github.com/zeeli-dev/agent-avatar/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/zeeli-dev/agent-avatar/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/zeeli-dev/agent-avatar/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/zeeli-dev/agent-avatar/compare/v0.8.2...v0.9.0
[0.7.0]: https://github.com/zeeli-dev/agent-avatar/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/zeeli-dev/agent-avatar/releases/tag/v0.6.0
[0.5.0]: https://github.com/zeeli-dev/agent-avatar/commits/main
[0.3.0]: https://github.com/zeeli-dev/agent-avatar/commits/main
[0.1.0]: https://github.com/zeeli-dev/agent-avatar/commits/main
