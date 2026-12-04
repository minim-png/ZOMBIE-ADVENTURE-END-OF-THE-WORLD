import { t } from '../i18n.js';

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'hell'];

const MAP_W = 384;
const MAP_H = 256;

const REGIONS = {
  easy: { rect: [8, 8, 164, 104], color: '#4f9e4f', glow: '#79d979' },
  medium: { rect: [212, 8, 136, 104], color: '#d9b036', glow: '#f5d76e' },
  hard: { rect: [8, 140, 164, 108], color: '#c04434', glow: '#ff7a5e' },
  hell: { rect: [212, 140, 136, 108], color: '#8a4fbf', glow: '#c58aff' }
};

const rand = (() => {
  let s = 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
})();

const pick = (arr) => arr[Math.floor(rand() * arr.length)];

function px(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function speckle(g, x, y, w, h, colors, density) {
  const n = Math.floor(w * h * density);
  for (let i = 0; i < n; i++) {
    px(g, x + Math.floor(rand() * w), y + Math.floor(rand() * h), 1, 1, pick(colors));
  }
}

function tree(g, x, y, r, base = '#2d4a26', hi = '#416b33') {
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath();
  g.ellipse(x + 1, y + r * 0.55, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = base;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = hi;
  g.beginPath();
  g.arc(x - r * 0.3, y - r * 0.3, r * 0.55, 0, Math.PI * 2);
  g.fill();
}

function gableHouse(g, x, y, w, h, roofA, roofB) {
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(x + 2, y + 2, w, h);
  px(g, x, y, w, h, roofA);
  const mid = Math.floor(h / 2);
  px(g, x, y + mid, w, h - mid, roofB);
  px(g, x, y + mid, w, 1, '#00000030');
  px(g, x + Math.floor(w / 2), y, 1, h, '#00000022');
  g.fillStyle = '#e8e0d0';
  g.fillRect(x + Math.floor(w / 2) - 1, y + Math.floor(h / 2) - 1, 2, 2);
}

function car(g, x, y, w, h, c) {
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(x + 1, y + 1, w, h);
  px(g, x, y, w, h, c);
  px(g, x + 1, y + Math.floor(h / 2), w - 2, 1, '#cfe3ea');
}

function road(g, x, y, w, h) {
  px(g, x, y, w, h, '#56534d');
  speckle(g, x, y, w, h, ['#5d5a53', '#4f4c46'], 0.05);
}

function roadH(g, x, y, w) {
  road(g, x, y, w, 6);
  g.fillStyle = '#c9b458';
  for (let i = x + 2; i < x + w - 2; i += 8) g.fillRect(i, y + 2, 4, 1);
}

function roadV(g, x, y, h) {
  road(g, x, y, 6, h);
  g.fillStyle = '#c9b458';
  for (let i = y + 2; i < y + h - 2; i += 8) g.fillRect(x + 2, i, 1, 4);
}

function drawBase(g) {
  px(g, 0, 0, MAP_W, MAP_H, '#4a6b3a');
  speckle(g, 0, 0, MAP_W, MAP_H, ['#436335', '#517641', '#3f5d32'], 0.08);

  g.fillStyle = '#2a5a6e';
  g.fillRect(352, 0, 32, MAP_H);
  speckle(g, 352, 0, 32, MAP_H, ['#2f657c', '#255064'], 0.1);
  g.fillStyle = '#d8c9a0';
  g.fillRect(348, 0, 4, MAP_H);

  px(g, 24, 232, 60, 14, '#2f5d6b');
  px(g, 24, 232, 60, 2, '#3d758a');
  px(g, 18, 236, 8, 6, '#6b675f');
  px(g, 82, 236, 8, 6, '#6b675f');

  roadH(g, 0, 118, MAP_W - 36);
  roadV(g, 178, 0, MAP_H);

  px(g, 0, 114, MAP_W - 36, 1, '#3e3b36');
  px(g, 0, 124, MAP_W - 36, 1, '#3e3b36');
  px(g, 174, 0, 1, MAP_H, '#3e3b36');
  px(g, 184, 0, 1, MAP_H, '#3e3b36');
}

function drawPlaza(g) {
  px(g, 168, 100, 22, 22, '#7a756c');
  speckle(g, 168, 100, 22, 22, ['#837d74', '#6f6a62'], 0.15);
  g.fillStyle = '#2f5d6b';
  g.beginPath();
  g.arc(179, 111, 5, 0, Math.PI * 2);
  g.fill();
  px(g, 178, 106, 2, 4, '#8fb8c9');
}

function drawEasy(g) {
  const [x0, y0, w, h] = REGIONS.easy.rect;
  px(g, x0, y0, w, h, '#4f7a3d');
  speckle(g, x0, y0, w, h, ['#476f37', '#578745', '#3f6331'], 0.1);

  roadH(g, x0 + 8, y0 + 44, w - 24);
  roadV(g, x0 + 78, y0 + 6, 88);
  roadH(g, x0 + 8, y0 + 84, 64);

  const roofs = [
    ['#8a5a44', '#744a38'], ['#96694e', '#7d563f'], ['#6e6e78', '#5a5a64'],
    ['#7a4a3a', '#653c2f'], ['#a3766a', '#88605a']
  ];
  const spots = [
    [14, 10], [34, 8], [56, 12], [96, 10], [120, 8], [142, 12],
    [16, 56], [40, 54], [58, 58], [96, 56], [122, 54], [144, 58],
    [16, 92], [44, 90], [98, 92], [126, 90]
  ];
  spots.forEach(([sx, sy], i) => {
    const [a, b] = roofs[i % roofs.length];
    gableHouse(g, x0 + sx, y0 + sy, 14, 9, a, b);
    px(g, x0 + sx + 14, y0 + sy + 3, 5, 3, '#8f8878');
  });

  for (let i = 0; i < 26; i++) {
    tree(g, x0 + 8 + rand() * (w - 20), y0 + 8 + rand() * (h - 20), 2 + (rand() > 0.7 ? 2 : 1));
  }

  car(g, x0 + 40, y0 + 96, 8, 4, '#a8402e');
  car(g, x0 + 130, y0 + 30, 4, 8, '#3f6d8a');
  car(g, x0 + 88, y0 + 40, 8, 4, '#7a7a68');

  px(g, x0 + 128, y0 + 78, 18, 14, '#8a8578');
  px(g, x0 + 128, y0 + 78, 18, 2, '#9a9588');
  px(g, x0 + 135, y0 + 72, 4, 6, '#d8d0c0');
  px(g, x0 + 135, y0 + 72, 4, 2, '#a8402e');
}

function drawMedium(g) {
  const [x0, y0, w, h] = REGIONS.medium.rect;
  px(g, x0, y0, w, h, '#7a756c');
  speckle(g, x0, y0, w, h, ['#837d74', '#6f6a62'], 0.12);

  roadH(g, x0, y0 + 40, w);
  roadH(g, x0, y0 + 78, w);
  roadV(g, x0 + 44, y0, h);
  roadV(g, x0 + 92, y0, h);

  const bld = [
    ['#9a9588', 16, 22, x0 + 6, y0 + 6], ['#6e6e78', 20, 12, x0 + 26, y0 + 8],
    ['#a3766a', 12, 24, x0 + 56, y0 + 4], ['#8a8578', 14, 14, x0 + 100, y0 + 6],
    ['#75705f', 24, 18, x0 + 52, y0 + 50], ['#96826a', 18, 22, x0 + 100, y0 + 48],
    ['#837d74', 14, 26, x0 + 6, y0 + 50], ['#6a6a72', 26, 24, x0 + 6, y0 + 88],
    ['#9a9588', 30, 16, x0 + 46, y0 + 90], ['#7d7668', 20, 18, x0 + 104, y0 + 88]
  ];
  bld.forEach(([c, bw, bh, bx, by]) => {
    px(g, bx + 2, by + 2, bw, bh, 'rgba(0,0,0,0.3)');
    px(g, bx, by, bw, bh, c);
    px(g, bx, by, bw, 2, '#00000022');
    for (let i = 0; i < 3; i++) {
      px(g, bx + 3 + i * 5, by + 4 + (i % 2) * 4, 3, 3, '#5f5b54');
    }
  });

  px(g, x0 + 48, y0 + 22, 38, 14, '#63605a');
  g.fillStyle = '#d8d0c0';
  for (let i = 0; i < 7; i++) g.fillRect(x0 + 50 + i * 5, y0 + 24, 1, 10);
  car(g, x0 + 52, y0 + 26, 4, 8, '#a8402e');
  car(g, x0 + 62, y0 + 26, 4, 8, '#3f6d8a');
  car(g, x0 + 72, y0 + 26, 4, 8, '#7a7a68');

  for (let i = 0; i < 5; i++) {
    const sx = x0 + 8 + i * 10;
    px(g, sx, y0 + 44, 7, 3, pick(['#a8402e', '#3f6d8a', '#7a7a68', '#8a6a3a']));
  }
  px(g, x0 + 118, y0 + 30, 12, 8, '#3a3a40');
  px(g, x0 + 119, y0 + 31, 10, 5, '#c9b458');
  px(g, x0 + 121, y0 + 26, 1, 4, '#5f5b54');
  px(g, x0 + 126, y0 + 26, 1, 4, '#5f5b54');

  for (let i = 0; i < 8; i++) {
    tree(g, x0 + 4 + rand() * (w - 10), y0 + 4 + rand() * (h - 10), 2);
  }
}

function drawHard(g) {
  const [x0, y0, w, h] = REGIONS.hard.rect;
  px(g, x0, y0, w, h, '#6b5a48');
  speckle(g, x0, y0, w, h, ['#5f5040', '#776450', '#544636'], 0.12);

  roadH(g, x0, y0 + 52, w);
  roadV(g, x0 + 86, y0, h);

  const warehouse = (bx, by, bw, bh, base) => {
    px(g, bx + 2, by + 2, bw, bh, 'rgba(0,0,0,0.32)');
    px(g, bx, by, bw, bh, base);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < bw; i += 4) g.fillRect(bx + i, by, 2, bh);
    px(g, bx, by, bw, 2, '#00000022');
  };

  warehouse(x0 + 8, y0 + 8, 44, 26, '#7d8288');
  warehouse(x0 + 8, y0 + 40, 30, 20, '#6e6257');
  warehouse(x0 + 100, y0 + 10, 52, 30, '#746a60');
  warehouse(x0 + 100, y0 + 60, 40, 24, '#6a6f74');
  warehouse(x0 + 12, y0 + 66, 40, 30, '#77808a');

  px(g, x0 + 60, y0 + 8, 22, 30, '#8a8478');
  for (let i = 0; i < 6; i++) px(g, x0 + 60 + i * 4, y0 + 8, 2, 30, i % 2 ? '#7e7869' : '#8a8478');
  px(g, x0 + 64, y0 + 42, 5, 14, '#5a544c');
  px(g, x0 + 64, y0 + 42, 5, 3, '#a8402e');
  px(g, x0 + 66, y0 + 30, 3, 8, '#3a362f');
  px(g, x0 + 66, y0 + 26, 2, 4, '#9a9588');

  const conts = [['#8a4a2e', x0 + 58, y0 + 66], ['#3f6d8a', x0 + 58, y0 + 74], ['#4f7a3d', x0 + 74, y0 + 66], ['#8a7a2e', x0 + 74, y0 + 74]];
  conts.forEach(([c, cx, cy]) => {
    px(g, cx + 1, cy + 1, 14, 6, 'rgba(0,0,0,0.3)');
    px(g, cx, cy, 14, 6, c);
    for (let i = 2; i < 14; i += 3) px(g, cx + i, cy, 1, 6, 'rgba(0,0,0,0.2)');
  });

  px(g, x0, y0 + 96, w, 5, '#4a4038');
  g.fillStyle = '#5f5b54';
  for (let i = x0 + 2; i < x0 + w - 2; i += 4) g.fillRect(i, y0 + 96, 2, 5);
  px(g, x0, y0 + 97, w, 1, '#3a362f');

  px(g, x0 + 120, y0 + 90, 8, 6, '#8a2e2e');
  px(g, x0 + 122, y0 + 86, 4, 4, '#8a2e2e');
  px(g, x0 + 123, y0 + 87, 2, 2, '#e8e0d0');
}

const FIRES = [];
for (let i = 0; i < 9; i++) {
  FIRES.push([212 + rand() * 128, 146 + rand() * 96, 1 + Math.floor(rand() * 2)]);
}

function drawHell(g) {
  const [x0, y0, w, h] = REGIONS.hell.rect;
  px(g, x0, y0, w, h, '#3a3340');
  speckle(g, x0, y0, w, h, ['#332c38', '#423a4a', '#2c2631'], 0.14);

  roadH(g, x0, y0 + 50, w);
  roadV(g, x0 + 62, y0, h);

  const ruin = (bx, by, bw, bh) => {
    px(g, bx + 2, by + 2, bw, bh, 'rgba(0,0,0,0.4)');
    px(g, bx, by, bw, bh, '#2e2a34');
    g.fillStyle = '#4a3f2e';
    g.fillRect(bx + 2, by + 2, bw - 6, 2);
    g.fillStyle = '#1c191f';
    g.beginPath();
    g.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) / 3, 0, Math.PI * 2);
    g.fill();
  };
  const spots = [
    [8, 8, 22, 14], [36, 6, 20, 12], [76, 8, 24, 16], [108, 6, 22, 12],
    [8, 30, 18, 14], [34, 28, 24, 12], [82, 30, 20, 14], [110, 28, 20, 12],
    [8, 64, 24, 14], [38, 62, 20, 14], [76, 62, 22, 12], [108, 64, 22, 14],
    [8, 90, 20, 12], [40, 88, 24, 14], [78, 90, 20, 12], [110, 88, 24, 12]
  ];
  spots.forEach(([sx, sy, sw, sh]) => ruin(x0 + sx, y0 + sy, sw, sh));

  g.fillStyle = '#1a1720';
  [[56, 46], [100, 80], [30, 80], [92, 20]].forEach(([cx, cy]) => {
    g.beginPath();
    g.arc(x0 + cx, y0 + cy, 4 + (cx % 3), 0, Math.PI * 2);
    g.fill();
  });

  [[20, 54], [66, 24], [96, 56], [52, 76], [122, 40], [24, 100], [116, 100], [70, 100]].forEach(([cx, cy]) => {
    car(g, x0 + cx, y0 + cy, 8, 4, '#2a262c');
  });

  px(g, x0 + 84, y0 + 76, 30, 20, '#463e50');
  px(g, x0 + 84, y0 + 76, 30, 3, '#544a60');
  px(g, x0 + 96, y0 + 82, 6, 6, '#6a2e2e');
  px(g, x0 + 98, y0 + 84, 2, 2, '#8a4a4a');
}

