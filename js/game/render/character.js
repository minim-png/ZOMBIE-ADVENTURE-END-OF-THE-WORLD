const TAU = Math.PI * 2;

function lerp(a, b, t) { return a + (b - a) * t; }

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function solveIK(sx, sy, tx, ty, a, b, bendScale) {
  let dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  const maxD = a + b - 0.15;
  if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
  if (d < 0.6) { dx = 0.6; dy = 0; d = 0.6; }
  const ux = dx / d, uy = dy / d;
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along)) * bendScale;
  const n1x = -uy, n1y = ux;
  const n2x = uy, n2y = -ux;
  let nx, ny;
  if (n1y > n2y + 0.2) { nx = n1x; ny = n1y; }
  else if (n2y > n1y + 0.2) { nx = n2x; ny = n2y; }
  else {
    if (sx < 0) { nx = Math.min(n1x, n2x) < 0 ? (n1x < n2x ? n1x : n2x) : -1; ny = 0; }
    else { nx = 1; ny = 0; }
  }
  const mx = sx + ux * along, my = sy + uy * along;
  return {
    ex: mx + nx * h, ey: my + ny * h,
    hx: sx + dx, hy: sy + dy
  };
}

function limb(ctx, pts, widths, colors) {
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.strokeStyle = colors[i];
    ctx.lineWidth = widths[i];
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.stroke();
  }
}

export function createHumanoidState(palette) {
  return {
    x: 0, y: 0,
    bodyDir: -Math.PI / 2,
    aimDir: -Math.PI / 2,
    headDir: -Math.PI / 2,
    walkPhase: 0,
    moving: false,
    run: false,
    time: 0,
    speedRatio: 0,
    weapon: null,
    attackPose: 0.5,
    swing: null,
    recoil: 0,
    flash: 0,
    palette: palette || {
      jacket: '#4d6636', jacketDark: '#38482a',
      pants: '#4a4454', boot: '#2a2622',
      skin: '#e0ac7e', hair: '#3f2d1e'
    }
  };
}

export function updateHumanoidAnim(s, dt, moveX, moveY, aimX, aimY, speedRatio) {
  s.time += dt;
  s.speedRatio = Math.max(0, Math.min(1, speedRatio || 0));
  const moving = Math.hypot(moveX, moveY) > 0.08;
  if (aimX !== 0 || aimY !== 0) {
    s.aimDir = Math.atan2(aimY, aimX);
  }

  let target = s.bodyDir;
  if (moving) {
    const moveDir = Math.atan2(moveY, moveX);
    const cone = 1.15;
    const da = angDiff(moveDir, s.aimDir);
    target = Math.abs(da) > cone ? s.aimDir - Math.sign(da) * cone : moveDir;
    s.walkPhase += dt * (s.run ? 11 : 8) * Math.max(0.4, s.speedRatio);
  } else {
    const cone = 1.05;
    const da = angDiff(s.bodyDir, s.aimDir);
    if (Math.abs(da) > cone) target = s.aimDir - Math.sign(da) * cone;
  }
  const turnSpeed = moving ? 9 : 6.5;
  s.bodyDir += Math.max(-turnSpeed * dt, Math.min(turnSpeed * dt, angDiff(s.bodyDir, target)));
  s.moving = moving;

  const dh = angDiff(s.bodyDir, s.aimDir);
  const maxH = Math.PI / 3;
  s.headDir = s.bodyDir + Math.max(-maxH, Math.min(maxH, dh));
  s.recoil = Math.max(0, s.recoil - dt * 5);
  s.flash = Math.max(0, s.flash - dt * 12);
  if (s.swing) {
    s.swing.t += dt / s.swing.dur;
    if (s.swing.t >= 1) s.swing = null;
  }
}

