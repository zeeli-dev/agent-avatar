// The candy palette. Each colour is a ramp: light, main, deep. A part sewn in 'c' takes the ramp of the
// character's own colour, or of the `color` attribute; that is how anybody can wear any of these.

export const COLORS = {
  cherry: ['#ffa6a3', '#ff4a5e', '#cc1740'],
  tangerine: ['#ffcf94', '#ff8a2b', '#de5408'],
  honey: ['#fff3a3', '#ffcb29', '#f09200'],
  lime: ['#ecfb95', '#a9de24', '#5fa30c'],
  clover: ['#aef5bd', '#3ccb72', '#119156'],
  aqua: ['#b0fbf0', '#25d3c8', '#088e97'],
  sky: ['#c0eaff', '#41b3ff', '#146fe6'],
  indigo: ['#c6cfff', '#6e80ff', '#3d3bd6'],
  grape: ['#e8ccff', '#ae66ff', '#7329dc'],
  bubblegum: ['#ffd3ee', '#ff7ac5', '#dc3396'],
  cocoa: ['#efcba8', '#bb7b48', '#7a4422'],
  cloud: ['#ffffff', '#eaeffc', '#a9b7de'],
};

/** A hex colour as three numbers from 0 to 1. */
export const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
