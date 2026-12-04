export const T = 32;

export const FLOOR = { GRASS: 0, WOOD: 1, TILE: 2, PORCH: 3, PATH: 4, LANDING: 5, STEP: 6 };
export const WALL = { NONE: 0, WALL: 1, DOOR: 2, WINDOW: 3 };

const FLOOR_COLORS = {
  [FLOOR.GRASS]: { base: '#4d6f3d', alt: ['#456534', '#557a44', '#3f5d32'] },
  [FLOOR.WOOD]: { base: '#8a6a48', alt: ['#826344', '#92734f'] },
  [FLOOR.TILE]: { base: '#cfc9bd', alt: ['#c2bcB0', '#d8d2c6'] },
  [FLOOR.PORCH]: { base: '#96703f', alt: ['#8c6839', '#a07946'] },
  [FLOOR.PATH]: { base: '#9a927e', alt: ['#8f8874', '#a59d89'] },
  [FLOOR.LANDING]: { base: '#7a5c3e', alt: ['#715539', '#846444'] },
  [FLOOR.STEP]: { base: '#8a8578', alt: ['#7f7a6e', '#958f81'] }
};

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

export function createWorld(w, h, floorCount) {
  const floors = [];
  for (let i = 0; i < floorCount; i++) {
    floors.push({
      floor: new Uint8Array(w * h),
      wall: new Uint8Array(w * h)
    });
  }
  return {
    w, h, floors,
    props: [],
    doors: [],
    stairs: [],
    spawn: { x: T * 2, y: T * 2, floor: 0 }
  };
}

export function setFloor(world, f, tx, ty, v) {
  world.floors[f].floor[ty * world.w + tx] = v;
}

export function setWall(world, f, tx, ty, v) {
  world.floors[f].wall[ty * world.w + tx] = v;
}

export function getWall(world, f, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return WALL.WALL;
  return world.floors[f].wall[ty * world.w + tx];
}

export function addProp(world, prop) {
  world.props.push(prop);
  return prop;
}

export function addDoor(world, door) {
  world.doors.push(door);
  for (let i = 0; i < door.tw; i++) {
    setWall(world, door.floor, door.tx + i, door.ty, WALL.DOOR);
  }
}

export function addStairs(world, zone) {
  world.stairs.push(zone);
}

function doorAt(world, f, tx, ty) {
  return world.doors.find((d) => d.floor === f && tx >= d.tx && tx < d.tx + d.tw && ty === d.ty) || null;
}

export function tileSolid(world, f, tx, ty) {
  const w = getWall(world, f, tx, ty);
  if (w === WALL.NONE) return false;
  if (w === WALL.DOOR) {
    const d = doorAt(world, f, tx, ty);
    return !d || !d.open;
  }
  return true;
}

function circleHits(world, f, x, y, r) {
  const minTx = Math.floor((x - r) / T), maxTx = Math.floor((x + r) / T);
  const minTy = Math.floor((y - r) / T), maxTy = Math.floor((y + r) / T);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (!tileSolid(world, f, tx, ty)) continue;
      const cx = Math.max(tx * T, Math.min(x, tx * T + T));
      const cy = Math.max(ty * T, Math.min(y, ty * T + T));
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
    }
  }
  return propRectHit(world, f, x, y, r);
}

function propRectHit(world, f, x, y, r) {
  for (const p of world.props) {
    if (!p.solid || p.floor !== f) continue;
    const cx = Math.max(p.x, Math.min(x, p.x + p.w));
    const cy = Math.max(p.y, Math.min(y, p.y + p.h));
    if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
  }
  return false;
}

export function moveEntity(world, ent, dx, dy) {
  const r = ent.r;
  let nx = ent.x + dx;
  if (!circleHits(world, ent.floor, nx, ent.y, r)) ent.x = nx;
  let ny = ent.y + dy;
  if (!circleHits(world, ent.floor, ent.x, ny, r)) ent.y = ny;
  ent.x = Math.max(r, Math.min(world.w * T - r, ent.x));
  ent.y = Math.max(r, Math.min(world.h * T - r, ent.y));
}

export function pointBlocked(world, f, x, y) {
  return circleHits(world, f, x, y, 1);
}

export function nearbyDoor(world, f, x, y, range) {
  let best = null, bd = range * range;
  for (const d of world.doors) {
    if (d.floor !== f) continue;
    const cx = (d.tx + d.tw / 2) * T;
    const cy = (d.ty + 0.5) * T;
    const dist = (cx - x) ** 2 + (cy - y) ** 2;
    if (dist < bd) { bd = dist; best = d; }
  }
  return best;
}

export function stairsAt(world, f, x, y) {
  for (const s of world.stairs) {
    if (s.from !== f) continue;
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return s;
  }
  return null;
}

