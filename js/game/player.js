import { T, moveEntity, nearbyDoor, stairsAt, getWall } from './world.js';
import { createHumanoidState, updateHumanoidAnim, drawHumanoid } from './render/character.js';
import { spawnBullet } from './effects.js';

const WEAPONS = ['machete', 'pistol'];

export function createPlayer(world) {
  const st = createHumanoidState();
  st.x = world.spawn.x;
  st.y = world.spawn.y;
  st.floor = world.spawn.floor;
  st.r = 9;
  st.weapon = 'pistol';
  st.attackPose = 1;
  return {
    st,
    hp: 100,
    weaponIndex: 1,
    ammo: 12,
    magSize: 12,
    reloading: 0,
    cooldown: 0,
    floorCooldown: 0,
    transition: null,
    onStairs: false
  };
}

export function playerWeapon(p) {
  return WEAPONS[p.weaponIndex];
}

export function swapWeapon(p) {
  p.weaponIndex = (p.weaponIndex + 1) % WEAPONS.length;
  p.st.weapon = WEAPONS[p.weaponIndex];
  p.reloading = 0;
  p.cooldown = 0.2;
}

export function updatePlayer(p, dt, input, world, eff) {
  const st = p.st;
  const mv = input.move;
  const len = Math.hypot(mv.x, mv.y);
  st.run = input.run && len > 0.4;
  const speed = st.run ? 105 : 62;
  let dx = 0, dy = 0;
  if (len > 0.05) {
    const cl = Math.min(1, len);
    dx = (mv.x / len) * cl * speed * dt;
    dy = (mv.y / len) * cl * speed * dt;
    moveEntity(world, st, dx, dy);
  }

  const aim = input.aim;
  updateHumanoidAnim(st, dt, mv.x, mv.y, aim.x, aim.y, len);

  const wantPose = (input.attack || input.aimActive) ? 1 : 0.25;
  st.attackPose += (wantPose - st.attackPose) * Math.min(1, dt * 10);

  p.cooldown = Math.max(0, p.cooldown - dt);
  p.floorCooldown = Math.max(0, p.floorCooldown - dt);

  if (p.reloading > 0) {
    p.reloading -= dt;
    if (p.reloading <= 0) {
      p.ammo = p.magSize;
    }
  }

  const weapon = WEAPONS[p.weaponIndex];
  if (input.attack && p.cooldown <= 0 && !p.transition) {
    if (weapon === 'pistol') {
      if (p.reloading <= 0) {
        if (p.ammo > 0) {
          p.ammo--;
          p.cooldown = 0.26;
          st.recoil = 1;
          st.flash = 1;
          const mx = st.x + Math.cos(st.aimDir) * 14;
          const my = st.y - 18 + Math.sin(st.aimDir) * 14;
          spawnBullet(eff, mx, my, Math.cos(st.aimDir) * 520, Math.sin(st.aimDir) * 520, st.floor);
        } else {
          p.reloading = 1.1;
          p.cooldown = 0.3;
        }
      }
    } else if (!st.swing) {
      p.cooldown = 0.5;
      st.swing = { t: 0, dur: 0.32 };
    }
  }

  if (input.interactPressed) {
    const door = nearbyDoor(world, st.floor, st.x, st.y, 46);
    if (door) door.open = !door.open;
  }

  const zone = stairsAt(world, st.floor, st.x, st.y);
  if (zone) {
    if (!p.onStairs && p.floorCooldown <= 0 && !p.transition) {
      p.transition = { t: 0, zone };
    }
    p.onStairs = true;
  } else {
    p.onStairs = false;
  }

  if (p.transition) {
    p.transition.t += dt * 3;
    if (p.transition.zone) {
      if (p.transition.t >= 1) {
        const z = p.transition.zone;
        st.floor = z.to;
        st.x = z.spawn.x;
        st.y = z.spawn.y;
        p.floorCooldown = 0.8;
        p.transition = { t: -1, zone: null };
      }
    } else if (p.transition.t >= 0) {
      p.transition = null;
    }
  }
}

export function transitionAlpha(p) {
  if (!p.transition) return 0;
  return Math.min(1, Math.abs(p.transition.t));
}

export function drawPlayer(ctx, p) {
  drawHumanoid(ctx, p.st);
}
