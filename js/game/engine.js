import { T, drawFloors, drawProps, drawWalls, drawRoof, nearbyDoor, pointBlocked } from './world.js';
import { buildHouse, HOUSE } from './scenarios/house.js';
import { createPlayer, updatePlayer, drawPlayer, swapWeapon, transitionAlpha, playerWeapon } from './player.js';
import { createEffects, updateEffects, drawEffects } from './effects.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { t } from '../i18n.js';
import { VERSION_LABEL } from '../version.js';

const $ = (id) => document.getElementById(id);
const PIXEL = 2;

export class Game {
  constructor() {
    this.canvas = $('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.buffer = document.createElement('canvas');
    this.bctx = this.buffer.getContext('2d');
    this.input = createInput(this.canvas);
    this.hud = createHud(this.input);
    this.world = null;
    this.player = null;
    this.effects = null;
    this.camera = { x: 0, y: 0 };
    this.zoom = 2;
    this.running = false;
    this.paused = false;
    this.raf = 0;
    this.lastTime = 0;

    this.input.aimFromScreen = (sx, sy) => {
      if (!this.player) return null;
      const wx = this.camera.x + (sx - this.canvas.clientWidth / 2) / this.zoom;
      const wy = this.camera.y + (sy - this.canvas.clientHeight / 2) / this.zoom;
      const dx = wx - this.player.st.x;
      const dy = wy - (this.player.st.y - 16);
      const len = Math.hypot(dx, dy);
      if (len < 4) return null;
      return { x: dx / len, y: dy / len };
    };

    this.input.onSwap = () => {
      if (!this.player || this.paused) return;
      swapWeapon(this.player);
    };
    this.input.onInteract = () => {};
    this.input.onReload = () => {
      if (!this.player || this.paused) return;
      const p = this.player;
      if (playerWeapon(p) === 'pistol' && p.ammo < p.magSize && p.reloading <= 0) p.reloading = 1.1;
    };
    this.input.onPause = () => {
      if (!this.running) return;
      this.setPaused(!this.paused);
    };

    $('btn-resume').addEventListener('click', () => this.setPaused(false));
    $('btn-quit').addEventListener('click', () => { this.setPaused(false); this.stop(); });

    document.getElementById('hud-version').textContent = VERSION_LABEL;
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  setPaused(v) {
    this.paused = v;
    $('pause-overlay').classList.toggle('hidden', !v);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.buffer.width = Math.max(1, Math.ceil(this.canvas.width / PIXEL));
    this.buffer.height = Math.max(1, Math.ceil(this.canvas.height / PIXEL));
    this.bctx.imageSmoothingEnabled = false;
    this.dpr = dpr;
    this.zoom = Math.max(1.7, Math.min(2.8, h / (14 * T)));
  }

  start(difficulty) {
    this.world = buildHouse();
    this.player = createPlayer(this.world);
    this.effects = createEffects();
    this.difficulty = difficulty;
    this.camera.x = this.player.st.x;
    this.camera.y = this.player.st.y;
    this.running = true;
    this.paused = false;
    $('menu-root').classList.add('hidden');
    $('hud-root').classList.remove('hidden');
    this.hud.toast(t('controlsHint'), 7);
    this.lastTime = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame((ts) => this.frame(ts));
  }

  stop() {
    this.running = false;
    this.world = null;
    this.player = null;
    $('hud-root').classList.add('hidden');
    $('menu-root').classList.remove('hidden');
    document.dispatchEvent(new CustomEvent('game-exit'));
  }

  frame(ts) {
    this.raf = requestAnimationFrame((t2) => this.frame(t2));
    const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
    this.lastTime = ts;
    if (!this.running) return;

    if (!this.paused && this.player) {
      this.input.sample();
      updatePlayer(this.player, dt, this.input, this.world, this.effects);
      updateEffects(this.effects, dt, this.world);
      this.input.consume();

      const st = this.player.st;
      const targetX = st.x;
      const targetY = st.y - 10;
      const lerp = Math.min(1, dt * 6);
      this.camera.x += (targetX - this.camera.x) * lerp;
      this.camera.y += (targetY - this.camera.y) * lerp;
      const viewW = this.canvas.clientWidth / this.zoom;
      const viewH = this.canvas.clientHeight / this.zoom;
      this.camera.x = Math.max(viewW / 2, Math.min(this.world.w * T - viewW / 2, this.camera.x));
      this.camera.y = Math.max(viewH / 2, Math.min(this.world.h * T - viewH / 2, this.camera.y));

      const door = nearbyDoor(this.world, st.floor, st.x, st.y, 46);
      this.hud.update(this.player, door, this.world);
    }
    this.input.stickFrame();
    this.render();
  }

  render() {
    const ctx = this.bctx;
    const cw = this.buffer.width, ch = this.buffer.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0b09';
    ctx.fillRect(0, 0, cw, ch);
    if (!this.world || !this.player) {
      this.blit();
      return;
    }

    const z = this.zoom * this.dpr / PIXEL;
    const viewW = cw / z, viewH = ch / z;
    const view = { x: this.camera.x - viewW / 2, y: this.camera.y - viewH / 2, w: viewW, h: viewH };
    ctx.setTransform(z, 0, 0, z, -view.x * z, -view.y * z);

    const f = this.player.st.floor;

    drawFloors(ctx, this.world, f, view);
    drawProps(ctx, this.world, f, view, [
      { y: this.player.st.y, draw: () => drawPlayer(ctx, this.player) }
    ]);

    drawWalls(ctx, this.world, f, view, this.player.st);
    if (f === 0) {
      const st = this.player.st;
      const inside = st.x > HOUSE.x0 * T && st.x < (HOUSE.x1 + 1) * T &&
        st.y > HOUSE.y0 * T && st.y < (HOUSE.y1 + 1) * T;
      if (!inside) drawRoof(ctx, HOUSE, view);
    }
    drawEffects(ctx, this.effects, f);

    const fade = transitionAlpha(this.player);
    if (fade > 0 && this.player.transition && this.player.transition.t >= 0) {
      ctx.fillStyle = `rgba(10,8,6,${fade * 0.92})`;
      ctx.fillRect(view.x, view.y, view.w, view.h);
    } else if (this.player.transition && this.player.transition.t < 0) {
      ctx.fillStyle = `rgba(10,8,6,${Math.max(0, 1 + this.player.transition.t) * 0.92})`;
      ctx.fillRect(view.x, view.y, view.w, view.h);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grd = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.32, cw / 2, ch / 2, ch * 0.85);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(8,6,4,0.5)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(255,196,130,0.035)';
    ctx.fillRect(0, 0, cw, ch);
    this.blit();
  }

  blit() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buffer, 0, 0, this.canvas.width, this.canvas.height);
  }
}
