// Skimming fuel: hold R slow and close to an ice moon or a gas giant. It fills the tank but the
// contract clock runs seven times faster while you do, and each body runs dry.
import { HARVEST, TIME } from './config.js';
import { HARVESTABLE, KINDS } from './kinds.js';
import { speedOf, tankSize } from './ship.js';

export function harvestCandidate(game) {
  const ship = game.ship;
  if (speedOf(ship) > HARVEST.maxSpeed) return null;
  for (const body of game.sector.bodies) {
    if (!HARVESTABLE.has(body.kind) || !body.known || body.harvestLeft <= 0) continue;
    if (Math.hypot(body.x - ship.x, body.y - ship.y) - body.radius < HARVEST.reach) return body;
  }
  return null;
}

/** One step of harvesting from `body`: returns the fuel gained. */
export function stepHarvest(game, body, dt) {
  const room = tankSize(game.upgrades) - game.ship.fuel;
  if (room <= 0) return 0;
  const amount = Math.min(room, body.harvestLeft, KINDS[body.kind].harvest * dt);
  game.ship.fuel += amount;
  body.harvestLeft -= amount;
  game.day += TIME.harvestDaysPerSecond * dt;
  return amount;
}