function drawFloorTile(ctx, f, tx, ty, kind) {
  const c = FLOOR_COLORS[kind];
  if (!c) return;
  const x = tx * T, y = ty * T;
  const h1 = hash2(tx, ty);
  ctx.fillStyle = c.alt[Math.floor(h1 * c.alt.length)];
  ctx.fillRect(x, y, T, T);
  if (kind === FLOOR.WOOD || kind === FLOOR.PORCH || kind === FLOOR.LANDING) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, y + (h1 > 0.5 ? 10 : 22), T, 1);
    ctx.fillRect(x + Math.floor(h1 * T), y, 1, T);
  } else if (kind === FLOOR.TILE) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, T, 1);
    ctx.fillRect(x, y, 1, T);
    if ((tx + ty) % 2 === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      ctx.fillRect(x + 1, y + 1, T - 1, T - 1);
    }
  } else if (kind === FLOOR.GRASS) {
    if (h1 > 0.75) {
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      ctx.fillRect(x + Math.floor(h1 * 20) + 4, y + Math.floor(hash2(ty, tx) * 20) + 4, 2, 3);
    }
  } else if (kind === FLOOR.STEP) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x, y + ((ty % 2) * 8), T, 2);
  }
}

export function drawFloors(ctx, world, f, view) {
  const t0x = Math.max(0, Math.floor(view.x / T));
  const t1x = Math.min(world.w - 1, Math.floor((view.x + view.w) / T));
  const t0y = Math.max(0, Math.floor(view.y / T));
  const t1y = Math.min(world.h - 1, Math.floor((view.y + view.h) / T));
  for (let ty = t0y; ty <= t1y; ty++) {
    for (let tx = t0x; tx <= t1x; tx++) {
      drawFloorTile(ctx, f, tx, ty, world.floors[f].floor[ty * world.w + tx]);
    }
  }
  for (const s of world.stairs) {
    if (s.from !== f) continue;
    ctx.fillStyle = 'rgba(60,50,40,0.35)';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    const steps = Math.floor(s.h / 8);
    for (let i = 0; i < steps; i++) {
      ctx.fillRect(s.x, s.y + i * 8, s.w, 2);
    }
  }
}

function drawBox(ctx, x, y, pw, ph, h3, cap, face, detail) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 2, y + 2, pw, ph);
  ctx.fillStyle = face;
  ctx.fillRect(x, y + ph - h3, pw, h3);
  ctx.fillStyle = cap;
  ctx.fillRect(x, y - h3, pw, ph);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y - h3, pw, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x, y + ph - h3, pw, 1.5);
  if (detail) detail(ctx, x, y, pw, ph, h3);
}

