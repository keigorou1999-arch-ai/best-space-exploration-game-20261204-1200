// The survey tug Tern-4: Newtonian flight with no drag. Thrust and the retro burn cost fuel,
// gravity from stars and planets bends the drift, and hitting a surface dents the hull.
import { SHIP } from './config.js';
import { SOLID } from './kinds.js';

export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.baseTank, hull: SHIP.maxHull, thrust: 0, retro: false };
}

export const tankSize = (upgrades) => SHIP.baseTank + SHIP.tankPerLevel * upgrades.tank;
export const fuelRate = (upgrades) => SHIP.fuelPerSecond * (upgrades.engine ? 0.8 : 1);
export const sensorRange = (upgrades) => SHIP.sensorRange + SHIP.sensorPerLevel * upgrades.sensor;
export const speedOf = (ship) => Math.hypot(ship.vx, ship.vy);

/** Apply one step of the pilot's controls: turn, main thrust (Shift boosts) or the retro burn that kills drift. */
export function steerShip(ship, controls, upgrades, dt) {
  ship.angle += controls.turn * SHIP.turnRate * dt;
  ship.thrust = 0;
  ship.retro = false;
  if (ship.fuel <= 0) return;
  const rate = fuelRate(upgrades);
  if (controls.thrust) {
    const power = controls.boost ? SHIP.boostThrust : 1;
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * power * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * power * dt;
    ship.fuel -= rate * (controls.boost ? SHIP.boostFuel : 1) * dt;
    ship.thrust = power;
  } else if (controls.retro) {
    const speed = speedOf(ship);
    if (speed > 0.5) {
      const accel = Math.min(SHIP.thrust, speed / dt);
      ship.vx -= (ship.vx / speed) * accel * dt;
      ship.vy -= (ship.vy / speed) * accel * dt;
      ship.fuel -= rate * (accel / SHIP.thrust) * dt;
      ship.retro = true;
    }
  }
  ship.fuel = Math.max(0, ship.fuel);
}

/** Acceleration from every star and planet whose pull reaches (x, y). */
export function gravityAt(sector, x, y) {
  let ax = 0, ay = 0;
  const pull = (mass, bx, by, radius) => {
    const dx = bx - x, dy = by - y;
    const d2 = dx * dx + dy * dy;
    const reach = radius * 9;
    if (d2 > reach * reach) return;
    const r2 = Math.max(d2, radius * radius);
    const a = mass / r2;
    const d = Math.sqrt(d2) || 1;
    ax += (dx / d) * a;
    ay += (dy / d) * a;
  };
  for (const star of sector.stars) pull(star.mass, star.x, star.y, star.radius);
  for (const body of sector.bodies) if (body.mass > 0) pull(body.mass, body.x, body.y, body.radius);
  return { ax, ay };
}

/**
 * Move the ship one step under gravity and resolve contact with any surface. Returns the hardest
 * impact this step, { what, speed, star } or null.
 */
export function moveShip(ship, sector, dt) {
  const g = gravityAt(sector, ship.x, ship.y);
  ship.vx += g.ax * dt;
  ship.vy += g.ay * dt;
  const speed = speedOf(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx *= SHIP.maxSpeed / speed;
    ship.vy *= SHIP.maxSpeed / speed;
  }
  ship.x = Math.min(sector.width, Math.max(0, ship.x + ship.vx * dt));
  ship.y = Math.min(sector.height, Math.max(0, ship.y + ship.vy * dt));
  let impact = null;
  const collide = (thing, isStar) => {
    const dx = ship.x - thing.x, dy = ship.y - thing.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = thing.radius + SHIP.radius;
    if (d >= reach) return;
    const nx = dx / d, ny = dy / d;
    ship.x = thing.x + nx * reach;
    ship.y = thing.y + ny * reach;
    const vn = ship.vx * nx + ship.vy * ny;
    if (vn < 0) {
      ship.vx -= 1.45 * vn * nx;
      ship.vy -= 1.45 * vn * ny;
      if (!impact || -vn > impact.speed) impact = { what: thing, speed: -vn, star: isStar };
    }
  };
  for (const star of sector.stars) collide(star, true);
  for (const body of sector.bodies) if (SOLID.has(body.kind)) collide(body, false);
  return impact;
}

/** Hull damage for an impact: gentle touches are free, a star always burns. */
export const impactDamage = (impact) => (impact.star ? 18 + impact.speed * 0.1 : Math.max(0, impact.speed - 40) * 0.18);

/** Where the ship will drift over the next `seconds` with no thrust: the dotted path ahead of it. */
export function predictDrift(ship, sector, seconds, step = 0.1) {
  const points = [];
  let x = ship.x, y = ship.y, vx = ship.vx, vy = ship.vy;
  for (let t = 0; t < seconds; t += step) {
    const g = gravityAt(sector, x, y);
    vx += g.ax * step;
    vy += g.ay * step;
    x += vx * step;
    y += vy * step;
    points.push({ x, y });
  }
  return points;
}
