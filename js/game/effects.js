export function createEffects() {
  return { bullets: [], sparks: [] };
}

export function spawnBullet(eff, x, y, dx, dy, floor) {
  eff.bullets.push({ x, y, dx, dy, life: 0.7, floor });
}

export function spawnSparks(eff, x, y, floor) {
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 80;
    eff.sparks.push({ x, y, dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, life: 0.25 + Math.random() * 0.15, floor });
  }
}

export function updateEffects(eff, dt, world, onHit) {
  for (const b of eff.bullets) {
    b.life -= dt;
    const nx = b.x + b.dx * dt;
    const ny = b.y + b.dy * dt;
    const tx = Math.floor(nx / 32), ty = Math.floor(ny / 32);
    let hit = false;
    if (b.life <= 0) hit = true;
    else {
      const wallCode = world.floors[b.floor].wall[ty * world.w + tx];
      if (wallCode === 1 || wallCode === 3) hit = true;
      else if (wallCode === 2) {
        const d = world.doors.find((dd) => dd.floor === b.floor && tx >= dd.tx && tx < dd.tx + dd.tw && ty === dd.ty);
        hit = !d || !d.open;
      } else {
        for (const p of world.props) {
          if (p.floor === b.floor && p.solid && p.h3 > 6 && nx > p.x && nx < p.x + p.w && ny > p.y - 6 && ny < p.y + p.h) { hit = true; break; }
        }
      }
    }
    if (hit) {
      b.life = -1;
      spawnSparks(eff, nx, ny, b.floor);
      if (onHit) onHit(nx, ny);
    } else {
      b.x = nx; b.y = ny;
    }
  }
  eff.bullets = eff.bullets.filter((b) => b.life > 0);

  for (const s of eff.sparks) {
    s.life -= dt;
    s.x += s.dx * dt;
    s.y += s.dy * dt;
    s.dx *= 0.9; s.dy *= 0.9;
  }
  eff.sparks = eff.sparks.filter((s) => s.life > 0);
}

export function drawEffects(ctx, eff, floor) {
  for (const b of eff.bullets) {
    if (b.floor !== floor) continue;
    ctx.strokeStyle = 'rgba(255,230,160,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.dx * 0.016, b.y - b.dy * 0.016);
    ctx.stroke();
  }
  for (const s of eff.sparks) {
    if (s.floor !== floor) continue;
    ctx.fillStyle = `rgba(255,200,120,${s.life * 3})`;
    ctx.fillRect(s.x - 1, s.y - 1, 2, 2);
  }
}