function drawRegionOverlays(g, hover, selected, time) {
  for (const key of DIFFICULTIES) {
    const [x, y, w, h] = REGIONS[key].rect;
    if (key === hover || key === selected) {
      g.strokeStyle = REGIONS[key].glow;
      g.lineWidth = 1;
      g.setLineDash([3, 2]);
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      g.setLineDash([]);
    }
    if (key === selected) {
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x, y, w, h);
    }
  }
}

function drawFires(g, time) {
  FIRES.forEach(([fx, fy, fr], i) => {
    const flick = 0.6 + 0.4 * Math.sin(time * 0.008 + i * 2.3);
    g.fillStyle = `rgba(255,120,40,${0.5 * flick})`;
    g.beginPath();
    g.arc(fx, fy, fr + flick, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = `rgba(255,220,120,${0.8 * flick})`;
    g.fillRect(fx, fy - 1, 1, 1);
  });
}

function drawLabels(g) {
  g.textAlign = 'center';
  for (const key of DIFFICULTIES) {
    const [x, y, w, h] = REGIONS[key].rect;
    const label = t(`region${key[0].toUpperCase()}${key.slice(1)}Name`).toUpperCase();
    const cx = x + w / 2;
    const cy = key === 'easy' || key === 'medium' ? y + h - 8 : y + 10;
    g.font = 'bold 8px monospace';
    g.fillStyle = '#000000aa';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillText(label, cx + dx, cy + dy);
    g.fillStyle = REGIONS[key].glow;
    g.fillText(label, cx, cy);
  }
  g.textAlign = 'left';
}

function pointInRect(px_, py_, r) {
  const [x, y, w, h] = REGIONS[r].rect;
  return px_ >= x && px_ <= x + w && py_ >= y && py_ <= y + h;
}

export function createCityMap(canvas, { onSelect, onConfirm }) {
  const g = canvas.getContext('2d');
  const base = document.createElement('canvas');
  base.width = MAP_W;
  base.height = MAP_H;
  const bg = base.getContext('2d');

  drawBase(bg);
  drawPlaza(bg);
  drawEasy(bg);
  drawMedium(bg);
  drawHard(bg);
  drawHell(bg);

  let hover = null;
  let selected = null;
  let raf = 0;

  function toMap(e) {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) / r.width) * MAP_W,
      ((e.clientY - r.top) / r.height) * MAP_H
    ];
  }

  function regionAt(mx, my) {
    for (const key of DIFFICULTIES) if (pointInRect(mx, my, key)) return key;
    return null;
  }

  function frame(time) {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(r.width * dpr);
    const ch = Math.round(r.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0d0b09';
    g.fillRect(0, 0, cw, ch);
    const scale = Math.min(cw / MAP_W, ch / MAP_H);
    const ox = Math.floor((cw - MAP_W * scale) / 2);
    const oy = Math.floor((ch - MAP_H * scale) / 2);
    g.drawImage(base, ox, oy, Math.floor(MAP_W * scale), Math.floor(MAP_H * scale));

    g.save();
    g.translate(ox, oy);
    g.scale(scale, scale);
    drawFires(g, time);
    drawRegionOverlays(g, hover, selected, time);
    drawLabels(g);
    g.restore();

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function handleMove(e) {
    const [mx, my] = toMap(e);
    const hit = regionAt(mx, my);
    if (hit !== hover) {
      hover = hit;
      canvas.style.cursor = hit ? 'pointer' : 'default';
    }
  }

  function handleTap(e) {
    const [mx, my] = toMap(e);
    const hit = regionAt(mx, my);
    if (!hit) return;
    selected = hit;
    if (onSelect) onSelect(hit);
  }

  canvas.addEventListener('pointermove', handleMove);
  canvas.addEventListener('pointerdown', (e) => {
    const start = toMap(e);
    const up = (ev) => {
      canvas.removeEventListener('pointerup', up);
      const end = toMap(ev);
      const dist = Math.hypot(end[0] - start[0], end[1] - start[1]);
      if (dist < 12) handleTap(ev);
    };
    canvas.addEventListener('pointerup', up);
  });

  return {
    getSelected: () => selected,
    destroy: () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', handleMove);
    }
  };
}
