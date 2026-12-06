// The flight camera: follows the tug with a little lead in the direction of drift, zooms with the wheel.

export function followShip(camera, ship, dt) {
  const tx = ship.x + ship.vx * 0.35;
  const ty = ship.y + ship.vy * 0.35;
  const k = 1 - Math.exp(-dt * 3);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
}

export function zoomCamera(camera, steps) {
  camera.zoom = Math.min(1.5, Math.max(0.45, camera.zoom * Math.pow(0.88, steps)));
}

export const worldToScreen = (camera, view, x, y) => ({
  x: (x - camera.x) * camera.zoom + view.w / 2,
  y: (y - camera.y) * camera.zoom + view.h / 2,
});

export const screenToWorld = (camera, view, x, y) => ({
  x: (x - view.w / 2) / camera.zoom + camera.x,
  y: (y - view.h / 2) / camera.zoom + camera.y,
});
