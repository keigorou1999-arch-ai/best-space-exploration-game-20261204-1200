// One step of the game in flight: steer, drift under gravity, take hazard damage, sweep the
// sensors, run the scanner and harvester, and end the contract when time, hull or the signal says so.
import { HIDDEN_SENSE, SHIP, TIME } from './config.js';
import { revealAround } from './fog.js';
import { harvestCandidate, stepHarvest } from './harvest.js';
import { hazardsAt } from './hazards.js';
import { addLog } from './log.js';
import { impactDamage, moveShip, sensorRange, speedOf, steerShip } from './ship.js';
import { stepScan } from './scanner.js';
import { spawnExhaust, spawnSparks } from './particles.js';
import { findStation } from './sector.js';

/** Advance flight by `dt` seconds. `controls` comes from input.flightControls; returns the sounds to play. */
export function stepFlight(game, controls, dt) {
  const sounds = [];
  const ship = game.ship;
  steerShip(ship, controls, game.upgrades, dt);
  // warn once when the tanks run dry; the warning re-arms only after a real refill
  if (ship.fuel <= 0 && !game.dryWarned) {
    game.dryWarned = true;
    addLog(game, 'Tanks dry', 'Main engine starved. Skim fuel, coast to a station, or call a tow (T).', 'warn');
    sounds.push('warn');
  } else if (ship.fuel > 10) game.dryWarned = false;
  const x0 = ship.x, y0 = ship.y;
  const impact = moveShip(ship, game.sector, dt);
  game.stats.distance += Math.hypot(ship.x - x0, ship.y - y0);
  if (impact) {
    const damage = impactDamage(impact);
    if (damage > 0.5) {
      ship.hull -= damage;
      spawnSparks(game, ship.x, ship.y, Math.min(30, 6 + damage));
      sounds.push('thud');
      if (damage > 6) game.flash = { text: `Impact on ${impact.what.name}: hull -${Math.round(damage)}`, age: 0 };
    }
  }
  const hazard = hazardsAt(game.sector, ship.x, ship.y, speedOf(ship));
  game.hazard = hazard;
  ship.hull -= hazard.damage * dt;
  if (ship.thrust > 0 || ship.retro) spawnExhaust(game, ship, dt);

  sweepSensors(game);
  const scanResult = stepScan(game, dt);
  if (scanResult === 'done') sounds.push('discovery');
  if (scanResult === 'lost') sounds.push('warn');

  game.harvestingId = null;
  if (controls.harvest) {
    const body = harvestCandidate(game);
    if (body && stepHarvest(game, body, dt) > 0) game.harvestingId = body.id;
  }

  game.day += TIME.daysPerSecond * dt;
  checkAdrift(game, dt);
  checkEnd(game, dt, sounds);
  return sounds;
}

/** Chart the fog around the ship and notice every site within sensor reach (hidden ones only close up). */
function sweepSensors(game) {
  const ship = game.ship;
  const reach = sensorRange(game.upgrades);
  revealAround(game.fog, ship.x, ship.y, reach);
  for (const body of game.sector.bodies) {
    if (body.known) continue;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < (body.hidden ? HIDDEN_SENSE : reach)) {
      body.known = true;
      if (body.hidden) {
        body.hidden = false;
        addLog(game, 'Contact', `${body.name} found by close sweep`, 'trace');
      }
    }
  }
}

function checkAdrift(game, dt) {
  const ship = game.ship;
  // dry tanks for a moment: a tow is offered whether the tug still drifts or not
  game.adriftTime = ship.fuel <= 0 && !game.harvestingId ? game.adriftTime + dt : 0;
}

/** Call the tow: back to Tallow Station with 25 fuel, the hold lost and six days gone. */
export function callTow(game) {
  const home = findStation(game.sector, 'tallow');
  const lost = game.held;
  game.held = 0;
  game.day += TIME.towDays;
  game.ship.x = home.x;
  game.ship.y = home.y + home.radius + 30;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.fuel = 25;
  game.scan = null;
  game.adriftTime = 0;
  addLog(game, 'Towed home', `${TIME.towDays} days lost${lost ? `, ${lost} unsold data written off` : ''}`, 'warn');
}

function checkEnd(game, dt, sounds) {
  if (game.endTimer > 0) {
    game.endTimer -= dt;
    if (game.endTimer <= 0) finish(game, 'found');
    return;
  }
  if (game.ship.hull <= 0) {
    game.ship.hull = 0;
    sounds.push('warn');
    finish(game, 'lost');
  } else if (game.day >= TIME.contractDays) {
    game.day = TIME.contractDays;
    finish(game, 'expired');
  }
}

export function finish(game, outcome) {
  game.outcome = outcome;
  game.mode = 'report';
  if (outcome === 'found') {
    game.banked += game.held;
    game.held = 0;
  }
  game.score = game.banked;
}

export const hullShare = (ship) => ship.hull / SHIP.maxHull;
