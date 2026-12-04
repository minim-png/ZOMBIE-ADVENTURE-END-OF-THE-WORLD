export function createInput(canvas) {
  const input = {
    move: { x: 0, y: 0 },
    aim: { x: 0, y: -1 },
    aimActive: false,
    attack: false,
    attackPressed: false,
    interactPressed: false,
    swapPressed: false,
    reloadPressed: false,
    run: false,
    pausePressed: false,
    keys: {},
    sticks: { left: null, right: null },
    mouseAim: null,
    onSwap: null,
    onInteract: null,
    onPause: null,
    onReload: null,
    isTouch: matchMedia('(pointer: coarse)').matches
  };

  const keyMove = () => {
    let x = 0, y = 0;
    if (input.keys['KeyW'] || input.keys['ArrowUp']) y -= 1;
    if (input.keys['KeyS'] || input.keys['ArrowDown']) y += 1;
    if (input.keys['KeyA'] || input.keys['ArrowLeft']) x -= 1;
    if (input.keys['KeyD'] || input.keys['ArrowRight']) x += 1;
    return { x, y };
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys[e.code] = true;
    if (e.code === 'KeyE') { input.interactPressed = true; input.onInteract && input.onInteract(); }
    if (e.code === 'KeyQ' || e.code === 'Tab') { e.preventDefault(); input.swapPressed = true; input.onSwap && input.onSwap(); }
    if (e.code === 'Digit1' || e.code === 'Digit2') { input.swapPressed = true; input.onSwap && input.onSwap(); }
    if (e.code === 'KeyR') input.onReload && input.onReload();
    if (e.code === 'Escape' || e.code === 'KeyP') input.onPause && input.onPause();
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    input.mouseAim = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) input._attackHeld = true;
    if (e.button === 2) { input.interactPressed = true; input.onInteract && input.onInteract(); }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input._attackHeld = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const stickCanvases = {
    left: document.getElementById('stick-left'),
    right: document.getElementById('stick-right')
  };

  function drawStick(side) {
    const cv = stickCanvases[side];
    if (!cv) return;
    const g = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = cv.clientWidth || 300;
    if (cv.width !== Math.round(cssW * dpr)) {
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssW * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssW);
    const st = input.sticks[side];
    const cx = cssW / 2, cy = cssW / 2;
    const R = cssW * 0.34;
    g.strokeStyle = st ? 'rgba(232,224,208,0.4)' : 'rgba(232,224,208,0.14)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.stroke();
    if (st) {
      const kx = cx + st.x * R, ky = cy + st.y * R;
      g.fillStyle = 'rgba(232,224,208,0.45)';
      g.beginPath();
      g.arc(kx, ky, 18, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = 'rgba(232,224,208,0.1)';
      g.beginPath();
      g.arc(cx, cy, 12, 0, Math.PI * 2);
      g.fill();
    }
  }

  function stickFrame() {
    drawStick('left');
    drawStick('right');
  }
  input.stickFrame = stickFrame;

  const activePointers = new Map();

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    if (e.target.closest('button')) return;
    const side = e.clientX < window.innerWidth * 0.5 ? 'left' : 'right';
    activePointers.set(e.pointerId, side);
    input.sticks[side] = { x: 0, y: 0, cx: e.clientX, cy: e.clientY };
  });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') return;
    const side = activePointers.get(e.pointerId);
    if (!side) return;
    const st = input.sticks[side];
    if (!st) return;
    let dx = (e.clientX - st.cx) / 60;
    let dy = (e.clientY - st.cy) / 60;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    st.x = dx; st.y = dy;
  });

  const release = (e) => {
    const side = activePointers.get(e.pointerId);
    if (!side) return;
    activePointers.delete(e.pointerId);
    input.sticks[side] = null;
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  input.sample = () => {
    const km = keyMove();
    const ls = input.sticks.left;
    if (ls && Math.hypot(ls.x, ls.y) > 0.15) {
      input.move.x = ls.x;
      input.move.y = ls.y;
    } else {
      input.move.x = km.x;
      input.move.y = km.y;
    }
    input.run = !!(input.keys['ShiftLeft'] || input.keys['ShiftRight']) ||
      (ls ? Math.hypot(ls.x, ls.y) > 0.92 : false);
    input.attack = !!input._attackHeld || !!input.keys['Space'];

    const rs = input.sticks.right;
    if (rs && Math.hypot(rs.x, rs.y) > 0.2) {
      input.aim.x = rs.x;
      input.aim.y = rs.y;
      input.aimActive = Math.hypot(rs.x, rs.y) > 0.5;
    } else if (input.mouseAim && input.aimFromScreen) {
      const a = input.aimFromScreen(input.mouseAim.x, input.mouseAim.y);
      if (a) {
        input.aim.x = a.x;
        input.aim.y = a.y;
        input.aimActive = input.attack;
      }
    } else {
      input.aimActive = false;
    }
  };

  input.consume = () => {
    input.interactPressed = false;
    input.swapPressed = false;
    input.attackPressed = false;
    input.pausePressed = false;
  };

  return input;
}
