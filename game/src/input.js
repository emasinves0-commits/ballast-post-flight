// Keyboard and mouse controls: throttle discipline on W/S, roll on A/D or arrows,
// pitch on arrows or mouse height, rudder, flaps, gear, brake, camera, pause, restart.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, active: false };
  let gearQueued = false;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'g' && !keys.has('g')) gearQueued = true;
    if (k === 'c' && !keys.has('c')) hooks.toggleCamera();
    if (k === 'p' && !keys.has('p')) hooks.togglePause();
    if (k === 'r' && !keys.has('r')) hooks.restart();
    if (k === 'enter') hooks.start();
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / window.innerWidth;
    mouse.y = e.clientY / window.innerHeight;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => hooks.start());
  canvas.addEventListener('wheel', (e) => {
    hooks.wheelThrottle(e.deltaY < 0 ? 0.06 : -0.06);
  }, { passive: true });

  return {
    read() {
      const has = (...ks) => ks.some((k) => keys.has(k));
      let roll = (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0);
      let pitch = (has('arrowup') ? 1 : 0) - (has('arrowdown') ? 1 : 0);
      if (mouse.active && roll === 0) roll = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.4));
      if (mouse.active && pitch === 0) pitch = Math.max(-1, Math.min(1, (0.5 - mouse.y) * 2.2));
      const input = {
        throttle: (has('w', 'shift') ? 1 : 0) - (has('s', 'control') ? 1 : 0),
        roll,
        pitch,
        rudder: (has('e') ? 1 : 0) - (has('q') ? 1 : 0),
        flaps: (has('f') ? 1 : 0) - (has('v') ? 1 : 0),
        brake: has('b', ' '),
        gearToggle: gearQueued,
      };
      gearQueued = false;
      return input;
    },
  };
}