const PROP_DRAW = {
  sofa: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 1; i < w / 16; i++) c.fillRect(x + i * 16, y - h3 + 3, 1, h - 6);
    c.fillStyle = '#5a3d30';
    c.fillRect(x, y - h3, 4, h);
    c.fillRect(x + w - 4, y - h3, 4, h);
  },
  tvstand: (c, x, y, w, h, h3) => {
    c.fillStyle = '#1c1e22';
    c.fillRect(x + w * 0.2, y - h3 - 8, w * 0.6, 6);
    c.fillStyle = '#3a4a5a';
    c.fillRect(x + w * 0.2 + 1, y - h3 - 7, w * 0.6 - 2, 4);
  },
  rug: (c, x, y, w, h) => {
    c.fillStyle = '#7a4030';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#8f5040';
    c.fillRect(x + 3, y + 3, w - 6, h - 6);
    c.fillStyle = '#6a3428';
    c.fillRect(x + 6, y + 6, w - 12, h - 12);
  },
  bed: (c, x, y, w, h, h3) => {
    c.fillStyle = '#e4ddcc';
    c.fillRect(x + 2, y - h3 + 2, w - 4, h - 4);
    c.fillStyle = '#5a7a9a';
    c.fillRect(x + 2, y - h3 + h * 0.4, w - 4, h * 0.6 - 2);
    c.fillStyle = '#f2ede0';
    c.fillRect(x + 4, y - h3 + 3, w - 8, h * 0.25);
  },
  nightstand: (c, x, y, w, h, h3) => {
    c.fillStyle = '#3a2c1e';
    c.fillRect(x + 2, y - h3 + h3 * 0.5, w - 4, 2);
  },
  wardrobe: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect(x + w / 2 - 1, y - h3, 2, h);
    c.fillStyle = '#c9b458';
    c.fillRect(x + w / 2 - 4, y - h3 + h / 2 - 1, 2, 2);
    c.fillRect(x + w / 2 + 2, y - h3 + h / 2 - 1, 2, 2);
  },
  fridge: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.fillRect(x + 2, y - h3 + 6, w - 4, 1.5);
    c.fillStyle = '#8a8f94';
    c.fillRect(x + w - 5, y - h3 + 8, 2, 6);
  },
  counter: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 1; i < w / 20; i++) c.fillRect(x + i * 20, y - h3, 1, h);
  },
  sink: (c, x, y, w, h, h3) => {
    c.fillStyle = '#b8bdc2';
    c.beginPath();
    c.ellipse(x + w / 2, y - h3 + h / 2, w * 0.3, h * 0.3, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#7a838a';
    c.fillRect(x + w / 2 - 1, y - h3 + h / 2 - 4, 2, 4);
  },
  stove: (c, x, y, w, h, h3) => {
    c.fillStyle = '#2a2c30';
    [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]].forEach(([fx, fy]) => {
      c.beginPath();
      c.arc(x + w * fx, y - h3 + h * fy, 3, 0, TAU);
      c.fill();
    });
  },
  table: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.fillRect(x + 3, y - h3 + 3, w - 6, h - 6);
  },
  chair: (c, x, y, w, h, h3) => {
    c.fillStyle = '#4a3a28';
    c.fillRect(x + 1, y - h3, w - 2, 2);
  },
  bookshelf: (c, x, y, w, h, h3) => {
    const colors = ['#8a3a2e', '#3f6d8a', '#4f7a3d', '#8a7a2e', '#6a4a8a'];
    for (let i = 0; i < w - 6; i += 3) {
      c.fillStyle = colors[(i / 3 | 0) % colors.length];
      c.fillRect(x + 3 + i, y - h3 + 2, 2, h - 4);
    }
  },
  toilet: (c, x, y, w, h, h3) => {
    c.fillStyle = '#f2f0ea';
    c.beginPath();
    c.ellipse(x + w / 2, y - h3 + h * 0.65, w * 0.32, h * 0.28, 0, 0, TAU);
    c.fill();
  },
  bathtub: (c, x, y, w, h, h3) => {
    c.fillStyle = '#9fc4d0';
    c.fillRect(x + 3, y - h3 + 3, w - 6, h - 6);
  },
  plant: (c, x, y, w, h, h3) => {
    c.fillStyle = '#8a3a2e';
    c.fillRect(x + w / 2 - 3, y - h3 + h - 6, 6, 6);
    c.fillStyle = '#3d6b33';
    c.beginPath();
    c.arc(x + w / 2, y - h3 + h / 2, 6, 0, TAU);
    c.fill();
    c.fillStyle = '#4f8a42';
    c.beginPath();
    c.arc(x + w / 2 - 2, y - h3 + h / 2 - 2, 3.5, 0, TAU);
    c.fill();
  },
  tree: (c, x, y, w, h) => {
    c.fillStyle = '#4a3320';
    c.fillRect(x + w / 2 - 2.5, y + h / 2 - 2.5, 5, 5);
    c.fillStyle = '#2d4a26';
    c.beginPath();
    c.arc(x + w / 2, y + h / 2 - 4, w / 2, 0, TAU);
    c.fill();
    c.fillStyle = '#3d6330';
    c.beginPath();
    c.arc(x + w / 2 - 3, y + h / 2 - 7, w / 3, 0, TAU);
    c.fill();
  },
  fence: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.2)';
    for (let i = 2; i < w - 2; i += 6) c.fillRect(x + i, y - h3 + 1, 2, h3 - 2);
  },
  railing: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 2; i < w - 2; i += 8) c.fillRect(x + i, y - h3 + 1, 2, h3 - 2);
  },
  mailbox: (c, x, y, w, h, h3) => {
    c.fillStyle = '#5a4632';
    c.fillRect(x + w / 2 - 1, y - h3, 2, h3);
    c.fillStyle = '#4f6d8a';
    c.fillRect(x + w / 2 - 4, y - h3 - 4, 8, 4);
  },
  desk: (c, x, y, w, h, h3) => {
    c.fillStyle = '#8a8478';
    c.fillRect(x + w - 8, y - h3 + 2, 5, 4);
  },
  dresser: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x + 2, y - h3 + h * 0.5, w - 4, 1.5);
    c.fillStyle = '#c9b458';
    c.fillRect(x + w / 2 - 2, y - h3 + h * 0.3, 4, 1.5);
    c.fillRect(x + w / 2 - 2, y - h3 + h * 0.65, 4, 1.5);
  }
};

