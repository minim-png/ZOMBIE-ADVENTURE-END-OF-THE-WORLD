const TAU = Math.PI * 2;

export const T = 32;

export const FLOOR = { GRASS: 0, WOOD: 1, TILE: 2, PORCH: 3, PATH: 4, LANDING: 5, STEP: 6, VOID: 7 };
export const WALL = { NONE: 0, WALL: 1, DOOR: 2, WINDOW: 3 };

const FLOOR_COLORS = {
  [FLOOR.GRASS]: { base: '#4d6f3d', alt: ['#456534', '#557a44', '#3f5d32'] },
  [FLOOR.WOOD]: { base: '#8a6a48', alt: ['#826344', '#92734f'] },
  [FLOOR.TILE]: { base: '#cfc9bd', alt: ['#c2bcB0', '#d8d2c6'] },
  [FLOOR.PORCH]: { base: '#96703f', alt: ['#8c6839', '#a07946'] },
  [FLOOR.PATH]: { base: '#9a927e', alt: ['#8f8874', '#a59d89'] },
  [FLOOR.LANDING]: { base: '#7a5c3e', alt: ['#715539', '#846444'] },
  [FLOOR.STEP]: { base: '#8a8578', alt: ['#7f7a6e', '#958f81'] },
  [FLOOR.VOID]: { base: '#1c1916', alt: ['#181512', '#201c18'] }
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
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return true;
  if (world.floors[f].floor[ty * world.w + tx] === FLOOR.VOID) return true;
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
  const h2 = hash2(ty * 7 + 3, tx * 13 + 1);
  ctx.fillStyle = c.alt[Math.floor(h1 * c.alt.length)];
  ctx.fillRect(x, y, T, T);
  if (kind === FLOOR.WOOD || kind === FLOOR.PORCH || kind === FLOOR.LANDING) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let py = 0; py < T; py += 16) ctx.fillRect(x, y + py, T, 1);
    const seam = 6 + Math.floor(h2 * 20);
    ctx.fillRect(x + seam, y, 1, 8);
    ctx.fillRect(x + ((seam + 14) % T), y + 16, 1, 8);
    if (h2 > 0.72) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y + 16, T, 8);
    }
    if (h2 > 0.9) {
      ctx.fillStyle = 'rgba(40,24,12,0.45)';
      ctx.beginPath();
      ctx.arc(x + 8 + h1 * 16, y + 8 + h1 * 14, 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x, y, T, 2);
  } else if (kind === FLOOR.TILE) {
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.fillRect(x, y, T, 1);
    ctx.fillRect(x, y, 1, T);
    if ((tx + ty) % 2 === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      ctx.fillRect(x + 1, y + 1, T - 1, T - 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    if (h1 > 0.6) ctx.fillRect(x + 4 + Math.floor(h2 * 18), y + 5, 5, 2);
  } else if (kind === FLOOR.GRASS) {
    if (h1 > 0.55) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.beginPath();
      ctx.ellipse(x + h2 * T, y + h1 * T, 9, 5, 0, 0, TAU);
      ctx.fill();
    }
    if (h1 > 0.45) {
      const gx = x + 4 + Math.floor(h2 * 20), gy = y + 5 + Math.floor(h1 * 16);
      ctx.fillStyle = 'rgba(28,48,20,0.55)';
      ctx.fillRect(gx, gy, 1, 4);
      ctx.fillRect(gx + 3, gy + 2, 1, 3);
      ctx.fillRect(gx - 2, gy + 3, 1, 2);
      ctx.fillStyle = 'rgba(120,160,90,0.35)';
      ctx.fillRect(gx + 1, gy + 1, 1, 3);
    }
    if (h1 > 0.86) {
      ctx.fillStyle = h2 > 0.5 ? '#c9c45a' : '#c46a5a';
      ctx.fillRect(x + 6 + Math.floor(h2 * 18), y + 6 + Math.floor(h1 * 8), 2, 2);
    }
  } else if (kind === FLOOR.PATH) {
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.fillRect(x, y, T, 1);
    ctx.fillRect(x, y, 1, T);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(x + 2, y + 2, T - 6, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + hash2(tx * 3 + i, ty) * 28, y + hash2(tx, ty * 5 + i) * 28, 3, 2);
    }
  } else if (kind === FLOOR.STEP) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x, y + ((ty % 2) * 8), T, 2);
  } else if (kind === FLOOR.VOID) {
    if (h1 > 0.8) {
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(x + 4, y + 6, T - 8, 3);
    }
  }
}

