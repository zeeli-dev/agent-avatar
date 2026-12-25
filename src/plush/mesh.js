// Turns the parts of a character into skin: one closed net of triangles for the body and one for each limb. A net is
// laid over the place where the distance to the parts is zero, small where something is thin, wide where it is flat.
// Every knot knows what the shaders would otherwise have to find out per pixel: how long the hair is there, what it
// is made of on both sides of the nearest seam, how dark the seams are, and from which side the lamp reaches it.
//
// `mesher` needs nothing from outside itself, so its text can run in a worker (see sewing.js) as well as here.

export const mesher = () => {
  // Bytes of a knot. Where it was sewn and how long its hair is (4 short numbers), which way that grows and how dark
  // the seams make it (4), the lamp from eight sides (8 bytes), the parts that can be seen on the triangle this knot is
  // the last of, counted from 1 (4), the limb, how much of the hair the net is put over, the limb's swing and whether
  // longer hair is right beside it (4), and how round it is going eight ways from there (8).
  const KNOT = 40;
  const clamp = (v, low, high) => (v < low ? low : Math.min(v, high));
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // How far a point is from a part. The same shapes for as long as there have been characters.
  const tube = (p, x, y, z) => {
    const bx = p.sx - p.x;
    const by = p.sy - p.y;
    const bz = p.sz - p.z;
    const l2 = bx * bx + by * by + bz * bz;
    const rr = p.extra - p.end;
    const a2 = l2 - rr * rr;
    const il2 = 1 / l2;
    const px = x - p.x;
    const py = y - p.y;
    const pz = z - p.z;
    const v = px * bx + py * by + pz * bz;
    const w = v - l2;
    const cx = px * l2 - bx * v;
    const cy = py * l2 - by * v;
    const cz = pz * l2 - bz * v;
    const x2 = cx * cx + cy * cy + cz * cz;
    const y2 = v * v * l2;
    const z2 = w * w * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(w) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - p.end;
    if (Math.sign(v) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - p.extra;
    return (Math.sqrt(x2 * a2 * il2) + v * rr) * il2 - p.extra;
  };
  const egg = (x, y, z, a, b, c) => {
    const u = x / a;
    const v = y / b;
    const w = z / c;
    const far = Math.sqrt(u * u + v * v + w * w);
    if (far < 0.01) return -Math.min(a, b, c);
    const slope = Math.sqrt((u / a) * (u / a) + (v / b) * (v / b) + (w / c) * (w / c));
    return (far * (far - 1)) / slope;
  };
  const heart = (x, y) => {
    const u = Math.abs(x);
    if (y + u > 1) return Math.hypot(u - 0.25, y - 0.75) - 0.35355;
    const m = 0.5 * Math.max(u + y, 0);
    const near = Math.min(u * u + (y - 1) * (y - 1), (u - m) * (u - m) + (y - m) * (y - m));
    return Math.sqrt(near) * Math.sign(u - y);
  };
  const drum = (x, y, z, h, r1, r2) => {
    const q = Math.sqrt(x * x + z * z);
    const kx = r2 - r1;
    const ky = 2 * h;
    const ax = q - Math.min(q, y < 0 ? r1 : r2);
    const ay = Math.abs(y) - h;
    const t = clamp(((r2 - q) * kx + (h - y) * ky) / (kx * kx + ky * ky), 0, 1);
    const bx = q - r2 + kx * t;
    const by = y - h + ky * t;
    return (bx < 0 && ay < 0 ? -1 : 1) * Math.sqrt(Math.min(ax * ax + ay * ay, bx * bx + by * by));
  };
  const cushion = (p, x, y, z) => {
    const u = Math.abs(x) - p.sx + p.extra;
    const v = Math.abs(y) - p.sy + p.extra;
    const w = Math.abs(z) - p.sz + p.extra;
    const a = Math.max(u, 0);
    const b = Math.max(v, 0);
    const c = Math.max(w, 0);
    return Math.sqrt(a * a + b * b + c * c) + Math.min(Math.max(u, v, w), 0) - p.extra;
  };
  const star = (p, x, y, z) => {
    const r = p.sx * (1 - p.extra * (0.5 - 0.5 * Math.cos(Math.atan2(x, -y) * p.sz)));
    const u = Math.sqrt(x * x + y * y) / r;
    const v = z / p.sy;
    const a = Math.sqrt(u * u + v * v);
    if (a < 0.01) return -p.sy * 0.8;
    return ((a * (a - 1)) / Math.sqrt((u / r) * (u / r) + (v / p.sy) * (v / p.sy))) * 0.8;
  };
  const puffy = (p, x, y, z) => {
    const wide = p.sx * 1.62;
    const d = heart(x / wide, 0.55 - y / wide) * wide + p.sy;
    const o = Math.max(d, 0);
    return Math.sqrt(o * o + z * z) + Math.min(d, 0) * 0.6 - p.sy;
  };
  const away = (p, px, py, pz) => {
    if (p.type === 1) return tube(p, px, py, pz);
    const { m } = p;
    const u = px - p.x;
    const v = py - p.y;
    const w = pz - p.z;
    const x = m[0] * u + m[1] * v + m[2] * w;
    const y = m[3] * u + m[4] * v + m[5] * w;
    const z = m[6] * u + m[7] * v + m[8] * w;
    if (p.type === 0) return egg(x, y, z, p.sx, p.sy, p.sz);
    if (p.type === 2) return cushion(p, x, y, z);
    if (p.type === 3) {
      const o = Math.sqrt(x * x + y * y) - p.sx;
      return Math.sqrt(o * o + z * z) - p.sy;
    }
    if (p.type === 4) return star(p, x, y, z);
    if (p.type === 5) return puffy(p, x, y, z);
    return drum(x, y, z, p.sz - p.extra, p.sx - p.extra, p.sy - p.extra) - p.extra;
  };

  // How a part melts into what came before it, or is cut out of that, with a soft edge `k` wide.
  const cutOut = (d, e, k) => {
    const h = clamp(0.5 - (0.5 * (d + e)) / k, 0, 1);
    return d + ((-e - d) * h + k * h * (1 - h));
  };
  const share = (d, e, k) => clamp(0.5 + (0.5 * (d - e)) / k, 0, 1);
  const melted = (d, e, k, h) => d + ((e - d) * h - k * h * (1 - h));

  /** All the parts of a list melted into each other, one after the other. */
  const field = (list, x, y, z) => {
    let d = 60;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.op === 2) continue;
      const e = away(p, x, y, z);
      d = p.op ? cutOut(d, e, p.k) : melted(d, e, p.k, share(d, e, p.k));
    }
    return d;
  };
  /** The way out of a list at a point, how far out it is there, and how fast that grows: [x, y, z, distance, 1]. */
  const slope = (list, x, y, z, to) => {
    const e = 0.7;
    const a = field(list, x + e, y - e, z - e);
    const b = field(list, x - e, y + e, z - e);
    const c = field(list, x - e, y - e, z + e);
    const d = field(list, x + e, y + e, z + e);
    const gx = a - b - c + d;
    const gy = b - a - c + d;
    const gz = c - a - b + d;
    const long = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    to[0] = gx / long;
    to[1] = gy / long;
    to[2] = gz / long;
    to[3] = (a + b + c + d) / 4;
    to[4] = long / (4 * e);
  };

  // --- The net ---

  const NEAR = 4; // knots in a block of the lattice
  /** The lattice over a list of parts, and the blocks of it that the skin runs through. */
  const latticeOf = (list, cell) => {
    const solid = list.filter((p) => !p.op);
    const low = [0, 1, 2].map((i) => Math.min(...solid.map((p) => p.low[i])) - cell * 1.5);
    const size = [0, 1, 2].map((i) => {
      const long = Math.max(...solid.map((p) => p.high[i])) + cell * 1.5 - low[i];
      return Math.ceil(long / cell / NEAR) * NEAR + 1;
    });
    const all = size[0] * size[1] * size[2];
    return { cell, low, size, row: size[0], sheet: size[0] * size[1], at: new Float32Array(all).fill(NaN) };
  };
  // How deep in a part a point is at least: inside something flat, \`egg\` and \`star\` promise too much.
  const depth = (p, x, y, z) => {
    if (p.type !== 0 && p.type !== 4) return -away(p, x, y, z);
    const [u, v, w] = [x - p.x, y - p.y, z - p.z];
    const { m } = p;
    const wide = p.type ? p.sx * (1 - p.extra) : p.sx;
    const [high, flat] = p.type ? [wide, p.sy] : [p.sy, p.sz];
    const far = Math.hypot(
      (m[0] * u + m[1] * v + m[2] * w) / wide,
      (m[3] * u + m[4] * v + m[5] * w) / high,
      (m[6] * u + m[7] * v + m[8] * w) / flat,
    );
    return (1 - far) * Math.min(wide, high, flat);
  };
  const inside = (list, x, y, z, half) => {
    const wide = half * 1.7321;
    const d = field(list, x, y, z);
    const far = wide * 1.3 + 0.6;
    if (d > far || (d < -far && list.some((p) => !p.op && depth(p, x, y, z) > far))) return undefined;
    return list.filter((p) => {
      const e = away(p, x, y, z);
      return e < wide * 1.2 + (p.op ? 3 : p.k + 3);
    });
  };
  /** Fills in the distances around the skin and says which blocks they are in. */
  function* blocksOf(list, grid) {
    const { cell, low, size, row, sheet, at } = grid;
    const blocks = [];
    const big = NEAR * 2;
    const fill = (near, i0, j0, k0) => {
      for (let k = k0; k <= k0 + NEAR; k++)
        for (let j = j0; j <= j0 + NEAR; j++)
          for (let i = i0; i <= i0 + NEAR; i++) {
            const n = i + j * row + k * sheet;
            if (Number.isNaN(at[n])) at[n] = field(near, low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
          }
      blocks.push([near, i0, j0, k0]);
    };
    const middle = (i, j, k, half) => [low[0] + i * cell + half, low[1] + j * cell + half, low[2] + k * cell + half];
    const some = (near, i0, j0, k0) => {
      for (let n = 0; n < 8; n++) {
        const [i, j, k] = [i0 + (n & 1) * NEAR, j0 + ((n >> 1) & 1) * NEAR, k0 + (n >> 2) * NEAR];
        if (i >= size[0] - 1 || j >= size[1] - 1 || k >= size[2] - 1) continue;
        const half = (cell * NEAR) / 2;
        const own = inside(near, ...middle(i, j, k, half), half);
        if (own) fill(own, i, j, k);
      }
    };
    for (let k = 0; k < size[2] - 1; k += big)
      for (let j = 0; j < size[1] - 1; j += big) {
        for (let i = 0; i < size[0] - 1; i += big) {
          const half = (cell * big) / 2;
          const near = inside(list, ...middle(i, j, k, half), half);
          if (near) some(near, i, j, k);
        }
        yield;
      }
    return blocks;
  }

  /** A knot in every cell that the skin runs through, in the middle of where it does. */
  const knotsOf = (blocks, grid) => {
    const { cell, low, row, sheet, at } = grid;
    const corner = [0, 1, row, row + 1, sheet, sheet + 1, sheet + row, sheet + row + 1];
    const edges = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
    const spots = []; // x, y, z
    const ways = []; // rough normals
    const cells = [];
    const owners = [];
    const of = new Int32Array(at.length).fill(-1);
    const v = new Float64Array(8);
    const knot = (n, i, j, k, near) => {
      let signs = 0;
      for (let c = 0; c < 8; c++) {
        v[c] = at[n + corner[c]];
        if (v[c] < 0) signs++;
      }
      if (!signs || signs === 8) return;
      let [x, y, z, count] = [0, 0, 0, 0];
      for (let e = 0; e < 24; e += 2) {
        const [a, b] = [edges[e], edges[e + 1]];
        if (v[a] < 0 === v[b] < 0) continue;
        const t = v[a] / (v[a] - v[b]);
        x += (a & 1) + ((b & 1) - (a & 1)) * t;
        y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
        z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
        count++;
      }
      const gx = v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6];
      const gy = v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5];
      const gz = v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3];
      const long = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      of[n] = cells.length;
      cells.push(n);
      owners.push(near);
      spots.push(low[0] + (i + x / count) * cell, low[1] + (j + y / count) * cell, low[2] + (k + z / count) * cell);
      ways.push(gx / long, gy / long, gz / long);
    };
    for (const [near, i0, j0, k0] of blocks)
      for (let k = k0; k < k0 + NEAR; k++)
        for (let j = j0; j < j0 + NEAR; j++)
          for (let i = i0; i < i0 + NEAR; i++) knot(i + j * row + k * sheet, i, j, k, near);
    return { spots, ways, cells, owners, of };
  };

  /** Every place where the skin crosses the lattice is a square between four knots. */
  const squaresOf = ({ cells, of }, { at, row, sheet }) => {
    const squares = [];
    const steps = [1, row, sheet];
    for (const n of cells)
      for (let axis = 0; axis < 3; axis++) {
        const out = at[n] < 0;
        if (out === at[n + steps[axis]] < 0) continue;
        const [u, v] = [steps[(axis + 1) % 3], steps[(axis + 2) % 3]];
        const [a, b, c, d] = [of[n], of[n - u], of[n - u - v], of[n - v]];
        if (a < 0 || b < 0 || c < 0 || d < 0) continue;
        if (out) squares.push(a, b, c, d);
        else squares.push(a, d, c, b);
      }
    return squares;
  };

  // --- What it is made of ---

  /** A stuff has won by so much, and all the others have lost by as much. */
  const claim = (scores, stuff, won) => {
    for (let s = 0; s < scores.length; s++) if (s !== stuff && scores[s] > -won) scores[s] = -won;
    if (won > scores[stuff]) scores[stuff] = won;
  };
  /**
   * What wins at a point, and by how much: every stuff gets the distance to the edge of its own patch, more than
   * nothing inside. A part covers what came before it wherever it is nearer, paint wherever it reaches. Hair hides what
   * is under it, so parts are asked `high` over the skin, and paint at the roots. `close` gets how much every part is
   * short of being seen. The shader does the same for a few parts, see `stuffAt` there.
   */
  const stuffsAt = (all, x, y, z, way, high, scores, close) => {
    scores.fill(-12);
    close.fill(-12);
    const [u, v, w] = [x + way[0] * high, y + way[1] * high, z + way[2] * high];
    let best = 24;
    for (const p of all) {
      if (p.op === 1) continue;
      if (p.op) {
        const won = clamp(0.3 + high * 0.1 - away(p, x, y, z), -12, 12);
        close[p.index] = won;
        claim(scores, p.stuff, won);
        continue;
      }
      let e = away(p, u, v, w);
      // How far from its coat, or everything short would spread its colour over the long hair around it.
      e += 6 * Math.max(e - p.fur - 0.3, 0) - Math.min(p.fur, high);
      const more = 0.1 * Math.min(high, 1);
      claim(scores, p.stuff, clamp((best - e) / 2 + more, -12, 12));
      best = Math.min(best, e);
      close[p.index] = more - e / 2;
    }
    for (const p of all) if (!p.op) close[p.index] += best / 2;
  };
  /** How far a point is from the skin, and how long the hair is there. */
  const hair = [0, 0];
  const hairAt = (all, x, y, z) => {
    let d = 60;
    let fur = 0;
    for (const p of all) {
      const e = away(p, x, y, z);
      if (p.op === 2) fur += (p.fur - fur) * smooth(1.5, -1.5, e);
      else if (p.op) d = cutOut(d, e, p.k);
      else {
        const h = share(d, e, p.k);
        fur += (p.fur - fur) * h;
        d = melted(d, e, p.k, h);
      }
    }
    hair[0] = d;
    hair[1] = fur;
    return hair;
  };
  const tip = [0, 0, 0, 0];
  /** Goes up through hair as long as `fur`, always straight out of it, until that ends. */
  const climb = (all, x, y, z, way, fur) => {
    const steps = 4;
    const step = fur / steps;
    let [u, v, w] = [x, y, z];
    let left = fur; // how much hair there still is above
    for (let i = 0; i < steps + 2; i++) {
      if (i) slope(all, u, v, w, tip);
      const by = i ? tip : way;
      const over = hairAt(all, u + by[0] * step, v + by[1] * step, w + by[2] * step);
      const next = over[1] - over[0];
      // The last step ends where the hair does.
      const part = step * (next < 0 ? left / (left - next) : 1);
      u += by[0] * part;
      v += by[1] * part;
      w += by[2] * part;
      if (next < 0) break;
      left = next;
    }
    return [u, v, w];
  };
  /**
   * Combs the hair that grows out of a point of the skin: `way` turns to where its tip is. In a corner the hairs of
   * both sides lean on each other and grow out along the middle. Returns how long they are.
   */
  const combed = (all, x, y, z, way) => {
    const fur = hairAt(all, x, y, z)[1];
    if (fur < 1 || all.length < 2) return fur;
    const [d, own] = hairAt(all, x + way[0] * fur, y + way[1] * fur, z + way[2] * fur);
    if (d > fur * 0.95 && own > fur * 0.95) return fur;
    const [u, v, w] = climb(all, x, y, z, way, fur);
    const [a, b, c] = [u - x, v - y, w - z];
    const long = Math.sqrt(a * a + b * b + c * c);
    if (long < 0.3) return Math.min(fur, 0.3);
    way[0] = a / long;
    way[1] = b / long;
    way[2] = c / long;
    return long;
  };
  const EIGHT = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
  const FLAT = 24; // the skin of a ball as wide as this is as good as flat
  /** Eight ways along the skin, at right angles to `way`. The shader begins at the same one. */
  const waysAround = ([nx, ny, nz]) => {
    const across = Math.abs(Math.fround(Math.round(ny * 32767) / 32767)) < 0.9 ? [nz, 0, -nx] : [0, -nz, ny];
    const size = Math.sqrt(across[0] * across[0] + across[1] * across[1] + across[2] * across[2]);
    const [ux, uy, uz] = [across[0] / size, across[1] / size, across[2] / size];
    const [vx, vy, vz] = [ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux];
    return EIGHT.map(([c, s]) => [ux * c + vx * s, uy * c + vy * s, uz * c + vz * s]);
  };
  /**
   * How much further than past a ball the eye goes on through the hair, looking down as steep as `sin`: behind a sharp
   * edge it may go on flat, and then it is as if it never came out.
   */
  const goesOn = (over, tall, high, wide, sin) => {
    const fall = (wide + high) * sin;
    const cos = Math.sqrt(1 - sin * sin);
    const step = high * 0.75;
    for (let n = 0; n < 8; n++) {
      const r = fall * 2.4 + n * step;
      const e = over(cos * r, tall - r * sin);
      if (e > high) return Math.min((n * step) / (2 * fall), 3);
      // The skin rises there, or it is only the next thing further down.
      if (e < 0) return Math.min((8 * step) / (2 * fall), r * sin < tall ? 3 : 0.45);
    }
    return 3;
  };
  /** The ball that a fall of the skin by `d` within `far` is part of, seen from `high` over it. */
  const ballOf = (d, far, high) => (d > high ? (high * high + far * far - d * d) / (2 * (d - high)) : 1e4);
  const wideOf = (over, d, long, tall, high) => {
    const wide = ballOf(d, long, high);
    if (wide > FLAT * 3) return wide;
    // Right behind a round edge it may be flat, and a ball looks the same from further away.
    const beyond = over(long * 2.5, tall);
    return beyond > high ? Math.max(wide, ballOf(beyond, long * 2.5, high)) : wide;
  };
  const furthest = (over, tall, high, wide) => {
    let further = 0;
    for (let sin = wide < FLAT ? 0.12 : 0.06; sin < 0.8; sin += sin < 0.1 ? 0.06 : 0.2) {
      const fall = (wide + high) * sin;
      if (fall * fall > high * (high + 2 * wide)) break;
      further = Math.max(further, goesOn(over, tall, high, wide, sin));
    }
    return further;
  };
  const LEVEL = 0.12; // what looks less round than this is flat, and how much less says how far it is so
  const FAR = 48;
  /** How round something flat has to look: the less, the further it goes on before it ends. */
  const levelOf = (over, tall, high) => {
    let far = 6;
    while (far < FAR && over(far * 1.5, tall) < high + 0.1 + far * 0.09) far *= 1.5;
    return LEVEL * (1 - Math.min(far / FAR, 0.75));
  };
  /**
   * How round it looks along one way, where the skin falls away by `fall`. Long hair is never so even that it ends
   * like a wall, unless the skin goes on level or rises.
   */
  const roundness = (over, tall, high, fall, wide) => {
    const further = tall > 0.77 && wide < FLAT * 6 ? furthest(over, tall, high, wide) : 0;
    const round = Math.sqrt(2 / (Math.max(wide, 2) * (1 + further * further * 6)));
    if (tall > 5.76) return clamp(round, wide > FLAT * 3 ? LEVEL : 0.224, 1);
    if (fall < -0.15) return clamp(round, 0, 1);
    if (further > 1) return Math.min(round, LEVEL / 4);
    const level = wide > FLAT * 3 ? levelOf(over, tall, high) : LEVEL;
    return level < LEVEL * 0.8 ? level : clamp(round, LEVEL, 1);
  };
  /**
   * How round it is, going eight ways from the tip of the hair: how the skin falls away there says how big a ball
   * it is part of. The eye looks through the hair along one of those ways.
   */
  const roundAt = (all, x, y, z, way, fur, to, at) => {
    const [nx, ny, nz] = way;
    const tall = fur * 0.96;
    const overs = waysAround(way).map(
      ([gx, gy, gz]) =>
        (far, up) =>
          field(all, x + nx * up + gx * far, y + ny * up + gy * far, z + nz * up + gz * far),
    );
    // In a corner the other side is nearer than the root, and there it is flat enough.
    const high = Math.max(tall * 0.85, overs[0](0, tall));
    const long = clamp(fur * 1.5, 2, 10);
    const falls = overs.map((over) => over(long, tall));
    const wides = falls.map((d, i) => wideOf(overs[i], d, long, tall, high));
    for (const [i, wide] of wides.entries()) to[at + i] = roundness(overs[i], tall, high, falls[i] - high, wide);
  };
  const AROUND = [1, -1].flatMap((s) => [
    [s, 0, 0],
    [0, s, 0],
    [0, 0, s],
  ]);
  /**
   * Whether longer hair begins right beside the tip of a hair, and goes on higher than that: 2 if it takes its light,
   * 1 if only the eye does not get past it.
   */
  const dwarfed = (all, x, y, z, [nx, ny, nz], fur) => {
    const [px, py, pz] = [x + nx * fur, y + ny * fur, z + nz * fur];
    let most = 0;
    for (const [i, j, k] of AROUND) {
      const down = i * nx + j * ny + k * nz;
      if (Math.abs(down) > 0.75) continue;
      const [d, long] = hairAt(all, px + (i - nx * down) * 5, py + (j - ny * down) * 5, pz + (k - nz * down) * 5);
      if (d < fur + 0.1 && long > fur * 1.4 && long - d > 0.6) return 2;
      if (d < fur + 0.8 && long > fur * 2 && long - d > 2) most = 1;
    }
    return most;
  };

  // What `joined` counts of a knot, or of several as one: which one, how many it stands for, all their ways together,
  // whether a seam is near, all their places together, and how far from flat they lie.
  const entryOf = (n, { spots, ways }, seams) => {
    const three = (list) => [list[n * 3], list[n * 3 + 1], list[n * 3 + 2]];
    return [n, 1, ...three(ways), seams[n], ...three(spots), 0];
  };
  /** How far a group is from flat. Two skins one above the other look the same way, too, but are not one. */
  const unevenness = (group, [, many, x, y, z, , px, py, pz, uneven]) => {
    const size = Math.sqrt(x * x + y * y + z * z);
    let most = uneven;
    for (const one of group) {
      const [, count, , , , , ox, oy, oz, own] = one;
      const over = ((ox / count - px / many) * x + (oy / count - py / many) * y + (oz / count - pz / many) * z) / size;
      most = Math.max(most, Math.abs(over) + own);
    }
    return most;
  };
  const together = (group) => {
    const all = [group[0][0], 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const one of group) {
      for (let i = 1; i < 9; i++) all[i] += one[i];
      all[5] = Math.max(all[5] - one[5], one[5]);
      all[9] = Math.max(all[9], one[9]);
    }
    all[9] = unevenness(group, all);
    return all;
  };
  /** Whether a group `long` units wide may be one knot. */
  const fits = (all, long, { loose, rough }) => {
    const [, many, x, y, z, seam] = all;
    const bent = 0.87 * long * Math.sqrt(Math.max(1 - Math.sqrt(x * x + y * y + z * z) / many, 0));
    return bent < loose && all[9] < loose * 2 && long * seam <= rough;
  };
  /** Everybody by the wide cell they are in. */
  const groupsOf = (left, places, size, shift) => {
    const wide = (size[0] >> shift) + 1;
    const high = (size[1] >> shift) + 1;
    const groups = new Map();
    for (const one of left) {
      const [i, j, k] = places[one[0]];
      const key = (i >> shift) + wide * ((j >> shift) + high * (k >> shift));
      const group = groups.get(key);
      if (group) group.push(one);
      else groups.set(key, [one]);
    }
    return groups.values();
  };
  const placesOf = (cells, { row, sheet }) =>
    Array.from(cells, (n) => {
      const k = Math.floor(n / sheet);
      const j = Math.floor((n - k * sheet) / row);
      return [n - k * sheet - j * row, j, k];
    });
  /** Everybody who became one knot is in the middle of where they were. */
  const settled = (now, kept, spots) => {
    const count = new Map(kept.map((n, i) => [n, i]));
    const sums = kept.map((n) => [0, 0, 0, n, 0]);
    for (let n = 0; n < now.length; n++) while (now[now[n]] !== now[n]) now[n] = now[now[n]];
    for (let n = 0; n < now.length; n++) {
      now[n] = count.get(now[n]);
      const sum = sums[now[n]];
      for (let i = 0; i < 3; i++) sum[i] += spots[n * 3 + i];
      sum[4]++;
    }
    return sums.map(([x, y, z, n, many]) => [x / many, y / many, z / many, n]);
  };
  /**
   * Neighbours that lie flat and are made of one stuff become one knot, then neighbours of that size, and so on: small
   * triangles are left only where there is something to see. `loose` is how far the net may be from the skin, in units,
   * `rough` how big a triangle on a seam may be. Returns who each knot is now.
   */
  const joined = (rough, seams, grid, care) => {
    const { cells, spots } = rough;
    const now = Int32Array.from(cells, (_, n) => n);
    const places = placesOf(cells, grid);
    let left = cells.map((_, n) => entryOf(n, rough, seams));
    const kept = [];
    // Whether a group became one: then it goes on, or else everybody in it stays as they are.
    const joins = (group, shift) => {
      const all = together(group);
      if (shift < 5 && fits(all, grid.cell * 2 ** shift, care)) {
        for (const [n] of group) now[n] = all[0];
        return all;
      }
      for (const [n] of group) kept.push(n);
      return undefined;
    };
    for (let shift = 1; left.length; shift++) {
      const groups = [...groupsOf(left, places, grid.size, shift)];
      left = groups.map((group) => joins(group, shift)).filter(Boolean);
    }
    return { now, kept: settled(now, kept, spots) };
  };

  // --- Light ---

  const WIDE = 6; // the lattice for what is far away
  /** How far a point is from the nearest of these parts, up to 60; what is far from all of a part is not asked. */
  const nearestOf = (solid, cuts, x, y, z) => {
    let best = 60;
    for (let m = 0; m < solid.length; m++) {
      const p = solid[m];
      const u = x - p.mx;
      const v = y - p.my;
      const w = z - p.mz;
      const least = best + p.round;
      if (u * u + v * v + w * w < least * least) best = Math.min(best, away(p, x, y, z));
    }
    for (const p of cuts) best = Math.max(best, -away(p, x, y, z));
    return best;
  };
  /** Reads a lattice between its points. */
  const between = (at, from, [sx, sy, sz]) => {
    const flat = (n, a, b) =>
      (at[n] * (1 - a) + at[n + 1] * a) * (1 - b) + (at[n + sx] * (1 - a) + at[n + sx + 1] * a) * b;
    return (x, y, z) => {
      const u = clamp((x - from[0]) / WIDE, 0, sx - 1.001);
      const v = clamp((y - from[1]) / WIDE, 0, sy - 1.001);
      const w = clamp((z - from[2]) / WIDE, 0, sz - 1.001);
      const n = (u | 0) + sx * ((v | 0) + sy * (w | 0));
      const a = u - (u | 0);
      const b = v - (v | 0);
      const c = w - (w | 0);
      return flat(n, a, b) * (1 - c) + flat(n + sx * sy, a, b) * c;
    };
  };
  /** About how far any point is from the whole toy: enough for soft shadows. */
  function* aroundOf(parts) {
    const solid = parts.filter((p) => p.op === 0);
    const cuts = parts.filter((p) => p.op === 1);
    const from = [0, 1, 2].map((i) => Math.min(...solid.map((p) => p.low[i])) - 14);
    const size = from.map((v, i) => Math.ceil((Math.max(...solid.map((p) => p.high[i])) + 14 - v) / WIDE) + 1);
    const at = new Float32Array(size[0] * size[1] * size[2]);
    for (let k = 0, n = 0; k < size[2]; k++) {
      for (let j = 0; j < size[1]; j++)
        for (let i = 0; i < size[0]; i++, n++)
          at[n] = nearestOf(solid, cuts, from[0] + i * WIDE, from[1] + j * WIDE, from[2] + k * WIDE);
      yield;
    }
    return between(at, from, size);
  }
  // The lamp from eight sides: whichever way the toy turns, it is between two of them.
  const LAMPS = Array.from({ length: 8 }, (_, i) => [
    Math.sin((i * Math.PI) / 4) * 0.718,
    -0.694,
    Math.cos((i * Math.PI) / 4) * 0.718,
  ]);
  const lightAt = (around, x, y, z, way, to) => {
    let open = 1;
    for (let r = 4; r < 16; r += 5)
      open -= (Math.max(0, r - around(x + way[0] * r, y + way[1] * r, z + way[2] * r)) * 0.66) / r;
    to[0] = clamp(open, 0.15, 1);
    for (let i = 0; i < 8; i++) {
      const [kx, ky, kz] = LAMPS[i];
      // What looks away from the lamp is in its own shadow.
      let g = way[0] * kx + way[1] * ky + way[2] * kz < -0.35 ? 0 : 1;
      if (g)
        for (let j = 0, u = 5; j < 4; j++, u *= 1.85) {
          const e = around(x + way[0] * 2 + kx * u, y + way[1] * 2 + ky * u, z + way[2] * 2 + kz * u);
          g = Math.min(g, 0.5 + (0.5 * e) / (u * 0.32));
        }
      to[i + 1] = smooth(0, 1, g);
    }
  };

  // --- All of it ---

  /** The turn back into a part's own directions. */
  const turnOf = (qx, qy, qz, qw) => [
    1 - 2 * (qy * qy + qz * qz),
    2 * (qx * qy + qz * qw),
    2 * (qx * qz - qy * qw),
    2 * (qx * qy - qz * qw),
    1 - 2 * (qx * qx + qz * qz),
    2 * (qy * qz + qx * qw),
    2 * (qx * qz + qy * qw),
    2 * (qy * qz - qx * qw),
    1 - 2 * (qx * qx + qy * qy),
  ];
  // Half of how wide, high and deep each type of part is in its own directions, apart from an egg, a limb, a cushion.
  const HALVES = {
    3: (x, y) => [x + y, x + y, y],
    4: (x, y) => [x, x, y],
    5: (x, y) => [x * 1.3, x * 1.3, y],
    6: (x, y, z) => [Math.max(x, y), z, Math.max(x, y)],
  };
  // Where the middle of a part is, how far it reaches from there along each axis, and how far at all.
  const boxOfLimb = ([, x, y, z, sx, sy, sz, extra, end]) => {
    const r = Math.max(extra, end);
    return {
      middle: [(x + sx) / 2, (y + sy) / 2, (z + sz) / 2],
      reaches: [x - sx, y - sy, z - sz].map((v) => Math.abs(v) / 2 + r),
      round: Math.hypot(x - sx, y - sy, z - sz) / 2 + r,
    };
  };
  const boxOf = ([type, x, y, z, ...sizes], m) => {
    const half = HALVES[type]?.(...sizes) ?? sizes.slice(0, 3);
    const reaches = [0, 1, 2].map((i) => {
      const along = half.map((v, j) => m[i + j * 3] * v);
      return type ? Math.abs(along[0]) + Math.abs(along[1]) + Math.abs(along[2]) : Math.hypot(...along);
    });
    return { middle: [x, y, z], reaches, round: Math.hypot(...half) };
  };
  /** How ragged the edge of a part is, in units. */
  const raggedOf = (op, k, fur) => {
    if (op === 2) return Math.min(fur * 0.3, 1.4);
    return k > 1 ? 0.6 : 0;
  };
  const partOf = (row, index) => {
    const [type, x, y, z, sx, sy, sz, extra, end, qx, qy, qz, qw, k, fur, stuff, op, limb] = row;
    const m = turnOf(qx, qy, qz, qw);
    const { middle, reaches, round } = type === 1 ? boxOfLimb(row) : boxOf(row, m);
    return {
      ...{ index, type, x, y, z, sx, sy, sz, extra, end, m, fur, stuff, op, limb, round },
      k: Math.max(k, 0.01),
      mx: middle[0],
      my: middle[1],
      mz: middle[2],
      low: middle.map((v, i) => v - reaches[i]),
      high: middle.map((v, i) => v + reaches[i]),
      rough: raggedOf(op, k, fur),
    };
  };

  /**
   * How fine the net has to be around a point: 1 where two things meet, or long hair and short, a half where only the
   * colour changes. A big triangle that lies flat but ends at an edge would look round all over.
   */
  const fold = (near, close, reach) => {
    const there = near.filter((p) => p.op !== 1 && close[p.index] > -reach);
    if (there.every((p) => p.stuff === there[0].stuff)) return 0;
    const deep = there.some(({ stuff, op, fur }) =>
      there.some((p) => p.stuff !== stuff && ((!op && !p.op) || Math.abs(p.fur - fur) > 1.5)),
    );
    return deep ? 1 : 0.5;
  };

  /** How fine the net has to be at every knot of the lattice. */
  function* seamsOf({ cells, owners, spots }, blocks, cell, scores, close) {
    const seams = new Float32Array(cells.length);
    // Whether a block is made of one stuff only.
    const plain = new Map(blocks.map(([near]) => [near, near.every((p) => p.op === 1 || p.stuff === near[0].stuff)]));
    const nowhere = [0, 0, 0];
    for (let n = 0; n < seams.length; n++) {
      if (plain.get(owners[n])) continue;
      stuffsAt(owners[n], spots[n * 3], spots[n * 3 + 1], spots[n * 3 + 2], nowhere, 0, scores, close);
      seams[n] = fold(owners[n], close, cell * 1.1);
      if (n % 256 === 255) yield;
    }
    return seams;
  }
  /** One net: the body, or a limb. */
  function* netOf(list, cell, { scores, close }, care) {
    const grid = latticeOf(list, cell);
    const blocks = yield* blocksOf(list, grid);
    const rough = knotsOf(blocks, grid);
    yield;
    const squares = squaresOf(rough, grid);
    const seams = yield* seamsOf(rough, blocks, cell, scores, close);
    const { now, kept } = joined(rough, seams, grid, care);
    yield;
    return { squares, now, kept, owners: rough.owners };
  }

  // The numbers of a knot while it is sewn: place (3), and where the others begin.
  const ROW = 30;
  const FUR = 3;
  const WAY = 4; // 3
  const LIGHT = 7; // 9
  const LIMB = 16;
  const SWING = 17;
  const BEND = 18; // which way it bends there, and how often that was seen
  const OVER = 20; // how much of the hair the net is put over
  const ROUND = 21; // 8
  const DWARFED = 29; // whether longer hair is right beside it
  /**
   * What is sewn so far: the knots, `made` with those the graphics chip gets (the knot, and the parts that can be seen
   * on the triangle it is the last of: 4), and the corners of all triangles.
   */
  const clothFor = (parts, count) => ({
    parts,
    knots: new Float32Array(4096 * ROW),
    many: 0,
    made: [],
    corners: [],
    scores: new Float32Array(count),
    close: new Float32Array(parts.length),
  });
  const MADE = 5;
  const makeRoom = (cloth, more) => {
    while (cloth.knots.length < (cloth.many + more) * ROW) {
      const wider = new Float32Array(cloth.knots.length * 2);
      wider.set(cloth.knots);
      cloth.knots = wider;
    }
  };

  const way = [0, 0, 0, 0, 0];
  const other = [0, 0, 0, 0, 0];
  const light = new Float32Array(9);
  /** Puts a knot right onto the skin, and finds the way out of it. */
  const onSkin = (near, [x, y, z]) => {
    slope(near, x, y, z, way);
    // Between the two sides of a thin rim the skin is not the nearest one, but where they meet, or the rim is uneven.
    for (let n = 0; n < 4 && way[4] < 0.8 && way[3] < -0.02; n++) {
      const by = Math.max(way[3] / Math.max(way[4], 0.2), -1);
      x -= way[0] * by;
      y -= way[1] * by;
      z -= way[2] * by;
      slope(near, x, y, z, way);
    }
    const rest = field(near, x - way[0] * way[3], y - way[1] * way[3], z - way[2] * way[3]);
    const by = way[3] + rest;
    return [x - way[0] * by, y - way[1] * by, z - way[2] * by];
  };
  /** Turns `way` by a share of the way to `other`. */
  const lean = (h) => {
    const mix = [0, 1, 2].map((i) => way[i] + (other[i] - way[i]) * h);
    const size = Math.hypot(...mix) || 1;
    for (let i = 0; i < 3; i++) way[i] = mix[i] / size;
  };
  /** Where two things are sewn together the skin runs over the seam: pulls a knot out to that, and turns it. */
  const pulled = (x, y, z, fur, others) => {
    let deepest = 99;
    for (const { list, soft } of others) {
      slope(list, x, y, z, other);
      const d = other[3];
      deepest = Math.min(deepest, d);
      if (Math.abs(d) > soft) continue;
      const long = hairAt(list, x, y, z)[1];
      const k = Math.abs(long - fur) > 2 && Math.min(long, fur) < 2 ? 0.8 : soft;
      if (Math.abs(d) > k) continue;
      const h = 0.5 - (0.5 * Math.abs(d)) / k;
      const out = k * h * (1 - h) * (d < 0 ? 1 + d / k : 1);
      lean(h);
      x += way[0] * out;
      y += way[1] * out;
      z += way[2] * out;
    }
    return [x, y, z, deepest];
  };
  const closeTo = (p, x, y, z, far) => Math.hypot(x - p.mx, y - p.my, z - p.mz) < p.round + far;
  /** How much of a limb's swing a point takes part in: little where it is sewn on. */
  const swingAt = ({ root, way: along, long }, x, y, z) => {
    const far = (x - root[0]) * along[0] + (y - root[1]) * along[1] + (z - root[2]) * along[2];
    return 0.55 + 0.45 * smooth(0, 1.3, far / long);
  };
  /** Whether a knot of a limb is so deep in the body that nobody sees it. Long hair closes around something bare. */
  const isHidden = (body, [x, y, z, deep], fur) => {
    const coat = fur < 2 && deep < 16 ? hairAt(body, x, y, z)[1] - fur : 0;
    return deep < (coat > 2 ? coat * 0.3 : -5);
  };
  /** The same, where there is another stuff near at all. */
  const dwarfedBy = ({ scores }, near, x, y, z, fur) => {
    if (fur <= 0.8) return 0;
    const best = scores.indexOf(Math.max(...scores));
    return scores.some((v, s) => s !== best && v > scores[best] - 12) ? dwarfed(near, x, y, z, way, fur) : 0;
  };
  /** Looks around at a knot and writes down all there is to know there. Returns whether it is hidden. */
  const dress = (cloth, piece, near, spot) => {
    const { scores, close, knots } = cloth;
    const { list, limb, others, body } = piece;
    const [x, y, z] = onSkin(near, spot);
    const [ux, uy, uz] = way;
    const fur = combed(near, x, y, z, way);
    const leans = way[0] * ux + way[1] * uy + way[2] * uz < 0.985;
    stuffsAt(near, x, y, z, way, fur * 0.9, scores, close);
    const touching = others.filter(({ list, soft }) => list.some((p) => !p.op && closeTo(p, x, y, z, soft + 1)));
    const place = pulled(x, y, z, fur, touching);
    const [px, py, pz] = place;
    lightAt(piece.around, px + way[0] * fur, py + way[1] * fur, pz + way[2] * fur, way, light);
    const at = cloth.many++ * ROW;
    knots.set([px, py, pz, fur, way[0], way[1], way[2]], at);
    knots.set(light, at + LIGHT);
    knots[at + LIMB] = limb ? limb.slot : 8;
    knots[at + SWING] = limb ? swingAt(limb, x, y, z) : 1;
    // In a corner there is no way past the hair.
    knots[at + BEND] = leans ? -1e6 : 0;
    knots[at + OVER] = 0.96;
    const beside = dwarfedBy(cloth, near, x, y, z, fur);
    if (beside) {
      // Beside longer hair there is no looking out again, and what is short there stands in its shade.
      knots[at + DWARFED] = 1;
      if (beside > 1 && fur < 2) knots[at + LIGHT] *= 0.65;
    } else if (fur > 0.4) {
      const about = list.filter((p) => p.op !== 2 && closeTo(p, x, y, z, fur * 2 + 5));
      roundAt(about, x, y, z, way, fur, knots, at + ROUND);
    }
    return !!limb && isHidden(body, place, fur);
  };
  /** All the knots of a net. Returns the first of them, which are hidden, and how close each is to every part. */
  function* dressAll(cloth, piece, { kept, owners }) {
    makeRoom(cloth, kept.length);
    const all = cloth.parts.length;
    const first = cloth.many;
    const hidden = [];
    const seen = new Float32Array(kept.length * all);
    for (const [n, spot] of kept.entries()) {
      hidden.push(dress(cloth, piece, owners[spot[3]], spot));
      seen.set(cloth.close, n * all);
      if (n % 128 === 127) yield;
    }
    return { first, hidden, seen };
  }

  /**
   * The parts that can be seen somewhere on a triangle, in the order they were sewn on, for `reach` around its corners.
   * One is enough where all of them are made of the same stuff.
   */
  const visible = (parts, seen, corners, reach) => {
    const all = parts.length;
    const [a, b, c] = corners.map((n) => n * all);
    const most = (p) => Math.max(seen[a + p], seen[b + p], seen[c + p]);
    const near = (p) => most(p) > -reach - parts[p].rough / 2;
    // Paint on something that is not even near is nowhere to be seen, however far through it reaches.
    const under = Math.max(
      parts.findIndex(({ op }, p) => !op && near(p)),
      0,
    );
    // Paint that covers all of it hides what is painted under it, and the skin unless something else is sewn on.
    const covers = (p) => parts[p].op === 2 && Math.min(seen[a + p], seen[b + p], seen[c + p]) > reach;
    let from = all - 1;
    while (from > under && !covers(from)) from--;
    const found = [];
    for (let p = from; p < all; p++) if (near(p)) found.push([most(p), p]);
    found.sort((one, two) => two[0] - one[0]);
    const some = found.slice(0, 4).map(([, p]) => p);
    if (some.every((p) => parts[p].stuff === parts[some[0]].stuff)) return [some[0]];
    return some.sort((one, two) => one - two);
  };
  /** Hands out the corners of a net. The one that comes last in a triangle says what is seen there. */
  const cornersFor = (made, first, many) => {
    const last = new Map(); // knot and parts -> the corner that says so
    const any = new Int32Array(many).fill(-1); // knot -> a corner there
    const free = new Uint8Array(many); // whether that one says nothing yet
    const make = (n) => made.push(first + n, 0, 0, 0, 0) / MADE - 1;
    const cornerOf = (n) => {
      if (any[n] < 0) {
        any[n] = make(n);
        free[n] = 1;
      }
      return any[n];
    };
    const lastOf = (n, some) => {
      const key = `${n} ${some}`;
      let at = last.get(key);
      if (at !== undefined) return at;
      at = cornerOf(n);
      if (free[n]) free[n] = 0;
      else at = make(n);
      for (const [i, p] of some.entries()) made[at * MADE + 1 + i] = p + 1;
      last.set(key, at);
      return at;
    };
    return { cornerOf, lastOf, has: (n, some) => last.has(`${n} ${some}`) };
  };
  /** How round it is there: how much the hairs of two neighbours spread, for the way between them. */
  const bend = (knots, p, q) => {
    let long = 0;
    let turn = 0;
    for (let i = 0; i < 3; i++) {
      const step = knots[p + i] - knots[q + i];
      long += step * step;
      turn += step * (knots[p + WAY + i] - knots[q + WAY + i]);
    }
    if (long < 1e-4) return;
    for (const at of [p, q]) {
      knots[at + BEND] += turn / long;
      knots[at + BEND + 1]++;
    }
  };
  /** The triangles of a net. */
  function* triangles({ parts, knots, made, corners }, { squares, now }, { seen, hidden, first }) {
    const { cornerOf, lastOf, has } = cornersFor(made, first, hidden.length);
    const across = (a, b) => {
      const p = (first + a) * ROW;
      const q = (first + b) * ROW;
      return (knots[p] - knots[q]) ** 2 + (knots[p + 1] - knots[q + 1]) ** 2 + (knots[p + 2] - knots[q + 2]) ** 2;
    };
    const triangle = (a, b, c) => {
      if (a === b || b === c || a === c) return;
      for (const [n, m] of [
        [a, b],
        [b, c],
        [c, a],
      ])
        bend(knots, (first + n) * ROW, (first + m) * ROW);
      if (hidden[a] && hidden[b] && hidden[c]) return;
      const reach = 0.6 * Math.sqrt(Math.max(across(a, b), across(b, c), across(c, a))) + 0.4;
      const some = visible(parts, seen, [a, b, c], reach);
      const [k, l, m] = [
        [a, b, c],
        [b, c, a],
        [c, a, b],
      ].reduce((best, one) => (has(one[2], some) ? one : best));
      const end = lastOf(m, some);
      corners.push(cornerOf(k), cornerOf(l), end);
    };
    for (let i = 0; i < squares.length; i += 4) {
      const [a, b, c, d] = [now[squares[i]], now[squares[i + 1]], now[squares[i + 2]], now[squares[i + 3]]];
      if (across(a, c) < across(b, d)) {
        triangle(a, b, c);
        triangle(a, c, d);
      } else {
        triangle(a, b, d);
        triangle(b, c, d);
      }
      if (i % 2048 === 2044) yield;
    }
  }

  // --- What the graphics chip gets ---

  const tips = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
  /** Which way a triangle looks when it is put so far over the hair. */
  const facing = ({ knots, made, corners }, n, high) => {
    const [a, b, c] = tips;
    for (let i = 0; i < 3; i++) {
      const at = made[corners[n + i] * MADE] * ROW;
      const long = high * knots[at + FUR] * knots[at + OVER];
      for (let j = 0; j < 3; j++) tips[i][j] = knots[at + j] + knots[at + WAY + j] * long;
    }
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  /** Around a corner the hairs come together, and a net over their tips would fold: there it stays lower. */
  const unfold = (cloth) => {
    const { knots, made, corners } = cloth;
    for (let n = 0; n < corners.length; n += 3) {
      const [ax, ay, az] = facing(cloth, n, 0);
      const [bx, by, bz] = facing(cloth, n, 1);
      if (ax * bx + ay * by + az * bz > 0.15 * Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)) continue;
      for (let i = 0; i < 3; i++) knots[made[corners[n + i] * MADE] * ROW + OVER] *= 0.85;
    }
  };
  /** The knots as the graphics chip wants them, see `KNOT`. */
  const packed = ({ knots, made }) => {
    const total = made.length / MADE;
    const net = new ArrayBuffer(total * KNOT);
    const words = new Int16Array(net);
    const bytes = new Uint8Array(net);
    for (let i = 0; i < total; i++) {
      const row = made[i * MADE] * ROW;
      const at = i * KNOT;
      for (let j = 0; j < 8; j++) {
        words[at / 2 + j] = Math.round(knots[row + j] * (j < WAY ? 200 : 32767));
        bytes[at + 16 + j] = Math.round(knots[row + LIGHT + 1 + j] * 255);
        bytes[at + 32 + j] = Math.round(knots[row + ROUND + j] * 255);
      }
      for (let j = 0; j < 4; j++) bytes[at + 24 + j] = made[i * MADE + 1 + j];
      bytes[at + 28] = knots[row + LIMB];
      bytes[at + 29] = Math.round(knots[row + OVER] * 255);
      bytes[at + 30] = Math.round(knots[row + SWING] * 255);
      bytes[at + 31] = knots[row + DWARFED] * 255;
    }
    return net;
  };
  const CHANCE = [0.7548776662, 0.569840291, 0.3176720367];
  /**
   * Hairs, for pictures big enough to see one: each is a place on some triangle, with everything a knot knows there,
   * but for the parts its stuff and three random numbers. Spread evenly however many of them are drawn, so the first few
   * do for a smaller picture.
   */
  function* hairsOf({ parts, knots, made, corners, scores, close }, most, stuffs) {
    const bare = (n) => knots[made[corners[n] * MADE] * ROW + FUR] < 0.4;
    const grown = []; // the first corner of every triangle with hair on it
    const upTo = []; // how much skin there is up to and with it
    let skin = 0;
    for (let n = 0; n < corners.length; n += 3) {
      if (bare(n) && bare(n + 1) && bare(n + 2)) continue;
      skin += Math.hypot(...facing({ knots, made, corners }, n, 0));
      grown.push(n);
      upTo.push(skin);
    }
    const net = new ArrayBuffer(most * KNOT);
    const words = new Int16Array(net);
    const bytes = new Uint8Array(net);
    const row = new Float64Array(ROW);
    const way = [0, 0, 0];
    let many = 0;
    for (let i = 0; i < most && skin; i++) {
      if (i % 1024 === 1023) yield;
      const at = ((i * 0.8191725134) % 1) * skin;
      let low = 0;
      let high = upTo.length - 1;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (upTo[mid] < at) low = mid + 1;
        else high = mid;
      }
      const n = grown[low];
      let u = (i * 0.6710436067) % 1;
      let v = (i * 0.5497004779) % 1;
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const a = made[corners[n] * MADE] * ROW;
      const b = made[corners[n + 1] * MADE] * ROW;
      const c = made[corners[n + 2] * MADE] * ROW;
      for (let k = 0; k <= SWING; k++) row[k] = knots[a + k] * (1 - u - v) + knots[b + k] * u + knots[c + k] * v;
      const size = Math.sqrt(row[WAY] ** 2 + row[WAY + 1] ** 2 + row[WAY + 2] ** 2) || 1;
      for (let k = 0; k < 3; k++) way[k] = row[WAY + k] / size;
      // Most triangles are all of one stuff.
      const last = corners[n + 2] * MADE;
      let { stuff, fur } = parts[made[last + 1] - 1];
      if (made[last + 2]) {
        const some = [1, 2, 3, 4].map((k) => parts[made[last + k] - 1]).filter(Boolean);
        stuffsAt(some, row[0], row[1], row[2], way, row[FUR] * 0.9, scores, close);
        stuff = scores.indexOf(Math.max(...scores));
        fur = Math.max(...some.map((p) => (p.stuff === stuff ? p.fur : 0)));
      }
      const long = Math.min(row[FUR], fur * 1.3);
      // Knitted and smooth things have none.
      if (long < 0.4 || stuffs[stuff] >= 48) continue;
      const to = many++ * KNOT;
      for (let j = 0; j < 3; j++) {
        words[to / 2 + j] = Math.round(row[j] * 200);
        words[to / 2 + WAY + j] = Math.round(way[j] * 32767);
        bytes[to + 25 + j] = (((i + 1) * CHANCE[j]) % 1) * 256;
      }
      words[to / 2 + FUR] = Math.round(long * 200);
      words[to / 2 + LIGHT] = Math.round(row[LIGHT] * 32767);
      for (let j = 0; j < 8; j++) bytes[to + 16 + j] = Math.round(row[LIGHT + 1 + j] * 255);
      bytes[to + 24] = stuffs[stuff];
      bytes[to + 28] = knots[a + LIMB];
      bytes[to + 30] = Math.round(row[SWING] * 255);
    }
    return net.slice(0, many * KNOT);
  }
  /** The triangles from the back to the front: hair is seen through, so what is behind it has to be there already. */
  const sorted = ({ knots, made, corners }) => {
    const z = (n) => knots[made[corners[n] * MADE] * ROW + 2];
    const steps = Array.from({ length: 128 }, () => []);
    for (let n = 0; n < corners.length; n += 3)
      steps[clamp(Math.round((z(n) + z(n + 1) + z(n + 2)) / 6) + 64, 0, 127)].push(n);
    return steps.flat();
  };
  /**
   * Where two things meet the eye may look past one through its hair and never leave it before the other, and long hair
   * is thin where it ends: there the skin is drawn as well. It is what is around every corner, and under hair longer
   * than `long`.
   */
  function* aroundCorners({ knots, many, made, corners }, long) {
    const near = new Uint8Array(many);
    for (let i = 0; i < many; i++) {
      const [turn, times] = [knots[i * ROW + BEND], knots[i * ROW + BEND + 1]];
      near[i] = turn < -0.02 * (times || 1) ? 1 : 0;
    }
    const three = (n) => [made[corners[n] * MADE], made[corners[n + 1] * MADE], made[corners[n + 2] * MADE]];
    const all = Array.from({ length: corners.length / 3 }, (_, n) => n * 3);
    for (let round = 0; round < 2; round++) {
      const grown = near.slice();
      for (const n of all) {
        const [a, b, c] = three(n);
        if (near[a] || near[b] || near[c]) grown[a] = grown[b] = grown[c] = 1;
      }
      near.set(grown);
      yield;
    }
    return all.filter((n) => three(n).some((i) => near[i] || knots[i * ROW + FUR] > long));
  }
  /** The corners in the order they are drawn: back to front, once more the other way round, and what is under them. */
  const orderOf = ({ corners }, back, under) => {
    const many = corners.length;
    const order = new Uint16Array(many * 2 + under.length * 3);
    const put = (to, from) => {
      for (let i = 0; i < 3; i++) order[to + i] = corners[from + i];
    };
    for (const [n, from] of back.entries()) {
      put(n * 3, from);
      put(many * 2 - n * 3 - 3, from);
    }
    for (const [n, from] of under.entries()) put(many * 2 + n * 3, from);
    return order;
  };

  /**
   * Sews a character. `parts` are rows of numbers, `limbs` say where each limb hangs, `cell` how fine the net is.
   * Runs a little at a time: every `yield` is a good moment to let the page do something else.
   */
  return function* sew({ parts: rows, limbs, cell, care, stuffs }) {
    const parts = rows.map(partOf);
    const around = yield* aroundOf(parts);
    const of = (slot) => parts.filter((p) => p.op || p.limb === slot);
    const body = of(0);
    const sleeves = limbs.map((limb) => ({ limb, soft: limb.soft, list: of(limb.slot + 1) }));
    const cloth = clothFor(parts, stuffs.length);
    const pieces = [
      { list: body, others: sleeves },
      ...sleeves.map(({ limb, soft, list }) => ({ limb, list, others: [{ list: body, soft }] })),
    ];
    for (const piece of pieces) {
      if (!piece.list.some((p) => !p.op)) continue;
      const net = yield* netOf(piece.list, cell, cloth, care);
      const about = yield* dressAll(cloth, { ...piece, body, around }, net);
      yield* triangles(cloth, net, about);
    }
    for (let round = 0; round < 4; round++) {
      unfold(cloth);
      yield;
    }
    const net = packed(cloth);
    yield;
    const hairs = yield* hairsOf(cloth, care.hairs ?? 0, stuffs);
    const back = sorted(cloth);
    yield;
    // In small pictures hair is a soft skin itself.
    const under = yield* aroundCorners(cloth, care.loose < 1.5 ? 1.5 : Infinity);
    return { net, hairs, order: orderOf(cloth, back, under), many: cloth.corners.length, parts };
  };
};
