import { ball, heart, limb, plush } from '../plush/plush.js';

const horn = { c: 'd', mat: 'knit', pair: true };

export default plush({
  name: 'impy',
  title: 'Impy',
  set: 'monsters',
  description: 'Mischief in small doses. Finds the bug before the bug finds you.',
  color: 'cherry',
  accent: 'honey',
  motion: 'hop',
  face: { y: 60, gap: 17.5, size: 1.12, mouth: 75, smile: 'fang' },
  parts: [
    ball([60, 63, 0], [34, 34, 30], { fur: 9 }),
    limb([60, 28, 2], [66, 13, 4], 6, 2, { fur: 9, k: 5, as: 'body' }),
    limb([36, 33, 0], [24, 23, 0], 7.5, 5.5, { ...horn, k: 1, as: 'ear' }),
    limb([24, 23, 0], [25, 9, 0], 5.5, 2, { ...horn, k: 2, as: 'ear' }),
    limb([28, 68, 4], [16, 80, 10], 6, 5.5, { fur: 7, k: 4, pair: true }),
    limb([78, 90, -16], [98, 91, -18], 3.8, 3.4, { mat: 'felt', k: 3, as: 'tail' }),
    limb([98, 91, -18], [107, 80, -18], 3.4, 3.2, { mat: 'felt', k: 4, as: 'tail' }),
    limb([107, 80, -18], [105, 66, -18], 3.2, 3, { mat: 'felt', k: 4, as: 'tail' }),
    heart([105, 56, -18], 9.5, 5, { c: 'd', mat: 'felt', k: 1, as: 'tail' }),
    ball([46, 102, 8], [10, 6, 12], { c: 'd', mat: 'felt', k: 1, pair: true }),
  ],
});
