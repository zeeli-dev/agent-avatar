// The overlay every avatar shares: the badge of its state, the z z of a sleeper and the sparkles.

export const STATES = ['idle', 'working', 'attention', 'done', 'sleeping', 'error'];

const ZED =
  '<path d="M3 3h6L3 9h6" stroke="var(--b)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';

export const BADGES = `
  <div class="badge b-working"><i></i><i></i><i></i></div>
  <div class="badge b-attention"><svg viewBox="0 0 12 12"><rect x="5" y="1.6" width="2" height="6" rx="1" fill="#fff"/><circle cx="6" cy="10" r="1.2" fill="#fff"/></svg></div>
  <div class="badge b-done"><svg viewBox="0 0 12 12"><path d="M3 6.3l2 2 4-4.3" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
  <div class="badge b-error"><svg viewBox="0 0 12 12"><path d="M3.6 3.6l4.8 4.8M8.4 3.6L3.6 8.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></div>
  <div class="zzz b-sleeping"><svg viewBox="0 0 12 12">${ZED}</svg><svg viewBox="0 0 12 12">${ZED}</svg></div>`;
// Star is SVG content, not clip-path: an animated clip-path element re-rasterizes every frame.
const STAR =
  '<i class="spk"><svg viewBox="-6 -6 12 12"><path d="M0-6C.9-1.1 1.1-.9 6 0 1.1.9.9 1.1 0 6-.9 1.1-1.1.9-6 0-1.1-.9-.9-1.1 0-6Z"/></svg></i>';
export const SPARKS = STAR.repeat(3);
