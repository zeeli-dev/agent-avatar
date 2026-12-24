# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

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

[Unreleased]: https://github.com/zeeli-dev/agent-avatar/compare/v0.7.0...HEAD
[0.7.0]: https://github.com/zeeli-dev/agent-avatar/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/zeeli-dev/agent-avatar/releases/tag/v0.6.0
[0.5.0]: https://github.com/zeeli-dev/agent-avatar/commits/main
[0.3.0]: https://github.com/zeeli-dev/agent-avatar/commits/main
[0.1.0]: https://github.com/zeeli-dev/agent-avatar/commits/main
