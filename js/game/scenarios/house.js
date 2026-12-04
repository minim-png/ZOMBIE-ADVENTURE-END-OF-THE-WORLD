import { T, FLOOR, WALL, createWorld, setFloor, setWall, addProp, addDoor, addStairs, setExteriorChecker } from '../world.js';

const W = 40;
const H = 30;

export const HOUSE = { x0: 6, y0: 4, x1: 33, y1: 20 };

function fillRect(world, f, tx, ty, tw, th, floorV, wallV) {
  for (let y = ty; y < ty + th; y++) {
    for (let x = tx; x < tx + tw; x++) {
      if (floorV !== null) setFloor(world, f, x, y, floorV);
      if (wallV !== null) setWall(world, f, x, y, wallV);
    }
  }
}

function P(world, f, kind, tx, ty, tw, th, color, opts = {}) {
  addProp(world, {
    kind, floor: f,
    x: tx * T, y: ty * T,
    w: tw * T, h: th * T,
    solid: opts.solid !== false,
    h3: opts.h3 !== undefined ? opts.h3 : 8,
    flat: !!opts.flat,
    color: color || '#8a6a48',
    face: opts.face
  });
}

function buildCommon(world) {
  const { x0, y0, x1, y1 } = HOUSE;

  fillRect(world, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, FLOOR.WOOD, null);
  fillRect(world, 0, x0, y0, x1 - x0 + 1, 1, FLOOR.WOOD, WALL.WALL);
  fillRect(world, 0, x0, y1, x1 - x0 + 1, 1, FLOOR.WOOD, WALL.WALL);
  fillRect(world, 0, x0, y0, 1, y1 - y0 + 1, FLOOR.WOOD, WALL.WALL);
  fillRect(world, 0, x1, y0, 1, y1 - y0 + 1, FLOOR.WOOD, WALL.WALL);

  fillRect(world, 0, 18, y0 + 1, 1, 8, FLOOR.WOOD, WALL.WALL);
  fillRect(world, 0, 28, y0 + 1, 1, 8, FLOOR.WOOD, WALL.WALL);
  fillRect(world, 0, x0 + 1, 13, 25, 1, FLOOR.WOOD, WALL.WALL);
  fillRect(world, 0, 29, 13, 3, 1, FLOOR.WOOD, WALL.NONE);

  fillRect(world, 0, 7, 5, 11, 8, FLOOR.WOOD, null);
  fillRect(world, 0, 19, 5, 9, 8, FLOOR.TILE, null);
  fillRect(world, 0, 29, 5, 4, 8, FLOOR.TILE, null);
  fillRect(world, 0, 7, 14, 26, 6, FLOOR.WOOD, null);
  fillRect(world, 0, 30, 15, 3, 4, FLOOR.STEP, null);
}

function addWindows(world, f) {
  [[10, 4], [14, 4], [22, 4], [26, 4]].forEach(([x, y]) => setWall(world, f, x, y, WALL.WINDOW));
  [[9, 20], [14, 20], [25, 20]].forEach(([x, y]) => setWall(world, f, x, y, WALL.WINDOW));
  [[6, 8], [6, 16], [33, 8], [33, 16]].forEach(([x, y]) => setWall(world, f, x, y, WALL.WINDOW));
}

