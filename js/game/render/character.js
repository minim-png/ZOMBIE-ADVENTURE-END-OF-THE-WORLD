const TAU = Math.PI * 2;

function lerp(a, b, t) { return a + (b - a) * t; }

function solveIK(sx, sy, hx, hy, a, b, bendScale = 1) {
  let dx = hx - sx, dy = hy - sy;
  let d = Math.hypot(dx, dy);
  const maxD = a + b - 0.05;
  if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
  if (d < 0.5) { dx = 0.5; dy = 0; d = 0.5; }
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along)) * bendScale;
  const ux = dx / d, uy = dy / d;
  const mx = sx + ux * along, my = sy + uy * along;
  return { ex: mx - uy * h, ey: my + ux * h, hx: sx + dx, hy: sy + dy };
}

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function limb(ctx, x1, y1, x2, y2, x3, y3, w1, w2, c1, c2) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = c1;
  ctx.lineWidth = w1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = c2;
  ctx.lineWidth = w2;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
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
    weapon: null,
    attackPose: 0,
    swing: null,
    recoil: 0,
    flash: 0,
    palette: palette || {
      jacket: '#4a5d3a', jacketDark: '#39482c',
      pants: '#46414d', boot: '#2a2622',
      skin: '#d9a878', hair: '#3f2d1e'
    }
  };
}