export function drawHumanoid(ctx, s) {
  const p = s.palette;
  const fx = Math.cos(s.bodyDir), fy = Math.sin(s.bodyDir);
  const rx = -fy, ry = fx;
  const afx = Math.cos(s.aimDir), afy = Math.sin(s.aimDir);
  const arx = -afy, ary = afx;

  const speed = s.moving ? (s.run ? 1 : 0.55) : 0;
  const bob = s.moving ? Math.abs(Math.sin(s.walkPhase)) * 1.3 : Math.sin(s.time * 2.1) * 0.35;
  const breath = Math.sin(s.time * 2.1) * 0.3;
  const lean = speed * 1.3;

  const HIP_H = 12, SH_H = 21, HEAD_OFF = 5.4;
  const hipY = -HIP_H + bob * 0.25;
  const shGX = fx * lean, shGY = fy * lean;
  const shY = shGY - SH_H - bob + breath * 0.5;
  const headX = shGX + fx * 0.4;
  const headY = shY - HEAD_OFF;

  ctx.save();
  ctx.translate(s.x, s.y);

  ctx.save();
  ctx.translate(fx * 1.2, 1.2);
  ctx.scale(1, 0.42);
  const shGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 9.5);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.38)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  const hipL = { x: -rx * 2.4, y: -ry * 2.4 };
  const hipR = { x: rx * 2.4, y: ry * 2.4 };

  const stride = s.moving ? (s.run ? 6.2 : 4.6) * Math.max(0.55, s.speedRatio) : 0;
  const ph = s.walkPhase;
  let footL, footR, liftL = 0, liftR = 0;
  if (s.moving) {
    footL = { x: hipL.x + fx * Math.sin(ph) * stride - rx * 0.7, y: hipL.y + fy * Math.sin(ph) * stride - ry * 0.7 };
    footR = { x: hipR.x + fx * Math.sin(ph + Math.PI) * stride + rx * 0.7, y: hipR.y + fy * Math.sin(ph + Math.PI) * stride + ry * 0.7 };
    liftL = Math.max(0, Math.sin(ph + Math.PI / 2)) * 2.2 * speed;
    liftR = Math.max(0, Math.sin(ph + Math.PI / 2 + Math.PI)) * 2.2 * speed;
  } else {
    const sway = Math.sin(s.time * 2.1) * 0.15;
    footL = { x: hipL.x + fx * (1.2 + sway), y: hipL.y + fy * (1.2 + sway) };
    footR = { x: hipR.x - fx * 1.0, y: hipR.y - fy * 1.0 };
  }

  function drawLeg(hip, foot, lift) {
    limb(ctx, [[hip.x, hipY], [foot.x, -2 - lift]], [6.0], ['#20201c']);
    limb(ctx, [[hip.x, hipY], [foot.x, -2 - lift]], [4.4], [p.pants]);
    ctx.save();
    ctx.translate(foot.x, -2 - lift);
    ctx.rotate(Math.atan2(fy, fx));
    ctx.fillStyle = '#181512';
    ctx.fillRect(-2.9, -2, 6.4, 4);
    ctx.fillStyle = p.boot;
    ctx.fillRect(-2.4, -1.5, 5.4, 3);
    ctx.restore();
  }

  [
    { hip: hipL, foot: footL, lift: liftL },
    { hip: hipR, foot: footR, lift: liftR }
  ].sort((a, b) => a.foot.y - b.foot.y).forEach((l) => drawLeg(l.hip, l.foot, l.lift));

  const shLG = { x: shGX - rx * 4.8, y: shGY - ry * 4.8 };
  const shRG = { x: shGX + rx * 4.8, y: shGY + ry * 4.8 };
  const shL = { x: shLG.x, y: shLG.y - SH_H - bob + breath * 0.5 };
  const shR = { x: shRG.x, y: shRG.y - SH_H - bob + breath * 0.5 };

  const pose = s.attackPose;
  let handLead = null, handOff = null, leadIsRight = false;

  if (s.weapon === 'pistol') {
    const ext = lerp(6, 8.5, pose);
    const hgt = lerp(15.5, 18, pose);
    leadIsRight = (rx * arx + ry * ary) >= 0;
    const kick = s.recoil * 1.8;
    const gGx = shGX + afx * (ext - kick) + arx * 0.4;
    const gGy = shGY + afy * (ext - kick) + ary * 0.4;
    handLead = { gx: gGx, gy: gGy, H: hgt };
    handOff = { gx: gGx + afx * 1.6 - arx * 1.6, gy: gGy + afy * 1.6 - ary * 1.6, H: hgt - 0.4 };
  } else if (s.weapon === 'machete') {
    leadIsRight = (rx * arx + ry * ary) >= 0;
    let wAngle = s.aimDir;
    let reach = lerp(5.5, 9.5, pose);
    let hgt = lerp(14, 17.5, pose);
    if (s.swing) {
      const e = s.swing.t;
      const ease = Math.min(1, e / 0.35);
      wAngle = s.aimDir + lerp(-1.5, 1.15, ease * ease);
      reach = 9.5 - Math.sin(e * Math.PI) * 1.2;
      hgt = 17.5 - Math.sin(e * Math.PI) * 2.5;
    }
    const leadSide = leadIsRight ? 1 : -1;
    handLead = {
      gx: shGX + Math.cos(wAngle) * reach + rx * leadSide * 1,
      gy: shGY + Math.sin(wAngle) * reach + ry * leadSide * 1,
      H: hgt
    };
    handOff = { gx: shGX + fx * 1.4 - rx * 2.4, gy: shGY + fy * 1.4 - ry * 2.4, H: 16.5 };
  } else {
    handLead = { gx: shGX + fx * 3 + rx * 3.2, gy: shGY + fy * 3 + ry * 3.2, H: 14 };
    handOff = { gx: shGX + fx * 3 - rx * 3.2, gy: shGY + fy * 3 - ry * 3.2, H: 14 };
  }

  const handScr = (h) => ({ x: h.gx, y: h.gy - h.H });
  const shLead = leadIsRight ? shR : shL;
  const shOff = leadIsRight ? shL : shR;

  function drawArm(sh, hand) {
    const t = handScr(hand);
    let dx = t.x - sh.x, dy = t.y - sh.y;
    const d = Math.hypot(dx, dy);
    const maxD = 10.4;
    if (d > maxD) { dx *= maxD / d; dy *= maxD / d; }
    const elbow = solveIK(sh.x, sh.y, sh.x + dx, sh.y + dy, 6.6, 6.6, 0.2);
    limb(ctx, [[sh.x, sh.y], [elbow.ex, elbow.ey], [elbow.hx, elbow.hy]], [4.9, 4.4], ['#20201c', '#20201c']);
    limb(ctx, [[sh.x, sh.y], [elbow.ex, elbow.ey], [elbow.hx, elbow.hy]], [3.4, 3], [p.jacket, p.jacket]);
    ctx.fillStyle = '#20201c';
    ctx.beginPath();
    ctx.arc(elbow.hx, elbow.hy, 2.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(elbow.hx, elbow.hy, 1.8, 0, TAU);
    ctx.fill();
  }

  function drawBackSheath() {
    const topX = shGX + rx * 4.4, topY = shY + 2.2;
    const botX = shGX - rx * 3.6, botY = hipY + 2.8;
    const a = Math.atan2(botY - topY, botX - topX);
    const L = Math.hypot(botX - topX, botY - topY);
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a);
    ctx.fillStyle = '#3a4148';
    ctx.beginPath();
    ctx.moveTo(-2, -2.2);
    ctx.lineTo(L, -1.6);
    ctx.lineTo(L + 1.2, 0);
    ctx.lineTo(L, 1.6);
    ctx.lineTo(-2, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#262b31';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = '#565d66';
    ctx.fillRect(-1.4, -3, 1.8, 6);
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(-5.2, -1.3, 3.4, 2.6);
    ctx.fillStyle = '#2c2016';
    ctx.fillRect(-4.4, -1.3, 0.8, 2.6);
    ctx.fillRect(-2.9, -1.3, 0.8, 2.6);
    ctx.restore();
  }

  function drawTorsoAndHead() {
    limb(ctx, [[0, hipY], [shGX, shY]], [11.6], ['#20201c']);
    limb(ctx, [[0, hipY], [shGX, shY]], [9.6], [p.jacket]);

    ctx.save();
    ctx.translate(shGX, shY);
    ctx.rotate(Math.atan2(ry, rx));
    ctx.fillStyle = p.jacket;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.6, 3.8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = p.jacketDark;
    ctx.beginPath();
    ctx.ellipse(0, 1.7, 5.1, 2.1, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (s.weapon === 'pistol') drawBackSheath();

    ctx.strokeStyle = '#33291f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(hipL.x, hipY + 0.8);
    ctx.lineTo(hipR.x, hipY + 0.8);
    ctx.stroke();
    ctx.fillStyle = '#c9b458';
    ctx.fillRect(-1, hipY - 0.2, 2, 2);

    if (s.weapon === 'machete') {
      ctx.save();
      ctx.translate(hipR.x, hipY + 1.2);
      ctx.fillStyle = '#2e2620';
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(2, 0);
      ctx.lineTo(1.4, 5.2);
      ctx.lineTo(-1.4, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a3e45';
      ctx.fillRect(-1.1, -2.6, 2.2, 2.8);
      ctx.restore();
    }

    const faceVisible = Math.sin(s.headDir) > -0.05;
    const hdx = Math.cos(s.headDir), hdy = Math.sin(s.headDir);
    ctx.fillStyle = '#1c1712';
    ctx.beginPath();
    ctx.arc(headX, headY, 5.9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(headX, headY, 5.1, 0, TAU);
    ctx.fill();
    if (faceVisible) {
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(headX + hdx * 1.5, headY + hdy * 1.1, 3.7, 0, TAU);
      ctx.fill();
      if (hdy > 0.2) {
        ctx.fillStyle = '#2b2620';
        const pxp = -hdy, pyp = hdx;
        ctx.fillRect(headX + hdx * 2.6 + pxp * 1.1 - 0.5, headY + hdy * 2.6 + pyp * 1.1 - 0.5, 1, 1);
        ctx.fillRect(headX + hdx * 2.6 - pxp * 1.1 - 0.5, headY + hdy * 2.6 - pyp * 1.1 - 0.5, 1, 1);
      }
    }
  }

  const armsBehind = afy < -0.2;
  if (armsBehind) {
    drawArm(shOff, handOff);
    drawArm(shLead, handLead);
    drawTorsoAndHead();
  } else {
    drawTorsoAndHead();
    drawArm(shOff, handOff);
    drawArm(shLead, handLead);
  }

  if (s.weapon === 'pistol') {
    const t = handScr(handLead);
    const sh = shLead;
    const toSh = Math.atan2(sh.y - t.y, sh.x - t.x) - s.aimDir;
    let gripA = ((toSh % TAU) + TAU) % TAU;
    const deg = gripA * 180 / Math.PI;
    if (deg < 100 || deg > 195) gripA = 115 * Math.PI / 180;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(s.aimDir - (s.recoil > 0.4 ? 0.1 : 0));
    ctx.strokeStyle = '#14151a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(0.6, 0);
    ctx.lineTo(0.6 + Math.cos(gripA) * 4.8, Math.sin(gripA) * 4.8);
    ctx.stroke();
    ctx.fillStyle = '#14151a';
    ctx.fillRect(-2.0, -1.9, 10.2, 3.8);
    ctx.fillStyle = '#2a2d33';
    ctx.fillRect(-1.6, -1.5, 9.4, 3.0);
    ctx.fillStyle = '#454a52';
    ctx.fillRect(-1.6, -1.5, 9.4, 1.1);
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(0.6, 0.4, 1.9, 0, TAU);
    ctx.fill();
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(255,220,120,${s.flash})`;
      ctx.beginPath();
      ctx.arc(8.5, 0, 2.6 + s.flash * 2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,220,${s.flash})`;
      ctx.fillRect(7, -0.7, 4, 1.4);
    }
    ctx.restore();
  } else if (s.weapon === 'machete') {
    let wAngle = s.aimDir;
    const t = handScr(handLead);
    if (s.swing) {
      const e = s.swing.t;
      const ease = Math.min(1, e / 0.35);
      wAngle = s.aimDir + lerp(-1.5, 1.15, ease * ease);
      ctx.strokeStyle = `rgba(230,240,245,${0.35 * (1 - e)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 10.5, wAngle - 0.9, wAngle);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(wAngle);
    ctx.fillStyle = '#1a1612';
    ctx.fillRect(-3.1, -1.6, 5.2, 3.2);
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(-2.5, -1.1, 4, 2.2);
    ctx.fillStyle = '#1a1612';
    ctx.beginPath();
    ctx.moveTo(1.1, -1.7);
    ctx.lineTo(15.9, -1.3);
    ctx.lineTo(17.1, 0.3);
    ctx.lineTo(1.1, 1.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b9c4cc';
    ctx.beginPath();
    ctx.moveTo(1.5, -1.2);
    ctx.lineTo(15.5, -0.8);
    ctx.lineTo(16.5, 0.3);
    ctx.lineTo(1.5, 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(2, -0.7);
    ctx.lineTo(15.8, -0.4);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