export function drawFloors(ctx, world, f, view) {
  const t0x = Math.max(0, Math.floor(view.x / T));
  const t1x = Math.min(world.w - 1, Math.floor((view.x + view.w) / T));
  const t0y = Math.max(0, Math.floor(view.y / T));
  const t1y = Math.min(world.h - 1, Math.floor((view.y + view.h) / T));
  for (let ty = t0y; ty <= t1y; ty++) {
    for (let tx = t0x; tx <= t1x; tx++) {
      let kind = world.floors[f].floor[ty * world.w + tx];
      if (kind === FLOOR.VOID && f > 0) {
        const below = world.floors[f - 1].floor[ty * world.w + tx];
        kind = (below === FLOOR.VOID || below === FLOOR.WOOD || below === FLOOR.TILE) ? FLOOR.GRASS : below;
      }
      drawFloorTile(ctx, f, tx, ty, kind);
    }
  }
  for (let ty = t0y; ty <= t1y; ty++) {
    for (let tx = t0x; tx <= t1x; tx++) {
      const code = world.floors[f].wall[ty * world.w + tx];
      if (code === WALL.NONE) continue;
      if (code === WALL.DOOR) {
        const d = doorAt(world, f, tx, ty);
        if (d && d.open) continue;
      }
      if (ty + 1 < world.h && world.floors[f].wall[(ty + 1) * world.w + tx] === WALL.NONE) {
        const south = world.floors[f].floor[(ty + 1) * world.w + tx];
        if (south !== FLOOR.VOID) {
          const grd = ctx.createLinearGradient(0, (ty + 1) * T, 0, (ty + 1) * T + 7);
          grd.addColorStop(0, 'rgba(0,0,0,0.26)');
          grd.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grd;
          ctx.fillRect(tx * T, (ty + 1) * T, T, 7);
        }
      }
    }
  }

  for (const s of world.stairs) {
    if (s.from !== f) continue;
    ctx.fillStyle = '#6b543c';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    for (let i = 0; i < s.h; i += 8) {
      ctx.fillStyle = i % 16 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(s.x, s.y + i, s.w, 4);
    }
    ctx.strokeStyle = 'rgba(255,240,200,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    const cxm = s.x + s.w / 2;
    ctx.fillStyle = 'rgba(255,240,200,0.4)';
    for (let i = 0; i < 3; i++) {
      const ay = s.y + s.h - 14 - i * 12;
      ctx.beginPath();
      ctx.moveTo(cxm - 6, ay + 6);
      ctx.lineTo(cxm, ay);
      ctx.lineTo(cxm + 6, ay + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawBox(ctx, x, y, pw, ph, h3, cap, face, detail) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x + 3, y + 3, pw, ph);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x + 4, y + ph + 1, pw - 2, 2);
  ctx.fillStyle = face;
  ctx.fillRect(x, y + ph - h3, pw, h3);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x + pw - 3, y + ph - h3, 3, h3);
  ctx.fillStyle = cap;
  ctx.fillRect(x, y - h3, pw, ph);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y - h3, pw, 2);
  ctx.fillRect(x, y - h3, 2, ph);
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.fillRect(x, y - h3 + ph - 3, pw, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.fillRect(x, y + ph - 3, pw, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x, y + ph - h3, pw, 1.5);
  if (detail) detail(ctx, x, y, pw, ph, h3);
}

