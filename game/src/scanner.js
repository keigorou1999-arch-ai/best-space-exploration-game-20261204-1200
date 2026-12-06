// The scanner: press E near an unscanned site and hold it in reach while the sweep completes.
// Drift out of reach and the scan is lost; nebulae shorten the reach.
import { SCAN } from './config.js';
import { completeScan } from './discoveries.js';
import { inNebula } from './hazards.js';
import { findBody } from './sector.js';

export function scanReach(game) {
  const base = SCAN.range + SCAN.rangePerLevel * game.upgrades.scanner;
  return inNebula(game.sector, game.ship.x, game.ship.y) ? base * SCAN.nebulaFactor : base;
}

const surfaceDistance = (ship, body) => Math.hypot(body.x - ship.x, body.y - ship.y) - body.radius;

/** The site E would scan: the selected target if it is in reach, else the nearest unscanned known site. */
export function scanCandidate(game) {
  const reach = scanReach(game);
  const ship = game.ship;
  const target = game.targetId ? findBody(game.sector, game.targetId) : null;
  if (target && target.known && !target.scanned && surfaceDistance(ship, target) <= reach) return target;
  let best = null, bestDistance = Infinity;
  for (const body of game.sector.bodies) {
    if (!body.known || body.scanned) continue;
    const d = surfaceDistance(ship, body);
    if (d <= reach && d < bestDistance) {
      best = body;
      bestDistance = d;
    }
  }
  return best;
}

export function scanSeconds(game, body) {
  const deep = body.kind === 'relic' || body.kind === 'choir' ? 1.6 : 1;
  return SCAN.seconds * deep * (game.upgrades.scanner ? SCAN.fastFactor : 1);
}

export function beginScan(game) {
  if (game.scan) return false;
  const body = scanCandidate(game);
  if (!body) {
    game.flash = { text: `Nothing unscanned within ${Math.round(scanReach(game))} km`, age: 0 };
    return false;
  }
  game.scan = { bodyId: body.id, progress: 0 };
  game.waves.push({ x: game.ship.x, y: game.ship.y, age: 0, bodyId: body.id });
  return true;
}

/** Advance a running scan. Returns 'done' with the banner, 'lost', or null while it runs. */
export function stepScan(game, dt) {
  if (!game.scan) return null;
  const body = findBody(game.sector, game.scan.bodyId);
  if (!body || surfaceDistance(game.ship, body) > scanReach(game) * 1.15) {
    game.scan = null;
    game.flash = { text: 'Scan lost: drifted out of reach', age: 0 };
    return 'lost';
  }
  game.scan.progress += dt / scanSeconds(game, body);
  if (Math.floor(game.scan.progress * 4) !== Math.floor((game.scan.progress - dt / scanSeconds(game, body)) * 4)) {
    game.waves.push({ x: game.ship.x, y: game.ship.y, age: 0, bodyId: body.id });
  }
  if (game.scan.progress >= 1) {
    game.scan = null;
    completeScan(game, body);
    return 'done';
  }
  return null;
}
