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
  const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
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

  /** All the parts of a list melted into each other, one after the other. */
  const field = (list, x, y, z) => {
    let d = 60;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.op === 2) continue;
      const e = away(p, x, y, z);
      if (p.op) {
        const h = clamp(0.5 - (0.5 * (d + e)) / p.k, 0, 1);
        d += (-e - d) * h + p.k * h * (1 - h);
      } else {
        const h = clamp(0.5 + (0.5 * (d - e)) / p.k, 0, 1);
        d += (e - d) * h - p.k * h * (1 - h);
      }
    }
    return d;
  };
  /** The way out of a list at a point, and how far out it is there: [x, y, z, distance]. */
  const slope = (list, x, y, z, to) => {
    const e = 0.35;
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

  /**
   * What wins at a point, and by how much: every stuff gets the distance to the edge of its own patch, more than
   * nothing inside. A part covers what came before it wherever it is nearer, paint wherever it reaches. Hair hides what
   * is under it, so parts are asked `high` over the skin, and paint at the roots. `close` gets how much every part is
   * short of being seen. The shader does the same for a few parts, see `stuffAt` there.
   */
  const stuffsAt = (all, x, y, z, way, high, scores, close) => {
    scores.fill(-12);
    close.fill(-12);
    let best = 24;
    const u = x + way[0] * high;
    const v = y + way[1] * high;
    const w = z + way[2] * high;
    for (const p of all) {
      if (p.op === 1) continue;
      let won = 0;
      if (p.op) won = 0.3 + high * 0.1 - away(p, x, y, z);
      else {
        let e = away(p, u, v, w);
        e += 6 * Math.max(e - p.fur - 0.3, 0);
        const more = Math.max(p.fur * 0.25, 0.5) * Math.min(high, 1);
        won = (best - e) / 2 + more;
        best = Math.min(best, e);
        close[p.index] = more - e / 2;
      }
      won = clamp(won, -12, 12);
      if (p.op) close[p.index] = won;
      for (let s = 0; s < scores.length; s++) if (s !== p.stuff && scores[s] > -won) scores[s] = -won;
      if (won > scores[p.stuff]) scores[p.stuff] = won;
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
      else if (p.op) {
        const h = clamp(0.5 - (0.5 * (d + e)) / p.k, 0, 1);
        d += (-e - d) * h + p.k * h * (1 - h);
      } else {
        const h = clamp(0.5 + (0.5 * (d - e)) / p.k, 0, 1);
        fur += (p.fur - fur) * h;
        d += (e - d) * h - p.k * h * (1 - h);
      }
    }
    hair[0] = d;
    hair[1] = fur;
    return hair;
  };
  /**
   * Combs the hair that grows out of a point of the skin: `way` turns to where its tip is. In a corner the hairs of
   * both sides lean on each other and grow out along the middle. Returns how long they are.
   */
  const tip = [0, 0, 0, 0];
  const combed = (all, x, y, z, way) => {
    const fur = hairAt(all, x, y, z)[1];
    if (fur < 1 || all.length < 2) return fur;
    const [d, own] = hairAt(all, x + way[0] * fur, y + way[1] * fur, z + way[2] * fur);
    if (d > fur * 0.95 && own > fur * 0.95) return fur;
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
   * edge it may go on flat. `most` is the most of that where the skin does not rise again.
   */
  const goesOn = (over, tall, high, wide, sin, most) => {
    const fall = (wide + high) * sin;
    const cos = Math.sqrt(1 - sin * sin);
    const step = high * 0.75;
    for (let n = 0; n < 8; n++) {
      const r = fall * 2.4 + n * step;
      const e = over(cos * r, tall - r * sin);
      if (e > high) return Math.min((n * step) / (2 * fall), most);
      // The skin rises there, or it is only the next thing further down.
      if (e < 0) return Math.min((8 * step) / (2 * fall), r * sin < tall ? 3 : 0.45);
    }
    return Math.min((8 * step) / (2 * fall), most);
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
    const away = overs.map((over) => over(long, tall));
    const ball = (d, far) => (d > high ? (high * high + far * far - d * d) / (2 * (d - high)) : 1e4);
    const wides = away.map((d, i) => {
      const wide = ball(d, long);
      if (wide > FLAT * 3) return wide;
      // Right behind a round edge it may be flat, and a ball looks the same from further away.
      const beyond = overs[i](long * 2.5, tall);
      return beyond > high ? Math.max(wide, ball(beyond, long * 2.5)) : wide;
    });
    // Long hair is never so even that it ends like a wall.
    const least = (d) => (fur > 6 ? 0.05 : d < high - 0.15 ? 0 : d < high + 0.01 ? 0.004 : 0.015);
    for (const [i, wide] of wides.entries()) {
      let further = 0;
      const ends = fur < 1.5 || wides[(i + 4) % 8] > FLAT; // short, or flat up to an edge
      for (let sin = 0.12; sin < 0.8 && fur > 0.8 && wide < FLAT; sin += 0.2) {
        const fall = (wide + high) * sin;
        if (fall * fall > high * (high + 2 * wide)) break;
        const most = ends || (wide < 14 && sin > 0.3) ? 3 : 0.5;
        further = Math.max(further, goesOn(overs[i], tall, high, wide, sin, most));
      }
      to[at + i] = Math.sqrt(clamp(2 / (Math.max(wide, 2) * (1 + further * further * 6)), least(away[i]), 1));
    }
  };
  const AROUND = [1, -1].flatMap((s) => [
    [s, 0, 0],
    [0, s, 0],
    [0, 0, s],
  ]);
  /** Whether longer hair begins right beside the tip of a hair, and goes on higher than that. */
  const dwarfed = (all, x, y, z, [nx, ny, nz], fur) => {
    const [px, py, pz] = [x + nx * fur, y + ny * fur, z + nz * fur];
    for (const [i, j, k] of AROUND) {
      const down = i * nx + j * ny + k * nz;
      if (Math.abs(down) > 0.75) continue;
      const [d, long] = hairAt(all, px + (i - nx * down) * 5, py + (j - ny * down) * 5, pz + (k - nz * down) * 5);
      if (d < fur + 0.1 && long > fur * 1.4 && long - d > 0.6) return true;
    }
    return false;
  };
  const winner = (scores, from, count) => {
    let best = 0;
    for (let s = 1; s < count; s++) if (scores[from + s] > scores[from + best]) best = s;
    return best;
  };

  /**
   * Neighbours that lie flat and are made of one stuff become one knot, then neighbours of that size, and so on: small
   * triangles are left only where there is something to see. `loose` is how far the net may be from the skin, in units,
   * `rough` how big a triangle on a seam may be. Returns who each knot is now.
   */
  const joined = ({ spots, ways, cells }, seams, { cell, row, sheet, size }, { loose, rough }) => {
    const now = new Int32Array(cells.length);
    const places = [];
    const at = (n) => [spots[n * 3], spots[n * 3 + 1], spots[n * 3 + 2]];
    for (let n = 0; n < cells.length; n++) {
      const k = Math.floor(cells[n] / sheet);
      const j = Math.floor((cells[n] - k * sheet) / row);
      places.push([cells[n] - k * sheet - j * row, j, k]);
      now[n] = n;
    }
    // One entry for each knot that is still there: which one, how many it stands for, all their ways together, whether
    // a seam is near, all their places together, and how far from flat they lie.
    let left = places.map((_, n) => [n, 1, ...[0, 1, 2].map((i) => ways[n * 3 + i]), seams[n], ...at(n), 0]);
    const kept = [];
    for (let shift = 1; left.length; shift++) {
      const wide = (size[0] >> shift) + 1;
      const high = (size[1] >> shift) + 1;
      const long = cell * 2 ** shift;
      const groups = new Map();
      // Somebody who stayed alone in a place keeps everybody else there from growing.
      for (const one of left) {
        const [i, j, k] = places[one[0]];
        const key = (i >> shift) + wide * ((j >> shift) + high * (k >> shift));
        const group = groups.get(key);
        if (group) group.push(one);
        else groups.set(key, [one]);
      }
      left = [];
      for (const group of groups.values()) {
        const all = [group[0][0], 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (const one of group) {
          for (let i = 1; i < 9; i++) all[i] += one[i];
          all[5] = Math.max(all[5] - one[5], one[5]);
          all[9] = Math.max(all[9], one[9]);
        }
        const [, many, x, y, z, seam, px, py, pz] = all;
        const size = Math.sqrt(x * x + y * y + z * z);
        // Two skins one above the other look the same way, too, but are not one.
        for (const one of group) {
          const over =
            ((one[6] / one[1] - px / many) * x +
              (one[7] / one[1] - py / many) * y +
              (one[8] / one[1] - pz / many) * z) /
            size;
          all[9] = Math.max(all[9], Math.abs(over) + one[9]);
        }
        const bent = 0.87 * long * Math.sqrt(Math.max(1 - size / many, 0));
        if (bent < loose && all[9] < loose * 2 && long * seam <= rough && shift < 5) {
          for (const one of group) if (one !== group[0]) now[one[0]] = all[0];
          left.push(all);
        } else for (const one of group) kept.push(one[0]);
      }
      // What did not grow is in the way of its bigger neighbours.
      const stuck = new Set(kept);
      left = left.filter((one) => !stuck.has(one[0]));
    }
    const count = new Map(kept.map((n, i) => [n, i]));
    const sums = kept.map((n) => [0, 0, 0, n, 0]);
    for (let n = 0; n < now.length; n++) {
      let to = n;
      while (now[to] !== to) to = now[to];
      now[n] = to;
    }
    for (let n = 0; n < now.length; n++) {
      const sum = sums[count.get(now[n])];
      for (let i = 0; i < 3; i++) sum[i] += spots[n * 3 + i];
      sum[4]++;
      now[n] = count.get(now[n]);
    }
    return { now, kept: sums.map(([x, y, z, n, many]) => [x / many, y / many, z / many, n]) };
  };

  // --- Light ---

  const WIDE = 6; // the lattice for what is far away
  /** About how far any point is from the whole toy: enough for soft shadows. */
  function* aroundOf(solid, cuts, low, high) {
    const from = low.map((v) => v - 14);
    const size = high.map((v, i) => Math.ceil((v + 14 - from[i]) / WIDE) + 1);
    const at = new Float32Array(size[0] * size[1] * size[2]);
    for (let k = 0, n = 0; k < size[2]; k++) {
      for (let j = 0; j < size[1]; j++)
        for (let i = 0; i < size[0]; i++, n++) {
          const x = from[0] + i * WIDE;
          const y = from[1] + j * WIDE;
          const z = from[2] + k * WIDE;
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
          at[n] = best;
        }
      yield;
    }
    const [sx, sy, sz] = size;
    return (x, y, z) => {
      const u = clamp((x - from[0]) / WIDE, 0, sx - 1.001);
      const v = clamp((y - from[1]) / WIDE, 0, sy - 1.001);
      const w = clamp((z - from[2]) / WIDE, 0, sz - 1.001);
      const n = (u | 0) + sx * ((v | 0) + sy * (w | 0));
      const a = u - (u | 0);
      const b = v - (v | 0);
      const c = w - (w | 0);
      const m = n + sx * sy;
      const mix = (at[n] * (1 - a) + at[n + 1] * a) * (1 - b) + (at[n + sx] * (1 - a) + at[n + sx + 1] * a) * b;
      const more = (at[m] * (1 - a) + at[m + 1] * a) * (1 - b) + (at[m + sx] * (1 - a) + at[m + sx + 1] * a) * b;
      return mix * (1 - c) + more * c;
    };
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

  const partOf = ([type, x, y, z, sx, sy, sz, extra, end, qx, qy, qz, qw, k, fur, stuff, op, limb, reach], index) => {
    // The turn back into the part's own directions.
    const m = [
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
    const half =
      type === 2
        ? [sx, sy, sz]
        : type === 3
          ? [sx + sy, sx + sy, sy]
          : type === 4
            ? [sx, sx, sy]
            : type === 5
              ? [sx * 1.3, sx * 1.3, sy]
              : type === 6
                ? [Math.max(sx, sy), sz, Math.max(sx, sy)]
                : [sx, sy, sz];
    const r = Math.max(extra, end);
    const reaches = [0, 1, 2].map((i) =>
      type === 1
        ? Math.abs([x - sx, y - sy, z - sz][i]) / 2 + r
        : type
          ? Math.abs(m[i] * half[0]) + Math.abs(m[i + 3] * half[1]) + Math.abs(m[i + 6] * half[2])
          : Math.hypot(m[i] * half[0], m[i + 3] * half[1], m[i + 6] * half[2]),
    );
    const mid = type === 1 ? [(x + sx) / 2, (y + sy) / 2, (z + sz) / 2] : [x, y, z];
    return {
      index,
      type,
      x,
      y,
      z,
      sx,
      sy,
      sz,
      extra,
      end,
      m,
      k: Math.max(k, 0.01),
      fur,
      stuff,
      op,
      limb,
      reach2: reach * reach,
      mx: mid[0],
      my: mid[1],
      mz: mid[2],
      round: type === 1 ? Math.hypot(x - sx, y - sy, z - sz) / 2 + r : Math.hypot(...half),
      reaches,
      low: mid.map((v, i) => v - reaches[i]),
      high: mid.map((v, i) => v + reaches[i]),
      rough: op === 2 ? Math.min(fur * 0.9, 2.4) : k > 1 ? 1 : 0,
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

  /** One net: the body, or a limb. */
  function* netOf(list, cell, [count, most], care) {
    const grid = latticeOf(list, cell);
    const blocks = yield* blocksOf(list, grid);
    const rough = knotsOf(blocks, grid);
    yield;
    const squares = squaresOf(rough, grid);
    const scores = new Float32Array(count);
    const close = new Float32Array(most);
    const way = [0, 0, 0];
    const seams = new Float32Array(rough.cells.length);
    const plain = new Map(); // whether a block is made of one stuff only
    for (const [near] of blocks)
      plain.set(
        near,
        near.every((p) => p.op === 1 || p.stuff === near[0].stuff),
      );
    for (let n = 0; n < seams.length; n++) {
      if (plain.get(rough.owners[n])) continue;
      const [x, y, z] = [rough.spots[n * 3], rough.spots[n * 3 + 1], rough.spots[n * 3 + 2]];
      stuffsAt(rough.owners[n], x, y, z, way, 0, scores, close);
      seams[n] = fold(rough.owners[n], close, cell * 1.1);
      if (n % 256 === 255) yield;
    }
    const { now, kept } = joined(rough, seams, grid, care);
    yield;
    return { squares, now, kept, owners: rough.owners };
  }

  /**
   * Sews a character. `parts` are rows of numbers, `limbs` say where each limb hangs, `cell` how fine the net is.
   * Runs a little at a time: every `yield` is a good moment to let the page do something else.
   */
  return function* sew({ parts: rows, limbs, cell, care, stuffs }) {
    const parts = rows.map(partOf);
    const solid = parts.filter((p) => p.op === 0);
    const count = stuffs.length;
    const low = [0, 1, 2].map((i) => Math.min(...solid.map((p) => p.low[i])));
    const high = [0, 1, 2].map((i) => Math.max(...solid.map((p) => p.high[i])));
    const around = yield* aroundOf(
      solid,
      parts.filter((p) => p.op === 1),
      low,
      high,
    );

    // A row of numbers for every knot: place, hair, way, light (9), limb, swing; for corners the way it bends and how
    // often that was seen; how much of the hair the net is over, how round it is (8), whether longer hair is beside it.
    const ROW = 30;
    let knots = new Float32Array(4096 * ROW);
    let many = 0;
    const made = []; // knot, and the parts that can be seen on the triangle it is the last of: 4
    const corners = []; // of all triangles
    const body = parts.filter((p) => p.op || p.limb === 0);
    const lists = [body, ...limbs.map(({ slot }) => parts.filter((p) => p.op || p.limb === slot + 1))];

    const scores = new Float32Array(count);
    const close = new Float32Array(parts.length);
    const way = [0, 0, 0, 0];
    const other = [0, 0, 0, 0];
    const light = new Float32Array(9);

    /** Where two things are sewn together the skin runs over the seam: pulls a knot out to that, and turns it. */
    const pulled = (x, y, z, fur, others) => {
      let deepest = 99;
      for (const { list, soft } of others) {
        slope(list, x, y, z, other);
        const d = other[3];
        if (d > soft || d < -soft) {
          deepest = Math.min(deepest, d);
          continue;
        }
        const long = hairAt(list, x, y, z)[1];
        deepest = Math.min(deepest, d);
        const k = Math.abs(long - fur) > 2 && Math.min(long, fur) < 2 ? 0.8 : soft;
        if (d > k || d < -k) continue;
        const h = 0.5 - (0.5 * Math.abs(d)) / k;
        const out = k * h * (1 - h) * (d < 0 ? 1 + d / k : 1);
        const mix = [0, 1, 2].map((i) => way[i] + (other[i] - way[i]) * h);
        const size = Math.hypot(...mix) || 1;
        for (let i = 0; i < 3; i++) way[i] = mix[i] / size;
        x += way[0] * out;
        y += way[1] * out;
        z += way[2] * out;
      }
      return [x, y, z, deepest];
    };

    for (const [g, list] of lists.entries()) {
      if (!list.some((p) => !p.op)) continue;
      const limb = limbs[g - 1];
      const net = yield* netOf(list, cell, [count, parts.length], care);
      const others = (limb ? [[body, limb]] : limbs.map((one, i) => [lists[i + 1], one])).map(([near, { soft }]) => ({
        list: near,
        soft,
      }));
      const first = many;
      while (knots.length < (many + net.kept.length) * ROW) {
        const more = new Float32Array(knots.length * 2);
        more.set(knots);
        knots = more;
      }
      const hidden = [];
      const seen = new Float32Array(net.kept.length * parts.length);
      for (const [n, spot] of net.kept.entries()) {
        const near = net.owners[spot[3]];
        let [x, y, z] = spot;
        slope(near, x, y, z, way);
        const rest = field(near, x - way[0] * way[3], y - way[1] * way[3], z - way[2] * way[3]);
        x -= way[0] * (way[3] + rest);
        y -= way[1] * (way[3] + rest);
        z -= way[2] * (way[3] + rest);
        const [ux, uy, uz] = way;
        const fur = combed(near, x, y, z, way);
        const leans = way[0] * ux + way[1] * uy + way[2] * uz < 0.985;
        stuffsAt(near, x, y, z, way, fur * 0.9, scores, close);
        seen.set(close, n * parts.length);
        let swing = 1;
        if (limb) {
          const [rx, ry, rz] = limb.root;
          const [wx, wy, wz] = limb.way;
          swing = 0.55 + 0.45 * smooth(0, 1.3, ((x - rx) * wx + (y - ry) * wy + (z - rz) * wz) / limb.long);
        }
        const touching = others.filter(({ list: near, soft }) =>
          near.some((p) => !p.op && Math.hypot(x - p.mx, y - p.my, z - p.mz) < p.round + soft + 1),
        );
        const [px, py, pz, deep] = pulled(x, y, z, fur, touching);
        // Long hair closes around something bare.
        const coat = limb && fur < 2 && deep < 16 ? hairAt(body, px, py, pz)[1] - fur : 0;
        hidden.push(!!limb && deep < (coat > 2 ? coat * 0.7 : -5));
        lightAt(around, px + way[0] * fur, py + way[1] * fur, pz + way[2] * fur, way, light);
        const at = many++ * ROW;
        knots[at] = px;
        knots[at + 1] = py;
        knots[at + 2] = pz;
        knots[at + 3] = fur;
        knots[at + 4] = way[0];
        knots[at + 5] = way[1];
        knots[at + 6] = way[2];
        knots.set(light, at + 7);
        knots[at + 16] = limb ? limb.slot : 8;
        knots[at + 17] = swing;
        // In a corner there is no way past the hair.
        knots[at + 18] = leans ? -1e6 : 0;
        if (fur > 0.4) {
          const about = list.filter(
            (p) => p.op !== 2 && Math.hypot(x - p.mx, y - p.my, z - p.mz) < p.round + fur * 2 + 5,
          );
          roundAt(about, x, y, z, way, fur, knots, at + 21);
        }
        knots[at + 20] = 0.96;
        // Beside longer hair there is no looking out again.
        const best = winner(scores, 0, count);
        const mixed =
          fur > 0.8 &&
          scores.some((score, s) => s !== best && score > scores[best] - 12) &&
          dwarfed(near, x, y, z, way, fur);
        knots[at + 29] = mixed ? 1 : 0;
        if (mixed) knots.fill(0, at + 21, at + 29);
        // What is short beside long hair stands in its shade.
        if (mixed && fur < 2) knots[at + 7] *= 0.65;
        if (n % 128 === 127) yield;
      }
      yield* triangles(net, { seen, hidden, first });
    }

    /**
     * The triangles, each with the parts that can be seen somewhere on it, in the order they were sewn on. One is
     * enough where all of them are made of the same stuff.
     */
    function* triangles({ squares, now }, { seen, hidden, first }) {
      const all = parts.length;
      const last = new Map(); // knot and parts -> the corner that says so
      const any = new Int32Array(hidden.length).fill(-1); // knot -> a corner there
      const free = new Uint8Array(hidden.length); // whether that one says nothing yet
      const cornerOf = (n) => {
        if (any[n] < 0) {
          any[n] = made.length / 5;
          free[n] = 1;
          made.push(first + n, 0, 0, 0, 0);
        }
        return any[n];
      };
      const visible = (a, b, c, reach) => {
        const found = [];
        const least = (p) => Math.min(seen[a * all + p], seen[b * all + p], seen[c * all + p]);
        // Paint that covers all of it hides what is painted under it, and the skin unless something else is sewn on.
        let from = all - 1;
        while (from > 0 && !(parts[from].op === 2 && least(from) > reach)) from--;
        for (let p = from; p < all; p++) {
          const most = Math.max(seen[a * all + p], seen[b * all + p], seen[c * all + p]);
          if (most > -reach - parts[p].rough / 2) found.push([most, p]);
        }
        found.sort((one, two) => two[0] - one[0]);
        const some = found.slice(0, 4).map(([, p]) => p);
        if (some.every((p) => parts[p].stuff === parts[some[0]].stuff)) return [some[0]];
        return some.sort((one, two) => one - two);
      };
      /** The corner of a triangle that comes last and says what is seen there. */
      const lastOf = (n, some) => {
        const key = `${n} ${some}`;
        let at = last.get(key);
        if (at === undefined) {
          at = cornerOf(n);
          if (free[n]) free[n] = 0;
          else {
            at = made.length / 5;
            made.push(first + n, 0, 0, 0, 0);
          }
          for (const [i, p] of some.entries()) made[at * 5 + 1 + i] = p + 1;
          last.set(key, at);
        }
        return at;
      };
      // How round it is there: how much the hairs of two neighbours spread, for the way between them.
      const bend = (a, b) => {
        const p = (first + a) * ROW;
        const q = (first + b) * ROW;
        let long = 0;
        let turn = 0;
        for (let i = 0; i < 3; i++) {
          const step = knots[p + i] - knots[q + i];
          long += step * step;
          turn += step * (knots[p + 4 + i] - knots[q + 4 + i]);
        }
        if (long < 1e-4) return;
        for (const at of [p, q]) {
          knots[at + 18] += turn / long;
          knots[at + 19]++;
        }
      };
      const triangle = (a, b, c) => {
        if (a === b || b === c || a === c) return;
        bend(a, b);
        bend(b, c);
        bend(c, a);
        if (hidden[a] && hidden[b] && hidden[c]) return;
        const reach = 0.6 * Math.sqrt(Math.max(across(a, b), across(b, c), across(c, a))) + 0.4;
        const some = visible(a, b, c, reach);
        const [k, l, m] = [
          [a, b, c],
          [b, c, a],
          [c, a, b],
        ].reduce((best, one) => (last.has(`${one[2]} ${some}`) ? one : best));
        const end = lastOf(m, some);
        corners.push(cornerOf(k), cornerOf(l), end);
      };
      const across = (a, b) => {
        const p = (first + a) * ROW;
        const q = (first + b) * ROW;
        return (knots[p] - knots[q]) ** 2 + (knots[p + 1] - knots[q + 1]) ** 2 + (knots[p + 2] - knots[q + 2]) ** 2;
      };
      for (let i = 0; i < squares.length; i += 4) {
        const a = now[squares[i]];
        const b = now[squares[i + 1]];
        const c = now[squares[i + 2]];
        const d = now[squares[i + 3]];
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

    // Around a corner the hairs come together, and a net over their tips would fold: there it stays lower.
    const tip = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
    const facing = (n, high) => {
      const [a, b, c] = tip;
      for (let i = 0; i < 3; i++) {
        const at = made[corners[n + i] * 5] * ROW;
        const long = high * knots[at + 3] * knots[at + 20];
        for (let j = 0; j < 3; j++) tip[i][j] = knots[at + j] + knots[at + 4 + j] * long;
      }
      const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    };
    for (let round = 0; round < 4; round++) {
      for (let n = 0; n < corners.length; n += 3) {
        const [ax, ay, az] = facing(n, 0);
        const [bx, by, bz] = facing(n, 1);
        if (ax * bx + ay * by + az * bz > 0.15 * Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)) continue;
        for (let i = 0; i < 3; i++) knots[made[corners[n + i] * 5] * ROW + 20] *= 0.6;
      }
      yield;
    }
    // As the graphics chip wants it, see `KNOT`.
    const total = made.length / 5;
    const net = new ArrayBuffer(total * KNOT);
    const words = new Int16Array(net);
    const bytes = new Uint8Array(net);
    for (let i = 0; i < total; i++) {
      const row = made[i * 5] * ROW;
      for (let j = 0; j < 8; j++) words[(i * KNOT) / 2 + j] = Math.round(knots[row + j] * (j < 4 ? 200 : 32767));
      const at = i * KNOT;
      for (let j = 0; j < 8; j++) bytes[at + 16 + j] = Math.round(knots[row + 8 + j] * 255);
      for (let j = 0; j < 4; j++) bytes[at + 24 + j] = made[i * 5 + 1 + j];
      bytes[at + 28] = knots[row + 16];
      bytes[at + 29] = Math.round(knots[row + 20] * 255);
      bytes[at + 30] = Math.round(knots[row + 17] * 255);
      bytes[at + 31] = knots[row + 29] * 255;
      for (let j = 0; j < 8; j++) bytes[at + 32 + j] = Math.round(knots[row + 21 + j] * 255);
    }
    yield;
    // From the back to the front, and once more the other way round: hair is seen through, so what is behind it has to
    // be there already.
    const depth = (n) =>
      knots[made[corners[n] * 5] * ROW + 2] +
      knots[made[corners[n + 1] * 5] * ROW + 2] +
      knots[made[corners[n + 2] * 5] * ROW + 2];
    const steps = Array.from({ length: 128 }, () => []);
    for (let n = 0; n < corners.length; n += 3) steps[clamp(Math.round(depth(n) / 6) + 64, 0, 127)].push(n);
    yield;
    // Where two things meet the eye may look past one through its hair and never leave it before the other: there the
    // skin is drawn as well. It is what is around every corner.
    const near = new Uint8Array(many);
    for (let i = 0; i < many; i++) near[i] = knots[i * ROW + 18] < -0.02 * (knots[i * ROW + 19] || 1) ? 1 : 0;
    const under = [];
    for (let round = 0; round < 3; round++) {
      const grown = near.slice();
      for (let n = 0; n < corners.length; n += 3) {
        const [a, b, c] = [0, 1, 2].map((i) => made[corners[n + i] * 5]);
        if (!near[a] && !near[b] && !near[c]) continue;
        grown[a] = grown[b] = grown[c] = 1;
        if (round === 2) under.push(n);
      }
      near.set(grown);
      yield;
    }
    const order = new Uint16Array(corners.length * 2 + under.length * 3);
    for (const [n, from] of steps.flat().entries())
      for (let i = 0; i < 3; i++) order[n * 3 + i] = order[corners.length * 2 - n * 3 - 3 + i] = corners[from + i];
    for (const [n, from] of under.entries())
      for (let i = 0; i < 3; i++) order[corners.length * 2 + n * 3 + i] = corners[from + i];
    return { net, order, many: corners.length, parts };
  };
};