export function updateHumanoidAnim(s, dt, moveX, moveY, aimX, aimY, speedRatio) {
  s.time += dt;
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
    s.walkPhase += dt * (s.run ? 11 : 8) * Math.max(0.4, speedRatio);
  } else {
    const cone = 1.05;
    const da = angDiff(s.bodyDir, s.aimDir);
    if (Math.abs(da) > cone) target = s.aimDir - Math.sign(da) * cone;
  }
  const turnSpeed = moving ? 9 : 6.5;
  const db = angDiff(s.bodyDir, target);
  s.bodyDir += Math.max(-turnSpeed * dt, Math.min(turnSpeed * dt, db));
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
  const bob = s.moving ? Math.abs(Math.sin(s.walkPhase)) * 1.5 : Math.sin(s.time * 2.1) * 0.45;
  const breath = Math.sin(s.time * 2.1) * 0.35;
  const lean = speed * 1.6;

  const hipH = 12.5;
  const shH = 21.5 + breath - bob;
  const headH = 27 + breath * 0.6 - bob;

  const shC = { x: fx * lean, y: fy * lean };
  const shScreen = { x: shC.x, y: shC.y - shH };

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

  const hipL = { x: -rx * 2.6, y: -ry * 2.6 };
  const hipR = { x: rx * 2.6, y: ry * 2.6 };
  const hipScreenY = -hipH + bob * 0.3;

  const stride = s.moving ? (s.run ? 7 : 5.2) : 0;
  const ph = s.walkPhase;
  let footL, footR, liftL, liftR;
  if (s.moving) {
    footL = { x: hipL.x + fx * Math.sin(ph) * stride - rx * 1.4, y: hipL.y + fy * Math.sin(ph) * stride - ry * 1.4 };
    footR = { x: hipR.x + fx * Math.sin(ph + Math.PI) * stride + rx * 1.4, y: hipR.y + fy * Math.sin(ph + Math.PI) * stride + ry * 1.4 };
    liftL = Math.max(0, Math.sin(ph + Math.PI / 2)) * 2.6 * speed;
    liftR = Math.max(0, Math.sin(ph + Math.PI / 2 + Math.PI)) * 2.6 * speed;
  } else {
    const sway = Math.sin(s.time * 2.1) * 0.25;
    footL = { x: hipL.x + fx * (1.4 + sway), y: hipL.y + fy * (1.4 + sway) };
    footR = { x: hipR.x - fx * 1.2, y: hipR.y - fy * 1.2 };
    liftL = 0; liftR = 0;
  }

  function drawLeg(hip, foot, lift) {
    const mx = (hip.x + foot.x) / 2, my = (hip.y + foot.y) / 2;
    const kneeFwd = 0.7 + speed * 0.5;
    const kneeG = { x: mx + fx * kneeFwd, y: my + fy * kneeFwd };
    const kneeY = -(hipH / 2 + 2.5 + lift * 0.3);
    const footY = -2.2 - lift;
    limb(ctx, hip.x, hipScreenY, kneeG.x, kneeY, foot.x, footY, 4.4, 3.4, p.pants, p.pants);
    ctx.save();
    ctx.translate(foot.x, footY);
    ctx.rotate(Math.atan2(fy, fx));
    ctx.fillStyle = p.boot;
    ctx.fillRect(-2.4, -1.4, 5.2, 2.8);
    ctx.restore();
  }

  [
    { hip: hipL, foot: footL, lift: liftL },
    { hip: hipR, foot: footR, lift: liftR }
  ].sort((a, b) => a.foot.y - b.foot.y).forEach((l) => drawLeg(l.hip, l.foot, l.lift));

  const shLG = { x: shC.x - rx * 4.6, y: shC.y - ry * 4.6 };
  const shRG = { x: shC.x + rx * 4.6, y: shC.y + ry * 4.6 };
  const shL = { x: shLG.x, y: shLG.y - shH };
  const shR = { x: shRG.x, y: shRG.y - shH };

  const pose = s.attackPose;
  let handLead = null, handOff = null, leadIsRight = false;

  if (s.weapon === 'pistol') {
    const ext = lerp(5.5, 9.5, pose);
    const hgt = lerp(15.5, 19, pose);
    leadIsRight = (rx * arx + ry * ary) >= 0;
    const gripG = { x: shC.x + afx * ext + arx * 0.6, y: shC.y + afy * ext + ary * 0.6 };
    gripG.x -= afx * s.recoil * 2.2;
    gripG.y -= afy * s.recoil * 2.2;
    handLead = { gx: gripG.x, gy: gripG.y, H: hgt };
    handOff = { gx: gripG.x + afx * 2 - arx * 1.8, gy: gripG.y + afy * 2 - ary * 1.8, H: hgt - 0.6 };
  } else if (s.weapon === 'machete') {
    leadIsRight = (rx * arx + ry * ary) >= 0;
    let wAngle = s.aimDir;
    let reach = lerp(5.5, 10, pose);
    let hgt = lerp(14.5, 18.5, pose);
    if (s.swing) {
      const e = s.swing.t;
      const ease = Math.min(1, e / 0.35);
      wAngle = s.aimDir + lerp(-1.6, 1.25, ease * ease);
      reach = 10 - Math.sin(e * Math.PI) * 1.5;
      hgt = 18.5 - Math.sin(e * Math.PI) * 3;
    }
    const leadSide = leadIsRight ? 1 : -1;
    handLead = {
      gx: shC.x + Math.cos(wAngle) * reach + rx * leadSide * 1.2,
      gy: shC.y + Math.sin(wAngle) * reach + ry * leadSide * 1.2,
      H: hgt
    };
    handOff = { gx: shC.x + fx * 1.6 - rx * 2.6, gy: shC.y + fy * 1.6 - ry * 2.6, H: 17.5 };
  } else {
    handLead = { gx: shC.x + fx * 3.2 + rx * 3.4, gy: shC.y + fy * 3.2 + ry * 3.4, H: 14.5 };
    handOff = { gx: shC.x + fx * 3.2 - rx * 3.4, gy: shC.y + fy * 3.2 - ry * 3.4, H: 14.5 };
  }

  const handScr = (h) => ({ x: h.gx, y: h.gy - h.H });
  const shLead = leadIsRight ? shR : shL;
  const shOff = leadIsRight ? shL : shR;

  function drawArm(sh, hand) {
    const t = handScr(hand);
    const elbow = solveIK(sh.x, sh.y, t.x, t.y, 6.6, 6.6, 0.32);
    limb(ctx, sh.x, sh.y, elbow.ex, elbow.ey, elbow.hx, elbow.hy, 3.4, 2.9, p.jacket, p.jacket);
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(elbow.hx, elbow.hy, 1.7, 0, TAU);
    ctx.fill();
  }

  function drawTorsoAndHead() {
    ctx.strokeStyle = p.jacket;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, hipScreenY);
    ctx.lineTo(shScreen.x, shScreen.y);
    ctx.stroke();

    ctx.save();
    ctx.translate(shScreen.x, shScreen.y);
    ctx.rotate(Math.atan2(ry, rx));
    ctx.fillStyle = p.jacket;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.4, 3.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = p.jacketDark;
    ctx.beginPath();
    ctx.ellipse(0, 1.6, 5.0, 2.0, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (s.weapon === 'pistol') {
      ctx.strokeStyle = '#35302a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(shScreen.x + rx * 2.6, shScreen.y + 1);
      ctx.lineTo(-rx * 2.2, hipScreenY + 1.5);
      ctx.stroke();
    }
    if (s.weapon === 'machete') {
      ctx.strokeStyle = '#7a5a3a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fx * 1.2, hipScreenY + 1);
      ctx.lineTo(-fx * 1.2, hipScreenY + 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#33291f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(hipL.x, hipScreenY + 0.6);
    ctx.lineTo(hipR.x, hipScreenY + 0.6);
    ctx.stroke();
    ctx.fillStyle = '#c9b458';
    ctx.fillRect(-1, hipScreenY - 0.5, 2, 2);

    const hx = shScreen.x + fx * 0.6;
    const hy = shScreen.y - (headH - shH) - 1.6;
    const faceVisible = Math.sin(s.headDir) > -0.05;
    const hdx = Math.cos(s.headDir), hdy = Math.sin(s.headDir);
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.7, 0, TAU);
    ctx.fill();
    if (faceVisible) {
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(hx + hdx * 1.7, hy + hdy * 1.2, 3.5, 0, TAU);
      ctx.fill();
      if (hdy > 0.1) {
        ctx.fillStyle = '#2b2620';
        const pxp = -hdy, pyp = hdx;
        ctx.fillRect(hx + hdx * 2.9 + pxp * 1.2 - 0.5, hy + hdy * 2.9 + pyp * 1.2 - 0.5, 1.1, 1.1);
        ctx.fillRect(hx + hdx * 2.9 - pxp * 1.2 - 0.5, hy + hdy * 2.9 - pyp * 1.2 - 0.5, 1.1, 1.1);
      }
    } else {
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(hx - hdx * 0.8, hy - hdy * 0.6, 4.9, 0, TAU);
      ctx.fill();
    }
  }

  const armsBehind = afy < -0.15;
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
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(s.aimDir - (s.recoil > 0.4 ? 0.12 : 0));
    ctx.fillStyle = '#2a2d33';
    ctx.fillRect(-1.5, -1.4, 7, 2.8);
    ctx.fillStyle = '#454a52';
    ctx.fillRect(-1.5, -1.4, 7, 1.1);
    ctx.fillStyle = '#23262b';
    ctx.fillRect(-1.8, 0.8, 2.6, 3.2);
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
      wAngle = s.aimDir + lerp(-1.6, 1.25, ease * ease);
      ctx.strokeStyle = `rgba(230,240,245,${0.35 * (1 - e)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 11, wAngle - 0.9, wAngle);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(wAngle);
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(-2.5, -1, 4, 2);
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

  if (s.weapon === 'machete') {
    ctx.save();
    ctx.translate(hipL.x - fx * 0.5, hipScreenY + 3.4);
    ctx.rotate(Math.atan2(fy, fx));
    ctx.fillStyle = '#2e2620';
    ctx.fillRect(-2, -1.4, 5, 2.8);
    ctx.fillStyle = '#3a3e45';
    ctx.fillRect(1.2, -1, 2.4, 2);
    ctx.restore();
  } else if (s.weapon === 'pistol') {
    ctx.save();
    ctx.translate(shScreen.x - rx * 3.2, shScreen.y + 2.5);
    ctx.rotate(Math.atan2(ry, rx) + 0.6);
    ctx.strokeStyle = '#35302a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.stroke();
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(4.2, -1.4, 2.6, 2.8);
    ctx.restore();
  }

  ctx.restore();
}