export function buildHouse() {
  const world = createWorld(W, H, 2);

  fillRect(world, 0, 0, 0, W, H, FLOOR.GRASS, null);
  fillRect(world, 1, 0, 0, W, H, FLOOR.WOOD, null);

  buildCommon(world);
  fillRect(world, 1, HOUSE.x0, HOUSE.y0, HOUSE.x1 - HOUSE.x0 + 1, HOUSE.y1 - HOUSE.y0 + 1, FLOOR.WOOD, null);
  buildCommon(world);

  fillRect(world, 1, 0, 0, W, 4, FLOOR.VOID, WALL.NONE);
  fillRect(world, 1, 0, 21, W, H - 21, FLOOR.VOID, WALL.NONE);
  fillRect(world, 1, 0, 4, 6, 17, FLOOR.VOID, WALL.NONE);
  fillRect(world, 1, 34, 4, W - 34, 17, FLOOR.VOID, WALL.NONE);

  addWindows(world, 0);
  addWindows(world, 1);
  fillRect(world, 0, 8, 21, 19, 2, FLOOR.PORCH, null);
  fillRect(world, 0, 19, 23, 2, 6, FLOOR.PATH, null);

  addDoor(world, { floor: 0, tx: 19, ty: 20, tw: 2, orient: 'h', open: false });
  addDoor(world, { floor: 0, tx: 18, ty: 8, tw: 1, orient: 'v', open: false });
  addDoor(world, { floor: 0, tx: 28, ty: 8, tw: 1, orient: 'v', open: false });
  addDoor(world, { floor: 0, tx: 12, ty: 13, tw: 1, orient: 'h', open: false });
  addDoor(world, { floor: 0, tx: 20, ty: 13, tw: 1, orient: 'h', open: false });
  addDoor(world, { floor: 1, tx: 18, ty: 8, tw: 1, orient: 'v', open: false });
  addDoor(world, { floor: 1, tx: 28, ty: 8, tw: 1, orient: 'v', open: false });
  addDoor(world, { floor: 1, tx: 12, ty: 13, tw: 1, orient: 'h', open: false });
  addDoor(world, { floor: 1, tx: 20, ty: 13, tw: 1, orient: 'h', open: false });

  const stairsRect = { x: 30 * T, y: 15 * T, w: 3 * T, h: 4 * T };
  addStairs(world, { ...stairsRect, from: 0, to: 1, spawn: { x: 31.5 * T, y: 14.4 * T } });
  addStairs(world, { ...stairsRect, from: 1, to: 0, spawn: { x: 31.5 * T, y: 14.4 * T } });

  setExteriorChecker((tx, ty) => tx <= HOUSE.x0 || tx >= HOUSE.x1 || ty <= HOUSE.y0 || ty >= HOUSE.y1);

  P(world, 0, 'rug', 8, 7, 5, 4, '#7a4030', { solid: false, flat: true, h3: 0 });
  P(world, 0, 'sofa', 8, 5.4, 3, 1.2, '#6a4a3a', { h3: 10, face: '#54382c' });
  P(world, 0, 'tvstand', 8, 4.1, 3, 0.8, '#5a4632', { h3: 8 });
  P(world, 0, 'table', 9.2, 8.2, 1.6, 1.2, '#7a5a3a', { h3: 6 });
  P(world, 0, 'sofa', 13.2, 7.6, 1.2, 3, '#6a4a3a', { h3: 10, face: '#54382c' });
  P(world, 0, 'bookshelf', 16.2, 6, 0.6, 3, '#5a4632', { h3: 14 });
  P(world, 0, 'plant', 16.3, 11.5, 0.8, 0.8, '#8a3a2e', { h3: 10 });

  P(world, 0, 'counter', 19, 4.2, 5, 0.9, '#b8ab92', { h3: 9, face: '#9a8d74' });
  P(world, 0, 'sink', 21.2, 4.2, 1, 0.9, '#b8ab92', { h3: 9, face: '#9a8d74' });
  P(world, 0, 'stove', 24.2, 4.2, 1, 0.9, '#e4e0d4', { h3: 9, face: '#c2beb2' });
  P(world, 0, 'fridge', 26.2, 4.2, 1, 1, '#d8d4c8', { h3: 16, face: '#b8b4a8' });
  P(world, 0, 'table', 21, 9.5, 3, 2, '#7a5a3a', { h3: 7 });
  P(world, 0, 'chair', 20.6, 10, 0.6, 0.6, '#7a5a3a', { h3: 8 });
  P(world, 0, 'chair', 24.2, 10, 0.6, 0.6, '#7a5a3a', { h3: 8 });
  P(world, 0, 'chair', 22.2, 8.8, 0.6, 0.6, '#7a5a3a', { h3: 8 });
  P(world, 0, 'chair', 22.2, 11.6, 0.6, 0.6, '#7a5a3a', { h3: 8 });

  P(world, 0, 'toilet', 32.2, 4.6, 0.7, 0.9, '#f2f0ea', { h3: 7, face: '#d8d6d0' });
  P(world, 0, 'sink', 30.2, 4.4, 1, 0.8, '#e4e0d4', { h3: 8, face: '#c2beb2' });
  P(world, 0, 'bathtub', 29.3, 11, 3, 1.4, '#e8e6e0', { h3: 7, face: '#c6c4be' });

  P(world, 0, 'dresser', 13, 18.4, 2, 0.7, '#5a4632', { h3: 9 });
  P(world, 0, 'plant', 7.3, 18.6, 0.8, 0.8, '#8a3a2e', { h3: 10 });

  P(world, 1, 'bed', 9, 6, 2.4, 2, '#c8c2b4', { h3: 7, face: '#a8a294' });
  P(world, 1, 'nightstand', 8.2, 6, 0.6, 0.8, '#5a4632', { h3: 8 });
  P(world, 1, 'wardrobe', 15.8, 4.4, 1.6, 0.8, '#5a4632', { h3: 16, face: '#463626' });
  P(world, 1, 'dresser', 15.2, 11.4, 1.6, 0.7, '#5a4632', { h3: 9 });
  P(world, 1, 'bed', 23.4, 6, 2, 1.8, '#8aa89a', { h3: 7, face: '#6c887a' });
  P(world, 1, 'desk', 19.3, 11.4, 2, 0.8, '#7a5a3a', { h3: 8 });
  P(world, 1, 'chair', 20, 10.6, 0.6, 0.6, '#7a5a3a', { h3: 8 });
  P(world, 1, 'wardrobe', 26.2, 4.4, 1, 1.6, '#5a4632', { h3: 16, face: '#463626' });
  P(world, 1, 'rug', 20.4, 7, 3.4, 3, '#4a5a7a', { solid: false, flat: true, h3: 0 });
  P(world, 1, 'toilet', 32.2, 4.6, 0.7, 0.9, '#f2f0ea', { h3: 7, face: '#d8d6d0' });
  P(world, 1, 'sink', 30.2, 4.4, 1, 0.8, '#e4e0d4', { h3: 8, face: '#c2beb2' });
  P(world, 1, 'bathtub', 29.3, 11, 3, 1.4, '#e8e6e0', { h3: 7, face: '#c6c4be' });
  P(world, 1, 'bookshelf', 7.3, 14.4, 2, 0.6, '#5a4632', { h3: 12 });
  P(world, 1, 'railing', 29.9, 18.8, 3.3, 0.3, '#7a5a3a', { h3: 7 });
  P(world, 1, 'railing', 29.6, 15.2, 0.3, 3.6, '#7a5a3a', { h3: 7 });
  P(world, 1, 'plant', 7.3, 18.6, 0.8, 0.8, '#8a3a2e', { h3: 10 });

  P(world, 0, 'tree', 2.5, 2.5, 1.6, 1.6, '#2d4a26', { h3: 0, color: '#2d4a26' });
  P(world, 0, 'tree', 36, 3, 1.8, 1.8, '#2d4a26', { h3: 0, color: '#2d4a26' });
  P(world, 0, 'tree', 2.5, 24, 1.6, 1.6, '#2d4a26', { h3: 0, color: '#2d4a26' });
  P(world, 0, 'tree', 36.5, 23, 1.7, 1.7, '#2d4a26', { h3: 0, color: '#2d4a26' });
  P(world, 0, 'tree', 12, 25.5, 1.5, 1.5, '#2d4a26', { h3: 0, color: '#2d4a26' });
  P(world, 0, 'tree', 27, 25.5, 1.6, 1.6, '#2d4a26', { h3: 0, color: '#2d4a26' });
  P(world, 0, 'mailbox', 21.4, 22.6, 0.5, 0.5, '#4f6d8a', { h3: 10 });

  P(world, 0, 'car', 8.5, 24.4, 4.4, 2, '#7a4438', { h3: 12, face: '#5e352c' });
  P(world, 0, 'trash', 17.6, 22.7, 0.7, 0.7, '#3a4148', { h3: 9 });
  P(world, 0, 'trash', 24.2, 22.7, 0.7, 0.7, '#3a4148', { h3: 9 });
  P(world, 0, 'plant', 5.4, 21.8, 0.8, 0.8, '#8a3a2e', { h3: 10 });
  P(world, 0, 'plant', 33.6, 21.8, 0.8, 0.8, '#8a3a2e', { h3: 10 });

  for (let tx = 7; tx <= 33; tx++) {
    if (tx >= 19 && tx <= 21) continue;
    P(world, 0, 'fence', tx, 27.8, 1, 0.35, '#9a8d74', { h3: 5 });
  }

  world.spawn = { x: 20 * T, y: 23.5 * T, floor: 0 };
  return world;
}
