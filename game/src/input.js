// Keyboard and mouse: held keys, keys pressed this frame, the pointer, clicks and the wheel.

const CAPTURED = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, click: null, wheel: 0 };
  window.addEventListener('keydown', (e) => {
    if (CAPTURED.has(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.click = { x: e.clientX, y: e.clientY, button: e.button };
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += Math.sign(e.deltaY);
  }, { passive: false });
  return {
    held, pressed, mouse,
    isDown: (...codes) => codes.some((c) => held.has(c)),
    wasPressed: (...codes) => codes.some((c) => pressed.has(c)),
    endFrame() {
      pressed.clear();
      mouse.click = null;
      mouse.wheel = 0;
    },
  };
}

/** The flight controls this frame: W/↑ thrust, A/D or ←/→ turn, S/↓ retro burn, Shift boost, R harvest. */
export function flightControls(input) {
  return {
    turn: (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0),
    thrust: input.isDown('KeyW', 'ArrowUp'),
    retro: input.isDown('KeyS', 'ArrowDown'),
    boost: input.isDown('ShiftLeft', 'ShiftRight'),
    harvest: input.isDown('KeyR'),
  };
}