export function drawProps(ctx, world, f, view) {
  const list = world.props
    .filter((p) => p.floor === f && p.x + p.w > view.x && p.x < view.x + view.w && p.y + p.h > view.y - 20 && p.y < view.y + view.h + 20)
    .sort((a, b) => (a.y + a.h) - (b.y + b.h));
  for (const p of list) {
    if (p.h3 === 0 || p.flat) {
      if (p.kind !== 'tree') {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fillRect(p.x + 1, p.y + 1, p.w, p.h);
        ctx.fillStyle = p.color || '#7a4030';
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
      if (PROP_DRAW[p.kind]) PROP_DRAW[p.kind](ctx, p.x, p.y, p.w, p.h, 0);
    } else {
      drawBox(ctx, p.x, p.y, p.w, p.h, p.h3, p.color, p.face || shade(p.color), PROP_DRAW[p.kind]);
    }
  }
}

const shadeCache = {};
function shade(hex) {
  if (shadeCache[hex]) return shadeCache[hex];
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (n >> 16) - 30), g = Math.max(0, ((n >> 8) & 255) - 30), b = Math.max(0, (n & 255) - 30);
  const out = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  shadeCache[hex] = out;
  return out;
}

export function drawWalls(ctx, world, f, view, player) {
  const t0x = Math.max(0, Math.floor(view.x / T) - 1);
  const t1x = Math.min(world.w - 1, Math.floor((view.x + view.w) / T) + 1);
  const t0y = Math.max(0, Math.floor(view.y / T) - 1);
  const t1y = Math.min(world.h - 1, Math.floor((view.y + view.h) / T) + 2);
  const pTileY = player ? Math.floor(player.y / T) : -99;

  for (let ty = t0y; ty <= t1y; ty++) {
    for (let tx = t0x; tx <= t1x; tx++) {
      const code = getWall(world, f, tx, ty);
      if (code === WALL.NONE) continue;
      let alpha = 1;
      const dy = ty - pTileY;
      if (player && dy >= 1 && dy <= 2) alpha = dy === 1 ? 0.3 : 0.55;
      ctx.save();
      ctx.globalAlpha = alpha;
      const x = tx * T, y = ty * T;
      const H = 20;
      if (code === WALL.WALL) {
        drawWallTile(ctx, x, y, T, T, H, f, tx, ty);
      } else if (code === WALL.WINDOW) {
        drawWallTile(ctx, x, y, T, T, H, f, tx, ty);
        ctx.fillStyle = '#8fb8c9';
        ctx.fillRect(x + 4, y + T - H + 3, T - 8, H - 8);
        ctx.fillStyle = '#b8dae6';
        ctx.fillRect(x + 4, y + T - H + 3, T - 8, 2);
        ctx.fillStyle = '#5a4632';
        ctx.fillRect(x + T / 2 - 1, y + T - H + 3, 2, H - 8);
        ctx.fillRect(x + 4, y + T - H / 2, T - 8, 2);
      } else if (code === WALL.DOOR) {
        const d = doorAt(world, f, tx, ty);
        if (d && d.open) {
          ctx.fillStyle = 'rgba(0,0,0,0.1)';
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = '#6a4a2e';
          if (d.orient === 'h') {
            ctx.fillRect(x, y + T - 5, 4, T - 5);
          } else {
            ctx.fillRect(x, y, T - 4, 4);
          }
          ctx.fillStyle = '#7d5a38';
          if (d.orient === 'h') ctx.fillRect(x + T - 5, y + 2, 4, T - 4);
          else ctx.fillRect(x + 2, y + T - 5, T - 4, 4);
        } else {
          ctx.fillStyle = '#5a3f26';
          ctx.fillRect(x, y - H, T, T + H);
          ctx.fillStyle = '#7d5a38';
          ctx.fillRect(x + 2, y - H + 2, T - 4, T + H - 4);
          ctx.fillStyle = '#6a4a2e';
          ctx.fillRect(x + 3, y - H + 3, T - 6, H - 4);
          ctx.fillStyle = '#c9b458';
          const mid = (d && d.tx + d.tw / 2 === tx + 0.5);
          if (mid) ctx.fillRect(x + (d.orient === 'h' ? T - 8 : T - 8), y - 4, 2.5, 2.5);
        }
      }
      ctx.restore();
    }
  }
}

function drawWallTile(ctx, x, y, w, h, H, f, tx, ty) {
  const exterior = isExteriorWall(tx, ty);
  const capC = exterior ? '#b8ab92' : '#cfc2a8';
  const faceC = exterior ? '#8a7d64' : '#a3947a';
  ctx.fillStyle = capC;
  ctx.fillRect(x, y - H, w, h);
  ctx.fillStyle = faceC;
  ctx.fillRect(x, y + h - H, w, H);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x, y - H, w, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x, y + h - H, w, 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  if ((tx + ty) % 2 === 0) ctx.fillRect(x, y - H, w / 2, h);
}

let extCheck = null;
function isExteriorWall(tx, ty) {
  return extCheck ? extCheck(tx, ty) : false;
}

export function setExteriorChecker(fn) {
  extCheck = fn;
}