const PROP_DRAW = {
  sofa: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(x + 5, y - h3 + 4, w - 10, h - 8);
    c.fillStyle = '#5a3d30';
    c.fillRect(x, y - h3, 5, h);
    c.fillRect(x + w - 5, y - h3, 5, h);
    c.fillStyle = '#6d4a3a';
    c.fillRect(x + 5, y - h3 + 2, w - 10, 6);
    c.fillStyle = 'rgba(255,255,255,0.07)';
    c.fillRect(x + 7, y - h3 + 3, w - 14, 2);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(x + w / 2 - 1, y - h3 + 8, 2, h - 12);
  },
  tvstand: (c, x, y, w, h, h3) => {
    c.fillStyle = '#26282e';
    c.fillRect(x + 2, y - h3 + 2, w - 4, h - 4);
    c.fillStyle = '#1a1c20';
    c.fillRect(x + w * 0.15, y - h3 - 9, w * 0.7, 8);
    c.fillStyle = '#2e3f52';
    c.fillRect(x + w * 0.15 + 1, y - h3 - 8, w * 0.7 - 2, 5);
    c.fillStyle = 'rgba(140,190,230,0.25)';
    c.fillRect(x + w * 0.15 + 2, y - h3 - 7, w * 0.7 - 4, 2);
  },
  rug: (c, x, y, w, h, h3, color) => {
    const base = color || '#7a4030';
    c.fillStyle = base;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.fillRect(x + 3, y + 3, w - 6, h - 6);
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(x + 6, y + 6, w - 12, h - 12);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(x + 9, y + 9, w - 18, h - 18);
  },
  bed: (c, x, y, w, h, h3) => {
    c.fillStyle = '#4a3626';
    c.fillRect(x, y - h3, w, h);
    c.fillStyle = '#e4ddcc';
    c.fillRect(x + 2, y - h3 + 2, w - 4, h - 4);
    c.fillStyle = '#5a7a9a';
    c.fillRect(x + 2, y - h3 + h * 0.42, w - 4, h * 0.58 - 2);
    c.fillStyle = 'rgba(255,255,255,0.12)';
    c.fillRect(x + 2, y - h3 + h * 0.42, w - 4, 2);
    c.fillStyle = '#f2ede0';
    c.fillRect(x + 4, y - h3 + 3, w - 8, h * 0.22);
    c.fillStyle = 'rgba(0,0,0,0.08)';
    c.fillRect(x + 4, y - h3 + 3 + h * 0.22, w - 8, 1.5);
  },
  nightstand: (c, x, y, w, h, h3) => {
    c.fillStyle = '#3a2c1e';
    c.fillRect(x + 2, y - h3 + h3 * 0.5, w - 4, 2);
  },
  wardrobe: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.fillRect(x + w / 2 - 1, y - h3 + 2, 2, h - 4);
    c.fillStyle = '#c9b458';
    c.fillRect(x + w / 2 - 4, y - h3 + h / 2 - 1, 2, 2);
    c.fillRect(x + w / 2 + 2, y - h3 + h / 2 - 1, 2, 2);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(x + 2, y - h3 + 2, w - 4, 2);
  },
  fridge: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(x + 2, y - h3 + h * 0.35, w - 4, 1.5);
    c.fillStyle = '#8a8f94';
    c.fillRect(x + w - 5, y - h3 + 5, 2, 5);
    c.fillRect(x + w - 5, y - h3 + h * 0.35 + 4, 2, 7);
    c.fillStyle = 'rgba(255,255,255,0.15)';
    c.fillRect(x + 2, y - h3 + 2, w - 4, 2);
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
    [[0.3, 0.28], [0.7, 0.28], [0.3, 0.62], [0.7, 0.62]].forEach(([fx, fy]) => {
      c.beginPath();
      c.arc(x + w * fx, y - h3 + h * fy, 3, 0, TAU);
      c.fill();
    });
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(x + 3, y - h3 + h - 5, w - 6, 1.5);
  },
  table: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.10)';
    c.fillRect(x + 2, y - h3 + 2, w - 4, h - 4);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(x + 3, y - h3 + 3, w - 6, 1.5);
    c.fillStyle = 'rgba(60,40,24,0.35)';
    c.fillRect(x + 4, y - h3 + h / 2, w - 8, 1);
  },
  chair: (c, x, y, w, h, h3) => {
    c.fillStyle = '#4a3a28';
    c.fillRect(x + 1, y - h3, w - 2, 2);
  },
  bookshelf: (c, x, y, w, h, h3) => {
    c.fillStyle = '#3a2c1e';
    c.fillRect(x, y - h3, w, h);
    const colors = ['#8a3a2e', '#3f6d8a', '#4f7a3d', '#8a7a2e', '#6a4a8a', '#a05a3a'];
    const rows = Math.max(2, Math.floor(h / 12));
    const rh = (h - 5) / rows;
    for (let r = 0; r < rows; r++) {
      const ry = y - h3 + 3 + r * rh;
      let bx = x + 3;
      while (bx < x + w - 5) {
        const bw = 2 + ((bx * 7 + r * 3) % 3);
        c.fillStyle = colors[(((bx + r * 5) / 3) | 0) % colors.length];
        c.fillRect(bx, ry, bw, rh - 2);
        bx += bw + 1;
      }
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(x + 2, ry + rh - 1, w - 4, 1);
    }
  },
  toilet: (c, x, y, w, h, h3) => {
    c.fillStyle = '#f2f0ea';
    c.fillRect(x + w * 0.2, y - h3 + 2, w * 0.6, 4);
    c.beginPath();
    c.ellipse(x + w / 2, y - h3 + h * 0.62, w * 0.32, h * 0.26, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.beginPath();
    c.ellipse(x + w / 2, y - h3 + h * 0.62, w * 0.2, h * 0.15, 0, 0, TAU);
    c.fill();
  },
  bathtub: (c, x, y, w, h, h3) => {
    c.fillStyle = '#e8ecee';
    c.fillRect(x + 1, y - h3 + 1, w - 2, h - 2);
    c.fillStyle = '#9fc4d0';
    c.fillRect(x + 3, y - h3 + 3, w - 6, h - 6);
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.fillRect(x + 5, y - h3 + 5, w * 0.3, 2);
    c.fillStyle = '#8a8f94';
    c.fillRect(x + w - 7, y - h3 + 2, 2, 4);
  },
  plant: (c, x, y, w, h, h3) => {
    c.fillStyle = '#8a3a2e';
    c.fillRect(x + w / 2 - 4, y - h3 + h - 7, 8, 7);
    c.fillStyle = '#a04a3a';
    c.fillRect(x + w / 2 - 4, y - h3 + h - 7, 8, 2);
    c.fillStyle = '#2d5426';
    c.beginPath();
    c.arc(x + w / 2, y - h3 + h / 2, 6.5, 0, TAU);
    c.fill();
    c.fillStyle = '#3d6b33';
    c.beginPath();
    c.arc(x + w / 2 - 2.5, y - h3 + h / 2 - 2.5, 4, 0, TAU);
    c.fill();
    c.fillStyle = '#4f8a42';
    c.beginPath();
    c.arc(x + w / 2 + 2, y - h3 + h / 2 - 1, 3, 0, TAU);
    c.fill();
  },
  tree: (c, x, y, w, h) => {
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.beginPath();
    c.ellipse(x + w / 2 + 3, y + h / 2 + 2, w * 0.55, h * 0.3, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#4a3320';
    c.fillRect(x + w / 2 - 2.5, y + h / 2 - 3, 5, 7);
    c.fillStyle = '#22381d';
    c.beginPath();
    c.arc(x + w / 2 + 2, y + h / 2 - 2, w * 0.48, 0, TAU);
    c.fill();
    c.fillStyle = '#2d4a26';
    c.beginPath();
    c.arc(x + w / 2 - 2, y + h / 2 - 5, w * 0.45, 0, TAU);
    c.fill();
    c.fillStyle = '#3d6330';
    c.beginPath();
    c.arc(x + w / 2 - 4, y + h / 2 - 8, w * 0.3, 0, TAU);
    c.fill();
    c.fillStyle = '#4f7a3c';
    c.beginPath();
    c.arc(x + w / 2 - 5, y + h / 2 - 10, w * 0.18, 0, TAU);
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
  car: (c, x, y, w, h, h3, color) => {
    const base = color || '#7a4438';
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.fillRect(x + 4, y + 4, w, h);
    c.fillStyle = base;
    c.fillRect(x, y - h3, w, h);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(x, y - h3, w, 3);
    c.fillStyle = '#26221e';
    c.fillRect(x + w * 0.28, y - h3 + 4, w * 0.44, h - 10);
    c.fillStyle = 'rgba(140,170,190,0.30)';
    c.fillRect(x + w * 0.30, y - h3 + 6, w * 0.40, (h - 10) / 2);
    c.fillStyle = '#1a1714';
    c.fillRect(x - 2, y + h * 0.15, 6, h * 0.7);
    c.fillRect(x + w - 4, y + h * 0.15, 6, h * 0.7);
    c.fillStyle = 'rgba(60,34,26,0.55)';
    c.fillRect(x + w * 0.05, y - h3 + h * 0.55, w * 0.2, 3);
    c.fillRect(x + w * 0.7, y - h3 + h * 0.3, w * 0.22, 4);
  },
  trash: (c, x, y, w, h, h3) => {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x + 2, y + 2, w, h);
    c.fillStyle = '#3a4148';
    c.fillRect(x, y - h3, w, h);
    c.fillStyle = '#2b3138';
    c.fillRect(x, y - h3, w, 3);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.fillRect(x + 2, y - h3 + 4, 2, h - 8);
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

export function drawProps(ctx, world, f, view, extras) {
  const list = [];
  for (const p of world.props) {
    if (p.floor !== f) continue;
    if (p.x + p.w <= view.x || p.x >= view.x + view.w) continue;
    if (p.y + p.h <= view.y - 20 || p.y >= view.y + view.h + 20) continue;
    list.push({ y: p.flat ? -1e9 : p.y + p.h, prop: p });
  }
  if (extras) for (const e of extras) list.push(e);
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.draw) { it.draw(); continue; }
    const p = it.prop;
    if (p.h3 === 0 || p.flat) {
      if (p.kind !== 'tree') {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fillRect(p.x + 1, p.y + 1, p.w, p.h);
        ctx.fillStyle = p.color || '#7a4030';
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
      if (PROP_DRAW[p.kind]) PROP_DRAW[p.kind](ctx, p.x, p.y, p.w, p.h, 0, p.color);
    } else {
      drawBox(ctx, p.x, p.y, p.w, p.h, p.h3, p.color, p.face || shade(p.color), PROP_DRAW[p.kind]);
    }
  }
}

function fillQuad(ctx, p1, p2, p3, p4) {
  ctx.beginPath();
  ctx.moveTo(p1[0], p1[1]);
  ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(p3[0], p3[1]);
  ctx.lineTo(p4[0], p4[1]);
  ctx.closePath();
  ctx.fill();
}

function drawDoorLeaf(ctx, hx, hy, angle, L, th, H) {
  const ux = Math.cos(angle), uy = Math.sin(angle);
  const vx = -uy, vy = ux;
  const A = [hx, hy];
  const B = [hx + ux * L, hy + uy * L];
  const C = [B[0] + vx * th, B[1] + vy * th];
  const D = [A[0] + vx * th, A[1] + vy * th];
  const up = (pt) => [pt[0], pt[1] - H];
  const At = up(A), Bt = up(B), Ct = up(C), Dt = up(D);

  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  fillQuad(ctx, [A[0] + 2, A[1] + 2], [B[0] + 2, B[1] + 2], [C[0] + 2, C[1] + 2], [D[0] + 2, D[1] + 2]);

  const sil = vy > 0 ? [Dt, Ct, C, D] : [At, Bt, B, A];
  ctx.fillStyle = '#8a6134';
  fillQuad(ctx, sil[0], sil[1], sil[2], sil[3]);

  const topA = sil[0], topB = sil[1], botA = sil[3], botB = sil[2];
  const corner = (t, hf) => {
    const x = topA[0] + (topB[0] - topA[0]) * t;
    const yT = topA[1] + (topB[1] - topA[1]) * t;
    const yB = botA[1] + (botB[1] - botA[1]) * t;
    return [x, yT + (yB - yT) * hf];
  };
  ctx.fillStyle = 'rgba(0,0,0,0.17)';
  fillQuad(ctx, corner(0.12, 0.2), corner(0.44, 0.2), corner(0.44, 0.82), corner(0.12, 0.82));
  fillQuad(ctx, corner(0.56, 0.2), corner(0.88, 0.2), corner(0.88, 0.82), corner(0.56, 0.82));

  if (uy > 0.05) {
    ctx.fillStyle = '#6a4a2e';
    fillQuad(ctx, Bt, Ct, B, C);
  } else if (uy < -0.05) {
    ctx.fillStyle = '#6a4a2e';
    fillQuad(ctx, At, Dt, A, D);
  }

  ctx.fillStyle = '#a8763e';
  fillQuad(ctx, At, Bt, Ct, Dt);
  ctx.strokeStyle = 'rgba(255,235,200,0.30)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(topA[0], topA[1]);
  ctx.lineTo(topB[0], topB[1]);
  ctx.stroke();

  const hp = corner(0.78, 0.5);
  ctx.fillStyle = '#c9b458';
  ctx.fillRect(hp[0] - 1.2, hp[1] - 1.2, 2.4, 2.4);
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
  for (let ty = t0y; ty <= t1y; ty++) {
    for (let tx = t0x; tx <= t1x; tx++) {
      const code = getWall(world, f, tx, ty);
      if (code === WALL.NONE) continue;
      let alpha = 1;
      const dRef = code === WALL.DOOR ? doorAt(world, f, tx, ty) : null;
      if (player) {
        const py = player.y, px2 = player.x;
        const overlapY = py > ty * T - 26 && py < ty * T + T;
        const overlapX = px2 > tx * T - 18 && px2 < tx * T + T + 18;
        if (overlapY && overlapX) alpha = 0.35;
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      const x = tx * T, y = ty * T;
      const H = 26;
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
        const horiz = !d || d.orient === 'h';
        if (d && d.open) {
          ctx.fillStyle = '#a08a68';
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(x, y + T - 3, T, 3);
          ctx.fillStyle = '#4a3626';
          if (horiz) {
            ctx.fillRect(x, y - H, 3, T + H);
            ctx.fillRect(x + T - 3, y - H, 3, T + H);
          } else {
            ctx.fillRect(x, y - H, T, 3);
            ctx.fillRect(x, y + T - 3, T, 3);
          }
          const first = !d || tx === d.tx;
          const last = d ? tx === d.tx + d.tw - 1 : true;
          let angle, hgx, hgy;
          if (horiz) {
            if (first) {
              angle = -0.6;
              hgx = x + 3.5;
              hgy = y + T - 2;
            } else {
              angle = Math.PI + 0.6;
              hgx = x + T - 3.5;
              hgy = y + T - 2;
            }
          } else {
            angle = Math.PI / 2 - 0.6;
            hgx = x + 2;
            hgy = y + 3.5;
          }
          drawDoorLeaf(ctx, hgx, hgy, angle, T - 7, 6, 17);
        } else {
          ctx.fillStyle = '#4a3626';
          ctx.fillRect(x, y - H, T, T + H);
          ctx.fillStyle = '#8a6134';
          ctx.fillRect(x + 2.5, y - H + 2.5, T - 5, T + H - 5);
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.fillRect(x + 2.5, y - H + 2.5, T - 5, 3);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x + 5.5, y - H + 5, T - 11, (T + H) * 0.42);
          ctx.fillRect(x + 5.5, y - H + (T + H) * 0.5, T - 11, (T + H) * 0.36);
          ctx.fillStyle = '#c9b458';
          const isFirst = !d || d.tx === tx;
          if (isFirst) ctx.fillRect(x + (horiz ? T - 8 : T - 8), y + 2, 2.5, 2.5);
        }
      }
      ctx.restore();
    }
  }
}

export function drawRoof(ctx, house, view) {
  const ox = 6, oy = 6;
  const x = house.x0 * T - ox;
  const y = house.y0 * T - oy;
  const w = (house.x1 - house.x0 + 1) * T + ox * 2;
  const h = (house.y1 - house.y0 + 1) * T + oy * 2;

  const gs = ctx.createLinearGradient(0, y + h, 0, y + h + 20);
  gs.addColorStop(0, 'rgba(0,0,0,0.32)');
  gs.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gs;
  ctx.fillRect(x, y + h, w, 20);
  const ge = ctx.createLinearGradient(x + w, 0, x + w + 16, 0);
  ge.addColorStop(0, 'rgba(0,0,0,0.26)');
  ge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ge;
  ctx.fillRect(x + w, y, 16, h);

  const ridge = y + h / 2;
  ctx.fillStyle = '#5d4a40';
  ctx.fillRect(x, y, w, h / 2);
  ctx.fillStyle = '#463630';
  ctx.fillRect(x, ridge, w, h / 2);

  for (let yy = y + 5; yy < y + h; yy += 7) {
    ctx.fillStyle = yy < ridge ? 'rgba(0,0,0,0.10)' : 'rgba(0,0,0,0.17)';
    ctx.fillRect(x, yy, w, 2);
    const off = (Math.floor((yy - y) / 7) % 2) * 8;
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    for (let xx = x + 4 + off; xx < x + w - 2; xx += 16) ctx.fillRect(xx, yy - 5, 1, 5);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, ridge - 2, w, 2);

  ctx.fillStyle = '#33261f';
  ctx.fillRect(x, y, w, 3);
  ctx.fillRect(x, y + h - 3, w, 3);
  ctx.fillRect(x, y, 3, h);
  ctx.fillRect(x + w - 3, y, 3, h);

  const chx = x + w * 0.7, chy = y + h * 0.26;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(chx + 3, chy + 3, 15, 13);
  ctx.fillStyle = '#6a4a3a';
  ctx.fillRect(chx, chy, 15, 13);
  ctx.fillStyle = '#7d5a48';
  ctx.fillRect(chx, chy, 15, 3);
  ctx.fillStyle = '#2b211c';
  ctx.fillRect(chx + 3, chy + 4, 9, 3);
}

function drawWallTile(ctx, x, y, w, h, H, f, tx, ty) {
  const exterior = isExteriorWall(tx, ty);
  const capC = exterior ? '#b8ab92' : '#cfc2a8';
  const faceC = exterior ? '#8a7d64' : '#a3947a';
  const h1 = hash2(tx, ty);
  ctx.fillStyle = capC;
  ctx.fillRect(x, y - H, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let yy = 5; yy < h; yy += 7) ctx.fillRect(x, y - H + yy, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.fillRect(x, y - 2, w, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.09)';
  ctx.fillRect(x, y - 4, w, 2);
  if (h1 > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fillRect(x, y - H, w, h / 2);
  }
  ctx.fillStyle = faceC;
  ctx.fillRect(x, y + h - H, w, H);
  ctx.fillStyle = 'rgba(0,0,0,0.11)';
  for (let yy = 4; yy < H - 3; yy += 5) ctx.fillRect(x, y + h - H + yy, w, 1.5);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y + h - H, w, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.fillRect(x, y + h - 4, w, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x, y + h - H, w, 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(x, y + h - H, 2, H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(x + w - 2, y + h - H, 2, H);
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  if (h1 > 0.5) ctx.fillRect(x, y - H, w / 2, h);
}

let extCheck = null;
function isExteriorWall(tx, ty) {
  return extCheck ? extCheck(tx, ty) : false;
}

export function setExteriorChecker(fn) {
  extCheck = fn;
}
