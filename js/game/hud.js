import { t } from '../i18n.js';
import { playerWeapon } from './player.js';

const $ = (id) => document.getElementById(id);

export function createHud(input) {
  const hud = {
    toastTimer: 0,
    showInteract: false
  };

  let toast = document.getElementById('hud-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'hud-toast';
    toast.style.cssText = 'position:absolute;top:max(48px, calc(env(safe-area-inset-top) + 40px));left:50%;transform:translateX(-50%);font-size:12px;letter-spacing:1px;color:#e8e0d0;background:rgba(20,18,16,0.85);border:1px solid #3a332a;padding:8px 14px;border-radius:2px;pointer-events:none;transition:opacity 0.5s;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;';
    document.getElementById('hud-root').appendChild(toast);
  }

  const btnAttack = $('btn-attack');
  const btnSwap = $('btn-swap');
  const btnInteract = $('btn-interact');
  const btnPause = $('btn-pause');

  btnAttack.addEventListener('pointerdown', (e) => { e.preventDefault(); input._attackHeld = true; });
  btnAttack.addEventListener('pointerup', () => { input._attackHeld = false; });
  btnAttack.addEventListener('pointercancel', () => { input._attackHeld = false; });
  btnAttack.addEventListener('pointerleave', () => { input._attackHeld = false; });
  btnSwap.addEventListener('click', () => { input.swapPressed = true; input.onSwap && input.onSwap(); });
  btnInteract.addEventListener('click', () => { input.interactPressed = true; input.onInteract && input.onInteract(); });
  btnPause.addEventListener('click', () => { input.onPause && input.onPause(); });

  hud.toast = (msg, secs = 5) => {
    toast.textContent = msg;
    toast.style.opacity = '1';
    hud.toastTimer = secs;
  };

  hud.update = (p, doorNear, world) => {
    $('hud-health-fill').style.width = `${Math.max(0, p.hp)}%`;
    const w = playerWeapon(p);
    $('hud-weapon-name').textContent = w === 'pistol' ? t('weaponPistol') : t('weaponMachete');
    $('hud-ammo').textContent = w === 'pistol'
      ? (p.reloading > 0 ? '--' : `${p.ammo} / ${t('ammoInfinite')}`)
      : '';
    $('hud-floor').textContent = p.st.floor === 0 ? t('floorGround') : t('floorUp');
    btnInteract.classList.toggle('hidden', !doorNear);
    if (hud.toastTimer > 0) {
      hud.toastTimer -= 1 / 60;
      if (hud.toastTimer <= 0) toast.style.opacity = '0';
    }
  };

  return hud;
}
